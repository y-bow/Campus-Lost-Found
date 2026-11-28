import { cachedUser, logout } from './auth.js';
import { applyTheme, currentTheme, initTheme } from './theme.js';
import { escapeHtml } from './ui.js';

let listening = false;

initTheme();

function themeToggle() {
  return `
    <div class="nav-dropdown__divider"></div>
    <button class="nav-dropdown__button" type="button" data-action="theme" aria-pressed="false">Dark mode</button>
  `;
}

function closeDropdowns() {
  document.querySelectorAll('.nav-dropdown[open]').forEach((dropdown) => {
    dropdown.open = false;
  });
}

function wordmark() {
  return `
    <span class="brand__wordmark">
      <span class="brand__name">Sai University</span>
      <span class="brand__sub">Lost and Found</span>
    </span>
  `;
}

function campusLinks(user) {
  if (!user) {
    return `
      <p class="nav-dropdown__note">Not signed in yet.</p>
      <a href="pages/login.html">Sign in or create account</a>
      ${themeToggle()}
    `;
  }

  return `
    <p class="nav-dropdown__note">Signed in as ${escapeHtml(user.name)}</p>
    <a href="pages/dashboard.html">My dashboard</a>
    <a href="pages/dashboard.html#my-claims-heading">My claims</a>
    ${user.role === 'admin' ? '<a href="pages/admin.html">Admin dashboard</a>' : ''}
    <button class="nav-dropdown__button" type="button" data-action="logout">Log out</button>
    ${themeToggle()}
  `;
}

export function renderLayout() {
  const user = cachedUser();
  const header = document.getElementById('site-header');
  const footer = document.getElementById('site-footer');

  if (header) {
    header.className = 'site-header';
    header.innerHTML = `
      <div class="shell header__inner">
        <a class="brand" href="./" aria-label="Sai University Lost and Found home">${wordmark()}</a>

        <nav class="primary-nav" aria-label="Primary navigation">
          <a href="pages/browse.html">Browse</a>

          <details class="nav-dropdown">
            <summary>Account</summary>
            <div class="nav-dropdown__menu">
              ${campusLinks(user)}
            </div>
          </details>
        </nav>

        <a class="header-cta" href="pages/report.html">Report an Item</a>
      </div>
    `;

    header.querySelector('[data-action="logout"]')?.addEventListener('click', () => {
      logout();
      location.href = '/';
    });

    header.querySelectorAll('.nav-dropdown').forEach((dropdown) => {
      dropdown.addEventListener('toggle', () => {
        if (!dropdown.open) return;
        header.querySelectorAll('.nav-dropdown').forEach((other) => {
          if (other !== dropdown) other.open = false;
        });
      });
    });
  }

  if (footer) {
    footer.className = 'site-footer';
    footer.innerHTML = `
      <div class="shell footer__grid">
        <div class="footer__column footer__column--address">
          <h2>Sai University</h2>
          <address>
            One Hub Road<br />
            Old Mahabalipuram Road<br />
            Paiyanur, Chennai<br />
            Tamil Nadu 603104
          </address>
          <p>General enquiry: <a href="tel:04471437200">044 7143 7200</a></p>
        </div>

        <div class="footer__column">
          <h3>Quick links</h3>
          <ul>
            <li><a href="pages/browse.html?type=lost">Lost items</a></li>
            <li><a href="pages/browse.html?type=found">Found items</a></li>
            <li><a href="pages/browse.html?status=open">Open reports</a></li>
            <li><a href="pages/browse.html?sort=newest">Latest reports</a></li>
          </ul>
        </div>

        <div class="footer__column">
          <h3>Pages</h3>
          <ul>
            <li><a href="./">Home</a></li>
            <li><a href="pages/browse.html">Browse</a></li>
            <li><a href="pages/report.html">Report an item</a></li>
            <li><a href="pages/dashboard.html">Dashboard</a></li>
            <li><a href="pages/admin.html">Admin</a></li>
          </ul>
        </div>
      </div>

      <div class="shell footer__bottom">
        <p>&copy; ${new Date().getFullYear()} Sai University, Chennai.</p>
        <p>Lost and Found is a campus service for current students and staff.</p>
      </div>
    `;
  }

  applyTheme(currentTheme());

  if (!listening) {
    window.addEventListener('session:changed', renderLayout);
    window.addEventListener('scroll', closeDropdowns, { passive: true });
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.nav-dropdown')) closeDropdowns();
    });
    window.addEventListener('session:expired', () => {
      const banner = document.getElementById('session-banner');
      if (banner) {
        banner.textContent = 'Your session has expired. Please log in again.';
        banner.hidden = false;
      }
    });
    listening = true;
  }
}
