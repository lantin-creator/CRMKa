const LABELS = {
  lead: 'Лид', active: 'Активный', inactive: 'Неактивный',
  new: 'Новая', qualification: 'Квалификация', proposal: 'Предложение',
  negotiation: 'Переговоры', won: 'Выиграна', lost: 'Проиграна',
  planned: 'Запланировано', done: 'Выполнено', cancelled: 'Отменено',
  call: 'Звонок', email: 'Письмо', meeting: 'Встреча',
};
export const label = (key) => LABELS[key] ?? key;

export const PRIORITIES = {
  high: { text: 'Высокий', icon: '▲' },
  medium: { text: 'Средний', icon: '●' },
  low: { text: 'Низкий', icon: '▼' },
};
export const PRIORITY_ORDER = ['high', 'medium', 'low'];
export const dealPriority = (deal) => (deal.amount >= 500000 ? 'high' : deal.amount >= 200000 ? 'medium' : 'low');

export const el = (tag, text, attrs = {}) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
};
export const money = (n) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(n);
const dateLabel = (iso) => new Date(iso).toLocaleDateString('ru-RU');

export const renderTime = (iso) => el('time', dateLabel(iso), { datetime: iso });
export const renderBadge = (status) => el('span', label(status), { class: `badge badge--${status}` });

export function renderPriority(priority) {
  const info = PRIORITIES[priority];
  const span = el('span', undefined, { class: `priority priority--${priority}` });
  span.append(el('span', 'Приоритет: ', { class: 'visually-hidden' }), el('span', info.icon, { 'aria-hidden': 'true' }), ` ${info.text}`);
  return span;
}

export function renderList(items, className = 'tags') {
  const ul = el('ul', undefined, { class: className });
  items.forEach((item) => ul.append(el('li', item)));
  return ul;
}

const renderHead = (id, titleNode, badge) => {
  const head = el('header', undefined, { class: 'card__head' });
  const title = el('div', undefined, { class: 'card__title' });
  title.append(el('span', `#${id}`, { class: 'card__id' }), titleNode);
  head.append(title, badge);
  return head;
};

export function renderClientCard(client) {
  const card = el('article', undefined, { class: 'card' });
  const head = renderHead(client.id, el('h3', client.name), renderBadge(client.status));
  const body = el('div', undefined, { class: 'card__body' });
  const contacts = el('address');
  contacts.append(
    el('a', client.email, { href: `mailto:${client.email}` }), el('br'),
    el('a', client.phone, { href: `tel:${client.phone.replace(/[^+\d]/g, '')}` }),
  );
  body.append(el('p', `${client.position}, ${client.company} · ${client.city}`), contacts);
  const meta = el('footer', undefined, { class: 'card__meta' });
  const since = el('span');
  since.append('В базе с ', renderTime(client.createdAt));
  meta.append(since, renderList(client.tags));
  card.append(head, body, meta);
  return card;
}

export function renderDealCard(deal, client) {
  const priority = dealPriority(deal);
  const card = el('article', undefined, { class: 'card card--deal', 'data-deal-id': deal.id, 'data-priority': priority });
  const h4 = el('h4');
  h4.append(el('button', deal.title, { type: 'button', class: 'card__open', 'aria-haspopup': 'dialog' }));
  const head = renderHead(deal.id, h4, renderBadge(deal.stage));

  const body = el('div', undefined, { class: 'card__body' });
  const dl = el('dl');
  const pair = (t, d) => { dl.append(el('dt', t)); const dd = el('dd'); dd.append(d); dl.append(dd); };
  pair('Клиент', client ? client.name : '—');
  pair('Сумма', money(deal.amount));
  body.append(el('p', deal.description), dl);

  const meta = el('footer', undefined, { class: 'card__meta' });
  const due = el('span');
  due.append('Закрытие: ', renderTime(`${deal.closeDate}T00:00:00Z`));
  meta.append(renderPriority(priority), due, el('span', deal.manager.name), renderList(deal.products));

  card.append(head, body, meta);
  return card;
}

