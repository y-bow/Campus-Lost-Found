import { login } from '../auth.js';
import { renderLayout } from '../layout.js';
import { validateLogin, hasErrors } from '../validators.js';
import { clearMessage, showFormErrors, showMessage } from '../ui.js';

renderLayout();

const banner = document.getElementById('session-banner');
if (sessionStorage.getItem('clf_expired')) {
  banner.textContent = 'Your session expired. Please log in again.';
  banner.hidden = false;
  sessionStorage.removeItem('clf_expired');
}

const form = document.getElementById('login-form');
const box = document.getElementById('login-message');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(box);

  const values = Object.fromEntries(new FormData(form));
  const errors = validateLogin(values);
  showFormErrors(form, errors);
  if (hasErrors(errors)) return;

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Logging in...';

  try {
    await login(values.email.trim(), values.password);
    const next = new URLSearchParams(location.search).get('next');
    const safeNext = next && !next.startsWith('//') && !/^[a-z]+:/i.test(next) ? next : 'pages/dashboard.html';
    location.href = safeNext;
  } catch (error) {
    showMessage(box, 'error', error.message);
    button.disabled = false;
    button.textContent = 'Log in';
  }
});
