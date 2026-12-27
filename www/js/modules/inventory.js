// Land & Storage Inventory module — Farm Plots + Warehouse Inventory with Search, Filters & Stock-In/Stock-Out logs.

import { icon } from '../icons.js';
import {
  t,
  formatNumber,
  formatMMK,
  formatDate,
  todayISO,
  escapeHTML
} from '../i18n.js';

export const LOCAL_UNITS = ['baskets', 'bags', 'viss', 'kg', 'bottles', 'packs', 'pcs'];

const invState = {
  subTab: 'plots',      // 'plots' | 'warehouse'
  stockFilter: 'all',   // 'all' | 'crop' | 'supply' | 'low'
  searchQuery: ''
};

export function setInventorySubTab(tab) {
  if (tab === 'plots' || tab === 'warehouse') {
    invState.subTab = tab;
  }
}

export function renderInventory(container, ctx) {
  const {
    data,
    openPlotModal,
    confirmDeletePlot,
    openItemModal,
    confirmDeleteItem,
    openStockMoveModal,
    openStockLogsModal
  } = ctx;

  const totalAcres = data.plots.reduce((sum, p) => sum + Number(p.area_acres || 0), 0);
  const plotMap = new Map(data.plots.map((p) => [p.id, p]));
  const itemMap = new Map(data.inventory_items.map((it) => [it.id, it]));

  // Compute per-plot stats (open tasks & net P&L)
  const plotStats = new Map();
  for (const p of data.plots) {
    plotStats.set(p.id, { openTasks: 0, net: 0, txCount: 0 });
  }
  for (const task of data.tasks) {
    if (!task.completed && plotStats.has(task.plot_id)) {
      plotStats.get(task.plot_id).openTasks += 1;
    }
  }
  for (const tx of data.transactions) {
    if (plotStats.has(tx.plot_id)) {
      const st = plotStats.get(tx.plot_id);
      st.txCount += 1;
      st.net += tx.type === 'income' ? Number(tx.amount || 0) : -Number(tx.amount || 0);
    }
  }

  const renderPlotsSection = () => `
    <section class="kpi-grid-2">
      <div class="mini-stat">
        <div class="mini-stat-value">${escapeHTML(formatNumber(data.plots.length, 0))}</div>
        <div class="mini-stat-label">${escapeHTML(t('inventory.totalPlots'))}</div>
      </div>
      <div class="mini-stat">
        <div class="mini-stat-value">${escapeHTML(formatNumber(totalAcres, 2))} ${escapeHTML(t('common.acres'))}</div>
        <div class="mini-stat-label">${escapeHTML(t('inventory.totalArea'))}</div>
      </div>
    </section>

    <div class="section-header">
      <h3 class="section-title" style="font-size:0.95rem;">${escapeHTML(t('inventory.tabPlots'))}</h3>
      <button type="button" id="inv-add-plot" class="btn btn-primary btn-sm">
        ${icon('plus')} ${escapeHTML(t('inventory.addPlot'))}
      </button>
    </div>

    ${data.plots.length === 0 ? `
      <div class="empty-state">${escapeHTML(t('inventory.noPlots'))}</div>
    ` : `
      <div class="record-list">
        ${data.plots.map((plot) => {
          const st = plotStats.get(plot.id) || { openTasks: 0, net: 0, txCount: 0 };
          return `
            <article class="record-item">
              <div class="record-row">
                <div class="record-main">
                  <div class="record-title">${icon('mapPin')} ${escapeHTML(plot.name)}</div>
                  <div class="record-meta">
                    <span class="badge badge-primary">${escapeHTML(formatNumber(plot.area_acres, 2))} ${escapeHTML(t('common.acres'))}</span>
                    ${plot.crop ? `<span class="badge badge-income">${icon('sprout')} ${escapeHTML(plot.crop)}</span>` : ''}
                    ${plot.planting_date ? `<span>${escapeHTML(formatDate(plot.planting_date))}</span>` : ''}
                  </div>
                  ${(st.openTasks > 0 || st.txCount > 0) ? `
                    <div class="record-meta" style="margin-top:6px;">
                      ${st.openTasks > 0 ? `<span class="badge badge-warning">${escapeHTML(t('inventory.plotTasksCount', { n: st.openTasks }))}</span>` : ''}
                      ${st.txCount > 0 ? `<span class="badge ${st.net < 0 ? 'badge-expense' : 'badge-income'}">${escapeHTML(formatMMK(st.net, { showSign: st.net > 0 }))}</span>` : ''}
                    </div>
                  ` : ''}
                </div>
              </div>
              ${plot.soil_note ? `<p class="record-note">${escapeHTML(plot.soil_note)}</p>` : ''}
              <div class="record-actions">
                <button type="button" class="action-icon-btn" data-edit-plot="${escapeHTML(plot.id)}" aria-label="${escapeHTML(t('common.edit'))}">
                  ${icon('edit')}
                </button>
                <button type="button" class="action-icon-btn danger" data-delete-plot="${escapeHTML(plot.id)}" aria-label="${escapeHTML(t('common.delete'))}">
                  ${icon('trash')}
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `}
  `;

  const renderWarehouseSection = () => {
    const q = invState.searchQuery.trim().toLowerCase();
    const filteredItems = data.inventory_items.filter((item) => {
      const isLow = Number(item.min_alert || 0) > 0 && Number(item.current_stock || 0) <= Number(item.min_alert || 0);
      if (invState.stockFilter === 'crop' && item.item_type !== 'crop') return false;
      if (invState.stockFilter === 'supply' && item.item_type !== 'supply') return false;
      if (invState.stockFilter === 'low' && !isLow) return false;
      if (q) {
        const nameMatch = (item.name || '').toLowerCase().includes(q);
        const noteMatch = (item.note || '').toLowerCase().includes(q);
        if (!nameMatch && !noteMatch) return false;
      }
      return true;
    });

    const lowCount = data.inventory_items.filter(
      (item) => Number(item.min_alert || 0) > 0 && Number(item.current_stock || 0) <= Number(item.min_alert || 0)
    ).length;

    const recentLogs = data.inventory_logs.slice(0, 8);
    return `
      <div class="section-header">
        <h3 class="section-title" style="font-size:0.95rem;">${escapeHTML(t('inventory.tabWarehouse'))}</h3>
        <button type="button" id="inv-add-item" class="btn btn-primary btn-sm">
          ${icon('plus')} ${escapeHTML(t('inventory.addItem'))}
        </button>
      </div>

      ${data.inventory_items.length > 0 ? `
        <div class="search-box">
          <span class="search-icon">${icon('search')}</span>
          <input
            id="inv-search"
            type="search"
            class="form-control search-input"
            placeholder="${escapeHTML(t('inventory.searchPlaceholder'))}"
            value="${escapeHTML(invState.searchQuery)}"
          />
        </div>

        <div class="chip-scroll">
          <button type="button" class="filter-chip ${invState.stockFilter === 'all' ? 'active' : ''}" data-stock-filter="all">
            ${escapeHTML(t('common.all'))} (${data.inventory_items.length})
          </button>
          <button type="button" class="filter-chip ${invState.stockFilter === 'crop' ? 'active' : ''}" data-stock-filter="crop">
            ${escapeHTML(t('inventory.typeCrop'))}
          </button>
          <button type="button" class="filter-chip ${invState.stockFilter === 'supply' ? 'active' : ''}" data-stock-filter="supply">
            ${escapeHTML(t('inventory.typeSupply'))}
          </button>
          <button type="button" class="filter-chip ${invState.stockFilter === 'low' ? 'active' : ''}" data-stock-filter="low">
            ${escapeHTML(t('inventory.filterLowStock'))} (${lowCount})
          </button>
        </div>
      ` : ''}

      ${filteredItems.length === 0 ? `
        <div class="empty-state">${escapeHTML(t('inventory.noItems'))}</div>
      ` : `
        <div class="record-list">
          ${filteredItems.map((item) => {
            const isLow = Number(item.min_alert || 0) > 0 && Number(item.current_stock || 0) <= Number(item.min_alert || 0);
            const unitLabel = t(`inventory.units.${item.unit}`);
            const typeLabel = item.item_type === 'crop' ? t('inventory.typeCrop') : t('inventory.typeSupply');
            return `
              <article class="record-item">
                <div class="record-row" style="align-items:center;">
                  <div class="record-main">
                    <div class="record-title">${escapeHTML(item.name)}</div>
                    <div class="record-meta">
                      <span class="badge ${item.item_type === 'crop' ? 'badge-primary' : 'badge-info'}">${escapeHTML(typeLabel)}</span>
                      ${isLow ? `<span class="badge badge-warning">${icon('alert')} ${escapeHTML(t('inventory.lowStock'))}</span>` : ''}
                    </div>
                  </div>
                  <div class="stock-balance-box ${isLow ? 'low' : ''}">
                    <span class="stock-balance-num">${escapeHTML(formatNumber(item.current_stock, 2))}</span>
                    <span class="stock-balance-unit">${escapeHTML(unitLabel)}</span>
                  </div>
                </div>
                ${item.note ? `<p class="record-note">${escapeHTML(item.note)}</p>` : ''}
                <div class="stock-btn-row">
                  <button type="button" class="btn btn-income btn-sm" data-stock-in="${escapeHTML(item.id)}">
                    ${icon('arrowDown')} ${escapeHTML(t('inventory.stockIn'))}
                  </button>
                  <button type="button" class="btn btn-expense btn-sm" data-stock-out="${escapeHTML(item.id)}">
                    ${icon('arrowUp')} ${escapeHTML(t('inventory.stockOut'))}
                  </button>
                  <div class="row-gap">
                    <button type="button" class="action-icon-btn" data-item-logs="${escapeHTML(item.id)}" aria-label="${escapeHTML(t('inventory.viewLogs'))}" title="${escapeHTML(t('inventory.viewLogs'))}">
                      ${icon('history')}
                    </button>
                    <button type="button" class="action-icon-btn" data-edit-item="${escapeHTML(item.id)}" aria-label="${escapeHTML(t('common.edit'))}">
                      ${icon('edit')}
                    </button>
                    <button type="button" class="action-icon-btn danger" data-delete-item="${escapeHTML(item.id)}" aria-label="${escapeHTML(t('common.delete'))}">
                      ${icon('trash')}
                    </button>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `}

      <!-- Recent Stock Movement Logs -->
      <section class="card" style="display:flex;flex-direction:column;gap:10px;">
        <h3 class="section-title" style="font-size:0.95rem;">${icon('history')} ${escapeHTML(t('inventory.logsTitle'))}</h3>
        ${recentLogs.length === 0 ? `
          <div class="empty-state" style="padding:14px;">${escapeHTML(t('inventory.noLogs'))}</div>
        ` : `
          <div class="record-list">
            ${recentLogs.map((log) => {
              const item = itemMap.get(log.item_id);
              const plot = plotMap.get(log.plot_id);
              const isIn = log.direction === 'in';
              const unitLabel = item ? t(`inventory.units.${item.unit}`) : '';
              return `
                <div class="record-item" style="padding:10px 12px;">
                  <div class="record-row" style="align-items:center;">
                    <div class="record-main">
                      <div class="record-title" style="font-size:0.9rem;">${escapeHTML(item ? item.name : '-')}</div>
                      <div class="record-meta">
                        <span class="badge ${isIn ? 'badge-income' : 'badge-expense'}">
                          ${escapeHTML(isIn ? t('inventory.stockIn') : t('inventory.stockOut'))}
                        </span>
                        <span>${escapeHTML(formatDate(log.date))}</span>
                        ${plot ? `<span>• ${escapeHTML(plot.name)}</span>` : ''}
                      </div>
                      ${log.note ? `<div style="font-size:0.78rem;color:var(--text-muted);margin-top:3px;">${escapeHTML(log.note)}</div>` : ''}
                    </div>
                    <div class="record-amount ${isIn ? 'income' : 'expense'}" style="font-size:0.95rem;">
                      ${isIn ? '+' : '-'}${escapeHTML(formatNumber(log.quantity, 2))} ${escapeHTML(unitLabel)}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </section>
    `;
  };

  container.innerHTML = `
    <div class="section-header">
      <h2 class="section-title">${escapeHTML(t('inventory.title'))}</h2>
    </div>

    <div class="segmented">
      <button type="button" class="seg-btn ${invState.subTab === 'plots' ? 'active' : ''}" data-inv-tab="plots">
        ${icon('land')} ${escapeHTML(t('inventory.tabPlots'))}
      </button>
      <button type="button" class="seg-btn ${invState.subTab === 'warehouse' ? 'active' : ''}" data-inv-tab="warehouse">
        ${icon('warehouse')} ${escapeHTML(t('inventory.tabWarehouse'))}
      </button>
    </div>

    ${invState.subTab === 'plots' ? renderPlotsSection() : renderWarehouseSection()}
  `;

  // Sub-tab switch
  container.querySelectorAll('[data-inv-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      invState.subTab = btn.getAttribute('data-inv-tab');
      renderInventory(container, ctx);
    });
  });

  // Warehouse search & filter
  const searchInput = container.querySelector('#inv-search');
  searchInput?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart || e.target.value.length;
    invState.searchQuery = e.target.value;
    renderInventory(container, ctx);
    const nextInput = container.querySelector('#inv-search');
    if (nextInput) {
      nextInput.focus();
      try {
        nextInput.setSelectionRange(pos, pos);
      } catch {
        // ignore selection errors
      }
    }
  });

  container.querySelectorAll('[data-stock-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      invState.stockFilter = chip.getAttribute('data-stock-filter');
      renderInventory(container, ctx);
    });
  });

  // Plot actions
  container.querySelector('#inv-add-plot')?.addEventListener('click', () => openPlotModal({}));
  container.querySelectorAll('[data-edit-plot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const plot = data.plots.find((p) => p.id === btn.getAttribute('data-edit-plot'));
      if (plot) openPlotModal(plot);
    });
  });
  container.querySelectorAll('[data-delete-plot]').forEach((btn) => {
    btn.addEventListener('click', () => confirmDeletePlot(btn.getAttribute('data-delete-plot')));
  });

  // Inventory actions
  container.querySelector('#inv-add-item')?.addEventListener('click', () => openItemModal({}));
  container.querySelectorAll('[data-edit-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = data.inventory_items.find((it) => it.id === btn.getAttribute('data-edit-item'));
      if (item) openItemModal(item);
    });
  });
  container.querySelectorAll('[data-delete-item]').forEach((btn) => {
    btn.addEventListener('click', () => confirmDeleteItem(btn.getAttribute('data-delete-item')));
  });
  container.querySelectorAll('[data-stock-in]').forEach((btn) => {
    btn.addEventListener('click', () => openStockMoveModal(btn.getAttribute('data-stock-in'), 'in'));
  });
  container.querySelectorAll('[data-stock-out]').forEach((btn) => {
    btn.addEventListener('click', () => openStockMoveModal(btn.getAttribute('data-stock-out'), 'out'));
  });
  container.querySelectorAll('[data-item-logs]').forEach((btn) => {
    btn.addEventListener('click', () => openStockLogsModal(btn.getAttribute('data-item-logs')));
  });
}

