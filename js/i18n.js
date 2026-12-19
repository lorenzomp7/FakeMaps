// Tiny i18n layer: English is the source language and the fallback; Italian is a translation.
// Language choice: saved choice (drawer selector) > browser language if supported > English.
import en from './i18n/en.js?v=7';
import it from './i18n/it.js?v=7';

const PACKS = { en, it };
export const LANGUAGES = { en: 'English', it: 'Italiano' }; // endonyms, shown in the selector
export const DEFAULT_LANG = 'en';
const STORAGE_KEY = 'pm.lang';

function detect() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (PACKS[saved]) return saved;
  } catch { /* storage unavailable or empty */ }
  const browser = (globalThis.navigator?.languages?.[0] || globalThis.navigator?.language || '').slice(0, 2).toLowerCase();
  return PACKS[browser] ? browser : DEFAULT_LANG;
}

export const LANG = detect();

const missing = new Set();
// t('key', { name: 'x' }): a missing key falls back to English, and is reported once in the console.
export function t(key, params) {
  let s = PACKS[LANG][key];
  if (s === undefined) {
    s = en[key];
    if (!missing.has(key)) { missing.add(key); console.warn(`[i18n] missing "${key}" for "${LANG}"`); }
  }
  if (s === undefined) return key;
  return params ? s.replace(/\{(\w+)\}/g, (m, k) => (k in params ? params[k] : m)) : s;
}
export const hasKey = (key) => key in en;

export function setLang(lang) {
  if (!PACKS[lang] || lang === LANG) return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(lang)); } catch { /* ignore */ }
  location.reload();
}

// Translates the static markup in index.html:
//   data-i18n="key"                     -> textContent
//   data-i18n-attr="aria-label:key,..." -> attributes
export function applyStatic() {
  document.documentElement.lang = LANG;
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'));
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(',').forEach((pair) => {
      const [attr, key] = pair.split(':').map((x) => x.trim());
      el.setAttribute(attr, t(key));
    });
  });
}
