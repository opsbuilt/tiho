// Runs before the page paints, so a dark-theme user never sees a white flash.
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem('tiho-theme');
  } catch (e) {}
  if (theme !== 'dark' && theme !== 'light') {
    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = theme;
  // Marks that scripts run, so parts that need them can be shown or held back without a jump.
  document.documentElement.classList.add('js');
})();
