// Main application controller for Myanmar Farm Manager (100% Offline-first).

import {
  STORES,
  openDB,
  loadAllData,
  addRecord,
  updateRecord,
  deleteRecord,
  deleteSeasonCascade,
  deletePlotCascade,
  recordStockMovement,
  deleteInventoryItemCascade,
  deleteStockLog,
  exportAllData,
  importAllData,
  clearAllData,
  localDateOffsetISO
} from './db.js';
import {
  t,
  getLang,
  setLang,
  toggleLang,
  applyStaticTranslations,
  formatNumber,
  formatDate,
  todayISO,
  escapeHTML
} from './i18n.js';
import { icon } from './icons.js';
import { renderDashboard } from './modules/dashboard.js';
import {
  renderLedger,
  buildTransactionFormHTML,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES
} from './modules/ledger.js';
import { renderCalendar, buildTaskFormHTML } from './modules/calendar.js';
import {
  renderInventory,
  setInventorySubTab,
  buildPlotFormHTML,
  buildItemFormHTML,
  buildStockMoveFormHTML
} from './modules/inventory.js';

const state = {
  tab: 'dashboard',
  data: {
    seasons: [],
    plots: [],
    transactions: [],
    tasks: [],
    inventory_items: [],
    inventory_logs: []
  }
};

// DOM References
const mainEl = document.getElementById('main-content');
const modalOverlay = document.getElementById('modal-overlay');
const modalTitleEl = document.getElementById('modal-title');
const modalBodyEl = document.getElementById('modal-body');
const modalCloseBtn = document.getElementById('modal-close');
const toastContainer = document.getElementById('toast-container');
const importInput = document.getElementById('import-file-input');

