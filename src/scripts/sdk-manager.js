const pauseListeners = new Set();
const accountListeners = new Set();
const DEFAULT_SAVE_KEY = "拆拆奇遇存档-v1";
const PREVIEW_SAVE_KEY = "拆拆奇遇试玩存档-v1";
const activeSaveKey = () => (typeof location !== "undefined" && new URLSearchParams(location.search).get("preview") === "1" ? PREVIEW_SAVE_KEY : DEFAULT_SAVE_KEY);
const cloudKeyFor = (localKey) => (localKey === PREVIEW_SAVE_KEY ? "fw_save_preview_v1" : localKey === DEFAULT_SAVE_KEY ? "fw_save_v1" : localKey);

let ysdk = null;
let yaPlayer = null;
let sdkMode = "mock";
let initialized = false;
let initPromise = null;
let bootFinished = false;
let loadingStopped = false;
let gameplayActive = false;
let gameplayReady = false;
let platformPaused = false;
let adInFlight = false;
let pageHidden = typeof document !== "undefined" ? !!document.hidden : false;
let wasGameplayActiveBeforePause = false;
const bootTimeMs = Date.now();
let lastAdTimeMs = 0;
let cachedUser = null;
let platformLang = null;
const cloudCache = Object.create(null);

function isPausedState() {
  return platformPaused || adInFlight || pageHidden;
}

function notifyPauseChange() {
  const paused = isPausedState();
  pauseListeners.forEach((listener) => {
    try { listener(paused); } catch (error) { console.error("SDK pause listener error:", error); }
  });
  window.dispatchEvent(new CustomEvent("sdk:pause", { detail: { paused } }));
}

function notifyAccountChange() {
  accountListeners.forEach((listener) => {
    try { listener(cachedUser); } catch (error) { console.error("SDK account listener error:", error); }
  });
  window.dispatchEvent(new CustomEvent("sdk:account", { detail: { user: cachedUser } }));
}

function syncAudioAndGameplayOnPause(nextPaused) {
  window.AUDIO_MANAGER?.setTempMuted(nextPaused);
  if (nextPaused) {
    if (gameplayActive) wasGameplayActiveBeforePause = true;
    gameplayStop();
  } else if (wasGameplayActiveBeforePause) {
    wasGameplayActiveBeforePause = false;
    gameplayStart();
  }
  notifyPauseChange();
}

function bindVisibilityListener() {
  if (typeof document === "undefined") return;
  document.addEventListener("visibilitychange", () => {
    const hidden = !!document.hidden;
    if (hidden === pageHidden) return;
    pageHidden = hidden;
    if (hidden) syncAudioAndGameplayOnPause(true);
    else if (!platformPaused && !adInFlight) syncAudioAndGameplayOnPause(false);
  });
}

function isPlayerAuthorized(player) {
  if (!player) return false;
  if (typeof player.isAuthorized === "function") return !!player.isAuthorized();
  return typeof player.getMode === "function" ? player.getMode() !== "lite" : false;
}

async function hydratePlayerAndCloud() {
  if (!ysdk?.getPlayer) return;
  try {
    yaPlayer = await ysdk.getPlayer({ scopes: false });
    if (isPlayerAuthorized(yaPlayer)) {
      cachedUser = {
        username: yaPlayer.getName?.() || "",
        profilePictureUrl: yaPlayer.getPhoto?.("small") || ""
      };
      notifyAccountChange();
    } else {
      cachedUser = null;
    }
    const localKey = activeSaveKey();
    const remoteKey = cloudKeyFor(localKey);
    if (typeof yaPlayer.getData === "function") {
      const data = await yaPlayer.getData([remoteKey]);
      if (data && typeof data[remoteKey] === "string" && data[remoteKey]) {
        cloudCache[localKey] = data[remoteKey];
      }
    }
  } catch (error) {
    console.warn("Yandex getPlayer/getData skipped:", error);
  }
}

