// Crop Calendar & Reminders module — grouped by Overdue, Today, Upcoming, Completed.

import { icon } from '../icons.js';
import {
  t,
  formatDate,
  formatRelativeDay,
  daysFromToday,
  todayISO,
  escapeHTML
} from '../i18n.js';

export const FARMING_STAGES = [
  'land_prep',
  'sowing',
  'irrigation',
  'weeding',
  'fertilizing',
  'spraying',
  'harvesting'
];

const calendarState = {
  plotFilter: 'all',
  stageFilter: 'all'
};

export function renderCalendar(container, ctx) {
  const { data, openTaskModal, toggleTaskComplete, confirmDeleteTask } = ctx;

  const plotMap = new Map(data.plots.map((p) => [p.id, p]));

  const filtered = data.tasks.filter((task) => {
    if (calendarState.plotFilter !== 'all' && task.plot_id !== calendarState.plotFilter) return false;
    if (calendarState.stageFilter !== 'all' && task.stage !== calendarState.stageFilter) return false;
    return true;
  });

  const overdue = [];
  const today = [];
  const upcoming = [];
  const completed = [];

  for (const task of filtered) {
    if (task.completed) {
      completed.push(task);
    } else {
      const diff = daysFromToday(task.due_date);
      if (diff < 0) overdue.push(task);
      else if (diff === 0) today.push(task);
      else upcoming.push(task);
    }
  }

  overdue.sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''));
  upcoming.sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''));
  completed.sort((a, b) => (b.due_date || '').localeCompare(a.due_date || ''));

  const renderGroup = (title, items, groupKey, badgeClass) => {
    if (items.length === 0) return '';
    return `
      <section style="display:flex;flex-direction:column;gap:8px;">
        <div class="section-header">
          <h3 class="section-title" style="font-size:0.95rem;">${escapeHTML(title)}</h3>
          <span class="badge ${badgeClass}">${items.length}</span>
        </div>
        <div class="record-list">
          ${items.map((task) => {
            const plot = plotMap.get(task.plot_id);
            const isDone = Boolean(task.completed);
            return `
              <article class="record-item ${groupKey}">
                <div class="record-row">
                  <div class="record-main">
                    <div class="record-title ${isDone ? 'strike' : ''}">${escapeHTML(task.title)}</div>
                    <div class="record-meta">
                      <span class="badge ${badgeClass}">
                        ${escapeHTML(isDone ? formatDate(task.due_date) : formatRelativeDay(task.due_date))}
                      </span>
                      <span class="badge badge-neutral">${escapeHTML(t(`calendar.stages.${task.stage}`))}</span>
                      ${plot ? `<span class="badge badge-primary">${escapeHTML(plot.name)}</span>` : ''}
                    </div>
                  </div>
                </div>
                ${!isDone ? `<div style="font-size:0.78rem;color:var(--text-soft);">${icon('calendar')} ${escapeHTML(formatDate(task.due_date))}</div>` : ''}
                ${task.note ? `<p class="record-note">${escapeHTML(task.note)}</p>` : ''}
                <div class="record-actions between">
                  <button
                    type="button"
                    class="btn btn-sm ${isDone ? 'btn-secondary' : 'btn-primary'}"
                    data-toggle-task="${escapeHTML(task.id)}"
                  >
                    ${isDone ? icon('undo') : icon('check')}
                    ${escapeHTML(isDone ? t('calendar.reopen') : t('calendar.markDone'))}
                  </button>
                  <div class="row-gap">
                    <button type="button" class="action-icon-btn" data-edit-task="${escapeHTML(task.id)}" aria-label="${escapeHTML(t('common.edit'))}">
                      ${icon('edit')}
                    </button>
                    <button type="button" class="action-icon-btn danger" data-delete-task="${escapeHTML(task.id)}" aria-label="${escapeHTML(t('common.delete'))}">
                      ${icon('trash')}
                    </button>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  };

  container.innerHTML = `
    <div class="section-header">
      <h2 class="section-title">${escapeHTML(t('calendar.title'))}</h2>
      <button type="button" id="cal-add-task" class="btn btn-primary btn-sm">
        ${icon('plus')} ${escapeHTML(t('calendar.addTask'))}
      </button>
    </div>

    <!-- Reminder Banners -->
    ${overdue.length > 0 ? `
      <div class="reminder-banner overdue">
        ${icon('alert')}
        <span>${escapeHTML(t('calendar.overdueBanner', { n: overdue.length }))}</span>
      </div>
    ` : ''}
    ${today.length > 0 ? `
      <div class="reminder-banner today">
        ${icon('clock')}
        <span>${escapeHTML(t('calendar.todayBanner', { n: today.length }))}</span>
      </div>
    ` : ''}

    <!-- Filters -->
    <div class="filter-grid">
      <div class="form-group" style="gap:4px;">
        <label class="form-label" for="cal-filter-plot" style="font-size:0.78rem;">${escapeHTML(t('ledger.plot'))}</label>
        <select id="cal-filter-plot" class="form-control">
          <option value="all" ${calendarState.plotFilter === 'all' ? 'selected' : ''}>${escapeHTML(t('common.allPlots'))}</option>
          ${data.plots.map((p) => `
            <option value="${escapeHTML(p.id)}" ${calendarState.plotFilter === p.id ? 'selected' : ''}>
              ${escapeHTML(p.name)}
            </option>
          `).join('')}
        </select>
      </div>
      <div class="form-group" style="gap:4px;">
        <label class="form-label" for="cal-filter-stage" style="font-size:0.78rem;">${escapeHTML(t('calendar.stage'))}</label>
        <select id="cal-filter-stage" class="form-control">
          <option value="all" ${calendarState.stageFilter === 'all' ? 'selected' : ''}>${escapeHTML(t('common.all'))}</option>
          ${FARMING_STAGES.map((st) => `
            <option value="${escapeHTML(st)}" ${calendarState.stageFilter === st ? 'selected' : ''}>
              ${escapeHTML(t(`calendar.stages.${st}`))}
            </option>
          `).join('')}
        </select>
      </div>
    </div>

    ${filtered.length === 0 ? `
      <div class="empty-state">${escapeHTML(t('calendar.emptyAll'))}</div>
    ` : `
      ${renderGroup(t('calendar.groupOverdue'), overdue, 'overdue', 'badge-expense')}
      ${renderGroup(t('calendar.groupToday'), today, 'today', 'badge-warning')}
      ${renderGroup(t('calendar.groupUpcoming'), upcoming, 'upcoming', 'badge-primary')}
      ${renderGroup(t('calendar.groupCompleted'), completed, 'completed', 'badge-neutral')}
    `}
  `;

  container.querySelector('#cal-add-task')?.addEventListener('click', () => {
    openTaskModal({ plot_id: calendarState.plotFilter !== 'all' ? calendarState.plotFilter : '' });
  });

  container.querySelector('#cal-filter-plot')?.addEventListener('change', (e) => {
    calendarState.plotFilter = e.target.value;
    renderCalendar(container, ctx);
  });

  container.querySelector('#cal-filter-stage')?.addEventListener('change', (e) => {
    calendarState.stageFilter = e.target.value;
    renderCalendar(container, ctx);
  });

  container.querySelectorAll('[data-toggle-task]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await toggleTaskComplete(btn.getAttribute('data-toggle-task'));
    });
  });

  container.querySelectorAll('[data-edit-task]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const task = data.tasks.find((item) => item.id === btn.getAttribute('data-edit-task'));
      if (task) openTaskModal(task);
    });
  });

  container.querySelectorAll('[data-delete-task]').forEach((btn) => {
    btn.addEventListener('click', () => {
      confirmDeleteTask(btn.getAttribute('data-delete-task'));
    });
  });
}

