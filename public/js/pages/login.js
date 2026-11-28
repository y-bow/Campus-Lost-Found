import { login, register } from '../auth.js';
import { renderLayout } from '../layout.js';
import { validateLogin, validateRegister, hasErrors } from '../validators.js';
import { clearMessage, showFormErrors, showMessage } from '../ui.js';

renderLayout();

const banner = document.getElementById('session-banner');
if (sessionStorage.getItem('clf_expired')) {
  banner.textContent = 'Your session expired. Please sign in again.';
  banner.hidden = false;
  sessionStorage.removeItem('clf_expired');
}

const form = document.getElementById('login-form');
const box = document.getElementById('login-message');
const button = form.querySelector('button[type="submit"]');
const idleLabel = 'Sign in or create account';
const genericFailure = 'We could not sign you in with those details. Check your password, or try a different email.';

function nextUrl() {
  const next = new URLSearchParams(location.search).get('next');
  return next && !next.startsWith('//') && !/^[a-z]+:/i.test(next)
    ? next
    : 'pages/dashboard.html';
}

function setBusy(label) {
  button.disabled = true;
  button.textContent = label;
}

function setIdle() {
  button.disabled = false;
  button.textContent = idleLabel;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(box);

  const values = Object.fromEntries(new FormData(form));
  const errors = validateLogin(values);
  showFormErrors(form, errors);
  if (hasErrors(errors)) return;

  const email = values.email.trim();
  const password = values.password;
  const name = values.name.trim();

  setBusy('Checking...');

  try {
    await login(email, password);
    location.href = nextUrl();
    return;
  } catch (error) {
    if (error.status !== 401) {
      showMessage(box, 'error', error.message);
      setIdle();
      return;
    }
  }

  const createErrors = validateRegister({ name, email, password });
  if (hasErrors(createErrors)) {
    showFormErrors(form, createErrors);
    showMessage(box, 'error', 'Add your full name and a password of at least 8 characters to create this account.');
    setIdle();
    return;
  }

  setBusy('Creating account...');

  try {
    await register(name, email, password);
    location.href = nextUrl();
  } catch (error) {
    const message = error.code === 'EMAIL_IN_USE' || error.status === 409
      ? genericFailure
      : error.message;
    showMessage(box, 'error', message);
    setIdle();
  }
});
