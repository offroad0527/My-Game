const pauseListeners = new Set();
const accountListeners = new Set();
let sdkMode = "mock";
let initialized = false;
let initPromise = null;
let sdkHooked = false;
let bootFinished = false;
let loadingStarted = false;
let loadingStopped = false;
let gameplayActive = false;
let gameplayReady = false;
let paused = false;
let adInFlight = false;
let adsDisabled = false;
let wasGameplayActiveBeforeAd = false;
const bootTimeMs = Date.now();
let lastAdTimeMs = 0;
let cachedUser = null;

function markAdsDisabled() {
  adsDisabled = true;
  if (typeof document !== "undefined") document.documentElement.classList.add("cg-ads-disabled");
}

export function areAdsEnabled() {
  return !adsDisabled;
}

function getCrazyGamesSdk() {
  return window.CrazyGames?.SDK || null;
}

export function markBootFinished() {
  bootFinished = true;
}

function notifyPauseChange() {
  pauseListeners.forEach((listener) => {
    try {
      listener(paused);
    } catch (error) {
      console.error("SDK pause listener error:", error);
    }
  });
  window.dispatchEvent(new CustomEvent("sdk:pause", { detail: { paused } }));
}

function notifyAccountChange() {
  accountListeners.forEach((listener) => {
    try {
      listener(cachedUser);
    } catch (error) {
      console.error("SDK account listener error:", error);
    }
  });
  window.dispatchEvent(new CustomEvent("sdk:account", { detail: { user: cachedUser } }));
}

export async function initSdk() {
  if (initialized) return sdkMode;
  if (initPromise) return initPromise;
  const sdk = getCrazyGamesSdk();
  if (sdk && typeof sdk.init === "function") {
    initPromise = (async () => {
      try {
        await Promise.race([
          sdk.init(),
          new Promise((_, reject) => setTimeout(() => reject(new Error("SDK init timeout")), 1500))
        ]);
        initialized = true;
        sdkMode = "live";
        if (sdk.environment === "disabled" || sdk.game?.settings?.disableAds) markAdsDisabled();
        try {
          const ab = sdk.ad?.hasAdblock?.();
          if (ab && typeof ab.then === "function") ab.then((b) => { if (b) markAdsDisabled(); }).catch(() => {});
        } catch {}
        if (sdk.user?.getUser) {
          sdk.user.getUser().then((u) => {
            cachedUser = u || null;
            notifyAccountChange();
          }).catch(() => {});
        }
        if (sdk.user?.addAuthListener) {
          sdk.user.addAuthListener((u) => {
            cachedUser = u || null;
            notifyAccountChange();
          });
        }
        if (bootFinished) {
          if (!loadingStarted) {
            try { sdk.game?.loadingStart?.(); } catch {}
            loadingStarted = true;
          }
          if (!loadingStopped) {
            try { sdk.game?.loadingStop?.(); } catch {}
            loadingStopped = true;
          }
          if (gameplayReady && !gameplayActive && !paused) gameplayStart();
        }
        return sdkMode;
      } catch (error) {
        console.warn("CrazyGames SDK init failed, falling back to mock:", error);
        initialized = true;
      } finally {
        initPromise = null;
      }
      sdkMode = "mock";
      return sdkMode;
    })();
    return initPromise;
  }
  if (!sdkHooked && typeof document !== "undefined") {
    sdkHooked = true;
    document.getElementById("cg-sdk-script")?.addEventListener("load", () => {
      initSdk();
    }, { once: true });
  }
  sdkMode = "mock";
  return sdkMode;
}

export function loadingStart() {
  if (sdkMode !== "live" || loadingStarted || loadingStopped) return;
  loadingStarted = true;
  try {
    getCrazyGamesSdk()?.game?.loadingStart?.();
  } catch (error) {
    console.warn("loadingStart error:", error);
  }
}

export function loadingStop() {
  bootFinished = true;
  if (loadingStopped || sdkMode !== "live") return;
  loadingStopped = true;
  try {
    if (!loadingStarted) {
      getCrazyGamesSdk()?.game?.loadingStart?.();
      loadingStarted = true;
    }
    getCrazyGamesSdk()?.game?.loadingStop?.();
  } catch (error) {
    console.warn("loadingStop error:", error);
  }
}

export function gameplayStart() {
  gameplayReady = true;
  if (paused || gameplayActive || sdkMode !== "live") return;
  gameplayActive = true;
  try {
    getCrazyGamesSdk()?.game?.gameplayStart?.();
  } catch (error) {
    console.warn("gameplayStart error:", error);
  }
}

export function gameplayStop() {
  if (!gameplayActive) return;
  gameplayActive = false;
  try {
    getCrazyGamesSdk()?.game?.gameplayStop?.();
  } catch (error) {
    console.warn("gameplayStop error:", error);
  }
}

