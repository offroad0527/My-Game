const STORAGE_KEY = 'disassemble_adventure_lang';
const SUPPORTED_LANGS = ['zh', 'en'];
const FALLBACK_LANG = 'en';
const LANG_LABELS = { zh: '中文', en: 'EN' };
const listeners = new Set();
let currentLang = 'zh';
let dictionary = {};
let initialized = false;

function normalizeLang(value) {
  const base = String(value || '').toLowerCase().split('-')[0];
  return SUPPORTED_LANGS.includes(base) ? base : null;
}

function readQueryLang() {
  try {
    return normalizeLang(new URLSearchParams(window.location.search).get('lang'));
  } catch {
    return null;
  }
}

function readSavedLang() {
  try {
    return normalizeLang(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function saveLang(lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    return;
  }
}

function detectLang() {
  return readQueryLang() || readSavedLang() || normalizeLang(navigator.language) || FALLBACK_LANG;
}

async function loadDictionary(lang) {
  if (lang === 'zh') {
    return {};
  }
  try {
    const response = await fetch(`./locales/${lang}.json?v=cg-v1`);
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
}

function interpolate(template, params) {
  if (!params || typeof template !== 'string') {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, key) => (
    Object.hasOwn(params, key) && params[key] !== undefined ? String(params[key]) : match
  ));
}

function applyStaticText() {
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    element.dataset.zh ??= element.textContent;
    element.textContent = t(element.dataset.zh);
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((element) => {
    element.dataset.zhAria ??= element.getAttribute('aria-label');
    element.setAttribute('aria-label', t(element.dataset.zhAria));
  });
  const langLabel = document.querySelector('#lang-label');
  if (langLabel) {
    langLabel.textContent = LANG_LABELS[currentLang];
  }
  document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : currentLang;
}

async function applyLang(lang) {
  dictionary = await loadDictionary(lang);
  currentLang = lang;
  applyStaticText();
  listeners.forEach((listener) => {
    try {
      listener(currentLang);
    } catch (error) {
      console.error('i18n listener error:', error);
    }
  });
  window.dispatchEvent(new CustomEvent('i18n:change', { detail: { lang: currentLang } }));
}

function bindLangToggle() {
  document.querySelector('#lang-toggle')?.addEventListener('click', () => {
    const index = SUPPORTED_LANGS.indexOf(currentLang);
    setLang(SUPPORTED_LANGS[(index + 1) % SUPPORTED_LANGS.length]);
  });
}

export function t(text, params) {
  if (text === null || text === undefined) {
    return '';
  }
  const key = String(text);
  const template = currentLang === 'zh'
    ? key
    : (Object.hasOwn(dictionary, key) ? dictionary[key] : key);
  return interpolate(template, params);
}

export function getLang() {
  return currentLang;
}

export function onLangChange(listener) {
  if (typeof listener !== 'function') {
    return () => {};
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function setLang(lang) {
  const nextLang = normalizeLang(lang) || FALLBACK_LANG;
  saveLang(nextLang);
  await applyLang(nextLang);
}

export async function initI18n() {
  if (!initialized) {
    initialized = true;
    bindLangToggle();
  }
  await applyLang(detectLang());
}

window.I18N = { t, getLang, setLang, onLangChange, initI18n };
window.t = t;
