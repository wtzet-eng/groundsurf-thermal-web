(() => {
  const root = document.documentElement;
  const key = root.dataset.themeKey || 'groundsurf_theme';
  const system = matchMedia('(prefers-color-scheme: dark)');
  let choice;
  function read() {
    try { choice = localStorage.getItem(key); } catch {}
  }
  function apply() {
    const dark = choice === 'dark' || (choice !== 'light' && system.matches);
    root.dataset.appearance = dark ? 'dark' : 'light';
    root.style.colorScheme = root.dataset.appearance;
    for (const button of document.querySelectorAll('[data-theme-toggle]')) {
      button.textContent = dark ? 'Light mode' : 'Dark mode';
      button.setAttribute('aria-label', 'Switch to ' + button.textContent.toLowerCase());
    }
  }
  read(); apply();
  document.addEventListener('DOMContentLoaded', apply);
  system.addEventListener('change', apply);
  window.addEventListener('pageshow', () => { read(); apply(); });
  window.addEventListener('storage', e => { if (!e.key || e.key === key) { read(); apply(); } });
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-theme-toggle]')) return;
    choice = root.dataset.appearance === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(key, choice); } catch {}
    apply();
  });
})();