// ==================== UI Helpers ====================
function showToast(message, variant = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${variant}`;
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.classList.add('fade-out');
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

function openModal(title, htmlContent, { onMount } = {}) {
  modalTitleEl.textContent = title;
  modalBodyEl.innerHTML = htmlContent;
  modalOverlay.classList.remove('hidden');
  modalOverlay.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  modalBodyEl.querySelectorAll('[data-modal-cancel]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  if (typeof onMount === 'function') {
    onMount(modalBodyEl);
  }
}

function closeModal() {
  modalOverlay.classList.add('hidden');
  modalOverlay.setAttribute('aria-hidden', 'true');
  modalBodyEl.innerHTML = '';
  document.body.style.overflow = '';
}

function confirmAction({ title, message, confirmLabel, danger = true, onConfirm }) {
  const html = `
    <div class="form-stack">
      <p style="margin:0;color:var(--text);font-size:0.95rem;line-height:1.6;">${escapeHTML(message)}</p>
      <div class="form-actions">
        <button type="button" class="btn btn-secondary" data-modal-cancel>${escapeHTML(t('common.cancel'))}</button>
        <button type="button" id="confirm-yes-btn" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">
          ${escapeHTML(confirmLabel || t('common.confirm'))}
        </button>
      </div>
    </div>
  `;
  openModal(title, html, {
    onMount: (root) => {
      root.querySelector('#confirm-yes-btn')?.addEventListener('click', async () => {
        closeModal();
        await onConfirm();
      });
    }
  });
}

function showFormError(container, selector, message) {
  const errEl = container.querySelector(selector);
  if (!errEl) return;
  errEl.textContent = message;
  errEl.classList.remove('hidden');
}

// Mobile-friendly file export (Web Share API with File support -> fallback to Blob download)
async function shareOrDownloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
    try {
      const file = new File([blob], filename, { type: mimeType });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return true;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return false;
      // Fallback to anchor download if share fails
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
}

function csvCell(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function exportLedgerCSV(txList = state.data.transactions) {
  const plotMap = new Map(state.data.plots.map((p) => [p.id, p.name]));
  const seasonMap = new Map(state.data.seasons.map((s) => [s.id, s.name]));

  const headers = [
    t('common.date'),
    t('ledger.type'),
    t('ledger.category'),
    t('ledger.amount'),
    t('ledger.season'),
    t('ledger.plot'),
    t('common.note')
  ];

  const rows = txList.map((tx) => [
    tx.date || '',
    tx.type === 'income' ? t('ledger.income') : t('ledger.expense'),
    t(`ledger.categories.${tx.category}`),
    tx.type === 'income' ? Number(tx.amount || 0) : -Number(tx.amount || 0),
    seasonMap.get(tx.season_id) || '',
    plotMap.get(tx.plot_id) || '',
    tx.note || ''
  ]);

  const csvBody = '\uFEFF' + [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
  const saved = await shareOrDownloadFile(`farm-ledger-${todayISO()}.csv`, csvBody, 'text/csv;charset=utf-8');
  if (saved) showToast(t('ledger.csvExported'));
}

// ==================== Data & Rendering ====================
async function refreshAndRender() {
  state.data = await loadAllData();
  renderCurrentTab();
}

function navigate(tab, subTab = null) {
  state.tab = tab;
  if (tab === 'inventory' && subTab) {
    setInventorySubTab(subTab);
  }
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    const active = btn.getAttribute('data-tab') === tab;
    btn.classList.toggle('active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
  renderCurrentTab();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function getContext() {
  return {
    data: state.data,
    navigate,
    openTransactionModal,
    confirmDeleteTransaction,
    openSeasonsModal,
    exportLedgerCSV,
    openTaskModal,
    toggleTaskComplete,
    confirmDeleteTask,
    openPlotModal,
    confirmDeletePlot,
    openItemModal,
    confirmDeleteItem,
    openStockMoveModal,
    openStockLogsModal
  };
}

function renderCurrentTab() {
  const ctx = getContext();
  if (state.tab === 'dashboard') {
    renderDashboard(mainEl, ctx);
  } else if (state.tab === 'ledger') {
    renderLedger(mainEl, ctx);
  } else if (state.tab === 'calendar') {
    renderCalendar(mainEl, ctx);
  } else if (state.tab === 'inventory') {
    renderInventory(mainEl, ctx);
  }
}

// ==================== Transaction CRUD ====================
function openTransactionModal(initial = {}) {
  const isEdit = Boolean(initial.id);
  const title = isEdit
    ? t('ledger.editTx')
    : initial.type === 'income'
      ? t('ledger.newIncome')
      : t('ledger.newExpense');

  openModal(title, buildTransactionFormHTML(initial, state.data), {
    onMount: (root) => {
      const form = root.querySelector('#tx-form');
      const typeInput = root.querySelector('#tx-type-input');
      const catSelect = root.querySelector('#tx-category');

      const updateTypeButtons = (nextType) => {
        typeInput.value = nextType;
        root.querySelectorAll('[data-tx-type]').forEach((btn) => {
          const bType = btn.getAttribute('data-tx-type');
          btn.classList.toggle('active-expense', bType === 'expense' && nextType === 'expense');
          btn.classList.toggle('active-income', bType === 'income' && nextType === 'income');
        });
        const cats = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        catSelect.innerHTML = cats.map((cat) => `
          <option value="${escapeHTML(cat)}">${escapeHTML(t(`ledger.categories.${cat}`))}</option>
        `).join('');
        if (!isEdit) {
          modalTitleEl.textContent = nextType === 'income' ? t('ledger.newIncome') : t('ledger.newExpense');
        }
      };

      root.querySelectorAll('[data-tx-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
          updateTypeButtons(btn.getAttribute('data-tx-type'));
        });
      });

      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const type = String(fd.get('type') || 'expense');
        const category = String(fd.get('category') || '');
        const amount = Number(fd.get('amount'));
        const date = String(fd.get('date') || todayISO());
        const season_id = String(fd.get('season_id') || '');
        const plot_id = String(fd.get('plot_id') || '');
        const note = String(fd.get('note') || '').trim();

        if (!category || !Number.isFinite(amount) || amount <= 0 || !date) {
          showFormError(root, '#tx-form-error', t('common.requiredError'));
          return;
        }

        const payload = { type, category, amount: Math.round(amount), date, season_id, plot_id, note };
        if (isEdit) {
          await updateRecord(STORES.transactions, initial.id, payload);
          showToast(t('common.updated'));
        } else {
          await addRecord(STORES.transactions, payload);
          showToast(t('common.saved'));
        }
        closeModal();
        await refreshAndRender();
      });
    }
  });
}

function confirmDeleteTransaction(id) {
  confirmAction({
    title: t('common.confirmDeleteTitle'),
    message: t('common.confirmDeleteMsg'),
    confirmLabel: t('common.delete'),
    onConfirm: async () => {
      await deleteRecord(STORES.transactions, id);
      showToast(t('common.deleted'));
      await refreshAndRender();
    }
  });
}

// ==================== Season Manager ====================
function openSeasonsModal() {
  const renderListHTML = () => `
    <div class="form-stack">
      <form id="season-add-form" class="card" style="display:flex;flex-direction:column;gap:10px;background:var(--surface-muted);">
        <label class="form-label" for="season-name-input">${escapeHTML(t('ledger.addSeason'))}</label>
        <div class="row-gap">
          <input
            id="season-name-input"
            name="name"
            type="text"
            class="form-control"
            placeholder="${escapeHTML(t('ledger.seasonNamePlaceholder'))}"
            required
          />
          <button type="submit" class="btn btn-primary" style="flex-shrink:0;">
            ${icon('plus')} ${escapeHTML(t('common.save'))}
          </button>
        </div>
      </form>

      ${state.data.seasons.length === 0 ? `
        <div class="empty-state">${escapeHTML(t('ledger.noSeasons'))}</div>
      ` : `
        <div class="record-list">
          ${state.data.seasons.map((s) => `
            <div class="record-item">
              <div class="record-row" style="align-items:center;">
                <div class="record-main">
                  <div class="record-title">${escapeHTML(s.name)}</div>
                  <div class="record-meta">
                    ${s.is_active ? `<span class="badge badge-income">${escapeHTML(t('ledger.activeSeason'))}</span>` : ''}
                    ${s.start_date ? `<span>${escapeHTML(formatDate(s.start_date))}</span>` : ''}
                  </div>
                </div>
                <div class="row-gap">
                  ${!s.is_active ? `
                    <button type="button" class="btn btn-outline btn-sm" data-set-active-season="${escapeHTML(s.id)}">
                      ${escapeHTML(t('ledger.setActive'))}
                    </button>
                  ` : ''}
                  <button type="button" class="action-icon-btn danger" data-delete-season="${escapeHTML(s.id)}" aria-label="${escapeHTML(t('common.delete'))}">
                    ${icon('trash')}
                  </button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;

  openModal(t('ledger.manageSeasons'), renderListHTML(), {
    onMount: (root) => {
      root.querySelector('#season-add-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nameInput = root.querySelector('#season-name-input');
        const name = nameInput.value.trim();
        if (!name) return;
        for (const s of state.data.seasons) {
          if (s.is_active) await updateRecord(STORES.seasons, s.id, { is_active: false });
        }
        await addRecord(STORES.seasons, {
          name,
          start_date: todayISO(),
          end_date: '',
          is_active: true
        });
        showToast(t('common.saved'));
        await refreshAndRender();
        openSeasonsModal();
      });

      root.querySelectorAll('[data-set-active-season]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const targetId = btn.getAttribute('data-set-active-season');
          for (const s of state.data.seasons) {
            const shouldActive = s.id === targetId;
            if (Boolean(s.is_active) !== shouldActive) {
              await updateRecord(STORES.seasons, s.id, { is_active: shouldActive });
            }
          }
          showToast(t('common.updated'));
          await refreshAndRender();
          openSeasonsModal();
        });
      });

      root.querySelectorAll('[data-delete-season]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-delete-season');
          confirmAction({
            title: t('common.confirmDeleteTitle'),
            message: t('common.confirmDeleteMsg'),
            confirmLabel: t('common.delete'),
            onConfirm: async () => {
              await deleteSeasonCascade(id);
              showToast(t('common.deleted'));
              await refreshAndRender();
              openSeasonsModal();
            }
          });
        });
      });
    }
  });
}

