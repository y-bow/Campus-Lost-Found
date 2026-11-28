const STORAGE_KEY = 'clf_theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function storedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

function preferredTheme() {
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

export function currentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme) {
  const resolved = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = resolved;

  document.querySelectorAll('[data-action="theme"]').forEach((button) => {
    const isDark = resolved === 'dark';
    const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
    button.setAttribute('aria-pressed', String(isDark));
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  });
}

export function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';

  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Browsers with storage disabled still get a working in-memory toggle.
  }

  applyTheme(next);
  return next;
}

export function initTheme() {
  applyTheme(storedTheme() || preferredTheme());

  window.matchMedia(DARK_QUERY).addEventListener('change', (event) => {
    if (!storedTheme()) applyTheme(event.matches ? 'dark' : 'light');
  });

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-action="theme"]')) toggleTheme();
  });
}
