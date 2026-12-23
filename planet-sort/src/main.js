// @ts-check
/**
 * 星碎归位（Planet Sort）页面入口与 UI 状态绑定
 */

import * as audio from './audio.js';
import * as sdk from './sdk.js';
import { PlanetSortGame } from './game.js';

/** @typedef {import('./levelGen.js').GameMode} GameMode */
/** @typedef {import('./game.js').HudSnapshot} HudSnapshot */

const PROGRESS_KEY = 'planet_sort_progress_v1';

/** @returns {Record<GameMode, number>} */
function loadProgress() {
  /** @type {Record<GameMode, number>} */
  const defaults = { campaign: 1, easy: 1, medium: 1, hard: 1 };
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      campaign: Math.max(1, Number(parsed.campaign) || 1),
      easy: Math.max(1, Number(parsed.easy) || 1),
      medium: Math.max(1, Number(parsed.medium) || 1),
      hard: Math.max(1, Number(parsed.hard) || 1),
    };
  } catch {
    return defaults;
  }
}

/** @param {Record<GameMode, number>} progress */
function saveProgress(progress) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // 忽略存储受限
  }
}

/** @param {string} id */
function mustEl(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element: #${id}`);
  return el;
}

const canvas = /** @type {HTMLCanvasElement} */ (mustEl('game-canvas'));
const levelTitleEl = mustEl('level-title');
const difficultyBadgeEl = mustEl('difficulty-badge');
const progressTextEl = mustEl('progress-text');
const btnRestart = mustEl('btn-restart');
const btnSound = mustEl('btn-sound');
const btnMagnet = /** @type {HTMLButtonElement} */ (mustEl('btn-magnet'));
const btnShuffle = /** @type {HTMLButtonElement} */ (mustEl('btn-shuffle'));
const btnUndo = /** @type {HTMLButtonElement} */ (mustEl('btn-undo'));
const toastEl = mustEl('toast');
const winModal = mustEl('win-modal');
const winSummaryEl = mustEl('win-summary');
const btnNextLevel = mustEl('btn-next-level');
const btnWinReplay = mustEl('btn-win-replay');
const deadlockModal = mustEl('deadlock-modal');
const btnReviveTray = mustEl('btn-revive-tray');
const btnReviveTarget = mustEl('btn-revive-target');
const btnReviveMagnet = mustEl('btn-revive-magnet');
const btnReviveReplay = mustEl('btn-revive-replay');
const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));

/** @type {number | null} */
let toastTimer = null;

/** @param {string} msg */
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove('show');
    toastTimer = null;
  }, 1500);
}

sdk.setSdkToastHandler(showToast);

const progress = loadProgress();
/** @type {GameMode} */
let currentMode = 'campaign';

const MODE_LABELS = {
  campaign: 'Level',
  easy: '简单',
  medium: '中等',
  hard: '困难',
};

/** @param {string} label */
function applyBadgeStyle(label) {
  difficultyBadgeEl.textContent = label;
  difficultyBadgeEl.className = 'badge';
  if (label === '简单') difficultyBadgeEl.classList.add('badge-easy');
  else if (label === '中等') difficultyBadgeEl.classList.add('badge-medium');
  else if (label === '困难') difficultyBadgeEl.classList.add('badge-hard');
  else difficultyBadgeEl.classList.add('badge-fun');
}

function updateSoundIcon() {
  btnSound.textContent = audio.isMuted() ? '🔇' : '🔊';
}

function hideModals() {
  winModal.classList.add('hidden');
  deadlockModal.classList.add('hidden');
}

/** @param {HudSnapshot} hud */
function updateHud(hud) {
  const prefix = MODE_LABELS[hud.mode] ?? 'Level';
  levelTitleEl.textContent = `${prefix} ${hud.level}`;
  applyBadgeStyle(hud.difficultyLabel);
  progressTextEl.textContent = `${hud.completedPlanets}/${hud.totalPlanets}`;
  btnUndo.disabled = !hud.canUndo;
  btnReviveTray.classList.toggle('hidden', hud.lockedTrayCount <= 0);
  btnReviveTarget.classList.toggle('hidden', hud.lockedTargetCount <= 0);
}

const game = new PlanetSortGame(canvas, {
  onHudChange: updateHud,
  onToast: showToast,
  onWin: (hud) => {
    progress[hud.mode] = Math.max(progress[hud.mode], hud.level + 1);
    saveProgress(progress);
    winSummaryEl.textContent = `已完成 ${hud.totalPlanets} 颗目标星球 · 共点击 ${hud.moves} 次`;
    winModal.classList.remove('hidden');
  },
  onDeadlock: () => {
    deadlockModal.classList.remove('hidden');
  },
});

/** @param {GameMode} mode */
function switchMode(mode) {
  currentMode = mode;
  modeButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
  });
  hideModals();
  game.loadLevel(mode, progress[mode]);
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = /** @type {GameMode} */ (btn.getAttribute('data-mode') || 'campaign');
    audio.playTap();
    switchMode(mode);
  });
});

btnRestart.addEventListener('click', () => {
  audio.playTap();
  hideModals();
  game.loadLevel(currentMode, game.level);
});

btnSound.addEventListener('click', () => {
  audio.toggleMute();
  updateSoundIcon();
});

btnMagnet.addEventListener('click', () => {
  game.useMagnet();
});

btnShuffle.addEventListener('click', () => {
  game.useShuffle();
});

btnUndo.addEventListener('click', () => {
  game.useUndo();
});

btnNextLevel.addEventListener('click', () => {
  audio.playTap();
  hideModals();
  game.loadLevel(currentMode, game.level + 1);
});

btnWinReplay.addEventListener('click', () => {
  audio.playTap();
  hideModals();
  game.loadLevel(currentMode, game.level);
});

btnReviveTray.addEventListener('click', async () => {
  const ok = await game.unlockTraySlot();
  if (ok) hideModals();
});

btnReviveTarget.addEventListener('click', async () => {
  const ok = await game.unlockTargetSlot();
  if (ok) hideModals();
});

btnReviveMagnet.addEventListener('click', async () => {
  const ok = await game.useMagnet();
  if (ok) hideModals();
});

btnReviveReplay.addEventListener('click', () => {
  audio.playTap();
  hideModals();
  game.loadLevel(currentMode, game.level);
});

// 初始化启动
updateSoundIcon();
sdk.init().finally(() => {
  game.loadLevel(currentMode, progress[currentMode]);
});
