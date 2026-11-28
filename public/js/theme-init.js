(function () {
  var saved;
  try {
    saved = localStorage.getItem('clf_theme');
  } catch (error) {
    saved = null;
  }

  document.documentElement.dataset.theme =
    saved === 'dark' || saved === 'light'
      ? saved
      : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
})();
