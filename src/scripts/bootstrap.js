/**
 * Loads data, battle and quiz features before launching the 3D map and game UI.
 * If WebGL or the Three.js CDN is unavailable, the map shows a clear fallback.
 */
import "../data/game-data.js?v=forest-v1";
import "./journey-rules.js?v=explore-v3";
import "./forest-exploration.js?v=forest-v1";
import "./battle-scene.js?v=20261202";
import "../data/quiz-bank.js";

try {
  await import("./island-scene-3d.js?v=forest-v1");
} catch (error) {
  console.error("3D island scene failed to load:", error);
  window.ISLAND_MAP = {
    stepDuration: 360,
    render(container) {
      container.classList.add("scene-fallback");
      container.innerHTML = "3D 场景暂时无法加载，请检查网络后刷新页面。";
    },
    toggleRotate() { return false; },
    resetCamera() {},
  };
}

await import("./game.js?v=forest-v1");

const rotateButton = document.getElementById("rotate-toggle");
const cameraButton = document.getElementById("camera-reset");
const sideDetails = [...document.querySelectorAll(".hud-settings, .hud-guide, .hud-profile, .hud-inventory, .goal-pin")];

if (window.matchMedia("(min-width: 761px)").matches) {
  sideDetails.forEach((details) => { details.open = true; });
}

rotateButton?.addEventListener("click", () => {
  const rotating = window.ISLAND_MAP.toggleRotate();
  rotateButton.textContent = rotating ? "⏸️ 停止岛屿旋转" : "▶️ 开始岛屿旋转";
});

cameraButton?.addEventListener("click", () => {
  window.ISLAND_MAP.resetCamera();
});
