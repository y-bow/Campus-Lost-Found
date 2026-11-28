import { api } from '../api.js';
import { requireAuth, updateName } from '../auth.js';
import { renderLayout } from '../layout.js';
import { hasErrors, validateName } from '../validators.js';
import {
  badge, clearMessage, confirmAction, escapeHtml,
  formatDate, showFormErrors, showMessage, showState
} from '../ui.js';

renderLayout();
const user = await requireAuth();
if (!user) throw new Error('Redirecting to login');

const message = document.getElementById('dashboard-message');
const listings = document.getElementById('listings-container');
const incoming = document.getElementById('incoming-container');
const myClaims = document.getElementById('my-claims-container');
const profileForm = document.getElementById('profile-form');
const profileName = document.getElementById('profile-name');
const profileSubmit = document.getElementById('profile-submit');

profileName.value = user.name;

profileForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(message);

  const nameError = validateName(profileName.value);
  const errors = nameError ? { name: nameError } : {};
  showFormErrors(profileForm, errors);
  if (hasErrors(errors)) return;

  profileSubmit.disabled = true;
  profileSubmit.textContent = 'Saving...';

  try {
    await updateName(profileName.value.trim());
    showMessage(message, 'success', 'Your display name has been updated.');
  } catch (error) {
    showMessage(message, 'error', error.message);
  } finally {
    profileSubmit.disabled = false;
    profileSubmit.textContent = 'Save name';
  }
});

async function load() {
  for (const container of [listings, incoming, myClaims]) {
    showState(container, 'loading', 'Loading...');
  }

  try {
    const [listingData, myClaimData] = await Promise.all([
      api.get('/items/mine?limit=50'),
      api.get('/claims/mine')
    ]);

    const items = listingData.data.items;
    const claimsOnMyItems = await Promise.all(
      items.map(async (item) => {
        const data = await api.get(`/items/${item._id}/claims`);
        return data.data.claims.map((claim) => ({ ...claim, itemTitle: item.title }));
      })
    );

    renderListings(items);
    renderIncoming(claimsOnMyItems.flat());
    renderMyClaims(myClaimData.data.claims);
  } catch (error) {
    showMessage(message, 'error', error.message);
    for (const container of [listings, incoming, myClaims]) {
      showState(container, 'error', 'This section could not be loaded.');
    }
  }
}

function renderListings(items) {
  if (!items.length) {
    listings.innerHTML = `<div class="state state--empty">You have not reported any items yet. <a href="pages/report.html">Report one now</a>.</div>`;
    return;
  }

  listings.innerHTML = `
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th>Item</th><th>Type</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
        <tbody>
          ${items.map((item) => `
            <tr>
              <td><a href="pages/item.html?id=${encodeURIComponent(item._id)}">${escapeHtml(item.title)}</a></td>
              <td>${badge(item.type)}</td>
              <td>${badge(item.status)}</td>
              <td>${formatDate(item.date)}</td>
              <td class="table__actions">
                <a class="link-button" href="pages/item.html?id=${encodeURIComponent(item._id)}&amp;edit=1">Edit</a>
                <button class="link-button link-button--danger" type="button" data-delete-item="${item._id}">Delete</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderIncoming(claims) {
  if (!claims.length) {
    incoming.innerHTML = '<div class="state state--empty">No one has claimed your items yet.</div>';
    return;
  }

  incoming.innerHTML = `
    <div class="stack">
      ${claims.map((claim) => `
        <article class="card claim-card">
          <div class="claim-card__head">
            <div>
              <h3>${escapeHtml(claim.itemTitle)}</h3>
              <p class="muted">${escapeHtml(claim.claimant?.name || 'Campus member')} &middot; ${formatDate(claim.createdAt)}</p>
            </div>
            ${badge(claim.status)}
          </div>
          <p>${escapeHtml(claim.message)}</p>
          ${claim.status === 'pending' ? `
            <div class="button-row">
              <button class="button button--primary button--small" type="button" data-claim-action="approved" data-claim-id="${claim._id}">Approve</button>
              <button class="button button--quiet button--small" type="button" data-claim-action="rejected" data-claim-id="${claim._id}">Reject</button>
            </div>
          ` : ''}
        </article>
      `).join('')}
    </div>
  `;
}

function renderMyClaims(claims) {
  if (!claims.length) {
    myClaims.innerHTML = '<div class="state state--empty">You have not made any claims yet.</div>';
    return;
  }

  myClaims.innerHTML = `
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th>Item</th><th>Status</th><th>Submitted</th></tr></thead>
        <tbody>
          ${claims.map((claim) => `
            <tr>
              <td><a href="pages/item.html?id=${encodeURIComponent(claim.item?._id)}">${escapeHtml(claim.item?.title || 'Item removed')}</a></td>
              <td>${badge(claim.status)}</td>
              <td>${formatDate(claim.createdAt)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

listings.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-delete-item]');
  if (!button || !confirmAction('Delete this report and all of its claims?')) return;

  clearMessage(message);
  try {
    await api.del(`/items/${button.dataset.deleteItem}`);
    showMessage(message, 'success', 'Report deleted.');
    await load();
  } catch (error) {
    showMessage(message, 'error', error.message);
  }
});

for (const container of [incoming]) {
  container.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-claim-id]');
    if (!button) return;

    clearMessage(message);
    button.disabled = true;
    try {
      await api.patch(`/claims/${button.dataset.claimId}/status`, { status: button.dataset.claimAction });
      showMessage(message, 'success', button.dataset.claimAction === 'approved' ? 'Claim approved and item resolved.' : 'Claim rejected.');
      await load();
    } catch (error) {
      showMessage(message, 'error', error.message);
      button.disabled = false;
    }
  });
}

load();
