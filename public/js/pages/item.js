import { api } from '../api.js';
import { cachedUser } from '../auth.js';
import { renderLayout } from '../layout.js';
import { validateClaim, hasErrors } from '../validators.js';
import {
  badge, clearMessage, escapeHtml, formatDateTime,
  showFormErrors, showMessage, showState
} from '../ui.js';

renderLayout();

const id = new URLSearchParams(location.search).get('id');
const detail = document.getElementById('item-detail');
const loading = document.getElementById('item-loading');
const message = document.getElementById('item-message');
const claimSection = document.getElementById('claim-section');
const claimIntro = document.getElementById('claim-intro');
const claimForm = document.getElementById('claim-form');
const claimBox = document.getElementById('claim-message-box');
const claimInput = document.getElementById('claim-message');

if (!id) {
  loading.hidden = true;
  showState(detail, 'error', 'No item was selected. Open an item from the browse page.');
} else {
  loadItem();
}

async function loadItem() {
  try {
    const data = await api.get(`/items/${encodeURIComponent(id)}`);
    loading.hidden = true;
    renderItem(data.data.item);
    await prepareClaim(data.data.item);
  } catch (error) {
    loading.hidden = true;
    showState(detail, 'error', error.message);
  }
}

function renderItem(item) {
  const image = item.imageUrl
    ? `<img class="detail__image" src="${escapeHtml(item.imageUrl)}" alt="Photo of ${escapeHtml(item.title)}" />`
    : '';

  detail.innerHTML = `
    <article class="card detail">
      ${image}
      <div class="detail__body">
        <p class="eyebrow">${escapeHtml(item.category.replace(/-/g, ' '))}</p>
        <h1>${escapeHtml(item.title)}</h1>
        <div class="badge-row">${badge(item.type)} ${badge(item.status)}</div>
        <p class="detail__description">${escapeHtml(item.description)}</p>
        <dl class="detail__facts">
          <div><dt>Location</dt><dd>${escapeHtml(item.location)}</dd></div>
          <div><dt>Date reported</dt><dd>${formatDateTime(item.date)}</dd></div>
          <div><dt>Reported by</dt><dd>${escapeHtml(item.owner?.name || 'Campus member')}</dd></div>
          <div><dt>Contact</dt><dd>${escapeHtml(item.owner?.email || '')}</dd></div>
        </dl>
      </div>
    </article>
  `;
}

async function prepareClaim(item) {
  const user = cachedUser();

  if (!user) {
    claimIntro.innerHTML = 'You need to <a href="pages/login.html">sign in</a> before you can claim an item.';
    claimForm.hidden = true;
    return;
  }

  if (item.owner?._id === user._id || item.owner === user._id) {
    claimIntro.textContent = 'This is your own report, so you cannot claim it.';
    claimForm.hidden = true;
    return;
  }

  if (item.status === 'resolved') {
    claimIntro.textContent = 'This item has already been resolved, so new claims are closed.';
    claimForm.hidden = true;
    return;
  }

  try {
    const data = await api.get('/claims/mine');
    const alreadyClaimed = data.data.claims.some((claim) => claim.item?._id === item._id);

    if (alreadyClaimed) {
      claimIntro.textContent = 'You have already submitted a claim for this item.';
      claimForm.hidden = true;
      return;
    }

    claimSection.hidden = false;
  } catch (error) {
    showMessage(message, 'error', error.message);
  }
}

claimForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(claimBox);

  const values = { message: claimInput.value };
  const errors = validateClaim(values.message);
  showFormErrors(claimForm, errors);
  if (hasErrors(errors)) return;

  const button = claimForm.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Submitting...';

  try {
    await api.post(`/items/${encodeURIComponent(id)}/claims`, { message: values.message.trim() });
    claimForm.hidden = true;
    claimIntro.textContent = 'Your claim has been submitted. The person who reported the item will review it.';
    showMessage(claimBox, 'success', 'Claim submitted.');
  } catch (error) {
    showMessage(claimBox, 'error', error.message);
    button.disabled = false;
    button.textContent = 'Submit claim';
  }
});
