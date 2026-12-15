import { t, onLangChange } from "./i18n.js?v=cg-v47";

const MUTE_STORAGE_KEY = "disassemble_adventure_muted";

let audioCtx = null;
let masterGain = null;
let unlocked = false;
let initialized = false;
let userMuted = readSavedMute();
let tempMuted = false;
let pageHidden = typeof document !== "undefined" ? !!document.hidden : false;

function readSavedMute() {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function saveMute(muted) {
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, muted ? "1" : "0");
  } catch {
    return;
  }
}

function effectiveMuted() {
  return userMuted || tempMuted || pageHidden;
}

function syncMasterGain() {
  if (!audioCtx || !masterGain) return;
  try {
    masterGain.gain.setValueAtTime(effectiveMuted() ? 0 : 0.25, audioCtx.currentTime);
  } catch {
    return;
  }
}

function ensureContext() {
  if (!unlocked) return null;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = effectiveMuted() ? 0 : 0.25;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    syncMasterGain();
    return audioCtx;
  } catch {
    return null;
  }
}

function unlockAudio() {
  if (!unlocked) {
    unlocked = true;
  }
  ensureContext();
}

function tone({ freq = 440, endFreq = null, type = "sine", duration = 0.08, gain = 0.22, delay = 0 } = {}) {
  if (effectiveMuted()) return;
  const ctx = ensureContext();
  if (!ctx || !masterGain) return;
  try {
    const start = ctx.currentTime + delay;
    const stop = start + duration;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), stop);
    }
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), start + Math.min(0.015, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, stop);
    osc.connect(env);
    env.connect(masterGain);
    osc.start(start);
    osc.stop(stop + 0.01);
  } catch {
    return;
  }
}

function noiseBurst({ duration = 0.05, gain = 0.14, delay = 0, filterFreq = 1200 } = {}) {
  if (effectiveMuted()) return;
  const ctx = ensureContext();
  if (!ctx || !masterGain) return;
  try {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    const env = ctx.createGain();
    const start = ctx.currentTime + delay;
    env.gain.setValueAtTime(gain, start);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(env);
    env.connect(masterGain);
    source.start(start);
  } catch {
    return;
  }
}

export function playClick() {
  tone({ freq: 620, endFreq: 420, type: "triangle", duration: 0.045, gain: 0.18 });
}

export function playStep() {
  tone({ freq: 340, endFreq: 480, type: "sine", duration: 0.06, gain: 0.16 });
}

export function playDice() {
  for (let i = 0; i < 4; i++) {
    tone({ freq: 240 + i * 70, endFreq: 180 + i * 50, type: "triangle", duration: 0.055, gain: 0.16, delay: i * 0.075 });
    noiseBurst({ duration: 0.04, gain: 0.1, delay: i * 0.075, filterFreq: 1500 });
  }
}

export function playDismantle() {
  tone({ freq: 480, endFreq: 210, type: "sawtooth", duration: 0.09, gain: 0.15 });
  noiseBurst({ duration: 0.05, gain: 0.12, delay: 0.01, filterFreq: 950 });
}

export function playAssemble() {
  tone({ freq: 440, type: "triangle", duration: 0.07, gain: 0.2, delay: 0 });
  tone({ freq: 660, type: "triangle", duration: 0.11, gain: 0.22, delay: 0.06 });
}

export function playVictory() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    tone({ freq, type: "triangle", duration: i === notes.length - 1 ? 0.22 : 0.1, gain: 0.22, delay: i * 0.08 });
  });
}

export function playError() {
  tone({ freq: 260, endFreq: 165, type: "sawtooth", duration: 0.13, gain: 0.16 });
  tone({ freq: 195, endFreq: 140, type: "sawtooth", duration: 0.15, gain: 0.14, delay: 0.1 });
}

export function playLaser() {
  tone({ freq: 920, endFreq: 220, type: "sawtooth", duration: 0.14, gain: 0.18 });
}

export function playShield() {
  tone({ freq: 320, endFreq: 680, type: "sine", duration: 0.16, gain: 0.2 });
}

export function playUnlatch() {
  tone({ freq: 740, endFreq: 980, type: "triangle", duration: 0.045, gain: 0.19, delay: 0 });
  tone({ freq: 1120, endFreq: 1420, type: "sine", duration: 0.06, gain: 0.15, delay: 0.04 });
  noiseBurst({ duration: 0.035, gain: 0.11, delay: 0.01, filterFreq: 2100 });
}

export function playHydraulic() {
  noiseBurst({ duration: 0.16, gain: 0.16, delay: 0, filterFreq: 680 });
  tone({ freq: 210, endFreq: 115, type: "sawtooth", duration: 0.15, gain: 0.14, delay: 0.02 });
  tone({ freq: 145, endFreq: 90, type: "triangle", duration: 0.09, gain: 0.18, delay: 0.13 });
}

const SFX_MAP = {
  click: playClick,
  step: playStep,
  dice: playDice,
  dismantle: playDismantle,
  assemble: playAssemble,
  victory: playVictory,
  error: playError,
  laser: playLaser,
  shield: playShield,
  unlatch: playUnlatch,
  hydraulic: playHydraulic
};

export function play(name) {
  SFX_MAP[name]?.();
}

export function updateMuteButtonUI() {
  const muteButton = document.querySelector("#mute-toggle");
  if (!muteButton) return;
  const muted = userMuted;
  muteButton.setAttribute("aria-pressed", String(muted));
  const icon = muteButton.firstElementChild;
  const label = muteButton.lastElementChild;
  if (icon) icon.textContent = muted ? "🔇" : "🔊";
  if (label && label !== icon) label.textContent = t(muted ? "已静音" : "静音");
  muteButton.setAttribute("aria-label", t(muted ? "取消静音" : "静音"));
}

export function isMuted() {
  return userMuted;
}

export function setMuted(muted) {
  userMuted = Boolean(muted);
  saveMute(userMuted);
  syncMasterGain();
  updateMuteButtonUI();
}

export function setTempMuted(muted) {
  tempMuted = Boolean(muted);
  syncMasterGain();
}

export function initAudio() {
  if (initialized) {
    updateMuteButtonUI();
    return;
  }
  initialized = true;

  const handleFirstGesture = () => {
    unlockAudio();
  };
  window.addEventListener("pointerdown", handleFirstGesture, { passive: true });
  window.addEventListener("keydown", handleFirstGesture, { passive: true });

  const muteButton = document.querySelector("#mute-toggle");
  muteButton?.addEventListener("click", () => {
    unlockAudio();
    setMuted(!userMuted);
    if (!userMuted) {
      playClick();
    }
  });

  onLangChange(() => {
    updateMuteButtonUI();
  });

  const syncVisibilityAudio = () => {
    pageHidden = !!document.hidden;
    syncMasterGain();
    if (!audioCtx) return;
    if (pageHidden && audioCtx.state === "running") {
      audioCtx.suspend().catch(() => {});
    } else if (!pageHidden && unlocked && !effectiveMuted() && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  };
  document.addEventListener("visibilitychange", syncVisibilityAudio);
  window.addEventListener("pagehide", () => {
    pageHidden = true;
    syncMasterGain();
    if (audioCtx && audioCtx.state === "running") audioCtx.suspend().catch(() => {});
  });

  updateMuteButtonUI();
}

window.AUDIO_MANAGER = {
  initAudio,
  play,
  playClick,
  playStep,
  playDice,
  playDismantle,
  playAssemble,
  playVictory,
  playError,
  playLaser,
  playShield,
  isMuted,
  setMuted,
  setTempMuted
};
