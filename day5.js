import { el } from './renderer.js';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function showToast(message) {
  const region = document.getElementById('toast-region');
  if (!region) return;

  const toast = el('div', undefined, { class: 'toast', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const text = el('p', message, { class: 'toast__message' });
  const close = el('button', '×', { type: 'button', class: 'btn btn--icon toast__close', 'aria-label': 'Закрыть уведомление' });
  toast.append(text, close);
  region.replaceChildren(toast);

  let timer = window.setTimeout(dismiss, 4500);
  function dismiss() {
    window.clearTimeout(timer);
    toast.classList.add('is-leaving');
    toast.addEventListener('transitionend', () => toast.remove(), { once: true });
    window.setTimeout(() => toast.remove(), 250);
  }
  close.addEventListener('click', dismiss);
}

function createField({ name, label, type = 'text', required = false, minLength, maxLength, autocomplete, placeholder }) {
  const wrap = el('div', undefined, { class: 'form-field' });
  const id = `client-${name}`;
  const errorId = `${id}-error`;
  const input = el('input', undefined, {
    id,
    name,
    type,
    ...(required ? { required: '' } : {}),
    ...(minLength ? { minlength: String(minLength) } : {}),
    ...(maxLength ? { maxlength: String(maxLength) } : {}),
    ...(autocomplete ? { autocomplete } : {}),
    ...(placeholder ? { placeholder } : {}),
    'aria-describedby': errorId,
  });
  const error = el('p', '', { id: errorId, class: 'form-field__error', 'aria-live': 'polite' });
  wrap.append(el('label', `${label}${required ? ' *' : ''}`, { for: id }), input, error);
  return { wrap, input, error };
}

export function openClientForm({ opener, onCreate }) {
  const overlay = el('div', undefined, { class: 'modal-overlay form-overlay' });
  const dialog = el('section', undefined, {
    class: 'modal client-form-modal',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'client-form-title',
    'aria-describedby': 'client-form-description',
  });
  const header = el('header', undefined, { class: 'modal__header' });
  const titleGroup = el('div', undefined, { class: 'client-form__title' });
  titleGroup.append(el('h3', 'Новый клиент', { id: 'client-form-title' }), el('p', 'Поля со звёздочкой обязательны', { id: 'client-form-description' }));
  const closeX = el('button', '×', { type: 'button', class: 'btn btn--icon', 'aria-label': 'Закрыть форму' });
  header.append(titleGroup, closeX);

  const form = el('form', undefined, { class: 'client-form', novalidate: '' });
  const fields = {
    name: createField({ name: 'name', label: 'Имя клиента', required: true, minLength: 2, maxLength: 80, autocomplete: 'name', placeholder: 'Например, Иван Петров' }),
    company: createField({ name: 'company', label: 'Компания', required: true, minLength: 2, maxLength: 100, autocomplete: 'organization', placeholder: 'Название компании' }),
    email: createField({ name: 'email', label: 'Электронная почта', type: 'email', required: true, maxLength: 120, autocomplete: 'email', placeholder: 'name@example.com' }),
    phone: createField({ name: 'phone', label: 'Телефон', type: 'tel', required: true, minLength: 7, maxLength: 20, autocomplete: 'tel', placeholder: '+7 900 000-00-00' }),
    position: createField({ name: 'position', label: 'Должность', maxLength: 80, autocomplete: 'organization-title' }),
    city: createField({ name: 'city', label: 'Город', maxLength: 80, autocomplete: 'address-level2' }),
  };
  const grid = el('div', undefined, { class: 'client-form__grid' });
  Object.values(fields).forEach(({ wrap }) => grid.append(wrap));
  form.append(grid);

  const footer = el('footer', undefined, { class: 'modal__footer' });
  const cancel = el('button', 'Отмена', { type: 'button', class: 'btn' });
  const submit = el('button', 'Добавить клиента', { type: 'submit', class: 'btn btn--primary' });
  footer.append(cancel, submit);
  form.append(footer);
  dialog.append(header, form);
  overlay.append(dialog);
  document.body.append(overlay);

  const body = document.body;
  const previousBody = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
  body.style.overflow = 'hidden';
  if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
  const background = [...body.children].filter((node) => node !== overlay && node.tagName !== 'SCRIPT');
  const previousInert = new Map(background.map((node) => [node, node.inert]));
  background.forEach((node) => { node.inert = true; });

  let isClosing = false;
  function close() {
    if (isClosing) return;
    isClosing = true;
    document.removeEventListener('keydown', onKeyDown);
    body.style.overflow = previousBody.overflow;
    body.style.paddingRight = previousBody.paddingRight;
    previousInert.forEach((wasInert, node) => { node.inert = wasInert; });
    overlay.classList.remove('is-open');
    window.setTimeout(() => overlay.remove(), 220);
    opener?.focus();
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = [...dialog.querySelectorAll(FOCUSABLE)];
    if (!items.length) { event.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  }

  function validateField(name) {
    const { input, error } = fields[name];
    const value = input.value.trim();
    let message = '';
    if (input.required && !value) message = 'Заполните это поле.';
    else if (input.minLength && value && value.length < input.minLength) message = `Минимум ${input.minLength} символа.`;
    else if (name === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) message = 'Введите корректный адрес электронной почты.';
    else if (name === 'phone' && value && (!/^[+()\d\s-]+$/.test(value) || value.replace(/\D/g, '').length < 7)) message = 'Введите телефон: минимум 7 цифр.';

    input.setAttribute('aria-invalid', String(Boolean(message)));
    input.classList.toggle('is-invalid', Boolean(message));
    error.textContent = message;
    input.dataset.touched = 'true';
    return !message;
  }

  form.addEventListener('blur', (event) => {
    const input = event.target.closest('input[name]');
    if (input && fields[input.name]) validateField(input.name);
  }, true);

  form.addEventListener('input', (event) => {
    const input = event.target.closest('input[name]');
    if (input && fields[input.name] && input.dataset.touched === 'true') validateField(input.name);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const valid = Object.keys(fields).map(validateField).every(Boolean);
    if (!valid) {
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const value = (name) => fields[name].input.value.trim();
    const client = {
      id: Date.now(),
      name: value('name'),
      company: value('company'),
      email: value('email'),
      phone: value('phone'),
      position: value('position') || '—',
      city: value('city') || '—',
      status: 'lead',
      createdAt: new Date().toISOString(),
      tags: [],
    };
    onCreate(client);
    close();
  });

  let pressedOnOverlay = false;
  overlay.addEventListener('mousedown', (event) => { pressedOnOverlay = event.target === overlay; });
  overlay.addEventListener('click', (event) => {
    if (pressedOnOverlay && event.target === overlay) close();
    pressedOnOverlay = false;
  });
  closeX.addEventListener('click', close);
  cancel.addEventListener('click', close);
  document.addEventListener('keydown', onKeyDown);
  closeX.focus();
  requestAnimationFrame(() => overlay.classList.add('is-open'));
}

export function initDay5UI() {
  const toggle = document.getElementById('activities-toggle');
  const panel = document.getElementById('activities-mount');
  if (!toggle || !panel) return;

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    toggle.querySelector('.accordion-toggle__label').textContent = expanded ? 'Показать историю' : 'Скрыть историю';
    panel.hidden = expanded;
  });
}