export function buildPlotFormHTML(initial = {}) {
  return `
    <form id="plot-form" class="form-stack">
      <div class="form-group">
        <label class="form-label" for="plot-name">${escapeHTML(t('inventory.plotName'))}</label>
        <input
          id="plot-name"
          name="name"
          type="text"
          class="form-control"
          placeholder="${escapeHTML(t('inventory.plotNamePlaceholder'))}"
          value="${escapeHTML(initial.name || '')}"
          required
        />
      </div>

      <div class="filter-grid">
        <div class="form-group">
          <label class="form-label" for="plot-area">${escapeHTML(t('inventory.areaAcres'))}</label>
          <input
            id="plot-area"
            name="area_acres"
            type="number"
            inputmode="decimal"
            min="0.01"
            step="0.01"
            class="form-control"
            placeholder="1.0"
            value="${initial.area_acres !== undefined ? escapeHTML(initial.area_acres) : ''}"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label" for="plot-date">${escapeHTML(t('inventory.plantingDate'))}</label>
          <input
            id="plot-date"
            name="planting_date"
            type="date"
            class="form-control"
            value="${escapeHTML(initial.planting_date || todayISO())}"
          />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="plot-crop">${escapeHTML(t('inventory.currentCrop'))}</label>
        <input
          id="plot-crop"
          name="crop"
          type="text"
          class="form-control"
          placeholder="${escapeHTML(t('inventory.cropPlaceholder'))}"
          value="${escapeHTML(initial.crop || '')}"
        />
      </div>

      <div class="form-group">
        <label class="form-label" for="plot-note">${escapeHTML(t('inventory.soilNote'))} <span class="text-muted" style="font-weight:500;">${escapeHTML(t('common.optional'))}</span></label>
        <textarea id="plot-note" name="soil_note" class="form-control" placeholder="${escapeHTML(t('common.notePlaceholder'))}">${escapeHTML(initial.soil_note || '')}</textarea>
      </div>

      <div id="plot-form-error" class="form-error hidden"></div>

      <div class="form-actions">
        <button type="button" class="btn btn-secondary" data-modal-cancel>${escapeHTML(t('common.cancel'))}</button>
        <button type="submit" class="btn btn-primary">${escapeHTML(t('common.save'))}</button>
      </div>
    </form>
  `;
}

