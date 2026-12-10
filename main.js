import { clients, deals, activities, DEAL_STAGES } from './data.js';
import './navigation.js';
import './theme.js';
import { renderClientCard, renderPipeline, renderDealsTable, renderActivityList, dealPriority, PRIORITY_ORDER } from './renderer.js';
import { renderFilters } from './filters.js';
import { openDealModal } from './modal.js';
import { openClientForm, showToast, initDay5UI } from './day5.js';

const byId = (id) => document.getElementById(id);
const mount = (id, node) => byId(id).replaceChildren(node);
const clientOf = (deal) => clients.find((c) => c.id === deal.clientId);

let filters = { query: '', stage: 'all', priorities: new Set(), view: 'pipeline' };
let sort = { key: null, dir: 'asc' };
let clientsPage = 1;
const CLIENTS_PER_PAGE = 6;

const SORTERS = {
  title: (a, b) => a.title.localeCompare(b.title, 'ru'),
  client: (a, b) => (clientOf(a)?.name ?? '').localeCompare(clientOf(b)?.name ?? '', 'ru'),
  amount: (a, b) => a.amount - b.amount,
  priority: (a, b) => PRIORITY_ORDER.indexOf(dealPriority(a)) - PRIORITY_ORDER.indexOf(dealPriority(b)),
  stage: (a, b) => DEAL_STAGES.indexOf(a.stage) - DEAL_STAGES.indexOf(b.stage),
  closeDate: (a, b) => a.closeDate.localeCompare(b.closeDate),
};

const matches = (deal) => {
  const client = clientOf(deal);
  const haystack = `${deal.title} ${deal.description} ${client?.name ?? ''} ${client?.company ?? ''}`.toLowerCase();
  return (!filters.query || haystack.includes(filters.query))
    && (filters.stage === 'all' || deal.stage === filters.stage)
    && (!filters.priorities.size || filters.priorities.has(dealPriority(deal)));
};
const isDirty = () => Boolean(filters.query) || filters.stage !== 'all' || filters.priorities.size > 0 || filters.view !== 'pipeline';

const panel = renderFilters(DEAL_STAGES, (next) => { filters = next; render(); });

function render() {
  const list = deals.filter(matches);
  const stages = filters.stage === 'all' ? DEAL_STAGES : [filters.stage];
  const sorted = sort.key ? [...list].sort((a, b) => SORTERS[sort.key](a, b) * (sort.dir === 'asc' ? 1 : -1)) : list;

  mount('pipeline-mount', renderPipeline(stages, list, clients));
  mount('deals-mount', renderDealsTable(sorted, clients, sort));
  byId('pipeline').hidden = filters.view !== 'pipeline';
  byId('deals').hidden = filters.view !== 'table';
  panel.update(list.length, deals.length, isDirty());
}

function renderClients() {
  const start = (clientsPage - 1) * CLIENTS_PER_PAGE;
  const visible = clients.slice(start, start + CLIENTS_PER_PAGE);
  const list = document.createElement('div');
  list.className = 'grid-cards';
  visible.forEach((client) => list.append(renderClientCard(client)));
  if (!visible.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Клиентов пока нет.';
    list.append(empty);
  }
  mount('clients-mount', list);
  byId('clients-mount').setAttribute('aria-busy', 'false');

  const totalPages = Math.max(1, Math.ceil(clients.length / CLIENTS_PER_PAGE));
  const pagination = document.createElement('div');
  pagination.className = 'clients-pagination__inner';
  if (totalPages > 1) {
    const previous = document.createElement('button');
    previous.type = 'button';
    previous.className = 'btn';
    previous.textContent = 'Назад';
    previous.disabled = clientsPage === 1;
    previous.dataset.page = String(clientsPage - 1);
    previous.setAttribute('aria-label', 'Предыдущая страница');
    const pages = document.createElement('div');
    pages.className = 'clients-pagination__pages';
    for (let page = 1; page <= totalPages; page += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn';
      button.textContent = String(page);
      button.dataset.page = String(page);
      button.setAttribute('aria-label', `Страница ${page}`);
      if (page === clientsPage) button.setAttribute('aria-current', 'page');
      pages.append(button);
    }
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn';
    next.textContent = 'Вперёд';
    next.disabled = clientsPage === totalPages;
    next.dataset.page = String(clientsPage + 1);
    next.setAttribute('aria-label', 'Следующая страница');
    pagination.append(previous, pages, next);
  }
  const status = document.createElement('span');
  status.className = 'clients-pagination__status';
  status.setAttribute('aria-live', 'polite');
  status.textContent = `Показано ${visible.length} из ${clients.length} клиентов`;
  pagination.append(status);
  mount('clients-pagination', pagination);
}

mount('filters-mount', panel.form);
renderClients();
mount('activities-mount', renderActivityList(activities, deals));
initDay5UI();

byId('clients-pagination').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-page]');
  if (!button || button.disabled) return;
  const nextPage = Number(button.dataset.page);
  const totalPages = Math.max(1, Math.ceil(clients.length / CLIENTS_PER_PAGE));
  if (!Number.isInteger(nextPage) || nextPage < 1 || nextPage > totalPages || nextPage === clientsPage) return;
  clientsPage = nextPage;
  renderClients();
  byId('clients-pagination').querySelector('[aria-current="page"]')?.focus();
});

byId('client-add').addEventListener('click', (event) => {
  openClientForm({
    opener: event.currentTarget,
    onCreate(client) {
      clients.push(client);
      clientsPage = Math.ceil(clients.length / CLIENTS_PER_PAGE);
      renderClients();
      showToast(`Клиент «${client.name}» добавлен.`);
    },
  });
});
render();

byId('deals-mount').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-sort]');
  if (!btn) return;
  const key = btn.dataset.sort;
  sort = sort.key === key ? { key, dir: sort.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' };
  render();
  byId('deals-mount').querySelector(`[data-sort="${key}"]`)?.focus();
});

document.querySelector('main').addEventListener('click', (e) => {
  if (e.target.closest('[data-sort]')) return;
  const item = e.target.closest('[data-deal-id]');
  if (!item) return;
  const deal = deals.find((d) => d.id === Number(item.dataset.dealId));
  openDealModal({
    deal,
    client: clientOf(deal),
    activities: activities.filter((a) => a.dealId === deal.id),
    opener: item.querySelector('.card__open, .row-open') ?? item,
  });
});