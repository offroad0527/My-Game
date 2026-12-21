/**
 * Parallelized critical-path bootstrap: loads i18n, SDK, Three.js island diorama and core UI
 * concurrently for fast first paint, then preloads sub-scenes in the background.
 */
import { initI18n, t, onLangChange } from "./i18n.js?v=cg-v62";
import { initAudio, playClick } from "./audio-manager.js?v=cg-v53";
import { initSdk, loadingStart, loadingStop, gameplayStart, markBootFinished } from "./sdk-manager.js?v=cg-v62";
import "../data/game-data.js?v=cg-v48";
import "../data/mashup-recipes.js?v=cg-v58";
import "./game-catalog.js?v=cg-v53";
import "./ship-visuals.js?v=cg-v48";
import "./boss-species.js?v=cg-v58";
import "./journey-rules.js?v=cg-v58";
import "./tutorial-spotlight.js?v=cg-v58";
import "./feature-progress.js?v=cg-v57";
import "./play-experience.js?v=cg-v61";

initAudio();

let fallbackHost = null;
let bootFinished = false;
function renderFallback(container) {
  container.classList.add("scene-fallback");
  container.textContent = t("浮空岛场景暂时无法加载，请检查网络后刷新页面。");
}

// Kick off CrazyGames SDK non-blocking in background so slow CDNs never stall boot
initSdk().then((mode) => {
  if (!bootFinished && mode === "live") loadingStart();
});

await Promise.all([
  initI18n(),
  import("./island-scene-25d.js?v=cg-v62").catch((error) => {
    console.error("Island scene failed to load:", error);
    window.ISLAND_MAP = {
      stepDuration: 360,
      render(container) {
        fallbackHost = container;
        renderFallback(container);
      },
      playEffect() {},
      highlightTiles() {},
      toggleRotate() { return false; },
      resetCamera() {},
    };
  }),
  import("./hud-panels-system.js?v=cg-v62"),
  import("./home-system.js?v=cg-v57")
]);

let subscenesPromise = null;
function startSubscenes() {
  if (!subscenesPromise) {
    subscenesPromise = Promise.all([
      import("../data/quiz-bank.js?v=cg-v48"),
      import("./ship-salvage-3d.js?v=cg-v48"),
      import("./challenge-games.js?v=cg-v48"),
      import("./mashup-stage.js?v=cg-v48"),
      import("./forest-exploration.js?v=cg-v58"),
      import("./coast-exploration.js?v=cg-v48"),
      import("./region-exploration.js?v=cg-v48"),
      import("./battle-scene.js?v=cg-v58"),
      import("./base-hub-3d.js?v=cg-v62"),
      import("./home-decor-3d.js?v=cg-v55"),
      import("./ship-workshop-system.js?v=cg-v62"),
      import("./tile-events-system.js?v=cg-v61")
    ]);
  }
  return subscenesPromise;
}

Object.defineProperty(window, "__SUBSCENES_READY__", {
  configurable: true,
  get: startSubscenes
});

await import("./game.js?v=cg-v61");

const bootLoader = document.getElementById("boot-loader");
if (bootLoader) bootLoader.hidden = true;
bootFinished = true;
markBootFinished();
loadingStop();
gameplayStart();

// Preload secondary scenes after first paint without competing with initial boot
requestAnimationFrame(() => setTimeout(startSubscenes, 250));

const langButton = document.getElementById("lang-toggle");
const sideDetails = [...document.querySelectorAll(".hud-settings, .hud-guide, .hud-inventory")];

if (window.matchMedia("(min-width: 761px) and (min-height: 560px)").matches) {
  sideDetails.forEach((details) => { details.open = true; });
}

langButton?.addEventListener("click", () => {
  playClick();
});

onLangChange(() => {
  if (fallbackHost?.classList.contains("scene-fallback")) {
    renderFallback(fallbackHost);
  }
});

document.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

document.addEventListener("gesturestart", (event) => {
  event.preventDefault();
}, { passive: false });