export async function initSdk() {
  if (initialized) return sdkMode;
  if (initPromise) return initPromise;
  bindVisibilityListener();

  if (typeof window.YaGames?.init === "function") {
    initPromise = (async () => {
      try {
        ysdk = await Promise.race([
          window.YaGames.init(),
          new Promise((_, reject) => setTimeout(() => reject(new Error("Yandex SDK init timeout")), 2500))
        ]);
        initialized = true;
        sdkMode = "live";
        platformLang = ysdk.environment?.i18n?.lang || null;

        ysdk.on?.("game_api_pause", () => {
          platformPaused = true;
          syncAudioAndGameplayOnPause(true);
        });
        ysdk.on?.("game_api_resume", () => {
          platformPaused = false;
          if (!adInFlight && !pageHidden) syncAudioAndGameplayOnPause(false);
        });

        await hydratePlayerAndCloud();

        if (bootFinished) {
          loadingStop();
          if (gameplayReady && !gameplayActive && !isPausedState()) gameplayStart();
        }
        return sdkMode;
      } catch (error) {
        console.warn("Yandex Games SDK init failed, falling back to mock:", error);
        initialized = true;
        sdkMode = "mock";
        return sdkMode;
      } finally {
        initPromise = null;
      }
    })();
    return initPromise;
  }

  initialized = true;
  sdkMode = "mock";
  return sdkMode;
}

export function markBootFinished() {
  bootFinished = true;
}

export function loadingStart() {
  // Yandex Games SDK v2 uses LoadingAPI.ready() when the game becomes interactive.
}

export function loadingStop() {
  bootFinished = true;
  if (loadingStopped || sdkMode !== "live") return;
  loadingStopped = true;
  try {
    ysdk?.features?.LoadingAPI?.ready?.();
  } catch (error) {
    console.warn("LoadingAPI.ready error:", error);
  }
}

export function gameplayStart() {
  gameplayReady = true;
  if (isPausedState() || gameplayActive || sdkMode !== "live") return;
  gameplayActive = true;
  try {
    ysdk?.features?.GameplayAPI?.start?.();
  } catch (error) {
    console.warn("GameplayAPI.start error:", error);
  }
}

export function gameplayStop() {
  if (!gameplayActive) return;
  gameplayActive = false;
  try {
    ysdk?.features?.GameplayAPI?.stop?.();
  } catch (error) {
    console.warn("GameplayAPI.stop error:", error);
  }
}

export function happytime() {
  // No equivalent required on Yandex Games SDK v2.
}

export function areAdsEnabled() {
  return true;
}

export function getPlatformLang() {
  return platformLang;
}

export function requestRewardedAd() {
  if (adInFlight) return Promise.resolve({ rewarded: false, busy: true });
  adInFlight = true;

  return new Promise((resolve) => {
    let settled = false;
    let earned = false;

    const beginPause = () => syncAudioAndGameplayOnPause(true);
    const finish = (rewarded, extra = {}) => {
      if (settled) return;
      settled = true;
      adInFlight = false;
      lastAdTimeMs = Date.now();
      if (!platformPaused && !pageHidden) syncAudioAndGameplayOnPause(false);
      resolve({ rewarded: !!rewarded, mode: sdkMode, ...extra });
    };

    if (sdkMode === "live" && ysdk?.adv?.showRewardedVideo) {
      try {
        ysdk.adv.showRewardedVideo({
          callbacks: {
            onOpen: beginPause,
            onRewarded: () => { earned = true; },
            onClose: () => finish(earned),
            onError: (error) => {
              console.warn("Yandex rewarded ad error:", error);
              finish(false, { error });
            }
          }
        });
        return;
      } catch (error) {
        console.warn("showRewardedVideo threw:", error);
        finish(false, { error });
        return;
      }
    }

    beginPause();
    setTimeout(() => finish(true, { mock: true }), 300);
  });
}

