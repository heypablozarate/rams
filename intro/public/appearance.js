(() => {
  'use strict';

  const catalogHash = /^#\/(?:$|(?:brand|components|foundations|installation|legal|motion|preview|provenance|review|typography|validation)(?=[/?]|$))/;
  if (location.pathname.replace(/\/$/, '') === '/rams' && catalogHash.test(location.hash)) {
    document.documentElement.dataset.ramsCatalogRedirect = '';
    location.replace('/rams/catalog' + location.search + location.hash);
    return;
  }

  const storageKey = 'rams-edition-appearance';
  const modes = ['system', 'light', 'dark'];
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const listeners = new Set();

  function readPreference() {
    try {
      const saved = localStorage.getItem(storageKey);
      return modes.includes(saved) ? saved : 'system';
    } catch {
      return 'system';
    }
  }

  try {
    const hostedTypography = document.querySelector('link[data-rams-host-typography]');
    if (hostedTypography && localStorage.getItem('rams-edition-typeface') === 'serif') {
      const serif = document.createElement('link');
      serif.rel = 'preload';
      serif.as = 'font';
      serif.type = 'font/woff2';
      serif.crossOrigin = 'anonymous';
      serif.href = new URL('TimelessTextVF.woff2', hostedTypography.href).href;
      document.head.append(serif);
    }
  } catch {
    // Storage can be unavailable. The default typeface is already preloaded.
  }

  let mode = readPreference();
  function applyAppearance() {
    const dark = mode === 'dark' || (mode === 'system' && media.matches);
    const resolved = dark ? 'dark' : 'light';
    root.dataset.theme = resolved;
    root.classList.toggle('dark', dark);
    root.style.colorScheme = resolved;
  }
  function setMode(value) {
    if (mode === value || !modes.includes(value)) return;
    mode = value;
    applyAppearance();
    listeners.forEach(listener => listener());
  }

  applyAppearance();
  media.addEventListener('change', applyAppearance);
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) setMode(readPreference());
  });
  window.ramsAppearance = {
    getMode: () => mode,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    select(value) {
      if (!modes.includes(value)) return;
      setMode(value);
      try {
        localStorage.setItem(storageKey, value);
      } catch {
        // The preference is still active for the current document.
      }
    }
  };
})();