export function happytime() {
  try {
    getCrazyGamesSdk()?.game?.happytime?.();
  } catch (error) {
    console.warn("happytime error:", error);
  }
}

function runAdRequest(kind) {
  if (adsDisabled) {
    return Promise.resolve({ rewarded: false, disabled: true, mode: sdkMode });
  }
  if (adInFlight) {
    return Promise.resolve({ rewarded: false, busy: true });
  }
  adInFlight = true;

  return new Promise((resolve) => {
    let settled = false;

    const handleAdStarted = () => {
      if (settled) return;
      wasGameplayActiveBeforeAd = gameplayActive;
      paused = true;
      gameplayStop();
      window.AUDIO_MANAGER?.setTempMuted(true);
      notifyPauseChange();
    };

    const finishAd = (rewarded, extra = {}) => {
      if (settled) return;
      settled = true;
      adInFlight = false;
      paused = false;
      lastAdTimeMs = Date.now();
      window.AUDIO_MANAGER?.setTempMuted(false);
      notifyPauseChange();
      if (wasGameplayActiveBeforeAd) {
        wasGameplayActiveBeforeAd = false;
        gameplayStart();
      }
      resolve({ rewarded, mode: sdkMode, ...extra });
    };

    const sdk = getCrazyGamesSdk();
    if (sdkMode === "live" && sdk?.ad?.requestAd) {
      try {
        sdk.ad.requestAd(kind, {
          adStarted: handleAdStarted,
          adFinished: () => finishAd(true),
          adError: (error, errorData) => {
            const code = String(errorData?.code || error?.code || errorData?.reason || error || "");
            const isDisabled = /adsDisabled|adblock/i.test(code);
            if (isDisabled) markAdsDisabled();
            console.warn(`${kind} ad error:`, error, errorData || "");
            finishAd(false, { error, disabled: isDisabled });
          }
        });
        return;
      } catch (error) {
        console.warn(`requestAd(${kind}) threw error:`, error);
        finishAd(false, { error });
        return;
      }
    }

    if (kind === "midgame") {
      settled = true;
      adInFlight = false;
      resolve({ rewarded: true, mode: sdkMode, skipped: true });
      return;
    }

    handleAdStarted();
    setTimeout(() => {
      finishAd(true, { mock: true });
    }, 300);
  });
}

export function requestRewardedAd() {
  return runAdRequest("rewarded");
}

export function requestMidgameAd({ minIntervalMs = 180000, minUptimeMs = 300000 } = {}) {
  const now = Date.now();
  if (sdkMode !== "live" || adInFlight || now - bootTimeMs < minUptimeMs || (lastAdTimeMs > 0 && now - lastAdTimeMs < minIntervalMs)) {
    return Promise.resolve({ shown: false, skipped: true });
  }
  return runAdRequest("midgame").then((res) => ({ shown: !res.error && !res.busy, ...res }));
}

export function saveCloudData(key, jsonStr) {
  try {
    localStorage.setItem(key, jsonStr);
  } catch (e) {}
  try {
    const sdk = getCrazyGamesSdk();
    if (sdkMode === "live" && sdk?.data?.setItem) sdk.data.setItem(key, jsonStr);
  } catch (e) {}
}

export function loadCloudData(key) {
  let localRaw = null;
  let cloudRaw = null;
  try {
    localRaw = localStorage.getItem(key);
  } catch (e) {}
  try {
    const sdk = getCrazyGamesSdk();
    if (sdkMode === "live" && sdk?.data?.getItem) cloudRaw = sdk.data.getItem(key);
  } catch (e) {}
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
  try {
    localStorage.removeItem(key);
  } catch (e) {}
  try {
    const sdk = getCrazyGamesSdk();
    if (sdkMode === "live" && sdk?.data?.removeItem) sdk.data.removeItem(key);
  } catch (e) {}
}

export function getUser() {
  return cachedUser;
}

export function isAccountAvailable() {
  const sdk = getCrazyGamesSdk();
  return !!(sdkMode === "live" && sdk?.user?.isUserAccountAvailable);
}

export async function promptAccountLogin() {
  const sdk = getCrazyGamesSdk();
  if (sdkMode !== "live" || !sdk?.user?.showAuthPrompt) return null;
  try {
    const u = await sdk.user.showAuthPrompt();
    if (u) {
      cachedUser = u;
      notifyAccountChange();
    }
    return cachedUser;
  } catch (error) {
    console.warn("showAuthPrompt cancelled/failed:", error);
    return null;
  }
}

export function onAccountChange(listener) {
  if (typeof listener !== "function") return () => {};
  accountListeners.add(listener);
  return () => accountListeners.delete(listener);
}

export function isPaused() {
  return paused;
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
  requestRewardedAd,
  requestMidgameAd,
  areAdsEnabled,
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