export function buildItemFormHTML(initial = {}) {
  const isEdit = Boolean(initial.id);
  const itemType = initial.item_type === 'supply' ? 'supply' : 'crop';
  const unit = LOCAL_UNITS.includes(initial.unit) ? initial.unit : 'baskets';

  return `
    <form id="item-form" class="form-stack">
      <div class="form-group">
        <label class="form-label" for="item-name">${escapeHTML(t('inventory.itemName'))}</label>
        <input
          id="item-name"
          name="name"
          type="text"
          class="form-control"
          placeholder="${escapeHTML(t('inventory.itemNamePlaceholder'))}"
          value="${escapeHTML(initial.name || '')}"
          required
        />
      </div>

      <div class="filter-grid">
        <div class="form-group">
          <label class="form-label" for="item-type">${escapeHTML(t('inventory.itemType'))}</label>
          <select id="item-type" name="item_type" class="form-control">
            <option value="crop" ${itemType === 'crop' ? 'selected' : ''}>${escapeHTML(t('inventory.typeCrop'))}</option>
            <option value="supply" ${itemType === 'supply' ? 'selected' : ''}>${escapeHTML(t('inventory.typeSupply'))}</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="item-unit">${escapeHTML(t('inventory.unit'))}</label>
          <select id="item-unit" name="unit" class="form-control">
            ${LOCAL_UNITS.map((u) => `
              <option value="${escapeHTML(u)}" ${unit === u ? 'selected' : ''}>
                ${escapeHTML(t(`inventory.units.${u}`))}
              </option>
            `).join('')}
          </select>
        </div>
      </div>

      <div class="filter-grid">
        ${!isEdit ? `
          <div class="form-group">
            <label class="form-label" for="item-opening">${escapeHTML(t('inventory.openingStock'))}</label>
            <input
              id="item-opening"
              name="opening_stock"
              type="number"
              inputmode="decimal"
              min="0"
              step="0.01"
              class="form-control"
              value="0"
            />
          </div>
        ` : ''}
        <div class="form-group">
          <label class="form-label" for="item-alert">${escapeHTML(t('inventory.minAlert'))}</label>
          <input
            id="item-alert"
            name="min_alert"
            type="number"
            inputmode="decimal"
            min="0"
            step="0.01"
            class="form-control"
            value="${initial.min_alert !== undefined ? escapeHTML(initial.min_alert) : '5'}"
          />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="item-note">${escapeHTML(t('common.note'))} <span class="text-muted" style="font-weight:500;">${escapeHTML(t('common.optional'))}</span></label>
        <textarea id="item-note" name="note" class="form-control" placeholder="${escapeHTML(t('common.notePlaceholder'))}">${escapeHTML(initial.note || '')}</textarea>
      </div>

      <div id="item-form-error" class="form-error hidden"></div>

      <div class="form-actions">
        <button type="button" class="btn btn-secondary" data-modal-cancel>${escapeHTML(t('common.cancel'))}</button>
        <button type="submit" class="btn btn-primary">${escapeHTML(t('common.save'))}</button>
      </div>
    </form>
  `;
}