// ==================== Crop Calendar Task CRUD ====================
function openTaskModal(initial = {}) {
  const isEdit = Boolean(initial.id);
  openModal(isEdit ? t('calendar.editTask') : t('calendar.newTask'), buildTaskFormHTML(initial, state.data), {
    onMount: (root) => {
      const dateInput = root.querySelector('#task-date');
      root.querySelectorAll('[data-quick-date]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const offset = Number(chip.getAttribute('data-quick-date') || 0);
          if (dateInput) dateInput.value = localDateOffsetISO(offset);
        });
      });

      root.querySelector('#task-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const title = String(fd.get('title') || '').trim();
        const stage = String(fd.get('stage') || 'land_prep');
        const plot_id = String(fd.get('plot_id') || '');
        const due_date = String(fd.get('due_date') || todayISO());
        const note = String(fd.get('note') || '').trim();

        if (!title || !due_date) {
          showFormError(root, '#task-form-error', t('common.requiredError'));
          return;
        }

        if (isEdit) {
          await updateRecord(STORES.tasks, initial.id, { title, stage, plot_id, due_date, note });
          showToast(t('common.updated'));
        } else {
          await addRecord(STORES.tasks, {
            title,
            stage,
            plot_id,
            due_date,
            note,
            completed: false,
            completed_at: null
          });
          showToast(t('common.saved'));
        }
        closeModal();
        await refreshAndRender();
      });
    }
  });
}

