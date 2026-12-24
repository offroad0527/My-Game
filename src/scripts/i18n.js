const STORAGE_KEY = 'disassemble_adventure_lang';
const SUPPORTED_LANGS = ['zh', 'en'];
const FALLBACK_LANG = 'en';
const LANG_LABELS = { zh: '中文', en: 'EN' };

const state = (globalThis.__I18N_STATE__ ||= {
  currentLang: 'en',
  dictionary: {},
  listeners: new Set(),
  initialized: false,
  applyingPromise: null
});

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
  return readQueryLang() || readSavedLang() || normalizeLang(window.SDK_MANAGER?.getPlatformLang?.()) || FALLBACK_LANG;
}

async function loadDictionary(lang) {
  if (lang === 'zh') {
    return {};
  }
  try {
    const url = new URL(`../../locales/${lang}.json?v=cg-v62`, import.meta.url);
    const response = await fetch(url);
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
  document.querySelectorAll('[data-i18n-title]').forEach((element) => {
    element.dataset.zhTitle ??= element.getAttribute('title');
    element.setAttribute('title', t(element.dataset.zhTitle));
  });
  const langLabel = document.querySelector('#lang-label');
  if (langLabel) {
    langLabel.textContent = LANG_LABELS[state.currentLang];
  }
  document.documentElement.lang = state.currentLang === 'zh' ? 'zh-CN' : state.currentLang;
}

async function applyLang(lang) {
  const pending = (async () => {
    const dict = await loadDictionary(lang);
    state.dictionary = dict;
    state.currentLang = lang;
    applyStaticText();
    state.listeners.forEach((listener) => {
      try {
        listener(state.currentLang);
      } catch (error) {
        console.error('i18n listener error:', error);
      }
    });
    window.dispatchEvent(new CustomEvent('i18n:change', { detail: { lang: state.currentLang } }));
  })();
  state.applyingPromise = pending;
  await pending;
}

function bindLangToggle() {
  document.querySelector('#lang-toggle')?.addEventListener('click', () => {
    const index = SUPPORTED_LANGS.indexOf(state.currentLang);
    setLang(SUPPORTED_LANGS[(index + 1) % SUPPORTED_LANGS.length]);
  });
}

export function t(text, params) {
  if (text === null || text === undefined) {
    return '';
  }
  const key = String(text);
  const template = state.currentLang === 'zh'
    ? key
    : (Object.hasOwn(state.dictionary, key) ? state.dictionary[key] : key);
  return interpolate(template, params);
}

export function getLang() {
  return state.currentLang;
}

export function onLangChange(listener) {
  if (typeof listener !== 'function') {
    return () => {};
  }
  state.listeners.add(listener);
  return () => state.listeners.delete(listener);
}

export async function setLang(lang) {
  const nextLang = normalizeLang(lang) || FALLBACK_LANG;
  saveLang(nextLang);
  await applyLang(nextLang);
}

export async function initI18n() {
  if (!state.initialized) {
    state.initialized = true;
    bindLangToggle();
  }
  await applyLang(detectLang());
}

window.I18N = { t, getLang, setLang, onLangChange, initI18n };
window.t = t;