export function buildStockMoveFormHTML(item, direction, data) {
  const unitLabel = t(`inventory.units.${item.unit}`);
  const isIn = direction === 'in';

  return `
    <form id="stock-move-form" class="form-stack">
      <div class="settings-card" style="flex-direction:row;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-weight:800;">${escapeHTML(item.name)}</div>
          <div style="font-size:0.8rem;color:var(--text-muted);">${escapeHTML(t('inventory.currentBalance'))}</div>
        </div>
        <div class="stock-balance-box">
          <span class="stock-balance-num">${escapeHTML(formatNumber(item.current_stock, 2))}</span>
          <span class="stock-balance-unit">${escapeHTML(unitLabel)}</span>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="move-qty">${escapeHTML(t('inventory.quantity'))} (${escapeHTML(unitLabel)})</label>
        <input
          id="move-qty"
          name="quantity"
          type="number"
          inputmode="decimal"
          min="0.01"
          step="0.01"
          class="form-control"
          placeholder="0"
          required
        />
      </div>

      <div class="filter-grid">
        <div class="form-group">
          <label class="form-label" for="move-date">${escapeHTML(t('common.date'))}</label>
          <input id="move-date" name="date" type="date" class="form-control" value="${escapeHTML(todayISO())}" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="move-plot">${escapeHTML(t('ledger.plot'))}</label>
          <select id="move-plot" name="plot_id" class="form-control">
            <option value="">${escapeHTML(t('common.noPlot'))}</option>
            ${data.plots.map((p) => `
              <option value="${escapeHTML(p.id)}">${escapeHTML(p.name)}</option>
            `).join('')}
          </select>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="move-note">${escapeHTML(t('common.note'))} <span class="text-muted" style="font-weight:500;">${escapeHTML(t('common.optional'))}</span></label>
        <textarea id="move-note" name="note" class="form-control" placeholder="${escapeHTML(t('common.notePlaceholder'))}"></textarea>
      </div>

      <div id="move-form-error" class="form-error hidden"></div>

      <div class="form-actions">
        <button type="button" class="btn btn-secondary" data-modal-cancel>${escapeHTML(t('common.cancel'))}</button>
        <button type="submit" class="btn ${isIn ? 'btn-income' : 'btn-expense'}">
          ${isIn ? icon('arrowDown') : icon('arrowUp')}
          ${escapeHTML(isIn ? t('inventory.stockIn') : t('inventory.stockOut'))}
        </button>
      </div>
    </form>
  `;
}
