/**
 * Parallelized critical-path bootstrap: loads i18n, SDK, Three.js island diorama and core UI
 * concurrently for fast first paint, then preloads sub-scenes in the background.
 */
import { initI18n, t, onLangChange } from "./i18n.js?v=cg-v46";
import { initAudio, playClick } from "./audio-manager.js?v=cg-v46";
import { initSdk, loadingStart, loadingStop } from "./sdk-manager.js?v=cg-v46";
import "../data/game-data.js?v=cg-v46";
import "../data/mashup-recipes.js?v=cg-v46";
import "./game-catalog.js?v=cg-v46";
import "./ship-visuals.js?v=cg-v46";
import "./boss-species.js?v=cg-v46";
import "./journey-rules.js?v=cg-v46";

initAudio();

let fallbackHost = null;
function renderFallback(container) {
  container.classList.add("scene-fallback");
  container.textContent = t("浮空岛场景暂时无法加载，请检查网络后刷新页面。");
}

await Promise.all([
  initI18n(),
  initSdk().then(() => loadingStart()),
  import("./island-scene-3d.js?v=cg-v46").catch((error) => {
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
  })
]);

// Start preloading secondary sub-scenes immediately in background while game UI mounts
window.__SUBSCENES_READY__ = Promise.all([
  import("../data/quiz-bank.js?v=cg-v46"),
  import("./scene3d-shared.js?v=cg-v46"),
  import("./ship-salvage-3d.js?v=cg-v46"),
  import("./challenge-games.js?v=cg-v46"),
  import("./mashup-stage.js?v=cg-v46"),
  import("./forest-exploration.js?v=cg-v46"),
  import("./coast-exploration.js?v=cg-v46"),
  import("./region-exploration.js?v=cg-v46"),
  import("./battle-scene.js?v=cg-v46"),
  import("./base-hub-3d.js?v=cg-v46"),
  import("./home-decor-3d.js?v=cg-v46"),
  import("./home-system.js?v=cg-v46"),
  import("./ship-workshop-system.js?v=cg-v46"),
  import("./hud-panels-system.js?v=cg-v46"),
  import("./tile-events-system.js?v=cg-v46")
]);

await Promise.all([
  import("./base-hub-3d.js?v=cg-v46"),
  import("./home-decor-3d.js?v=cg-v46"),
  import("./home-system.js?v=cg-v46"),
  import("./ship-workshop-system.js?v=cg-v46"),
  import("./hud-panels-system.js?v=cg-v46"),
  import("./tile-events-system.js?v=cg-v46")
]);
await import("./game.js?v=cg-v46");

const bootLoader = document.getElementById("boot-loader");
if (bootLoader) bootLoader.hidden = true;
loadingStop();

const cameraButton = document.getElementById("camera-reset");
const langButton = document.getElementById("lang-toggle");
const sideDetails = [...document.querySelectorAll(".hud-settings, .hud-guide, .hud-profile, .hud-inventory, .goal-pin")];

if (window.matchMedia("(min-width: 761px)").matches) {
  sideDetails.forEach((details) => { details.open = true; });
}

cameraButton?.addEventListener("click", () => {
  playClick();
  window.ISLAND_MAP.resetCamera();
});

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
