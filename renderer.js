const LABELS = {
  lead: 'Лид', active: 'Активный', inactive: 'Неактивный',
  new: 'Новая', qualification: 'Квалификация', proposal: 'Предложение',
  negotiation: 'Переговоры', won: 'Выиграна', lost: 'Проиграна',
  planned: 'Запланировано', done: 'Выполнено', cancelled: 'Отменено',
  call: 'Звонок', email: 'Письмо', meeting: 'Встреча',
};
export const label = (key) => LABELS[key] ?? key;

const el = (tag, text, attrs = {}) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
};
const money = (n) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(n);
const dateLabel = (iso) => new Date(iso).toLocaleDateString('ru-RU');

export const renderTime = (iso) => el('time', dateLabel(iso), { datetime: iso });
export const renderBadge = (status) => el('span', label(status), { class: `badge badge--${status}` });

export function renderList(items, className = 'tags') {
  const ul = el('ul', undefined, { class: className });
  items.forEach((item) => ul.append(el('li', item)));
  return ul;
}

export function renderClientCard(client) {
  const card = el('article', undefined, { class: 'card' });
  const head = el('header', undefined, { class: 'card__head' });
  head.append(el('h3', client.name), renderBadge(client.status));
  const contacts = el('address');
  const mail = el('a', client.email, { href: `mailto:${client.email}` });
  contacts.append(mail, el('br'), el('a', client.phone, { href: `tel:${client.phone.replace(/[^+\d]/g, '')}` }));
  const since = el('p', 'В базе с ');
  since.append(renderTime(client.createdAt));
  card.append(head, el('p', `${client.position}, ${client.company} · ${client.city}`), contacts, since, renderList(client.tags));
  return card;
}

export function renderDealCard(deal, client) {
  const card = el('article', undefined, { class: 'card card--deal' });
  const dl = el('dl');
  const pair = (t, d) => { dl.append(el('dt', t)); const dd = el('dd'); dd.append(d); dl.append(dd); };
  pair('Клиент', client ? client.name : '—');
  pair('Сумма', money(deal.amount));
  pair('Закрытие', renderTime(`${deal.closeDate}T00:00:00Z`));
  pair('Менеджер', deal.manager.name);
  card.append(el('h4', deal.title), el('p', deal.description), dl, renderList(deal.products));
  return card;
}

export function renderPipeline(stages, deals, clients) {
  const wrap = el('div', undefined, { class: 'pipeline' });
  stages.forEach((stage) => {
    const col = el('section', undefined, { class: 'pipeline__col' });
    const stageDeals = deals.filter((d) => d.stage === stage);
    col.append(el('h3', `${label(stage)} (${stageDeals.length})`));
    stageDeals.forEach((d) => col.append(renderDealCard(d, clients.find((c) => c.id === d.clientId))));
    wrap.append(col);
  });
  return wrap;
}

export function renderDealsTable(deals, clients) {
  const table = el('table');
  table.append(el('caption', 'Все сделки'));
  const thead = el('thead');
  const hr = el('tr');
  ['Сделка', 'Клиент', 'Сумма', 'Стадия', 'Закрытие'].forEach((h) => hr.append(el('th', h, { scope: 'col' })));
  thead.append(hr);
  const tbody = el('tbody');
  deals.forEach((d) => {
    const tr = el('tr');
    const th = el('th', d.title, { scope: 'row' });
    const tdTime = el('td');
    tdTime.append(renderTime(`${d.closeDate}T00:00:00Z`));
    const tdStage = el('td');
    tdStage.append(renderBadge(d.stage));
    tr.append(th, el('td', clients.find((c) => c.id === d.clientId)?.name ?? '—'), el('td', money(d.amount)), tdStage, tdTime);
    tbody.append(tr);
  });
  table.append(thead, tbody);
  return table;
}

export function renderActivity(activity, deal) {
  const li = el('li', undefined, { class: 'activity' });
  const head = el('header');
  head.append(renderTime(activity.date), el('strong', ` ${label(activity.type)}: ${activity.subject}`), renderBadge(activity.status));
  li.append(head, el('p', `${activity.notes}. Сделка: ${deal ? deal.title : '—'}`), renderList(activity.participants));
  return li;
}

export function renderActivityList(activities, deals) {
  const ol = el('ol', undefined, { class: 'timeline' });
  [...activities].sort((a, b) => b.date.localeCompare(a.date))
    .forEach((a) => ol.append(renderActivity(a, deals.find((d) => d.id === a.dealId))));
  return ol;
}
