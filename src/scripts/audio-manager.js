import { t, onLangChange } from "./i18n.js?v=cg-v53";

const MUTE_STORAGE_KEY = "disassemble_adventure_muted";
const BGM_STORAGE_KEY = "disassemble_adventure_bgm";

let audioCtx = null;
let masterGain = null;
let bgmGain = null;
let bgmFilter = null;
let bgmDelay = null;
let bgmFeedback = null;
let unlocked = false;
let initialized = false;
let userMuted = readSavedMute();
let bgmEnabled = readSavedBgm();
let tempMuted = false;
let pageHidden = typeof document !== "undefined" ? !!document.hidden : false;
let bgmScene = "island";
let bgmTimer = 0;
let bgmStep = 0;

function readSavedMute() {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function readSavedBgm() {
  try {
    return localStorage.getItem(BGM_STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
}

function saveMute(muted) {
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, muted ? "1" : "0");
  } catch {
    return;
  }
}

function saveBgm(enabled) {
  try {
    localStorage.setItem(BGM_STORAGE_KEY, enabled ? "1" : "0");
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
      bgmFilter = audioCtx.createBiquadFilter();
      bgmFilter.type = "lowpass";
      bgmFilter.frequency.value = 2100;
      bgmFilter.Q.value = 0.7;
      bgmGain = audioCtx.createGain();
      bgmGain.gain.value = bgmEnabled ? 0.38 : 0;
      bgmDelay = audioCtx.createDelay(0.6);
      bgmDelay.delayTime.value = 0.24;
      bgmFeedback = audioCtx.createGain();
      bgmFeedback.gain.value = 0.22;
      bgmFilter.connect(bgmGain);
      bgmFilter.connect(bgmDelay);
      bgmDelay.connect(bgmFeedback);
      bgmFeedback.connect(bgmDelay);
      bgmDelay.connect(bgmGain);
      bgmGain.connect(masterGain);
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
  startBgmLoop();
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

const BGM_THEMES = {
  island: {
    stepMs: 340,
    filterFreq: 1950,
    chords: {
      0: [60, 64, 67, 71],
      8: [57, 60, 64, 67],
      16: [53, 57, 60, 64],
      24: [55, 59, 62, 67]
    },
    bass: { 0: 48, 8: 45, 16: 41, 24: 43 },
    lead: [
      72, null, 76, 79, null, 76, 74, null,
      72, null, 76, null, 79, 81, 76, null,
      77, null, 76, 72, null, 74, 72, null,
      74, null, 79, 76, null, 74, 71, null
    ],
    leadType: "sine",
    leadDur: 0.44,
    leadGain: 0.14
  },
  explore: {
    stepMs: 285,
    filterFreq: 2150,
    chords: {
      0: [50, 57, 60, 64],
      8: [48, 55, 59, 64],
      16: [46, 53, 57, 62],
      24: [45, 52, 55, 62]
    },
    bass: { 0: 38, 8: 36, 16: 34, 24: 33 },
    lead: [
      62, null, 69, null, 65, 67, 69, null,
      64, null, 67, 72, null, 71, 67, null,
      65, null, 70, null, 69, 65, 62, null,
      64, null, 67, 69, null, 64, 62, null
    ],
    leadType: "triangle",
    leadDur: 0.24,
    leadGain: 0.13,
    hatOff: true
  },
  hangar: {
    stepMs: 310,
    filterFreq: 1750,
    chords: {
      0: [57, 60, 64, 71],
      8: [53, 57, 60, 64],
      16: [52, 55, 59, 62],
      24: [55, 59, 62, 67]
    },
    bass: { 0: 45, 4: 45, 8: 41, 12: 41, 16: 40, 20: 40, 24: 43, 28: 43 },
    lead: [
      76, null, null, 72, null, 74, null, null,
      72, null, null, 69, null, 72, null, null,
      71, null, null, 67, null, 71, null, null,
      74, null, 79, null, 76, null, 74, null
    ],
    leadType: "sine",
    leadDur: 0.34,
    leadGain: 0.12
  },
  battle: {
    stepMs: 110,
    filterFreq: 3100,
    chords: {
      0: [52, 59, 64],
      8: [48, 55, 60],
      16: [50, 57, 62],
      24: [47, 54, 59]
    },
    bass: {
      0: 40, 2: 52, 4: 40, 6: 52, 8: 36, 10: 48, 12: 36, 14: 48,
      16: 38, 18: 50, 20: 38, 22: 50, 24: 35, 26: 47, 28: 35, 30: 47
    },
    bassType: "sawtooth",
    bassGain: 0.105,
    lead: [
      64, 67, 71, 74, 76, null, 74, 71,
      72, null, 71, 67, 64, 67, 71, null,
      66, 69, 74, 76, 78, null, 74, 71,
      71, null, 69, 66, 67, 71, 76, null
    ],
    leadType: "sawtooth",
    leadDur: 0.14,
    leadGain: 0.11,
    drums: true
  }
};

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function bgmCanPlay() {
  return unlocked && bgmEnabled && !effectiveMuted() && audioCtx && audioCtx.state === "running" && bgmFilter;
}

function bgmPad(notes, dur = 2.0, gain = 0.036) {
  if (!bgmCanPlay() || !notes?.length) return;
  try {
    const start = audioCtx.currentTime;
    const stop = start + dur;
    notes.forEach((m) => {
      const f = midiToFreq(m);
      [-5, 5].forEach((detune) => {
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, start);
        osc.detune.setValueAtTime(detune, start);
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(gain * 0.55, start + 0.22);
        env.gain.exponentialRampToValueAtTime(0.0001, stop);
        osc.connect(env);
        env.connect(bgmFilter);
        osc.start(start);
        osc.stop(stop + 0.02);
      });
    });
  } catch {
    return;
  }
}

function bgmLead(midi, dur = 0.34, gain = 0.13, type = "sine") {
  if (!bgmCanPlay() || midi == null) return;
  try {
    const start = audioCtx.currentTime;
    const stop = start + dur;
    const f = midiToFreq(midi);
    const osc = audioCtx.createOscillator();
    const over = audioCtx.createOscillator();
    const env = audioCtx.createGain();
    osc.type = type === "sine" ? "triangle" : type;
    over.type = "sine";
    osc.frequency.setValueAtTime(f, start);
    over.frequency.setValueAtTime(f * 2, start);
    const overGain = audioCtx.createGain();
    overGain.gain.value = type === "sawtooth" ? 0.25 : 0.18;
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, stop);
    osc.connect(env);
    over.connect(overGain);
    overGain.connect(env);
    env.connect(bgmFilter);
    osc.start(start);
    over.start(start);
    osc.stop(stop + 0.02);
    over.stop(stop + 0.02);
  } catch {
    return;
  }
}

function bgmBass(midi, dur = 0.26, gain = 0.11, type = "triangle") {
  if (!bgmCanPlay() || midi == null) return;
  try {
    const start = audioCtx.currentTime;
    const stop = start + dur;
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midiToFreq(midi), start);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, stop);
    osc.connect(env);
    env.connect(bgmFilter);
    osc.start(start);
    osc.stop(stop + 0.02);
  } catch {
    return;
  }
}

