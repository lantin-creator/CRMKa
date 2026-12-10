const Theme = window.CRMTheme;

if (Theme) {
  const root = document.documentElement;
  const select = document.getElementById('theme-select');
  const picker = document.getElementById('accent-picker');
  const resetBtn = document.getElementById('accent-reset');

  let transitionTimer;
  function withTransition(change) {
    root.classList.add('theme-transition');
    change();
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => root.classList.remove('theme-transition'), 350);
  }

  function syncControls() {
    if (select) select.value = Theme.getMode();

    const custom = Theme.getAccent();
    if (picker) {
      const themeAccent = getComputedStyle(root).getPropertyValue('--accent').trim();
      picker.value = custom ?? (/^#[0-9a-f]{6}$/i.test(themeAccent) ? themeAccent : '#4f46e5');
    }
    if (resetBtn) resetBtn.hidden = !custom;
  }

  select?.addEventListener('change', () => {
    withTransition(() => {
      Theme.setMode(select.value);
      Theme.applyAccent(Theme.getAccent());
    });
    syncControls();
  });

  picker?.addEventListener('input', () => {
    Theme.setAccent(picker.value);
    if (resetBtn) resetBtn.hidden = false;
  });

  resetBtn?.addEventListener('click', () => {
    Theme.resetAccent();
    syncControls();
    picker?.focus();
  });

  Theme.darkQuery.addEventListener('change', () => {
    if (Theme.getMode() !== 'auto') return;
    withTransition(() => {
      Theme.applyTheme();
      Theme.applyAccent(Theme.getAccent());
    });
    syncControls();
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== Theme.THEME_KEY && event.key !== Theme.ACCENT_KEY) return;
    withTransition(() => {
      Theme.applyTheme();
      Theme.applyAccent(Theme.getAccent());
    });
    syncControls();
  });

  syncControls();
}