export function buildTaskFormHTML(initial = {}, data) {
  const stage = FARMING_STAGES.includes(initial.stage) ? initial.stage : 'land_prep';

  return `
    <form id="task-form" class="form-stack">
      <div class="form-group">
        <label class="form-label" for="task-title">${escapeHTML(t('calendar.taskTitle'))}</label>
        <input
          id="task-title"
          name="title"
          type="text"
          class="form-control"
          placeholder="${escapeHTML(t('calendar.taskTitlePlaceholder'))}"
          value="${escapeHTML(initial.title || '')}"
          required
        />
      </div>

      <div class="filter-grid">
        <div class="form-group">
          <label class="form-label" for="task-stage">${escapeHTML(t('calendar.stage'))}</label>
          <select id="task-stage" name="stage" class="form-control" required>
            ${FARMING_STAGES.map((st) => `
              <option value="${escapeHTML(st)}" ${stage === st ? 'selected' : ''}>
                ${escapeHTML(t(`calendar.stages.${st}`))}
              </option>
            `).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="task-plot">${escapeHTML(t('ledger.plot'))}</label>
          <select id="task-plot" name="plot_id" class="form-control">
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
        <label class="form-label" for="task-date">${escapeHTML(t('calendar.dueDate'))}</label>
        <input
          id="task-date"
          name="due_date"
          type="date"
          class="form-control"
          value="${escapeHTML(initial.due_date || todayISO())}"
          required
        />
        <div class="chip-scroll" style="margin-top:4px;">
          <button type="button" class="filter-chip" data-quick-date="0">${escapeHTML(t('common.today'))}</button>
          <button type="button" class="filter-chip" data-quick-date="1">${escapeHTML(t('common.tomorrow'))}</button>
          <button type="button" class="filter-chip" data-quick-date="3">${escapeHTML(t('calendar.quickIn3Days'))}</button>
          <button type="button" class="filter-chip" data-quick-date="7">${escapeHTML(t('calendar.quickIn7Days'))}</button>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="task-note">${escapeHTML(t('common.note'))} <span class="text-muted" style="font-weight:500;">${escapeHTML(t('common.optional'))}</span></label>
        <textarea id="task-note" name="note" class="form-control" placeholder="${escapeHTML(t('common.notePlaceholder'))}">${escapeHTML(initial.note || '')}</textarea>
      </div>

      <div id="task-form-error" class="form-error hidden"></div>

      <div class="form-actions">
        <button type="button" class="btn btn-secondary" data-modal-cancel>${escapeHTML(t('common.cancel'))}</button>
        <button type="submit" class="btn btn-primary">${escapeHTML(t('common.save'))}</button>
      </div>
    </form>
  `;
}
