import { api } from '../api.js';
import { renderLayout } from '../layout.js';
import { CATEGORIES } from '../validators.js';
import { escapeHtml, itemCard, showState } from '../ui.js';

renderLayout();

const form = document.getElementById('browse-form');
const grid = document.getElementById('browse-grid');
const count = document.getElementById('results-count');
const status = document.getElementById('browse-status');
const pagination = document.getElementById('browse-pagination');
const categorySelect = document.getElementById('browse-category');

for (const category of CATEGORIES) {
  categorySelect.insertAdjacentHTML('beforeend', `<option value="${category}">${escapeHtml(category.replace(/-/g, ' '))}</option>`);
}

const initial = new URLSearchParams(location.search);
for (const [key, value] of initial) {
  if (form.elements[key]) form.elements[key].value = value;
}

let currentPage = Number(initial.get('page')) || 1;

function buildParams() {
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (String(value).trim()) params.set(key, String(value).trim());
  }
  return params;
}

async function load(page = currentPage) {
  currentPage = page;
  const params = buildParams();
  params.set('page', String(page));
  params.set('limit', '9');
  history.replaceState(null, '', `${location.pathname}?${params}`);

  grid.innerHTML = '<div class="state state--loading">Searching reports...</div>';
  pagination.innerHTML = '';

  try {
    const data = await api.get(`/items?${params}`);
    const { items, pagination: meta } = data.data;

    count.textContent = `${meta.total} ${meta.total === 1 ? 'item' : 'items'} found`;
    status.textContent = `Page ${meta.page} of ${Math.max(meta.pages, 1)}`;

    if (!items.length) {
      showState(grid, 'empty', 'Nothing matched those filters. Try removing one or two of them.');
      return;
    }

    grid.innerHTML = items.map(itemCard).join('');
    renderPagination(meta);
  } catch (error) {
    showState(grid, 'error', error.message);
  }
}

function renderPagination(meta) {
  if (meta.pages <= 1) return;

  const buttons = [];
  for (let page = 1; page <= meta.pages; page++) {
    buttons.push(`
      <button type="button" class="page-button ${page === meta.page ? 'is-active' : ''}"
        data-page="${page}" ${page === meta.page ? 'aria-current="page"' : ''}>${page}</button>
    `);
  }

  pagination.innerHTML = `
    <button type="button" class="page-button" data-page="${meta.page - 1}" ${meta.page === 1 ? 'disabled' : ''}>Previous</button>
    ${buttons.join('')}
    <button type="button" class="page-button" data-page="${meta.page + 1}" ${meta.page === meta.pages ? 'disabled' : ''}>Next</button>
  `;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  load(1);
});

form.querySelector('[data-action="clear"]').addEventListener('click', () => {
  form.reset();
  load(1);
});

pagination.addEventListener('click', (event) => {
  const button = event.target.closest('[data-page]');
  if (!button || button.disabled) return;
  load(Number(button.dataset.page));
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

load(currentPage);