function bgmDrum(kind) {
  if (!bgmCanPlay()) return;
  try {
    const start = audioCtx.currentTime;
    if (kind === "kick") {
      const osc = audioCtx.createOscillator();
      const env = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(145, start);
      osc.frequency.exponentialRampToValueAtTime(42, start + 0.11);
      env.gain.setValueAtTime(0.001, start);
      env.gain.linearRampToValueAtTime(0.24, start + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);
      osc.connect(env);
      env.connect(bgmFilter);
      osc.start(start);
      osc.stop(start + 0.15);
    } else if (kind === "snare") {
      const len = Math.max(1, Math.floor(audioCtx.sampleRate * 0.11));
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1850;
      const env = audioCtx.createGain();
      env.gain.setValueAtTime(0.14, start);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
      src.connect(bp);
      bp.connect(env);
      env.connect(bgmFilter);
      src.start(start);
      const body = audioCtx.createOscillator();
      const bEnv = audioCtx.createGain();
      body.type = "triangle";
      body.frequency.setValueAtTime(195, start);
      body.frequency.exponentialRampToValueAtTime(110, start + 0.06);
      bEnv.gain.setValueAtTime(0.12, start);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, start + 0.07);
      body.connect(bEnv);
      bEnv.connect(bgmFilter);
      body.start(start);
      body.stop(start + 0.08);
    } else {
      const len = Math.max(1, Math.floor(audioCtx.sampleRate * 0.028));
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const hp = audioCtx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 5600;
      const env = audioCtx.createGain();
      env.gain.setValueAtTime(0.045, start);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.028);
      src.connect(hp);
      hp.connect(env);
      env.connect(bgmFilter);
      src.start(start);
    }
  } catch {
    return;
  }
}

