import { clients, deals, activities, DEAL_STAGES } from './data.js';
import { renderClientCard, renderPipeline, renderDealsTable, renderActivityList } from './renderer.js';

const mount = (id, node) => document.getElementById(id).replaceChildren(node);
const clientsList = document.createElement('div');
clientsList.className = 'grid-cards';
clients.forEach((c) => clientsList.append(renderClientCard(c)));

mount('pipeline-mount', renderPipeline(DEAL_STAGES, deals, clients));
mount('clients-mount', clientsList);
mount('deals-mount', renderDealsTable(deals, clients));
mount('activities-mount', renderActivityList(activities, deals));
