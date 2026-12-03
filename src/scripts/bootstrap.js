/**
 * Loads i18n, data, battle and quiz features before launching the 3D map and game UI.
 * If WebGL or Three.js fails to load, the map shows a clear fallback.
 */
import { initI18n, t, onLangChange } from "./i18n.js?v=lang-v1";
import "../data/game-data.js?v=forest-v1";
import "./journey-rules.js?v=explore-v3";
import "./forest-exploration.js?v=forest-v1";
import "./battle-scene.js?v=20261202";
import "../data/quiz-bank.js";

await initI18n();

let fallbackHost = null;
function renderFallback(container) {
  container.classList.add("scene-fallback");
  container.textContent = t("3D 场景暂时无法加载，请检查网络后刷新页面。");
}

try {
  await import("./island-scene-3d.js?v=forest-v1");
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

await import("./game.js?v=forest-v1");

const rotateButton = document.getElementById("rotate-toggle");
const cameraButton = document.getElementById("camera-reset");
const muteButton = document.getElementById("mute-toggle");
const sideDetails = [...document.querySelectorAll(".hud-settings, .hud-guide, .hud-profile, .hud-inventory, .goal-pin")];
let rotating = true;

function updateRotateButton() {
  if (rotateButton) {
    rotateButton.textContent = t(rotating ? "⏸️ 停止岛屿旋转" : "▶️ 开始岛屿旋转");
  }
}

function updateMuteButton() {
  if (!muteButton) return;
  const muted = muteButton.getAttribute("aria-pressed") === "true";
  const icon = muteButton.firstElementChild;
  const label = muteButton.lastElementChild;
  if (icon) icon.textContent = muted ? "🔇" : "🔊";
  if (label && label !== icon) label.textContent = t(muted ? "已静音" : "静音");
  muteButton.setAttribute("aria-label", t(muted ? "取消静音" : "静音"));
}

if (window.matchMedia("(min-width: 761px)").matches) {
  sideDetails.forEach((details) => { details.open = true; });
}

updateRotateButton();
updateMuteButton();

rotateButton?.addEventListener("click", () => {
  rotating = window.ISLAND_MAP.toggleRotate();
  updateRotateButton();
});

cameraButton?.addEventListener("click", () => {
  window.ISLAND_MAP.resetCamera();
});

muteButton?.addEventListener("click", () => {
  const muted = muteButton.getAttribute("aria-pressed") !== "true";
  muteButton.setAttribute("aria-pressed", String(muted));
  updateMuteButton();
});

onLangChange(() => {
  updateRotateButton();
  updateMuteButton();
  if (fallbackHost?.classList.contains("scene-fallback")) {
    renderFallback(fallbackHost);
  }
});
