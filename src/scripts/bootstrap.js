/**
 * Loads data, battle and quiz features before launching the 3D map and game UI.
 * If WebGL or the Three.js CDN is unavailable, the map shows a clear fallback.
 */
import "./data/game-data.js";
import "./scripts/battle-scene.js";
import "./data/quiz-bank.js";

try {
  await import("./scripts/island-scene-3d.js");
} catch (error) {
  console.error("3D island scene failed to load:", error);
  window.ISLAND_MAP = {
    stepDuration: 360,
    render(container) {
      container.classList.add("scene-fallback");
      container.innerHTML = "3D 场景暂时无法加载，请检查网络后刷新页面。";
    },
  };
}

await import("./scripts/game.js");