async function toggleTaskComplete(id) {
  const task = state.data.tasks.find((item) => item.id === id);
  if (!task) return;
  const nextCompleted = !task.completed;
  await updateRecord(STORES.tasks, id, {
    completed: nextCompleted,
    completed_at: nextCompleted ? todayISO() : null
  });
  showToast(t('common.updated'));
  await refreshAndRender();
}

function confirmDeleteTask(id) {
  confirmAction({
    title: t('common.confirmDeleteTitle'),
    message: t('common.confirmDeleteMsg'),
    confirmLabel: t('common.delete'),
    onConfirm: async () => {
      await deleteRecord(STORES.tasks, id);
      showToast(t('common.deleted'));
      await refreshAndRender();
    }
  });
}

// ==================== Farm Plot CRUD ====================
function openPlotModal(initial = {}) {
  const isEdit = Boolean(initial.id);
  openModal(isEdit ? t('inventory.editPlot') : t('inventory.addPlot'), buildPlotFormHTML(initial), {
    onMount: (root) => {
      root.querySelector('#plot-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const name = String(fd.get('name') || '').trim();
        const area_acres = Number(fd.get('area_acres'));
        const crop = String(fd.get('crop') || '').trim();
        const planting_date = String(fd.get('planting_date') || '');
        const soil_note = String(fd.get('soil_note') || '').trim();

        if (!name || !Number.isFinite(area_acres) || area_acres <= 0) {
          showFormError(root, '#plot-form-error', t('common.requiredError'));
          return;
        }

        const payload = {
          name,
          area_acres: Math.round(area_acres * 100) / 100,
          crop,
          planting_date,
          soil_note
        };

        if (isEdit) {
          await updateRecord(STORES.plots, initial.id, payload);
          showToast(t('common.updated'));
        } else {
          await addRecord(STORES.plots, payload);
          showToast(t('common.saved'));
        }
        closeModal();
        await refreshAndRender();
      });
    }
  });
}

function confirmDeletePlot(id) {
  confirmAction({
    title: t('common.confirmDeleteTitle'),
    message: t('common.confirmDeleteMsg'),
    confirmLabel: t('common.delete'),
    onConfirm: async () => {
      await deletePlotCascade(id);
      showToast(t('common.deleted'));
      await refreshAndRender();
    }
  });
}

