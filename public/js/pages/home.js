import { api } from '../api.js';
import { renderLayout } from '../layout.js';
import { CATEGORIES } from '../validators.js';
import { escapeHtml, itemCard, showState } from '../ui.js';

const HERO_FILE = 'assets/images/campus-hero.jpg';

renderLayout();

const heroPhoto = document.querySelector('.hero__photo');
if (heroPhoto && HERO_FILE) {
  heroPhoto.addEventListener('load', () => { heroPhoto.hidden = false; });
  heroPhoto.addEventListener('error', () => { heroPhoto.hidden = true; });
  heroPhoto.src = HERO_FILE;
}

const form = document.getElementById('home-search');
const grid = document.getElementById('home-grid');
const status = document.getElementById('home-status');
const browseLink = document.getElementById('browse-link');
const categorySelect = document.getElementById('home-category');

for (const category of CATEGORIES) {
  categorySelect.insertAdjacentHTML('beforeend', `<option value="${category}">${escapeHtml(category.replace(/-/g, ' '))}</option>`);
}

function filters() {
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (String(value).trim()) params.set(key, String(value).trim());
  }
  return params;
}

async function load() {
  const params = filters();
  browseLink.href = `pages/browse.html${params.toString() ? `?${params}` : ''}`;
  grid.innerHTML = '<div class="state state--loading">Loading recent items...</div>';

  try {
    const data = await api.get(`/items?${params}&limit=8`);
    const { items, pagination } = data.data;

    if (!items.length) {
      showState(grid, 'empty', 'No items match these filters yet. Try a wider search.');
      status.textContent = '';
      return;
    }

    grid.innerHTML = items.map(itemCard).join('');
    status.textContent = `Showing ${items.length} of ${pagination.total} reports`;
  } catch (error) {
    showState(grid, 'error', error.message);
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  load();
});

form.addEventListener('change', load);
form.querySelector('[data-action="clear"]').addEventListener('click', () => {
  form.reset();
  load();
});

load();
