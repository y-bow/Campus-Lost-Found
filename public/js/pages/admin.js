import { api } from '../api.js';
import { requireAuth } from '../auth.js';
import { renderLayout } from '../layout.js';
import {
  badge, clearMessage, confirmAction, escapeHtml,
  formatDate, showMessage, showState
} from '../ui.js';

renderLayout();
const user = await requireAuth({ admin: true });
if (!user) throw new Error('Redirecting to login');

const message = document.getElementById('admin-message');
const stats = document.getElementById('stats-container');
const items = document.getElementById('admin-items-container');
const claims = document.getElementById('admin-claims-container');
const users = document.getElementById('admin-users-container');
const claimFilter = document.getElementById('claim-filter');

async function load() {
  await Promise.all([loadStats(), loadItems(), loadClaims(), loadUsers()]);
}

async function loadStats() {
  try {
    const data = await api.get('/admin/stats');
    const s = data.data;
    const categories = Object.entries(s.itemsPerCategory)
      .filter(([, count]) => count > 0)
      .map(([name, count]) => `<li><span>${escapeHtml(name.replace(/-/g, ' '))}</span><strong>${count}</strong></li>`)
      .join('');

    stats.innerHTML = `
      <div class="stats-grid">
        ${statCard('Total items', s.totalItems)}
        ${statCard('Lost', s.lost)}
        ${statCard('Found', s.found)}
        ${statCard('Resolved', s.resolved)}
        ${statCard('Pending claims', s.pendingClaims)}
        ${statCard('Users', s.totalUsers)}
      </div>
      <div class="card category-list">
        <h3>Items per category</h3>
        <ul>${categories || '<li>No items yet</li>'}</ul>
      </div>
    `;
  } catch (error) {
    showState(stats, 'error', 'Statistics could not be loaded.');
  }
}

function statCard(label, value) {
  return `<div class="stat-card"><span>${escapeHtml(label)}</span><strong>${value}</strong></div>`;
}

async function loadItems() {
  showState(items, 'loading', 'Loading listings...');
  try {
    const data = await api.get('/admin/items?limit=50');
    const rows = data.data.items;

    if (!rows.length) {
      showState(items, 'empty', 'No listings yet.');
      return;
    }

    items.innerHTML = `
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Item</th><th>Owner</th><th>Type</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          ${rows.map((item) => `
            <tr>
              <td><a href="pages/item.html?id=${encodeURIComponent(item._id)}">${escapeHtml(item.title)}</a></td>
              <td>${escapeHtml(item.owner?.name || '')}</td>
              <td>${badge(item.type)}</td>
              <td>${formatDate(item.date)}</td>
              <td>
                <select data-item-status="${item._id}" aria-label="Status for ${escapeHtml(item.title)}">
                  <option value="open" ${item.status === 'open' ? 'selected' : ''}>open</option>
                  <option value="resolved" ${item.status === 'resolved' ? 'selected' : ''}>resolved</option>
                </select>
              </td>
              <td><button class="link-button link-button--danger" type="button" data-delete-item="${item._id}">Delete</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table></div>
    `;
  } catch (error) {
    showState(items, 'error', 'Listings could not be loaded.');
  }
}

async function loadClaims() {
  showState(claims, 'loading', 'Loading claims...');
  try {
    const filter = claimFilter.value ? `?status=${claimFilter.value}&limit=50` : '?limit=50';
    const data = await api.get(`/admin/claims${filter}`);
    const rows = data.data.claims;

    if (!rows.length) {
      showState(claims, 'empty', 'No claims match this filter.');
      return;
    }

    claims.innerHTML = `
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Item</th><th>Claimant</th><th>Message</th><th>Date</th><th>Status</th></tr></thead>
        <tbody>
          ${rows.map((claim) => `
            <tr>
              <td>${escapeHtml(claim.item?.title || 'Item removed')}</td>
              <td>${escapeHtml(claim.claimant?.name || '')}</td>
              <td class="table__message">${escapeHtml(claim.message)}</td>
              <td>${formatDate(claim.createdAt)}</td>
              <td>
                <select data-claim-status="${claim._id}" aria-label="Status for claim on ${escapeHtml(claim.item?.title || 'item')}">
                  <option value="pending" ${claim.status === 'pending' ? 'selected' : ''}>pending</option>
                  <option value="approved" ${claim.status === 'approved' ? 'selected' : ''}>approved</option>
                  <option value="rejected" ${claim.status === 'rejected' ? 'selected' : ''}>rejected</option>
                </select>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table></div>
    `;
  } catch (error) {
    showState(claims, 'error', 'Claims could not be loaded.');
  }
}

async function loadUsers() {
  showState(users, 'loading', 'Loading users...');
  try {
    const data = await api.get('/admin/users');
    const rows = data.data.users;

    users.innerHTML = `
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Role</th><th>Action</th></tr></thead>
        <tbody>
          ${rows.map((row) => `
            <tr>
              <td>${escapeHtml(row.name)}</td>
              <td>${escapeHtml(row.email)}</td>
              <td>${formatDate(row.createdAt)}</td>
              <td>
                <select data-user-role="${row._id}" aria-label="Role for ${escapeHtml(row.name)}" ${row._id === user._id ? 'disabled' : ''}>
                  <option value="user" ${row.role === 'user' ? 'selected' : ''}>user</option>
                  <option value="admin" ${row.role === 'admin' ? 'selected' : ''}>admin</option>
                </select>
              </td>
              <td>
                ${row._id === user._id
                  ? '<span class="muted">You</span>'
                  : `<button class="link-button link-button--danger" type="button" data-delete-user="${row._id}">Delete</button>`}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table></div>
    `;
  } catch (error) {
    showState(users, 'error', 'Users could not be loaded.');
  }
}

async function runAction(action, successText) {
  clearMessage(message);
  try {
    await action();
    showMessage(message, 'success', successText);
    await load();
  } catch (error) {
    showMessage(message, 'error', error.message);
  }
}

items.addEventListener('change', (event) => {
  const select = event.target.closest('[data-item-status]');
  if (!select) return;
  runAction(() => api.patch(`/admin/items/${select.dataset.itemStatus}/status`, { status: select.value }), 'Item status updated.');
});

claims.addEventListener('change', (event) => {
  const select = event.target.closest('[data-claim-status]');
  if (!select) return;
  runAction(() => api.patch(`/admin/claims/${select.dataset.claimStatus}/status`, { status: select.value }), 'Claim status updated.');
});

users.addEventListener('change', (event) => {
  const select = event.target.closest('[data-user-role]');
  if (!select) return;
  runAction(() => api.patch(`/admin/users/${select.dataset.userRole}/role`, { role: select.value }), 'User role updated.');
});

items.addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete-item]');
  if (!button || !confirmAction('Delete this listing and its claims?')) return;
  runAction(() => api.del(`/admin/items/${button.dataset.deleteItem}`), 'Listing deleted.');
});

users.addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete-user]');
  if (!button || !confirmAction('Delete this user, their listings and their claims?')) return;
  runAction(() => api.del(`/admin/users/${button.dataset.deleteUser}`), 'User deleted.');
});

claimFilter.addEventListener('change', loadClaims);

load();
