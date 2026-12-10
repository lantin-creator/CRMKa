(function () {
  'use strict';

  var THEME_KEY = 'crm-theme';  
  var ACCENT_KEY = 'crm-accent'; 
  var THEMES = ['light', 'dark', 'corporate'];

  var root = document.documentElement;
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function write(key, value) {
    try {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
    } catch (e) { }
  }

  function isHex(value) {
    return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  }

  function hexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function luminance(rgb) {
    function lin(c) {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
  }

  function contrast(a, b) {
    var values = [luminance(a), luminance(b)].sort(function (x, y) { return y - x; });
    return (values[0] + 0.05) / (values[1] + 0.05);
  }

  function mix(rgb, target, amount) {
    return {
      r: Math.round(rgb.r + (target - rgb.r) * amount),
      g: Math.round(rgb.g + (target - rgb.g) * amount),
      b: Math.round(rgb.b + (target - rgb.b) * amount)
    };
  }

  function toHex(rgb) {
    function part(value) { return value.toString(16).padStart(2, '0'); }
    return '#' + part(rgb.r) + part(rgb.g) + part(rgb.b);
  }

  function readableAccent(hex) {
    var rgb = hexToRgb(hex);
    var styles = window.getComputedStyle(root);
    var backgrounds = [styles.getPropertyValue('--bg-1').trim(), styles.getPropertyValue('--bg-2').trim()]
      .filter(isHex).map(hexToRgb);
    if (!backgrounds.length || backgrounds.every(function (bg) { return contrast(rgb, bg) >= 4.5; })) return hex;

    var candidates = [];
    [0, 255].forEach(function (target) {
      for (var step = 1; step <= 100; step += 1) {
        var candidate = mix(rgb, target, step / 100);
        if (backgrounds.every(function (bg) { return contrast(candidate, bg) >= 4.5; })) {
          candidates.push({ amount: step, color: candidate });
          break;
        }
      }
    });
    candidates.sort(function (a, b) { return a.amount - b.amount; });
    return candidates.length ? toHex(candidates[0].color) : hex;
  }

  function readableOn(rgb) {
    function lin(c) {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }
    var lightness = 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
    return lightness > 0.179 ? '#111827' : '#ffffff';
  }

  function getMode() {
    var saved = read(THEME_KEY);
    return THEMES.indexOf(saved) !== -1 ? saved : 'auto';
  }

  function resolveTheme(mode) {
    if (mode === 'auto') return darkQuery.matches ? 'dark' : 'light';
    return mode;
  }

  function applyTheme() {
    var theme = resolveTheme(getMode());
    root.setAttribute('data-theme', theme);
    return theme;
  }

  function setMode(mode) {
    write(THEME_KEY, THEMES.indexOf(mode) !== -1 ? mode : null);
    return applyTheme();
  }

  function getAccent() {
    var saved = read(ACCENT_KEY);
    return isHex(saved) ? saved.toLowerCase() : null;
  }

  function applyAccent(hex) {
    var style = root.style;
    if (!isHex(hex)) {
      style.removeProperty('--accent');
      style.removeProperty('--accent-rgb');
      style.removeProperty('--on-accent');
      style.removeProperty('--accent-text');
      return;
    }
    var rgb = hexToRgb(hex);
    style.setProperty('--accent', hex);
    style.setProperty('--accent-rgb', rgb.r + ', ' + rgb.g + ', ' + rgb.b);
    style.setProperty('--on-accent', readableOn(rgb));
    style.setProperty('--accent-text', readableAccent(hex));
  }

  function setAccent(hex) {
    if (!isHex(hex)) return;
    hex = hex.toLowerCase();
    write(ACCENT_KEY, hex);
    applyAccent(hex);
  }

  function resetAccent() {
    write(ACCENT_KEY, null);
    applyAccent(null);
  }

  window.CRMTheme = {
    THEME_KEY: THEME_KEY,
    ACCENT_KEY: ACCENT_KEY,
    darkQuery: darkQuery,
    getMode: getMode,
    setMode: setMode,
    applyTheme: applyTheme,
    getAccent: getAccent,
    setAccent: setAccent,
    applyAccent: applyAccent,
    resetAccent: resetAccent,
    hexToRgb: hexToRgb
  };
  applyTheme();
  applyAccent(getAccent());
})();
