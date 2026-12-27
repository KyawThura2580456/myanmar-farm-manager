// Dashboard module — season KPI summary, quick actions, onboarding guide, 7-day reminders & recent transactions.

import { icon } from '../icons.js';
import {
  t,
  formatMMK,
  formatNumber,
  formatDate,
  formatRelativeDay,
  daysFromToday,
  escapeHTML
} from '../i18n.js';

export function renderDashboard(container, ctx) {
  const {
    data,
    navigate,
    openTransactionModal,
    openSeasonsModal,
    openPlotModal,
    toggleTaskComplete
  } = ctx;

  // Determine active season; fallback to all transactions if no season exists.
  const activeSeason = data.seasons.find((s) => s.is_active) || data.seasons[0] || null;
  const seasonTx = activeSeason
    ? data.transactions.filter((tx) => tx.season_id === activeSeason.id)
    : data.transactions;

  const totalIncome = seasonTx
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const totalExpense = seasonTx
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const net = totalIncome - totalExpense;

  const netLabel = net > 0
    ? t('dashboard.netProfit')
    : net < 0
      ? t('dashboard.netLoss')
      : t('dashboard.netZero');

  const plotMap = new Map(data.plots.map((p) => [p.id, p]));

  // Overdue & next 7 days reminders
  const reminders = data.tasks
    .filter((task) => !task.completed && daysFromToday(task.due_date) <= 7)
    .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''));

  const totalAcres = data.plots.reduce((sum, p) => sum + Number(p.area_acres || 0), 0);
  const lowStockCount = data.inventory_items.filter(
    (item) => Number(item.min_alert || 0) > 0 && Number(item.current_stock || 0) <= Number(item.min_alert || 0)
  ).length;

  const recentTx = data.transactions.slice(0, 5);
  const overdueCount = reminders.filter((r) => daysFromToday(r.due_date) < 0).length;
  const todayCount = reminders.filter((r) => daysFromToday(r.due_date) === 0).length;

  const isBrandNew =
    data.seasons.length === 0 &&
    data.plots.length === 0 &&
    data.transactions.length === 0 &&
    data.tasks.length === 0 &&
    data.inventory_items.length === 0;

  container.innerHTML = `
    <!-- Hero Net Profit / Loss Card -->
    <section class="hero-net-card ${net < 0 ? 'is-loss' : ''}">
      <div class="hero-net-label">
        <span>${escapeHTML(netLabel)}</span>
        <button type="button" id="dash-season-pill" class="season-pill season-pill-btn">
          ${escapeHTML(activeSeason ? activeSeason.name : t('common.allSeasons'))}
        </button>
      </div>
      <div class="hero-net-amount">${escapeHTML(formatMMK(net, { showSign: net > 0 }))}</div>
      <div style="font-size:0.8rem;opacity:0.9;">${escapeHTML(t('dashboard.seasonSummary'))}</div>
    </section>

    <!-- Total Income / Expense Cards -->
    <section class="kpi-grid-2">
      <div class="kpi-card income">
        <div class="kpi-label">${icon('trendingUp')} ${escapeHTML(t('dashboard.totalIncome'))}</div>
        <div class="kpi-value income">${escapeHTML(formatMMK(totalIncome))}</div>
      </div>
      <div class="kpi-card expense">
        <div class="kpi-label">${icon('trendingDown')} ${escapeHTML(t('dashboard.totalExpense'))}</div>
        <div class="kpi-value expense">${escapeHTML(formatMMK(totalExpense))}</div>
      </div>
    </section>

    <!-- Quick Action Buttons -->
    <section class="kpi-grid-2">
      <button type="button" id="dash-quick-expense" class="btn btn-expense">
        ${icon('minus')} ${escapeHTML(t('dashboard.addExpense'))}
      </button>
      <button type="button" id="dash-quick-income" class="btn btn-income">
        ${icon('plus')} ${escapeHTML(t('dashboard.addIncome'))}
      </button>
    </section>

    ${isBrandNew ? `
      <!-- Clean First-Time Onboarding Card (No Sample Data) -->
      <section class="card welcome-card">
        <div class="section-header">
          <h2 class="section-title">${icon('sprout')} ${escapeHTML(t('dashboard.welcomeTitle'))}</h2>
        </div>
        <p class="section-subtitle" style="margin:0;">${escapeHTML(t('dashboard.welcomeDesc'))}</p>
        <div class="welcome-steps">
          <button type="button" id="welcome-add-season" class="btn btn-outline btn-sm btn-block" style="justify-content:flex-start;">
            ${icon('calendar')} ${escapeHTML(t('dashboard.stepAddSeason'))}
          </button>
          <button type="button" id="welcome-add-plot" class="btn btn-outline btn-sm btn-block" style="justify-content:flex-start;">
            ${icon('land')} ${escapeHTML(t('dashboard.stepAddPlot'))}
          </button>
          <button type="button" id="welcome-add-tx" class="btn btn-primary btn-sm btn-block" style="justify-content:flex-start;">
            ${icon('plus')} ${escapeHTML(t('dashboard.stepAddTx'))}
          </button>
        </div>
      </section>
    ` : ''}

    <!-- Farm Snapshot Stats (Interactive Shortcuts) -->
    <section class="kpi-grid-3">
      <button type="button" id="dash-stat-plots" class="mini-stat mini-stat-btn">
        <div class="mini-stat-value">${escapeHTML(formatNumber(data.plots.length, 0))}</div>
        <div class="mini-stat-label">${escapeHTML(t('dashboard.statsPlots'))}</div>
      </button>
      <button type="button" id="dash-stat-acres" class="mini-stat mini-stat-btn">
        <div class="mini-stat-value">${escapeHTML(formatNumber(totalAcres, 2))}</div>
        <div class="mini-stat-label">${escapeHTML(t('dashboard.statsAcres'))}</div>
      </button>
      <button type="button" id="dash-stat-lowstock" class="mini-stat mini-stat-btn">
        <div class="mini-stat-value ${lowStockCount > 0 ? 'warn' : ''}">${escapeHTML(formatNumber(lowStockCount, 0))}</div>
        <div class="mini-stat-label">${escapeHTML(t('dashboard.statsLowStock'))}</div>
      </button>
    </section>

    <!-- Alert Banners -->
    ${overdueCount > 0 ? `
      <div class="reminder-banner overdue">
        ${icon('alert')}
        <span>${escapeHTML(t('calendar.overdueBanner', { n: overdueCount }))}</span>
      </div>
    ` : ''}
    ${todayCount > 0 ? `
      <div class="reminder-banner today">
        ${icon('clock')}
        <span>${escapeHTML(t('calendar.todayBanner', { n: todayCount }))}</span>
      </div>
    ` : ''}

    <!-- Upcoming / Overdue 7-Day Reminders -->
    <section class="card" style="display:flex;flex-direction:column;gap:10px;">
      <div class="section-header">
        <h2 class="section-title">${escapeHTML(t('dashboard.remindersTitle'))}</h2>
        <button type="button" id="dash-go-calendar" class="link-btn">
          ${escapeHTML(t('dashboard.seeAllCalendar'))} ${icon('chevronRight')}
        </button>
      </div>
      ${reminders.length === 0 ? `
        <div class="empty-state" style="padding:18px 12px;">${escapeHTML(t('dashboard.noReminders'))}</div>
      ` : `
        <div class="record-list">
          ${reminders.map((task) => {
            const diff = daysFromToday(task.due_date);
            const statusClass = diff < 0 ? 'overdue' : diff === 0 ? 'today' : 'upcoming';
            const badgeClass = diff < 0 ? 'badge-expense' : diff === 0 ? 'badge-warning' : 'badge-primary';
            const plot = plotMap.get(task.plot_id);
            return `
              <div class="record-item ${statusClass}" style="padding:10px 12px;">
                <div class="record-row" style="align-items:center;">
                  <div class="record-main">
                    <div class="record-title" style="font-size:0.93rem;">${escapeHTML(task.title)}</div>
                    <div class="record-meta">
                      <span class="badge ${badgeClass}">${escapeHTML(formatRelativeDay(task.due_date))}</span>
                      <span class="badge badge-neutral">${escapeHTML(t(`calendar.stages.${task.stage}`))}</span>
                      ${plot ? `<span>${escapeHTML(plot.name)}</span>` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    class="action-icon-btn success"
                    data-complete-task="${escapeHTML(task.id)}"
                    title="${escapeHTML(t('calendar.markDone'))}"
                    aria-label="${escapeHTML(t('calendar.markDone'))}"
                  >
                    ${icon('check')}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </section>

    <!-- Recent Transactions -->
    <section class="card" style="display:flex;flex-direction:column;gap:10px;">
      <div class="section-header">
        <h2 class="section-title">${escapeHTML(t('dashboard.recentTransactions'))}</h2>
        <button type="button" id="dash-go-ledger" class="link-btn">
          ${escapeHTML(t('dashboard.seeAllLedger'))} ${icon('chevronRight')}
        </button>
      </div>
      ${recentTx.length === 0 ? `
        <div class="empty-state" style="padding:18px 12px;">${escapeHTML(t('ledger.noTransactions'))}</div>
      ` : `
        <div class="record-list">
          ${recentTx.map((tx) => {
            const isIncome = tx.type === 'income';
            const plot = plotMap.get(tx.plot_id);
            return `
              <div class="record-item" style="padding:10px 12px;" data-edit-tx="${escapeHTML(tx.id)}">
                <div class="record-row" style="align-items:center;">
                  <div class="record-main">
                    <div class="record-title" style="font-size:0.93rem;">
                      ${escapeHTML(t(`ledger.categories.${tx.category}`))}
                    </div>
                    <div class="record-meta">
                      <span>${escapeHTML(formatDate(tx.date))}</span>
                      ${plot ? `<span>• ${escapeHTML(plot.name)}</span>` : ''}
                    </div>
                  </div>
                  <div class="record-amount ${isIncome ? 'income' : 'expense'}">
                    ${isIncome ? '+' : '-'}${escapeHTML(formatMMK(tx.amount))}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </section>
  `;

  // Bind events
  container.querySelector('#dash-season-pill')?.addEventListener('click', () => openSeasonsModal());
  container.querySelector('#dash-quick-expense')?.addEventListener('click', () => {
    openTransactionModal({ type: 'expense', season_id: activeSeason?.id || '' });
  });
  container.querySelector('#dash-quick-income')?.addEventListener('click', () => {
    openTransactionModal({ type: 'income', season_id: activeSeason?.id || '' });
  });
  container.querySelector('#welcome-add-season')?.addEventListener('click', () => openSeasonsModal());
  container.querySelector('#welcome-add-plot')?.addEventListener('click', () => openPlotModal({}));
  container.querySelector('#welcome-add-tx')?.addEventListener('click', () => {
    openTransactionModal({ type: 'expense', season_id: activeSeason?.id || '' });
  });

  container.querySelector('#dash-stat-plots')?.addEventListener('click', () => navigate('inventory', 'plots'));
  container.querySelector('#dash-stat-acres')?.addEventListener('click', () => navigate('inventory', 'plots'));
  container.querySelector('#dash-stat-lowstock')?.addEventListener('click', () => navigate('inventory', 'warehouse'));

  container.querySelector('#dash-go-calendar')?.addEventListener('click', () => navigate('calendar'));
  container.querySelector('#dash-go-ledger')?.addEventListener('click', () => navigate('ledger'));

  container.querySelectorAll('[data-complete-task]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await toggleTaskComplete(btn.getAttribute('data-complete-task'));
    });
  });

  container.querySelectorAll('[data-edit-tx]').forEach((row) => {
    row.style.cursor = 'pointer';
    row.addEventListener('click', () => {
      const id = row.getAttribute('data-edit-tx');
      const tx = data.transactions.find((item) => item.id === id);
      if (tx) openTransactionModal(tx);
    });
  });
}
