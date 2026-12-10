import { clients, deals, activities, DEAL_STAGES } from './data.js';
import './navigation.js';
import './theme.js';
import { renderClientCard, renderPipeline, renderDealsTable, renderActivityList, dealPriority, PRIORITY_ORDER } from './renderer.js';
import { renderFilters } from './filters.js';
import { openDealModal } from './modal.js';

const byId = (id) => document.getElementById(id);
const mount = (id, node) => byId(id).replaceChildren(node);
const clientOf = (deal) => clients.find((c) => c.id === deal.clientId);

let filters = { query: '', stage: 'all', priorities: new Set(), view: 'pipeline' };
let sort = { key: null, dir: 'asc' };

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

const clientsList = document.createElement('div');
clientsList.className = 'grid-cards';
clients.forEach((c) => clientsList.append(renderClientCard(c)));
mount('filters-mount', panel.form);
mount('clients-mount', clientsList);
mount('activities-mount', renderActivityList(activities, deals));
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