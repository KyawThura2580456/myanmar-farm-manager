// Expense & Income Ledger module — Full CRUD, Search, Season/Plot filters, Per-Acre metrics, CSV export & P&L breakdown.

import { icon } from '../icons.js';
import {
  t,
  formatMMK,
  formatDate,
  todayISO,
  escapeHTML
} from '../i18n.js';

export const EXPENSE_CATEGORIES = [
  'seeds',
  'fertilizer',
  'pesticides',
  'labor',
  'equipment',
  'fuel_water',
  'transport',
  'other'
];
export const INCOME_CATEGORIES = ['crop_sales', 'subsidy_loan', 'other_income'];

const ledgerState = {
  seasonId: '__active__', // '__active__', 'all', or season UUID
  plotId: 'all',          // 'all' or plot UUID
  typeFilter: 'all',      // 'all', 'expense', 'income'
  searchQuery: ''
};

export function renderLedger(container, ctx) {
  const { data, openTransactionModal, confirmDeleteTransaction, openSeasonsModal, exportLedgerCSV } = ctx;

  const activeSeason = data.seasons.find((s) => s.is_active) || data.seasons[0] || null;

  // Resolve season filter value
  let selectedSeasonId = ledgerState.seasonId;
  if (selectedSeasonId === '__active__') {
    selectedSeasonId = activeSeason ? activeSeason.id : 'all';
  } else if (selectedSeasonId !== 'all' && !data.seasons.some((s) => s.id === selectedSeasonId)) {
    selectedSeasonId = activeSeason ? activeSeason.id : 'all';
  }

  const selectedPlotId =
    ledgerState.plotId !== 'all' && !data.plots.some((p) => p.id === ledgerState.plotId)
      ? 'all'
      : ledgerState.plotId;

  const plotMap = new Map(data.plots.map((p) => [p.id, p]));
  const seasonMap = new Map(data.seasons.map((s) => [s.id, s]));

  // Filter for P&L (by season and plot)
  const pnlTx = data.transactions.filter((tx) => {
    if (selectedSeasonId !== 'all' && tx.season_id !== selectedSeasonId) return false;
    if (selectedPlotId !== 'all' && tx.plot_id !== selectedPlotId) return false;
    return true;
  });

  const totalIncome = pnlTx
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const totalExpense = pnlTx
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const net = totalIncome - totalExpense;

  // Per-acre calculation
  const selectedPlotObj = selectedPlotId !== 'all' ? plotMap.get(selectedPlotId) : null;
  const areaAcres = selectedPlotObj
    ? Number(selectedPlotObj.area_acres || 0)
    : data.plots.reduce((sum, p) => sum + Number(p.area_acres || 0), 0);
  const hasPerAcre = areaAcres > 0 && pnlTx.length > 0;
  const costPerAcre = hasPerAcre ? totalExpense / areaAcres : 0;
  const netPerAcre = hasPerAcre ? net / areaAcres : 0;

  // Category totals for P&L breakdown
  const expenseByCat = {};
  const incomeByCat = {};
  for (const tx of pnlTx) {
    const amt = Number(tx.amount || 0);
    if (tx.type === 'expense') {
      expenseByCat[tx.category] = (expenseByCat[tx.category] || 0) + amt;
    } else {
      incomeByCat[tx.category] = (incomeByCat[tx.category] || 0) + amt;
    }
  }

  const expenseBreakdown = Object.entries(expenseByCat).sort((a, b) => b[1] - a[1]);
  const incomeBreakdown = Object.entries(incomeByCat).sort((a, b) => b[1] - a[1]);

  // Filter list by type chip & search query
  const q = ledgerState.searchQuery.trim().toLowerCase();
  const visibleTx = pnlTx.filter((tx) => {
    if (ledgerState.typeFilter !== 'all' && tx.type !== ledgerState.typeFilter) return false;
    if (!q) return true;
    const catLabel = t(`ledger.categories.${tx.category}`).toLowerCase();
    const plotName = (plotMap.get(tx.plot_id)?.name || '').toLowerCase();
    const noteText = (tx.note || '').toLowerCase();
    return catLabel.includes(q) || plotName.includes(q) || noteText.includes(q) || String(tx.amount).includes(q);
  });

  container.innerHTML = `
    <div class="section-header">
      <h2 class="section-title">${escapeHTML(t('ledger.title'))}</h2>
      <div class="row-gap">
        ${data.transactions.length > 0 ? `
          <button type="button" id="ledger-export-csv" class="btn btn-secondary btn-sm" title="${escapeHTML(t('ledger.exportCsv'))}">
            ${icon('csv')} ${escapeHTML(t('ledger.exportCsv'))}
          </button>
        ` : ''}
        <button type="button" id="ledger-manage-seasons" class="btn btn-outline btn-sm">
          ${icon('calendar')} ${escapeHTML(t('ledger.manageSeasons'))}
        </button>
      </div>
    </div>

    <!-- Quick Add Buttons -->
    <div class="kpi-grid-2">
      <button type="button" id="ledger-add-expense" class="btn btn-expense">
        ${icon('minus')} ${escapeHTML(t('dashboard.addExpense'))}
      </button>
      <button type="button" id="ledger-add-income" class="btn btn-income">
        ${icon('plus')} ${escapeHTML(t('dashboard.addIncome'))}
      </button>
    </div>

    <!-- Season & Plot Filters -->
    <section class="card" style="display:flex;flex-direction:column;gap:10px;">
      <div class="kpi-label">${icon('filter')} ${escapeHTML(t('ledger.filterTitle'))}</div>
      <div class="filter-grid">
        <div class="form-group" style="gap:4px;">
          <label class="form-label" for="filter-season" style="font-size:0.78rem;">${escapeHTML(t('ledger.season'))}</label>
          <select id="filter-season" class="form-control">
            <option value="all" ${selectedSeasonId === 'all' ? 'selected' : ''}>${escapeHTML(t('common.allSeasons'))}</option>
            ${data.seasons.map((s) => `
              <option value="${escapeHTML(s.id)}" ${selectedSeasonId === s.id ? 'selected' : ''}>
                ${escapeHTML(s.name)}${s.is_active ? ` ★` : ''}
              </option>
            `).join('')}
          </select>
        </div>
        <div class="form-group" style="gap:4px;">
          <label class="form-label" for="filter-plot" style="font-size:0.78rem;">${escapeHTML(t('ledger.plot'))}</label>
          <select id="filter-plot" class="form-control">
            <option value="all" ${selectedPlotId === 'all' ? 'selected' : ''}>${escapeHTML(t('common.allPlots'))}</option>
            ${data.plots.map((p) => `
              <option value="${escapeHTML(p.id)}" ${selectedPlotId === p.id ? 'selected' : ''}>
                ${escapeHTML(p.name)}
              </option>
            `).join('')}
          </select>
        </div>
      </div>

      <!-- Filtered P&L Totals -->
      <div class="divider"></div>
      <div class="kpi-grid-2">
        <div>
          <div style="font-size:0.76rem;color:var(--text-muted);font-weight:700;">${escapeHTML(t('dashboard.totalIncome'))}</div>
          <div class="text-income" style="font-weight:800;font-size:1.05rem;">${escapeHTML(formatMMK(totalIncome))}</div>
        </div>
        <div>
          <div style="font-size:0.76rem;color:var(--text-muted);font-weight:700;">${escapeHTML(t('dashboard.totalExpense'))}</div>
          <div class="text-expense" style="font-weight:800;font-size:1.05rem;">${escapeHTML(formatMMK(totalExpense))}</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;background:${net < 0 ? 'var(--expense-soft)' : 'var(--income-soft)'};">
        <span style="font-weight:800;font-size:0.9rem;color:${net < 0 ? '#7f1d1d' : '#14532d'};">
          ${escapeHTML(net > 0 ? t('dashboard.netProfit') : net < 0 ? t('dashboard.netLoss') : t('dashboard.netZero'))}
        </span>
        <span style="font-weight:800;font-size:1.1rem;color:${net < 0 ? 'var(--expense)' : 'var(--income)'};">
          ${escapeHTML(formatMMK(net, { showSign: net > 0 }))}
        </span>
      </div>

      ${hasPerAcre ? `
        <div class="per-acre-bar">
          <div>
            <span class="per-acre-label">${escapeHTML(t('ledger.perAcreCost'))}:</span>
            <strong class="text-expense">${escapeHTML(formatMMK(costPerAcre))}</strong>
          </div>
          <div>
            <span class="per-acre-label">${escapeHTML(t('ledger.perAcreNet'))}:</span>
            <strong class="${netPerAcre < 0 ? 'text-expense' : 'text-income'}">${escapeHTML(formatMMK(netPerAcre, { showSign: netPerAcre > 0 }))}</strong>
          </div>
        </div>
      ` : ''}
    </section>

    <!-- Category P&L Breakdown -->
    ${(expenseBreakdown.length > 0 || incomeBreakdown.length > 0) ? `
      <section class="card" style="display:flex;flex-direction:column;gap:12px;">
        <h3 class="section-title" style="font-size:0.95rem;">${escapeHTML(t('ledger.categoryBreakdown'))}</h3>
        ${incomeBreakdown.length > 0 ? `
          <div class="breakdown-list">
            ${incomeBreakdown.map(([cat, amt]) => {
              const pct = totalIncome > 0 ? Math.round((amt / totalIncome) * 100) : 0;
              return `
                <div class="breakdown-item">
                  <div class="breakdown-label-row">
                    <span>${escapeHTML(t(`ledger.categories.${cat}`))} (${pct}%)</span>
                    <span class="text-income">+${escapeHTML(formatMMK(amt))}</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill income" style="width:${pct}%"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
        ${expenseBreakdown.length > 0 ? `
          <div class="breakdown-list">
            ${expenseBreakdown.map(([cat, amt]) => {
              const pct = totalExpense > 0 ? Math.round((amt / totalExpense) * 100) : 0;
              return `
                <div class="breakdown-item">
                  <div class="breakdown-label-row">
                    <span>${escapeHTML(t(`ledger.categories.${cat}`))} (${pct}%)</span>
                    <span class="text-expense">-${escapeHTML(formatMMK(amt))}</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill expense" style="width:${pct}%"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      </section>
    ` : ''}

    <!-- Search & Type Filter Chips -->
    <div class="search-box">
      <span class="search-icon">${icon('search')}</span>
      <input
        id="ledger-search"
        type="search"
        class="form-control search-input"
        placeholder="${escapeHTML(t('ledger.searchPlaceholder'))}"
        value="${escapeHTML(ledgerState.searchQuery)}"
      />
    </div>

    <div class="chip-scroll">
      <button type="button" class="filter-chip ${ledgerState.typeFilter === 'all' ? 'active' : ''}" data-type-chip="all">
        ${escapeHTML(t('common.all'))} (${pnlTx.length})
      </button>
      <button type="button" class="filter-chip ${ledgerState.typeFilter === 'expense' ? 'active' : ''}" data-type-chip="expense">
        ${escapeHTML(t('ledger.expense'))}
      </button>
      <button type="button" class="filter-chip ${ledgerState.typeFilter === 'income' ? 'active' : ''}" data-type-chip="income">
        ${escapeHTML(t('ledger.income'))}
      </button>
    </div>

    <!-- Transactions List -->
    <div class="section-header">
      <h3 class="section-title" style="font-size:0.95rem;">${escapeHTML(t('ledger.transactionsList'))}</h3>
      <span class="badge badge-neutral">${visibleTx.length}</span>
    </div>

    ${visibleTx.length === 0 ? `
      <div class="empty-state">${escapeHTML(t('ledger.noTransactions'))}</div>
    ` : `
      <div class="record-list">
        ${visibleTx.map((tx) => {
          const isIncome = tx.type === 'income';
          const plot = plotMap.get(tx.plot_id);
          const season = seasonMap.get(tx.season_id);
          return `
            <article class="record-item">
              <div class="record-row">
                <div class="record-main">
                  <div class="record-title">${escapeHTML(t(`ledger.categories.${tx.category}`))}</div>
                  <div class="record-meta">
                    <span class="badge ${isIncome ? 'badge-income' : 'badge-expense'}">
                      ${escapeHTML(isIncome ? t('ledger.income') : t('ledger.expense'))}
                    </span>
                    <span>${escapeHTML(formatDate(tx.date))}</span>
                    ${plot ? `<span class="badge badge-primary">${escapeHTML(plot.name)}</span>` : ''}
                    ${season ? `<span>• ${escapeHTML(season.name)}</span>` : ''}
                  </div>
                </div>
                <div class="record-amount ${isIncome ? 'income' : 'expense'}">
                  ${isIncome ? '+' : '-'}${escapeHTML(formatMMK(tx.amount))}
                </div>
              </div>
              ${tx.note ? `<p class="record-note">${escapeHTML(tx.note)}</p>` : ''}
              <div class="record-actions">
                <button type="button" class="action-icon-btn" data-edit-tx="${escapeHTML(tx.id)}" aria-label="${escapeHTML(t('common.edit'))}">
                  ${icon('edit')}
                </button>
                <button type="button" class="action-icon-btn danger" data-delete-tx="${escapeHTML(tx.id)}" aria-label="${escapeHTML(t('common.delete'))}">
                  ${icon('trash')}
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `}
  `;

  // Event listeners
  container.querySelector('#ledger-export-csv')?.addEventListener('click', () => {
    exportLedgerCSV(visibleTx);
  });

  container.querySelector('#ledger-add-expense')?.addEventListener('click', () => {
    openTransactionModal({
      type: 'expense',
      season_id: selectedSeasonId !== 'all' ? selectedSeasonId : activeSeason?.id || '',
      plot_id: selectedPlotId !== 'all' ? selectedPlotId : ''
    });
  });

  container.querySelector('#ledger-add-income')?.addEventListener('click', () => {
    openTransactionModal({
      type: 'income',
      season_id: selectedSeasonId !== 'all' ? selectedSeasonId : activeSeason?.id || '',
      plot_id: selectedPlotId !== 'all' ? selectedPlotId : ''
    });
  });

  container.querySelector('#ledger-manage-seasons')?.addEventListener('click', () => {
    openSeasonsModal();
  });

  container.querySelector('#filter-season')?.addEventListener('change', (e) => {
    ledgerState.seasonId = e.target.value;
    renderLedger(container, ctx);
  });

  container.querySelector('#filter-plot')?.addEventListener('change', (e) => {
    ledgerState.plotId = e.target.value;
    renderLedger(container, ctx);
  });

  const searchInput = container.querySelector('#ledger-search');
  searchInput?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart || e.target.value.length;
    ledgerState.searchQuery = e.target.value;
    renderLedger(container, ctx);
    const nextInput = container.querySelector('#ledger-search');
    if (nextInput) {
      nextInput.focus();
      try {
        nextInput.setSelectionRange(pos, pos);
      } catch {
        // ignore selection errors on search inputs
      }
    }
  });

  container.querySelectorAll('[data-type-chip]').forEach((chip) => {
    chip.addEventListener('click', () => {
      ledgerState.typeFilter = chip.getAttribute('data-type-chip');
      renderLedger(container, ctx);
    });
  });

  container.querySelectorAll('[data-edit-tx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tx = data.transactions.find((item) => item.id === btn.getAttribute('data-edit-tx'));
      if (tx) openTransactionModal(tx);
    });
  });

  container.querySelectorAll('[data-delete-tx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      confirmDeleteTransaction(btn.getAttribute('data-delete-tx'));
    });
  });
}

// Reusable modal form builder for Add / Edit Transaction
export function buildTransactionFormHTML(initial = {}, data) {
  const type = initial.type === 'income' ? 'income' : 'expense';
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const selectedCategory = categories.includes(initial.category) ? initial.category : categories[0];
  const activeSeason = data.seasons.find((s) => s.is_active) || data.seasons[0] || null;
  const selectedSeasonId = initial.season_id !== undefined ? initial.season_id : (activeSeason?.id || '');

  return `
    <form id="tx-form" class="form-stack">
      <div class="segmented">
        <button type="button" class="seg-btn ${type === 'expense' ? 'active-expense' : ''}" data-tx-type="expense">
          ${icon('minus')} ${escapeHTML(t('ledger.expense'))}
        </button>
        <button type="button" class="seg-btn ${type === 'income' ? 'active-income' : ''}" data-tx-type="income">
          ${icon('plus')} ${escapeHTML(t('ledger.income'))}
        </button>
      </div>
      <input type="hidden" name="type" id="tx-type-input" value="${escapeHTML(type)}" />

      <div class="form-group">
        <label class="form-label" for="tx-category">${escapeHTML(t('ledger.category'))}</label>
        <select id="tx-category" name="category" class="form-control" required>
          ${categories.map((cat) => `
            <option value="${escapeHTML(cat)}" ${selectedCategory === cat ? 'selected' : ''}>
              ${escapeHTML(t(`ledger.categories.${cat}`))}
            </option>
          `).join('')}
        </select>
      </div>

      <div class="form-group">
        <label class="form-label" for="tx-amount">${escapeHTML(t('ledger.amount'))}</label>
        <input
          id="tx-amount"
          name="amount"
          type="number"
          inputmode="decimal"
          min="1"
          step="1"
          class="form-control"
          placeholder="0"
          value="${initial.amount ? escapeHTML(initial.amount) : ''}"
          required
        />
      </div>

      <div class="form-group">
        <label class="form-label" for="tx-date">${escapeHTML(t('common.date'))}</label>
        <input
          id="tx-date"
          name="date"
          type="date"
          class="form-control"
          value="${escapeHTML(initial.date || todayISO())}"
          required
        />
      </div>

      <div class="filter-grid">
        <div class="form-group">
          <label class="form-label" for="tx-season">${escapeHTML(t('ledger.season'))}</label>
          <select id="tx-season" name="season_id" class="form-control">
            <option value="">${escapeHTML(t('common.none'))}</option>
            ${data.seasons.map((s) => `
              <option value="${escapeHTML(s.id)}" ${selectedSeasonId === s.id ? 'selected' : ''}>
                ${escapeHTML(s.name)}
              </option>
            `).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="tx-plot">${escapeHTML(t('ledger.plot'))}</label>
          <select id="tx-plot" name="plot_id" class="form-control">
            <option value="">${escapeHTML(t('common.noPlot'))}</option>
            ${data.plots.map((p) => `
              <option value="${escapeHTML(p.id)}" ${initial.plot_id === p.id ? 'selected' : ''}>
                ${escapeHTML(p.name)}
              </option>
            `).join('')}
          </select>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="tx-note">${escapeHTML(t('common.note'))} <span class="text-muted" style="font-weight:500;">${escapeHTML(t('common.optional'))}</span></label>
        <textarea id="tx-note" name="note" class="form-control" placeholder="${escapeHTML(t('common.notePlaceholder'))}">${escapeHTML(initial.note || '')}</textarea>
      </div>

      <div id="tx-form-error" class="form-error hidden"></div>

      <div class="form-actions">
        <button type="button" class="btn btn-secondary" data-modal-cancel>${escapeHTML(t('common.cancel'))}</button>
        <button type="submit" class="btn btn-primary">${escapeHTML(t('common.save'))}</button>
      </div>
    </form>
  `;
}
