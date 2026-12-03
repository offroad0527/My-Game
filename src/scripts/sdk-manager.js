const pauseListeners = new Set();
let sdkMode = "mock";
let initialized = false;
let gameplayActive = false;
let paused = false;
let adInFlight = false;
let wasGameplayActiveBeforeAd = false;

function getCrazyGamesSdk() {
  return window.CrazyGames?.SDK || null;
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

export async function initSdk() {
  if (initialized) return sdkMode;
  initialized = true;
  const sdk = getCrazyGamesSdk();
  if (sdk && typeof sdk.init === "function") {
    try {
      await sdk.init();
      sdkMode = "live";
      return sdkMode;
    } catch (error) {
      console.warn("CrazyGames SDK init failed, falling back to mock:", error);
    }
  }
  sdkMode = "mock";
  return sdkMode;
}

export function gameplayStart() {
  if (paused || gameplayActive) return;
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

export function requestRewardedAd() {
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
        sdk.ad.requestAd("rewarded", {
          adStarted: handleAdStarted,
          adFinished: () => finishAd(true),
          adError: (error) => {
            console.warn("Rewarded ad error:", error);
            finishAd(false, { error });
          }
        });
        return;
      } catch (error) {
        console.warn("requestAd threw error:", error);
        finishAd(false, { error });
        return;
      }
    }

    handleAdStarted();
    setTimeout(() => {
      finishAd(true, { mock: true });
    }, 300);
  });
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
  gameplayStart,
  gameplayStop,
  happytime,
  requestRewardedAd,
  isPaused,
  getMode,
  onPauseChange
};
