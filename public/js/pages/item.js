import { api } from '../api.js';
import { cachedUser } from '../auth.js';
import { renderLayout } from '../layout.js';
import {
  CATEGORIES, hasErrors, validateClaim, validateImage, validateItem
} from '../validators.js';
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
let currentItem = null;

if (!id) {
  loading.hidden = true;
  showState(detail, 'error', 'No item was selected. Open an item from the browse page.');
} else {
  loadItem();
}

function isOwner(item) {
  const user = cachedUser();
  return Boolean(user && (item.owner?._id === user._id || item.owner === user._id));
}

function toDateInput(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

async function loadItem() {
  try {
    const data = await api.get(`/items/${encodeURIComponent(id)}`);
    loading.hidden = true;
    currentItem = data.data.item;
    renderItem(currentItem);
    await prepareClaim(currentItem);
    openEditFromQuery();
  } catch (error) {
    loading.hidden = true;
    showState(detail, 'error', error.message);
  }
}

function renderItem(item) {
  const image = item.imageUrl
    ? `<img class="detail__image" src="${escapeHtml(item.imageUrl)}" alt="Photo of ${escapeHtml(item.title)}" />`
    : '';
  const owned = isOwner(item);
  const editButton = owned ? `
    <button class="icon-button detail__edit-button" type="button" data-action="edit-item"
      aria-label="Edit this report" aria-expanded="false" title="Edit this report">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
        <path d="M14.5 6.5l3 3" />
      </svg>
    </button>
  ` : '';
  const editPanel = owned ? `
    <div class="detail__edit-panel" hidden>
      <form id="item-edit-form" class="detail__edit-form" novalidate>
        <h2>Edit your report</h2>
        <p class="muted">Update the details below. Leave the photo empty to keep the current one.</p>
        <div class="field">
          <label for="edit-title">Title</label>
          <input id="edit-title" name="title" type="text" maxlength="120" />
          <p class="field-error" data-error-for="title" hidden></p>
        </div>
        <div class="field">
          <label for="edit-category">Category</label>
          <select id="edit-category" name="category">
            <option value="">Choose a category</option>
            ${CATEGORIES.map((category) => `<option value="${category}">${escapeHtml(category.replace(/-/g, ' '))}</option>`).join('')}
          </select>
          <p class="field-error" data-error-for="category" hidden></p>
        </div>
        <div class="field">
          <label for="edit-description">Description</label>
          <textarea id="edit-description" name="description" rows="5" maxlength="2000"></textarea>
          <p class="field-error" data-error-for="description" hidden></p>
        </div>
        <div class="form-row">
          <div class="field">
            <label for="edit-location">Location</label>
            <input id="edit-location" name="location" type="text" maxlength="120" />
            <p class="field-error" data-error-for="location" hidden></p>
          </div>
          <div class="field">
            <label for="edit-date">Date</label>
            <input id="edit-date" name="date" type="date" />
            <p class="field-error" data-error-for="date" hidden></p>
          </div>
        </div>
        <fieldset class="field">
          <legend>Type</legend>
          <div class="choice-row">
            <label class="choice"><input type="radio" name="type" value="lost" /> <span>Lost</span></label>
            <label class="choice"><input type="radio" name="type" value="found" /> <span>Found</span></label>
          </div>
          <p class="field-error" data-error-for="type" hidden></p>
        </fieldset>
        <div class="field">
          <label for="edit-image">Replace photo (optional)</label>
          <input id="edit-image" name="image" type="file" accept="image/jpeg,image/png,image/webp" />
          <p class="hint">JPG, PNG or WEBP, up to 5 MB.</p>
          <p class="field-error" data-error-for="image" hidden></p>
        </div>
        <div id="item-edit-message" class="message" hidden></div>
        <div class="form-actions">
          <button class="button button--primary button--small" type="submit">Save changes</button>
          <button class="button button--quiet button--small" type="button" data-action="cancel-edit">Cancel</button>
        </div>
      </form>
    </div>
  ` : '';

  detail.innerHTML = `
    <article class="card detail">
      ${image}
      <div class="detail__body">
        <p class="eyebrow">${escapeHtml(item.category.replace(/-/g, ' '))}</p>
        <div class="detail__heading-row">
          <h1>${escapeHtml(item.title)}</h1>
          ${editButton}
        </div>
        <div class="badge-row">${badge(item.type)} ${badge(item.status)}</div>
        <p class="detail__description">${escapeHtml(item.description)}</p>
        <dl class="detail__facts">
          <div><dt>Location</dt><dd>${escapeHtml(item.location)}</dd></div>
          <div><dt>Date reported</dt><dd>${formatDateTime(item.date)}</dd></div>
          <div><dt>Reported by</dt><dd>${escapeHtml(item.owner?.name || 'Campus member')}</dd></div>
          <div><dt>Contact</dt><dd>${escapeHtml(item.owner?.email || '')}</dd></div>
        </dl>
        ${editPanel}
      </div>
    </article>
  `;
}

function openEditFromQuery() {
  const params = new URLSearchParams(location.search);
  if (params.get('edit') !== '1') return;

  params.delete('edit');
  const query = params.toString();
  history.replaceState({}, '', `${location.pathname}${query ? `?${query}` : ''}`);
  if (currentItem && isOwner(currentItem)) openEdit();
}

function fillEditForm(item) {
  const form = detail.querySelector('#item-edit-form');
  if (!form) return;

  form.elements.title.value = item.title;
  form.elements.category.value = item.category;
  form.elements.description.value = item.description;
  form.elements.location.value = item.location;
  form.elements.date.value = toDateInput(item.date);
  form.querySelector(`input[name="type"][value="${item.type}"]`).checked = true;
}

function openEdit() {
  const panel = detail.querySelector('.detail__edit-panel');
  const button = detail.querySelector('[data-action="edit-item"]');
  if (!panel || !button || !currentItem) return;

  fillEditForm(currentItem);
  panel.hidden = false;
  button.setAttribute('aria-expanded', 'true');
  panel.querySelector('input[name="title"]').focus();
}

function closeEdit() {
  const panel = detail.querySelector('.detail__edit-panel');
  const button = detail.querySelector('[data-action="edit-item"]');
  const form = detail.querySelector('#item-edit-form');
  if (!panel || !button) return;

  form?.reset();
  clearMessage(detail.querySelector('#item-edit-message'));
  panel.hidden = true;
  button.setAttribute('aria-expanded', 'false');
}

detail.addEventListener('click', (event) => {
  if (event.target.closest('[data-action="edit-item"]')) {
    openEdit();
    return;
  }
  if (event.target.closest('[data-action="cancel-edit"]')) {
    closeEdit();
  }
});

detail.addEventListener('submit', async (event) => {
  if (event.target.id !== 'item-edit-form') return;
  event.preventDefault();

  const form = event.target;
  const box = form.querySelector('#item-edit-message');
  const submit = form.querySelector('button[type="submit"]');
  clearMessage(box);

  const formData = new FormData(form);
  const values = Object.fromEntries(formData);
  const errors = validateItem(values);
  const imageError = validateImage(formData.get('image'));
  if (imageError) errors.image = imageError;

  showFormErrors(form, errors);
  if (hasErrors(errors)) return;

  submit.disabled = true;
  submit.textContent = 'Saving...';

  try {
    const data = await api.patch(`/items/${encodeURIComponent(id)}`, formData);
    currentItem = data.data.item;
    renderItem(currentItem);
    await prepareClaim(currentItem);
    showMessage(message, 'success', 'Your report has been updated.');
  } catch (error) {
    showMessage(box, 'error', error.message);
    submit.disabled = false;
    submit.textContent = 'Save changes';
  }
});

async function prepareClaim(item) {
  const user = cachedUser();

  if (!user) {
    claimIntro.innerHTML = 'You need to <a href="pages/login.html">sign in</a> before you can claim an item.';
    claimForm.hidden = true;
    return;
  }

  if (isOwner(item)) {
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
