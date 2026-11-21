export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(value));
}

export function formatDateTime(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value));
}

export function showMessage(container, type, text) {
  if (!container) return;
  container.className = `message message--${type}`;
  container.textContent = text;
  container.hidden = false;
  container.setAttribute('role', type === 'error' ? 'alert' : 'status');
}

export function clearMessage(container) {
  if (!container) return;
  container.textContent = '';
  container.hidden = true;
}

export function showState(container, state, text) {
  if (!container) return;
  container.innerHTML = `<div class="state state--${state}">${escapeHtml(text)}</div>`;
}

export function badge(text) {
  const kind = String(text).toLowerCase().replace(/[^a-z]/g, '');
  return `<span class="badge badge--${escapeHtml(kind)}">${escapeHtml(text)}</span>`;
}

export function itemCard(item) {
  const image = item.imageUrl
    ? `<img class="item-card__image" src="${escapeHtml(item.imageUrl)}" alt="" loading="lazy" />`
    : '<div class="item-card__image item-card__image--empty" aria-hidden="true"></div>';

  const detail = `${item.location} · ${formatDate(item.date)}`;

  return `
    <article class="item-card">
      <a class="item-card__link" href="pages/item.html?id=${encodeURIComponent(item._id)}">
        ${image}
        <div class="item-card__body">
          <div class="item-card__top">${badge(item.type)} ${badge(item.status)}</div>
          <h3>${escapeHtml(item.title)}</h3>
          <p class="item-card__summary item-card__meta">${escapeHtml(detail)}</p>
        </div>
      </a>
    </article>
  `;
}

export function showFormErrors(form, errors) {
  for (const input of form.querySelectorAll('[name]')) {
    const message = errors[input.name];
    const holder = form.querySelector(`[data-error-for="${input.name}"]`);

    if (message && holder) {
      holder.textContent = message;
      holder.hidden = false;
      input.setAttribute('aria-invalid', 'true');
    } else if (holder) {
      holder.textContent = '';
      holder.hidden = true;
      input.removeAttribute('aria-invalid');
    }
  }
}

export function confirmAction(message) {
  return window.confirm(message);
}
