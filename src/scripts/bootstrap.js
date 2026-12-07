/**
 * Parallelized critical-path bootstrap: loads i18n, SDK, Three.js island diorama and core UI
 * concurrently for fast first paint, then preloads sub-scenes in the background.
 */
import { initI18n, t, onLangChange } from "./i18n.js?v=cg-v24";
import { initAudio, playClick } from "./audio-manager.js?v=cg-v24";
import { initSdk } from "./sdk-manager.js?v=cg-v24";
import "../data/game-data.js?v=cg-v24";
import "../data/mashup-recipes.js?v=cg-v24";
import "./game-catalog.js?v=cg-v24";
import "./journey-rules.js?v=cg-v24";

initAudio();

let fallbackHost = null;
function renderFallback(container) {
  container.classList.add("scene-fallback");
  container.textContent = t("浮空岛场景暂时无法加载，请检查网络后刷新页面。");
}

await Promise.all([
  initI18n(),
  initSdk(),
  import("./island-scene-3d.js?v=cg-v24").catch((error) => {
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
  import("../data/quiz-bank.js?v=cg-v24"),
  import("./scene3d-shared.js?v=cg-v24"),
  import("./ship-salvage-3d.js?v=cg-v24"),
  import("./challenge-games.js?v=cg-v24"),
  import("./mashup-stage.js?v=cg-v24"),
  import("./forest-exploration.js?v=cg-v24"),
  import("./coast-exploration.js?v=cg-v24"),
  import("./region-exploration.js?v=cg-v24"),
  import("./battle-scene.js?v=cg-v24"),
  import("./base-hub-3d.js?v=cg-v24"),
  import("./home-decor-3d.js?v=cg-v24"),
  import("./home-system.js?v=cg-v24"),
  import("./ship-workshop-system.js?v=cg-v24"),
  import("./hud-panels-system.js?v=cg-v24"),
  import("./tile-events-system.js?v=cg-v24")
]);

await Promise.all([
  import("./base-hub-3d.js?v=cg-v24"),
  import("./home-decor-3d.js?v=cg-v24"),
  import("./home-system.js?v=cg-v24"),
  import("./ship-workshop-system.js?v=cg-v24"),
  import("./hud-panels-system.js?v=cg-v24"),
  import("./tile-events-system.js?v=cg-v24")
]);
await import("./game.js?v=cg-v24");

const bootLoader = document.getElementById("boot-loader");
if (bootLoader) bootLoader.hidden = true;

const rotateButton = document.getElementById("rotate-toggle");
const cameraButton = document.getElementById("camera-reset");
const langButton = document.getElementById("lang-toggle");
const sideDetails = [...document.querySelectorAll(".hud-settings, .hud-guide, .hud-profile, .hud-inventory, .goal-pin")];
let rotating = true;

function updateRotateButton() {
  if (rotateButton) {
    rotateButton.textContent = t(rotating ? "⏸️ 停止岛屿旋转" : "▶️ 开始岛屿旋转");
  }
}

if (window.matchMedia("(min-width: 761px)").matches) {
  sideDetails.forEach((details) => { details.open = true; });
}

updateRotateButton();

rotateButton?.addEventListener("click", () => {
  playClick();
  rotating = window.ISLAND_MAP.toggleRotate();
  updateRotateButton();
});

cameraButton?.addEventListener("click", () => {
  playClick();
  window.ISLAND_MAP.resetCamera();
});

langButton?.addEventListener("click", () => {
  playClick();
});

onLangChange(() => {
  updateRotateButton();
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