function tickBgmStep() {
  if (!bgmCanPlay()) return;
  const theme = BGM_THEMES[bgmScene] || BGM_THEMES.island;
  const step = bgmStep % 32;
  bgmStep = (bgmStep + 1) % 32;
  if (bgmFilter) {
    try { bgmFilter.frequency.setTargetAtTime(theme.filterFreq, audioCtx.currentTime, 0.08); } catch {}
  }
  const chord = theme.chords[step];
  if (chord) bgmPad(chord, (theme.stepMs * 7.6) / 1000, bgmScene === "battle" ? 0.028 : 0.038);
  const bassNote = theme.bass?.[step];
  if (bassNote != null) bgmBass(bassNote, (theme.stepMs * (bgmScene === "battle" ? 1.7 : 5.5)) / 1000, theme.bassGain || 0.11, theme.bassType || "triangle");
  const leadNote = theme.lead?.[step];
  if (leadNote != null) bgmLead(leadNote, theme.leadDur, theme.leadGain, theme.leadType);
  if (theme.hatOff && step % 4 === 2) bgmDrum("hat");
  if (theme.drums) {
    if (step % 4 === 0 || step === 14 || step === 30) bgmDrum("kick");
    if (step % 8 === 4) bgmDrum("snare");
    if (step % 2 === 1) bgmDrum("hat");
  }
}

function stopBgmLoop() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = 0;
  }
}

function startBgmLoop() {
  stopBgmLoop();
  if (!unlocked || !bgmEnabled || effectiveMuted()) return;
  const theme = BGM_THEMES[bgmScene] || BGM_THEMES.island;
  tickBgmStep();
  bgmTimer = window.setInterval(tickBgmStep, theme.stepMs);
}

export function setBgmScene(sceneName = "island") {
  const next = BGM_THEMES[sceneName] ? sceneName : "island";
  if (next === bgmScene) return;
  bgmScene = next;
  bgmStep = 0;
  if (bgmGain && audioCtx) {
    try {
      const now = audioCtx.currentTime;
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setTargetAtTime(bgmEnabled ? 0.04 : 0, now, 0.06);
      bgmGain.gain.setTargetAtTime(bgmEnabled ? 0.36 : 0, now + 0.14, 0.14);
    } catch {}
  }
  if (unlocked && bgmEnabled && !effectiveMuted()) startBgmLoop();
}

export function isBgmEnabled() {
  return bgmEnabled;
}

export function updateBgmButtonUI() {
  const btn = document.querySelector("#bgm-toggle");
  if (!btn) return;
  btn.setAttribute("aria-pressed", String(bgmEnabled));
  const label = btn.querySelector("span[data-i18n], span:last-child");
  if (label) label.textContent = t(bgmEnabled ? "背景音乐：开" : "背景音乐：关");
}

export function setBgmEnabled(enabled) {
  bgmEnabled = Boolean(enabled);
  saveBgm(bgmEnabled);
  if (bgmGain && audioCtx) {
    try { bgmGain.gain.setTargetAtTime(bgmEnabled ? 0.36 : 0, audioCtx.currentTime, 0.08); } catch {}
  }
  if (bgmEnabled) startBgmLoop();
  else stopBgmLoop();
  updateBgmButtonUI();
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
  if (effectiveMuted()) stopBgmLoop();
  else startBgmLoop();
  updateMuteButtonUI();
}

export function setTempMuted(muted) {
  tempMuted = Boolean(muted);
  syncMasterGain();
  if (effectiveMuted()) stopBgmLoop();
  else startBgmLoop();
}

export function initAudio() {
  if (initialized) {
    updateMuteButtonUI();
    updateBgmButtonUI();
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

  const bgmButton = document.querySelector("#bgm-toggle");
  bgmButton?.addEventListener("click", () => {
    unlockAudio();
    setBgmEnabled(!bgmEnabled);
    playClick();
  });

  onLangChange(() => {
    updateMuteButtonUI();
    updateBgmButtonUI();
  });

  const syncVisibilityAudio = () => {
    pageHidden = !!document.hidden;
    syncMasterGain();
    if (!audioCtx) return;
    if (pageHidden) {
      stopBgmLoop();
      if (audioCtx.state === "running") audioCtx.suspend().catch(() => {});
    } else if (unlocked && !effectiveMuted()) {
      const resumeP = audioCtx.state === "suspended" ? audioCtx.resume() : Promise.resolve();
      resumeP.then(() => startBgmLoop()).catch(() => {});
    }
  };
  document.addEventListener("visibilitychange", syncVisibilityAudio);
  window.addEventListener("pagehide", () => {
    pageHidden = true;
    stopBgmLoop();
    syncMasterGain();
    if (audioCtx && audioCtx.state === "running") audioCtx.suspend().catch(() => {});
  });

  updateMuteButtonUI();
  updateBgmButtonUI();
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
  setTempMuted,
  setBgmScene,
  isBgmEnabled,
  setBgmEnabled
};
