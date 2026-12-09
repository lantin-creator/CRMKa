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

  const view = el('fieldset', undefined, { class: 'field' });
  view.append(el('legend', 'Вид'));
  const viewGroup = el('div', undefined, { class: 'choice-group' });
  viewGroup.append(choice('radio', 'view', 'pipeline', 'Воронка', true), choice('radio', 'view', 'table', 'Таблица'));
  view.append(viewGroup);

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
      view: fd.get('view'),
    };
  };
  form.addEventListener('input', () => onChange(read()));
  reset.addEventListener('click', () => {
    form.reset();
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