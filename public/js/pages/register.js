import { register } from '../auth.js';
import { renderLayout } from '../layout.js';
import { validateRegister, hasErrors } from '../validators.js';
import { clearMessage, showFormErrors, showMessage } from '../ui.js';

renderLayout();

const form = document.getElementById('register-form');
const box = document.getElementById('register-message');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(box);

  const values = Object.fromEntries(new FormData(form));
  const errors = validateRegister(values);
  showFormErrors(form, errors);
  if (hasErrors(errors)) return;

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Creating account...';

  try {
    await register(values.name.trim(), values.email.trim(), values.password);
    location.href = 'pages/dashboard.html';
  } catch (error) {
    showMessage(box, 'error', error.message);
    button.disabled = false;
    button.textContent = 'Create account';
  }
});