export function requestMidgameAd({ minIntervalMs = 180000, minUptimeMs = 180000 } = {}) {
  const now = Date.now();
  if (sdkMode !== "live" || adInFlight || now - bootTimeMs < minUptimeMs || (lastAdTimeMs > 0 && now - lastAdTimeMs < minIntervalMs)) {
    return Promise.resolve({ shown: false, skipped: true });
  }
  if (!ysdk?.adv?.showFullscreenAdv) return Promise.resolve({ shown: false, skipped: true });

  adInFlight = true;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (shown, extra = {}) => {
      if (settled) return;
      settled = true;
      adInFlight = false;
      lastAdTimeMs = Date.now();
      if (!platformPaused && !pageHidden) syncAudioAndGameplayOnPause(false);
      resolve({ shown: !!shown, rewarded: true, mode: sdkMode, ...extra });
    };

    try {
      ysdk.adv.showFullscreenAdv({
        callbacks: {
          onOpen: () => syncAudioAndGameplayOnPause(true),
          onClose: (wasShown) => finish(wasShown),
          onError: (error) => {
            console.warn("Yandex fullscreen ad error:", error);
            finish(false, { error });
          }
        }
      });
    } catch (error) {
      console.warn("showFullscreenAdv threw:", error);
      finish(false, { error });
    }
  });
}

export function saveCloudData(key, jsonStr) {
  try { localStorage.setItem(key, jsonStr); } catch {}
  cloudCache[key] = jsonStr;
  try {
    if (sdkMode === "live" && yaPlayer?.setData) {
      yaPlayer.setData({ [cloudKeyFor(key)]: jsonStr }, true).catch(() => {});
    }
  } catch {}
}

export function loadCloudData(key) {
  let localRaw = null;
  try { localRaw = localStorage.getItem(key); } catch {}
  const cloudRaw = cloudCache[key] || null;
  if (!cloudRaw) return localRaw;
  if (!localRaw) return cloudRaw;
  try {
    const lp = JSON.parse(localRaw);
    const cp = JSON.parse(cloudRaw);
    const lScore = (lp?.journey?.highestFloor || 1) + (lp?.journey?.threat?.wins || 0) * 10 + (Object.keys(lp?.journey?.conqueredPlanets || {}).length * 100);
    const cScore = (cp?.journey?.highestFloor || 1) + (cp?.journey?.threat?.wins || 0) * 10 + (Object.keys(cp?.journey?.conqueredPlanets || {}).length * 100);
    return cScore >= lScore ? cloudRaw : localRaw;
  } catch {
    return cloudRaw || localRaw;
  }
}

export function removeCloudData(key) {
  try { localStorage.removeItem(key); } catch {}
  delete cloudCache[key];
  try {
    if (sdkMode === "live" && yaPlayer?.setData) {
      yaPlayer.setData({ [cloudKeyFor(key)]: "" }, true).catch(() => {});
    }
  } catch {}
}

export function getUser() {
  return cachedUser;
}

export function isAccountAvailable() {
  return !!(sdkMode === "live" && ysdk?.auth?.openAuthDialog && !cachedUser);
}

export async function promptAccountLogin() {
  if (sdkMode !== "live" || !ysdk?.auth?.openAuthDialog) return null;
  try {
    await ysdk.auth.openAuthDialog();
    await hydratePlayerAndCloud();
    return cachedUser;
  } catch (error) {
    console.warn("Yandex openAuthDialog cancelled/failed:", error);
    return null;
  }
}

export function onAccountChange(listener) {
  if (typeof listener !== "function") return () => {};
  accountListeners.add(listener);
  return () => accountListeners.delete(listener);
}

export function isPaused() {
  return isPausedState();
}

export function getMode() {
  return sdkMode;
}

export function onPauseChange(listener) {
  if (typeof listener !== "function") return () => {};
  pauseListeners.add(listener);
  return () => pauseListeners.delete(listener);
}

window.SDK_MANAGER = {
  initSdk,
  loadingStart,
  loadingStop,
  gameplayStart,
  gameplayStop,
  happytime,
  areAdsEnabled,
  getPlatformLang,
  requestRewardedAd,
  requestMidgameAd,
  saveCloudData,
  loadCloudData,
  removeCloudData,
  getUser,
  isAccountAvailable,
  promptAccountLogin,
  onAccountChange,
  isPaused,
  getMode,
  onPauseChange
};