// ==================== Warehouse Inventory CRUD & Logs ====================
function openItemModal(initial = {}) {
  const isEdit = Boolean(initial.id);
  openModal(isEdit ? t('inventory.editItem') : t('inventory.addItem'), buildItemFormHTML(initial), {
    onMount: (root) => {
      root.querySelector('#item-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const name = String(fd.get('name') || '').trim();
        const item_type = String(fd.get('item_type') || 'crop');
        const unit = String(fd.get('unit') || 'baskets');
        const min_alert = Math.max(0, Number(fd.get('min_alert') || 0));
        const note = String(fd.get('note') || '').trim();

        if (!name) {
          showFormError(root, '#item-form-error', t('common.requiredError'));
          return;
        }

        if (isEdit) {
          await updateRecord(STORES.inventory_items, initial.id, { name, item_type, unit, min_alert, note });
          showToast(t('common.updated'));
        } else {
          const opening = Math.max(0, Number(fd.get('opening_stock') || 0));
          const created = await addRecord(STORES.inventory_items, {
            name,
            item_type,
            unit,
            current_stock: 0,
            min_alert,
            note
          });
          if (opening > 0) {
            await recordStockMovement({
              item_id: created.id,
              direction: 'in',
              quantity: opening,
              date: todayISO(),
              note: t('inventory.openingStock')
            });
          }
          showToast(t('common.saved'));
        }
        closeModal();
        await refreshAndRender();
      });
    }
  });
}

function confirmDeleteItem(id) {
  confirmAction({
    title: t('common.confirmDeleteTitle'),
    message: t('common.confirmDeleteMsg'),
    confirmLabel: t('common.delete'),
    onConfirm: async () => {
      await deleteInventoryItemCascade(id);
      showToast(t('common.deleted'));
      await refreshAndRender();
    }
  });
}

function openStockMoveModal(itemId, direction) {
  const item = state.data.inventory_items.find((it) => it.id === itemId);
  if (!item) return;
  const title = direction === 'in' ? t('inventory.stockInTitle') : t('inventory.stockOutTitle');

  openModal(title, buildStockMoveFormHTML(item, direction, state.data), {
    onMount: (root) => {
      root.querySelector('#stock-move-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const quantity = Number(fd.get('quantity'));
        const date = String(fd.get('date') || todayISO());
        const plot_id = String(fd.get('plot_id') || '');
        const note = String(fd.get('note') || '').trim();

        if (!Number.isFinite(quantity) || quantity <= 0) {
          showFormError(root, '#move-form-error', t('common.requiredError'));
          return;
        }

        try {
          await recordStockMovement({ item_id: item.id, direction, quantity, date, plot_id, note });
          showToast(t('inventory.stockLogged'));
          closeModal();
          await refreshAndRender();
        } catch (err) {
          if (err && err.message === 'INSUFFICIENT_STOCK') {
            showFormError(root, '#move-form-error', t('inventory.insufficientStock'));
          } else {
            showFormError(root, '#move-form-error', t('common.requiredError'));
          }
        }
      });
    }
  });
}

