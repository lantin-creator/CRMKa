import { el, money, renderBadge, renderTime, renderList, renderPriority, dealPriority, label } from './renderer.js';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
let isOpen = false;

function buildBody(deal, client, activities) {
  const body = el('div', undefined, { class: 'modal__body' });
  body.append(el('p', deal.description));

  const dl = el('dl', undefined, { class: 'details' });
  const pair = (t, ...nodes) => { dl.append(el('dt', t)); const dd = el('dd'); dd.append(...nodes); dl.append(dd); };
  pair('Клиент', client ? `${client.name}, ${client.company}` : '—');
  pair('Сумма', money(deal.amount));
  pair('Стадия', renderBadge(deal.stage));
  pair('Приоритет', renderPriority(dealPriority(deal)));
  pair('Создана', renderTime(deal.createdAt));
  pair('Закрытие', renderTime(`${deal.closeDate}T00:00:00Z`));
  pair('Менеджер', el('a', deal.manager.name, { href: `mailto:${deal.manager.email}` }));
  pair('Продукты', renderList(deal.products));
  body.append(dl, el('h4', 'История взаимодействий'));

  if (!activities.length) {
    body.append(el('p', 'Взаимодействий пока нет', { class: 'empty' }));
  } else {
    const ol = el('ol', undefined, { class: 'mini-timeline' });
    [...activities].sort((a, b) => b.date.localeCompare(a.date)).forEach((a) => {
      const li = el('li');
      li.append(renderTime(a.date), ` ${label(a.type)}: ${a.subject} `, renderBadge(a.status));
      ol.append(li);
    });
    body.append(ol);
  }
  return body;
}

export function openDealModal({ deal, client, activities = [], opener }) {
  if (isOpen) return;
  isOpen = true;

  const overlay = el('div', undefined, { class: 'modal-overlay' });
  const dialog = el('div', undefined, { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-title' });

  const header = el('header', undefined, { class: 'modal__header' });
  const titleBox = el('div', undefined, { class: 'card__title' });
  titleBox.append(el('span', `#${deal.id}`, { class: 'card__id' }), el('h3', deal.title, { id: 'modal-title' }));
  const closeX = el('button', '×', { type: 'button', class: 'btn btn--icon', 'aria-label': 'Закрыть окно' });
  header.append(titleBox, renderBadge(deal.stage), closeX);

  const footer = el('footer', undefined, { class: 'modal__footer' });
  const edit = el('button', 'Редактировать', { type: 'button', class: 'btn', disabled: '', title: 'Появится в следующих днях' });
  const closeBtn = el('button', 'Закрыть', { type: 'button', class: 'btn' });
  footer.append(edit, closeBtn);
  if (client) footer.append(el('a', 'Написать клиенту', { class: 'btn btn--primary', href: `mailto:${client.email}` }));

  dialog.append(header, buildBody(deal, client, activities), footer);
  overlay.append(dialog);
  document.body.append(overlay);

  const body = document.body;
  const prev = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  body.style.overflow = 'hidden';
  if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
  const background = [...body.children].filter((n) => n !== overlay && n.tagName !== 'SCRIPT');
  background.forEach((n) => { n.inert = true; });

  function close() {
    document.removeEventListener('keydown', onKey);
    overlay.classList.remove('is-open');
    body.style.overflow = prev.overflow;
    body.style.paddingRight = prev.paddingRight;
    background.forEach((n) => { n.inert = false; });
    setTimeout(() => overlay.remove(), 200);
    isOpen = false;
    opener?.focus();
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const items = [...dialog.querySelectorAll(FOCUSABLE)];
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    const outside = !dialog.contains(document.activeElement);
    if (e.shiftKey && (document.activeElement === first || outside)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || outside)) { e.preventDefault(); first.focus(); }
  }

  let pressedOnOverlay = false;
  overlay.addEventListener('mousedown', (e) => { pressedOnOverlay = e.target === overlay; });
  overlay.addEventListener('click', (e) => { if (pressedOnOverlay && e.target === overlay) close(); });
  closeX.addEventListener('click', close);
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', onKey);

  closeX.focus();
  requestAnimationFrame(() => overlay.classList.add('is-open'));
}