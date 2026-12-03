const STORAGE_KEY = 'disassemble_adventure_lang';
const SUPPORTED_LANGS = ['zh', 'en'];
const FALLBACK_LANG = 'en';
const LANG_LABELS = { zh: '中文', en: 'EN' };
let currentLang = 'zh';
let dictionary = {};

function normalizeLang(value) {
  const base = String(value || '').toLowerCase().split('-')[0];
  return SUPPORTED_LANGS.includes(base) ? base : null;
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
  return readSavedLang() || normalizeLang(navigator.language) || FALLBACK_LANG;
}

async function loadDictionary(lang) {
  if (lang === 'zh') {
    return {};
  }
  try {
    const response = await fetch(`locales/${lang}.json`);
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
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
}

function bindLangToggle() {
  document.querySelector('#lang-toggle')?.addEventListener('click', () => {
    const index = SUPPORTED_LANGS.indexOf(currentLang);
    setLang(SUPPORTED_LANGS[(index + 1) % SUPPORTED_LANGS.length]);
  });
}

export function t(text) {
  if (currentLang === 'zh') {
    return text;
  }
  return Object.hasOwn(dictionary, text) ? dictionary[text] : text;
}

export function getLang() {
  return currentLang;
}

export async function setLang(lang) {
  const nextLang = normalizeLang(lang) || FALLBACK_LANG;
  saveLang(nextLang);
  await applyLang(nextLang);
}

export async function initI18n() {
  bindLangToggle();
  await applyLang(detectLang());
}
