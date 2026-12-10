import { el, label, PRIORITIES, PRIORITY_ORDER } from './renderer.js';

function choice(type, name, value, text, checked = false) {
  const id = `f-${name}-${value}`;
  const wrap = el('span', undefined, { class: 'choice' });
  wrap.append(
    el('input', undefined, { id, type, name, value, class: 'choice__input visually-hidden', ...(checked ? { checked: '' } : {}) }),
    el('label', text, { for: id, class: 'choice__label' }),
  );
  return wrap;
}

export function renderFilters(stages, onChange) {
  const form = el('form', undefined, { class: 'filters', 'aria-label': 'Фильтры сделок', novalidate: '' });
  form.addEventListener('submit', (e) => e.preventDefault());

  const search = el('div', undefined, { class: 'field' });
  const searchInput = el('input', undefined, { id: 'f-q', name: 'q', type: 'search', placeholder: 'Сделка, клиент, описание', autocomplete: 'off' });
  search.append(el('label', 'Поиск', { for: 'f-q' }), searchInput);

  const stage = el('div', undefined, { class: 'field' });
  const select = el('select', undefined, { id: 'f-stage', name: 'stage' });
  select.append(el('option', 'Все стадии', { value: 'all' }));
  stages.forEach((s) => select.append(el('option', label(s), { value: s })));
  const selectWrap = el('div', undefined, { class: 'select' });
  selectWrap.append(select);
  stage.append(el('label', 'Стадия', { for: 'f-stage' }), selectWrap);

  const prio = el('fieldset', undefined, { class: 'field' });
  prio.append(el('legend', 'Приоритет'));
  const prioGroup = el('div', undefined, { class: 'choice-group' });
  PRIORITY_ORDER.forEach((p) => prioGroup.append(choice('checkbox', 'priority', p, PRIORITIES[p].text)));
  prio.append(prioGroup);

  const view = el('div', undefined, { class: 'field' });
  view.append(el('span', 'Вид', { class: 'field__label', id: 'view-tabs-label' }));
  const viewGroup = el('div', undefined, { class: 'view-tabs', role: 'tablist', 'aria-labelledby': 'view-tabs-label' });
  const pipelineTab = el('button', 'Воронка', { type: 'button', id: 'view-tab-pipeline', class: 'view-tab', role: 'tab', 'aria-selected': 'true', 'aria-controls': 'pipeline', tabindex: '0', 'data-view': 'pipeline' });
  const tableTab = el('button', 'Таблица', { type: 'button', id: 'view-tab-table', class: 'view-tab', role: 'tab', 'aria-selected': 'false', 'aria-controls': 'deals', tabindex: '-1', 'data-view': 'table' });
  viewGroup.append(pipelineTab, tableTab);
  view.append(viewGroup);

  function selectView(value, notify = true) {
    const tabs = [...viewGroup.querySelectorAll('[role="tab"]')];
    tabs.forEach((tab) => {
      const selected = tab.dataset.view === value;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    if (notify) onChange(read());
  }
  viewGroup.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) selectView(tab.dataset.view);
  });
  viewGroup.addEventListener('keydown', (event) => {
    const tabs = [...viewGroup.querySelectorAll('[role="tab"]')];
    const current = tabs.indexOf(document.activeElement);
    if (current < 0) return;
    let next = current;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (current + 1) % tabs.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    tabs[next].focus();
    selectView(tabs[next].dataset.view);
  });

  const actions = el('div', undefined, { class: 'filters__actions' });
  const reset = el('button', 'Сбросить', { type: 'button', class: 'btn', disabled: '' });
  const count = el('p', '', { class: 'filters__count', 'aria-live': 'polite' });
  actions.append(reset, count);

  form.append(search, stage, prio, view, actions);

  const read = () => {
    const fd = new FormData(form);
    return {
      query: String(fd.get('q')).trim().toLowerCase(),
      stage: fd.get('stage'),
      priorities: new Set(fd.getAll('priority')),
      view: viewGroup.querySelector('[role="tab"][aria-selected="true"]')?.dataset.view ?? 'pipeline',
    };
  };
  form.addEventListener('input', () => onChange(read()));
  reset.addEventListener('click', () => {
    form.reset();
    selectView('pipeline', false);
    onChange(read());
    searchInput.focus();
  });

  return {
    form,
    read,
    update(shown, total, dirty) {
      count.textContent = `Найдено сделок: ${shown} из ${total}`;
      reset.disabled = !dirty;
    },
  };
}