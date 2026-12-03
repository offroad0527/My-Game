/**
 * Loads i18n, audio, data, battle and quiz features before launching the 3D map and game UI.
 * If WebGL or Three.js fails to load, the map shows a clear fallback.
 */
import { initI18n, t, onLangChange } from "./i18n.js?v=cg-v7";
import { initAudio, playClick } from "./audio-manager.js?v=cg-v7";
import { initSdk } from "./sdk-manager.js?v=cg-v7";
import "../data/game-data.js?v=cg-v7";
import "../data/mashup-recipes.js?v=cg-v7";
import "./scene3d-shared.js?v=cg-v7";
import "./ship-salvage-3d.js?v=cg-v7";
import "./mashup-stage.js?v=cg-v7";
import "./journey-rules.js?v=cg-v7";
import "./forest-exploration.js?v=cg-v7";
import "./coast-exploration.js?v=cg-v7";
import "./region-exploration.js?v=cg-v7";
import "./battle-scene.js?v=cg-v7";
import "../data/quiz-bank.js?v=cg-v7";

await initI18n();
initAudio();
await initSdk();

let fallbackHost = null;
function renderFallback(container) {
  container.classList.add("scene-fallback");
  container.textContent = t("浮空岛场景暂时无法加载，请检查网络后刷新页面。");
}

try {
  await import("./island-scene-3d.js?v=cg-v7");
} catch (error) {
  console.error("3D island scene failed to load:", error);
  window.ISLAND_MAP = {
    stepDuration: 360,
    render(container) {
      fallbackHost = container;
      renderFallback(container);
    },
    toggleRotate() { return false; },
    resetCamera() {},
  };
}

await import("./game.js?v=cg-v7");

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