function openStockLogsModal(itemId) {
  const item = state.data.inventory_items.find((it) => it.id === itemId);
  if (!item) return;
  const unitLabel = t(`inventory.units.${item.unit}`);
  const plotMap = new Map(state.data.plots.map((p) => [p.id, p]));
  const logs = state.data.inventory_logs.filter((l) => l.item_id === itemId);

  const html = `
    <div class="form-stack">
      <div class="settings-card" style="flex-direction:row;justify-content:space-between;align-items:center;">
        <div style="font-weight:800;">${escapeHTML(item.name)}</div>
        <div class="stock-balance-box">
          <span class="stock-balance-num">${escapeHTML(formatNumber(item.current_stock, 2))}</span>
          <span class="stock-balance-unit">${escapeHTML(unitLabel)}</span>
        </div>
      </div>
      ${logs.length === 0 ? `
        <div class="empty-state">${escapeHTML(t('inventory.noLogs'))}</div>
      ` : `
        <div class="record-list">
          ${logs.map((log) => {
            const isIn = log.direction === 'in';
            const plot = plotMap.get(log.plot_id);
            return `
              <div class="record-item" style="padding:10px 12px;">
                <div class="record-row" style="align-items:center;">
                  <div class="record-main">
                    <div class="record-meta" style="margin-top:0;">
                      <span class="badge ${isIn ? 'badge-income' : 'badge-expense'}">${escapeHTML(isIn ? t('inventory.stockIn') : t('inventory.stockOut'))}</span>
                      <span>${escapeHTML(formatDate(log.date))}</span>
                      ${plot ? `<span>• ${escapeHTML(plot.name)}</span>` : ''}
                    </div>
                    ${log.note ? `<div style="font-size:0.82rem;color:var(--text-muted);margin-top:4px;">${escapeHTML(log.note)}</div>` : ''}
                  </div>
                  <div class="row-gap">
                    <div class="record-amount ${isIn ? 'income' : 'expense'}" style="font-size:0.95rem;">
                      ${isIn ? '+' : '-'}${escapeHTML(formatNumber(log.quantity, 2))}
                    </div>
                    <button type="button" class="action-icon-btn danger" data-undo-log="${escapeHTML(log.id)}" aria-label="${escapeHTML(t('common.delete'))}">
                      ${icon('trash')}
                    </button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;

  openModal(t('inventory.logsTitle'), html, {
    onMount: (root) => {
      root.querySelectorAll('[data-undo-log]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await deleteStockLog(btn.getAttribute('data-undo-log'));
          showToast(t('common.deleted'));
          await refreshAndRender();
          openStockLogsModal(itemId);
        });
      });
    }
  });
}

// ==================== Settings, Export / Import JSON & Clear Data ====================
function openSettingsModal() {
  const lang = getLang();
  const d = state.data;
  const html = `
    <div class="form-stack">
      <div class="settings-card">
        <h3>${escapeHTML(t('settings.languageLabel'))}</h3>
        <div class="segmented">
          <button type="button" class="seg-btn ${lang === 'my' ? 'active' : ''}" data-set-lang="my">မြန်မာ (Unicode)</button>
          <button type="button" class="seg-btn ${lang === 'en' ? 'active' : ''}" data-set-lang="en">English</button>
        </div>
      </div>

      <div class="settings-card">
        <h3>${icon('layers')} ${escapeHTML(t('settings.dataSummary'))}</h3>
        <div class="summary-pill-grid">
          <div class="summary-pill"><strong>${d.seasons.length}</strong><span>${escapeHTML(t('settings.summarySeasons'))}</span></div>
          <div class="summary-pill"><strong>${d.plots.length}</strong><span>${escapeHTML(t('settings.summaryPlots'))}</span></div>
          <div class="summary-pill"><strong>${d.transactions.length}</strong><span>${escapeHTML(t('settings.summaryTx'))}</span></div>
          <div class="summary-pill"><strong>${d.tasks.length}</strong><span>${escapeHTML(t('settings.summaryTasks'))}</span></div>
          <div class="summary-pill"><strong>${d.inventory_items.length}</strong><span>${escapeHTML(t('settings.summaryItems'))}</span></div>
        </div>
      </div>

      <div class="settings-card">
        <h3>${icon('download')} ${escapeHTML(t('settings.backupSection'))}</h3>
        <p>${escapeHTML(t('settings.backupDesc'))}</p>
        <button type="button" id="btn-export-json" class="btn btn-primary btn-block">
          ${icon('download')} ${escapeHTML(t('settings.exportBtn'))}
        </button>
        <button type="button" id="btn-export-csv" class="btn btn-outline btn-block">
          ${icon('csv')} ${escapeHTML(t('settings.exportCsvBtn'))}
        </button>
        <button type="button" id="btn-copy-json" class="btn btn-secondary btn-block">
          ${icon('copy')} ${escapeHTML(t('settings.copyJsonBtn'))}
        </button>
        <button type="button" id="btn-import-json" class="btn btn-outline btn-block">
          ${icon('upload')} ${escapeHTML(t('settings.importBtn'))}
        </button>
      </div>

      <div class="settings-card">
        <h3 style="color:var(--expense);">${icon('trash')} ${escapeHTML(t('settings.clearSection'))}</h3>
        <p>${escapeHTML(t('settings.clearDesc'))}</p>
        <button type="button" id="btn-clear-all" class="btn btn-danger-outline btn-block">
          ${icon('trash')} ${escapeHTML(t('settings.clearBtn'))}
        </button>
      </div>

      <div class="settings-card" style="background:var(--primary-soft);border-color:var(--primary-border);">
        <h3 style="color:var(--primary);">${icon('shield')} ${escapeHTML(t('settings.offlineInfo'))}</h3>
        <p style="color:var(--primary-dark);">${escapeHTML(t('settings.offlineDesc'))}</p>
        <div style="font-size:0.78rem;font-weight:700;color:var(--primary);">${escapeHTML(t('app.version'))}</div>
      </div>
    </div>
  `;

  openModal(t('settings.title'), html, {
    onMount: (root) => {
      root.querySelectorAll('[data-set-lang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          setLang(btn.getAttribute('data-set-lang'));
          applyStaticTranslations();
          renderCurrentTab();
          openSettingsModal();
        });
      });

      root.querySelector('#btn-export-json')?.addEventListener('click', async () => {
        try {
          const snapshot = await exportAllData();
          const saved = await shareOrDownloadFile(
            `farm-manager-backup-${todayISO()}.json`,
            JSON.stringify(snapshot, null, 2),
            'application/json'
          );
          if (saved) showToast(t('settings.exportSuccess'));
        } catch {
          showToast(t('settings.importError'), 'error');
        }
      });

      root.querySelector('#btn-export-csv')?.addEventListener('click', async () => {
        try {
          await exportLedgerCSV(state.data.transactions);
        } catch {
          showToast(t('settings.importError'), 'error');
        }
      });

      root.querySelector('#btn-copy-json')?.addEventListener('click', async () => {
        try {
          const snapshot = await exportAllData();
          const text = JSON.stringify(snapshot, null, 2);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
          }
          showToast(t('settings.copySuccess'));
        } catch {
          showToast(t('settings.copyError'), 'error');
        }
      });

      root.querySelector('#btn-import-json')?.addEventListener('click', () => {
        importInput.value = '';
        importInput.click();
      });

      root.querySelector('#btn-clear-all')?.addEventListener('click', () => {
        confirmAction({
          title: t('settings.clearConfirmTitle'),
          message: t('settings.clearConfirmMsg'),
          confirmLabel: t('common.delete'),
          danger: true,
          onConfirm: async () => {
            await clearAllData();
            await refreshAndRender();
            showToast(t('settings.clearSuccess'));
          }
        });
      });
    }
  });
}

// Handle JSON file selection for restore
importInput?.addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || !parsed.data) {
      throw new Error('INVALID_FORMAT');
    }
    confirmAction({
      title: t('settings.importConfirmTitle'),
      message: t('settings.importConfirmMsg'),
      confirmLabel: t('common.confirm'),
      onConfirm: async () => {
        try {
          await importAllData(parsed);
          await refreshAndRender();
          showToast(t('settings.importSuccess'));
        } catch {
          showToast(t('settings.importError'), 'error');
        }
      }
    });
  } catch {
    showToast(t('settings.importError'), 'error');
  }
});

// ==================== Boot & Event Wiring ====================
function bindGlobalEvents() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab');
      if (tab) navigate(tab);
    });
  });

  document.getElementById('lang-toggle')?.addEventListener('click', () => {
    toggleLang();
    applyStaticTranslations();
    renderCurrentTab();
  });

  document.getElementById('settings-btn')?.addEventListener('click', openSettingsModal);
  modalCloseBtn?.addEventListener('click', closeModal);

  modalOverlay?.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modalOverlay.classList.contains('hidden')) {
      closeModal();
    }
  });

  // Capacitor Android hardware back button handling
  const capApp = window.Capacitor?.Plugins?.App;
  if (capApp && typeof capApp.addListener === 'function') {
    capApp.addListener('backButton', ({ canGoBack }) => {
      if (!modalOverlay.classList.contains('hidden')) {
        closeModal();
      } else if (state.tab !== 'dashboard') {
        navigate('dashboard');
      } else if (canGoBack) {
        window.history.back();
      } else if (typeof capApp.exitApp === 'function') {
        capApp.exitApp();
      }
    });
  }
}

async function init() {
  document.documentElement.lang = getLang();
  applyStaticTranslations();
  bindGlobalEvents();

  try {
    await openDB();
    await refreshAndRender();
  } catch (err) {
    console.error('Initialization failed:', err);
    mainEl.innerHTML = `<div class="empty-state">${escapeHTML(String(err?.message || err))}</div>`;
  }
}

init();