export function renderPipeline(stages, deals, clients) {
  const wrap = el('div', undefined, { class: 'pipeline' });
  stages.forEach((stage) => {
    const col = el('section', undefined, { class: 'pipeline__col' });
    const stageDeals = deals.filter((d) => d.stage === stage);
    col.append(el('h3', `${label(stage)} (${stageDeals.length})`));
    if (!stageDeals.length) col.append(el('p', 'Нет сделок', { class: 'empty' }));
    stageDeals.forEach((d) => col.append(renderDealCard(d, clients.find((c) => c.id === d.clientId))));
    wrap.append(col);
  });
  return wrap;
}

const COLUMNS = [
  { key: 'title', text: 'Сделка' },
  { key: 'client', text: 'Клиент' },
  { key: 'amount', text: 'Сумма', num: true },
  { key: 'priority', text: 'Приоритет' },
  { key: 'stage', text: 'Стадия' },
  { key: 'closeDate', text: 'Закрытие' },
];

export function renderDealsTable(deals, clients, sort = { key: null, dir: 'asc' }) {
  const table = el('table', undefined, { class: 'data-table' });
  table.append(el('caption', `Все сделки (${deals.length})`));

  const thead = el('thead');
  const hr = el('tr');
  COLUMNS.forEach(({ key, text, num }) => {
    const sorted = sort.key === key;
    const th = el('th', undefined, {
      scope: 'col',
      'aria-sort': sorted ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none',
      ...(num ? { class: 'num' } : {}),
    });
    const btn = el('button', undefined, { type: 'button', class: `sort-btn${sorted ? ' is-sorted' : ''}`, 'data-sort': key });
    btn.append(text, el('span', sorted ? (sort.dir === 'asc' ? '▲' : '▼') : '↕', { class: 'sort-arrow', 'aria-hidden': 'true' }));
    th.append(btn);
    hr.append(th);
  });
  thead.append(hr);

  const tbody = el('tbody');
  deals.forEach((d) => {
    const tr = el('tr', undefined, { 'data-deal-id': d.id });
    const th = el('th', undefined, {
      scope: 'row',
      'data-label': 'Сделка'
    });
    th.append(el('button', d.title, { type: 'button', class: 'row-open', 'aria-haspopup': 'dialog' }));
    const cell = (labelText, content, cls) => {
      const td = el('td', undefined, { 'data-label': labelText, ...(cls ? { class: cls } : {}) });
      td.append(content);
      return td;
    };
    tr.append(
      th,
      cell('Клиент', clients.find((c) => c.id === d.clientId)?.name ?? '—'),
      cell('Сумма', money(d.amount), 'num'),
      cell('Приоритет', renderPriority(dealPriority(d))),
      cell('Стадия', renderBadge(d.stage)),
      cell('Закрытие', renderTime(`${d.closeDate}T00:00:00Z`)),
    );
    tbody.append(tr);
  });
  if (!deals.length) {
    const tr = el('tr', undefined, { class: 'empty-row' });
    tr.append(el('td', 'Сделки не найдены', { colspan: COLUMNS.length }));
    tbody.append(tr);
  }
  table.append(thead, tbody);
  return table;
}

export function renderActivity(activity, deal) {
  const li = el('li', undefined, { class: 'activity' });
  const head = el('header');
  head.append(
    el('span', `#${activity.id}`, { class: 'card__id' }), ' ',
    renderTime(activity.date), el('strong', ` ${label(activity.type)}: ${activity.subject}`), renderBadge(activity.status),
  );
  li.append(head, el('p', `${activity.notes}. Сделка: ${deal ? deal.title : '—'}`), renderList(activity.participants));
  return li;
}

export function renderActivityList(activities, deals) {
  const ol = el('ol', undefined, { class: 'timeline' });
  [...activities].sort((a, b) => b.date.localeCompare(a.date))
    .forEach((a) => ol.append(renderActivity(a, deals.find((d) => d.id === a.dealId))));
  return ol;
}