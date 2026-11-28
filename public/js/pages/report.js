import { api } from '../api.js';
import { requireAuth } from '../auth.js';
import { renderLayout } from '../layout.js';
import { CATEGORIES, hasErrors, validateImage, validateItem } from '../validators.js';
import { clearMessage, escapeHtml, formatDate, showFormErrors, showMessage } from '../ui.js';

renderLayout();
const user = await requireAuth();
if (!user) throw new Error('Redirecting to login');

const form = document.getElementById('report-form');
const box = document.getElementById('report-message');
const loading = document.getElementById('report-loading');
const heading = document.getElementById('report-heading');
const label = document.getElementById('report-label');
const submit = document.getElementById('report-submit');
const categorySelect = document.getElementById('report-category');
const dateInput = document.getElementById('report-date');
const duplicatePanel = document.getElementById('duplicate-panel');
const duplicateResults = document.getElementById('duplicate-results');
const editId = new URLSearchParams(location.search).get('edit');
let duplicateTimer;
let duplicateRequest = 0;

for (const category of CATEGORIES) {
  categorySelect.insertAdjacentHTML('beforeend', `<option value="${category}">${escapeHtml(category.replace(/-/g, ' '))}</option>`);
}

dateInput.value = new Date().toISOString().slice(0, 10);

for (const name of ['title', 'description', 'location', 'date', 'category']) {
  const field = form.elements[name];
  field.addEventListener('input', scheduleDuplicateCheck);
  field.addEventListener('change', scheduleDuplicateCheck);
}

if (editId) {
  label.textContent = 'Edit report';
  heading.textContent = 'Edit your report';
  submit.textContent = 'Save changes';
  await loadForEdit();
}

async function loadForEdit() {
  loading.hidden = false;
  form.hidden = true;
  let canEdit = false;

  try {
    const data = await api.get(`/items/${encodeURIComponent(editId)}`);
    const item = data.data.item;
    const isOwner = user.role === 'admin'
      || item.owner?._id === user._id
      || item.owner === user._id;

    if (!isOwner) throw new Error('You can only edit your own reports.');

    form.elements.title.value = item.title;
    form.elements.category.value = item.category;
    form.elements.description.value = item.description;
    form.elements.location.value = item.location;
    form.elements.date.value = new Date(item.date).toISOString().slice(0, 10);
    form.querySelector(`input[name="type"][value="${item.type}"]`).checked = true;
    canEdit = true;
  } catch (error) {
    showMessage(box, 'error', error.message);
  } finally {
    loading.hidden = true;
    form.hidden = !canEdit;
    if (canEdit) scheduleDuplicateCheck();
  }
}

function scheduleDuplicateCheck() {
  clearTimeout(duplicateTimer);
  duplicateTimer = setTimeout(runDuplicateCheck, 400);
}

async function runDuplicateCheck() {
  const values = {
    title: form.elements.title.value.trim(),
    description: form.elements.description.value.trim(),
    category: form.elements.category.value,
    location: form.elements.location.value.trim(),
    date: form.elements.date.value
  };

  if (!values.category || (values.title.length < 3 && values.description.length < 10)) {
    duplicatePanel.hidden = true;
    return;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
  }
  if (editId) params.set('exclude', editId);

  const requestId = ++duplicateRequest;
  duplicatePanel.hidden = false;
  duplicateResults.innerHTML = '<div class="state state--loading">Checking for similar reports...</div>';

  try {
    const data = await api.get(`/items/duplicates/check?${params}`);
    if (requestId !== duplicateRequest) return;
    renderDuplicateMatches(data.data.matches);
  } catch (error) {
    if (requestId === duplicateRequest) {
      duplicateResults.innerHTML = `<div class="state state--error">Similarity check unavailable: ${escapeHtml(error.message)}</div>`;
    }
  }
}

function renderDuplicateMatches(matches) {
  if (!matches.length) {
    duplicateResults.innerHTML = '<p class="muted">No similar reports found. You can continue.</p>';
    return;
  }

  duplicateResults.innerHTML = `
    <ul class="duplicate-list">
      ${matches.map((match) => {
        const item = match.item;
        return `
          <li>
            <h3><a href="pages/item.html?id=${encodeURIComponent(item._id)}">${escapeHtml(item.title)}</a></h3>
            <p class="muted">${escapeHtml(item.location)} &middot; ${formatDate(item.date)}</p>
            <p class="duplicate-list__reasons">${match.reasons.map(escapeHtml).join(' &middot; ')}</p>
          </li>
        `;
      }).join('')}
    </ul>
    <p class="muted">This is only a hint. You can still publish your report.</p>
  `;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(box);

  const formData = new FormData(form);
  const values = Object.fromEntries(formData);
  const errors = validateItem(values);
  const imageError = validateImage(formData.get('image'));

  if (imageError) {
    errors.image = imageError;
    const holder = form.querySelector('[data-error-for="image"]');
    holder.textContent = imageError;
    holder.hidden = false;
  }

  showFormErrors(form, errors);
  if (hasErrors(errors)) return;

  submit.disabled = true;
  submit.textContent = editId ? 'Saving...' : 'Publishing...';

  try {
    const result = editId
      ? await api.patch(`/items/${encodeURIComponent(editId)}`, formData)
      : await api.upload('/items', formData);

    const itemId = result.data.item._id;
    showMessage(
      box,
      'success',
      `${editId ? 'Your report has been updated.' : 'Your report is now on the board.'} View it at pages/item.html?id=${itemId}`
    );
    box.innerHTML = `${editId ? 'Your report has been updated.' : 'Your report is now on the board.'}
      <a href="pages/item.html?id=${encodeURIComponent(itemId)}">Open the item</a>.`;

    if (!editId) {
      form.reset();
      dateInput.value = new Date().toISOString().slice(0, 10);
    }
  } catch (error) {
    showMessage(box, 'error', error.message);
  } finally {
    submit.disabled = false;
    submit.textContent = editId ? 'Save changes' : 'Publish report';
  }
});
