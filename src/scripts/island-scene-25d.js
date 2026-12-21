/* 2.5D illustrated floating-mountain diorama for Planets 1-4 with unified props & color revival. */
import { t, onLangChange } from "./i18n.js?v=cg-v57";
import { renderStageStructureHtml, renderLandmarkHtml, renderExplorerHtml } from "./map25d-structures.js?v=cg-v48";

const ART_WIDTH = 768;
const ART_HEIGHT = 1376;
const ART_RATIO = ART_WIDTH / ART_HEIGHT;
const WIDE_RATIO = 16 / 9;

const HOME_COORD = [0.220, 0.722];
const PAD_COORD = [0.758, 0.720];
const UFO_COORD = [0.505, 0.132];
const PAVILION_COORD = [0.822, 0.452];

const PLANET_THEMES = {
  0: { bg: "assets/planet-sakura-mountain.jpg", bgWide: "assets/planet-sakura-mountain-wide.jpg", wideSpan: 0.355, particleCol: "rgba(255,175,216,0.84)", mistCol: "rgba(190,255,205,", shape: "petal" },
  1: { bg: "assets/planet-azure-tide.jpg", bgWide: "assets/planet-azure-tide-wide.jpg", wideSpan: 0.355, particleCol: "rgba(165,243,252,0.86)", mistCol: "rgba(103,232,249,", shape: "bubble" },
  2: { bg: "assets/planet-autumn-gear.jpg", bgWide: "assets/planet-autumn-gear-wide.jpg", wideSpan: 0.36, particleCol: "rgba(251,146,60,0.88)", mistCol: "rgba(253,224,71,", shape: "leaf" },
  3: { bg: "assets/planet-polar-frost.jpg", bgWide: "assets/planet-polar-frost-wide.jpg", wideSpan: 0.355, particleCol: "rgba(240,249,255,0.92)", mistCol: "rgba(125,211,252,", shape: "snow" }
};

const FLOOR_COORDS = [
  [0.425, 0.728], // F1: front meadow right before stair foot
  [0.305, 0.658], // F2: lower-left stair curve
  [0.462, 0.622], // F3: mid-lower stair bend
  [0.618, 0.568], // F4: upper-lower stair curve
  [0.530, 0.508], // F5: right broad middle grassy terrace (Boss)
  [0.348, 0.492], // F6: left broad middle grassy terrace
  [0.688, 0.466], // F7: inner right grassy cliff shelf (beside Hidden Golden Pavilion)
  [0.592, 0.428], // F8: foot of upper-mid staircase
  [0.478, 0.402], // F9: mid-upper staircase terrace
  [0.342, 0.392], // F10: upper waterfall rock ledge (Boss)
  [0.445, 0.344], // F11: switchback terrace below sakura tree
  [0.570, 0.318], // F12: right switchback turn
  [0.692, 0.342], // F13: grassy perch next to right sakura tree
  [0.365, 0.302], // F14: final steps below summit plaza
  [0.508, 0.246]  // F15: grand circular summit plaza (Finale)
];

function triWave(t) {
  const m = ((t % 1) + 1) % 1;
  return m < 0.25 ? m * 4 : m < 0.75 ? 2 - m * 4 : m * 4 - 4;
}

function buildMountainCoords(maxFloors = 15, seasonNorm = 0) {
  const cap = Math.max(1, Math.min(35, Math.floor(Number(maxFloors) || 15)));
  if (seasonNorm === 0 && cap <= FLOOR_COORDS.length) return FLOOR_COORDS.slice(0, cap);

  const flip = seasonNorm === 2;
  const rows = [];
  const yStart = 0.732;
  const yEnd = seasonNorm === 1 ? 0.228 : 0.244;
  const cycles = cap >= 28 ? 3.8 : cap >= 24 ? 3.4 : 2.9;

  for (let i = 0; i < cap; i++) {
    if (i === cap - 1) {
      rows.push([0.505, yEnd]);
      continue;
    }
    const u = i / Math.max(1, cap - 1);
    let fy = yStart - u * (yStart - yEnd);
    const halfSpan = 0.235 - u * 0.09;
    let fx = 0.50 + triWave(u * cycles + (flip ? 0.5 : 0.0)) * halfSpan;
    if (fy > 0.68) fx = 0.36 + ((i % 2 === 0 ? 0.14 : 0.24));
    rows.push([fx, fy]);
  }

  // Pairwise spacing solver so no two floor nodes/badges stack or hide behind each other
  const minSep = cap >= 28 ? 0.088 : cap >= 24 ? 0.095 : 0.105;
  const obstacles = [HOME_COORD, PAD_COORD, PAVILION_COORD];
  for (let pass = 0; pass < 36; pass++) {
    for (let i = 1; i < cap - 1; i++) {
      const u = i / Math.max(1, cap - 1);
      const maxDev = 0.245 - u * 0.09;
      for (let j = 0; j < cap; j++) {
        if (i === j) continue;
        const dx = rows[i][0] - rows[j][0];
        const dy = (rows[i][1] - rows[j][1]) * 1.48;
        const d = Math.hypot(dx, dy);
        if (d < minSep) {
          const push = (minSep - d) * 0.55;
          const ang = d > 1e-4 ? Math.atan2(dy, dx) : (i % 2 ? 0.2 : -2.9);
          rows[i][0] += Math.cos(ang) * push;
          rows[i][1] += (Math.sin(ang) * push) / 1.48;
        }
      }
      for (const ob of obstacles) {
        const dx = rows[i][0] - ob[0];
        const dy = (rows[i][1] - ob[1]) * 1.35;
        const d = Math.hypot(dx, dy);
        if (d < 0.125) {
          const push = (0.125 - d) * 0.6;
          const ang = Math.atan2(dy, dx);
          rows[i][0] += Math.cos(ang) * push;
          rows[i][1] += (Math.sin(ang) * push) / 1.35;
        }
      }
      rows[i][0] = Math.max(0.50 - maxDev, Math.min(0.50 + maxDev, rows[i][0]));
      rows[i][1] = Math.max(yEnd + 0.042, Math.min(0.735, rows[i][1]));
    }
  }
  return rows.map(([x, y]) => [Number(x.toFixed(3)), Number(y.toFixed(3))]);
}

const WATERFALLS = [
  { x: 0.215, y0: 0.772, y1: 0.945, w: 0.036, mist: true },
  { x: 0.892, y0: 0.742, y1: 0.945, w: 0.036, mist: true },
  { x: 0.296, y0: 0.382, y1: 0.468, w: 0.020, mist: false },
  { x: 0.228, y0: 0.528, y1: 0.625, w: 0.022, mist: false },
  { x: 0.682, y0: 0.525, y1: 0.685, w: 0.032, mist: true }
];

const CLOUD_PUFFS = [
  { x: 0.14, y: 0.90, rx: 0.16, ry: 0.038, phase: 0.2, parallax: 1.2 },
  { x: 0.78, y: 0.91, rx: 0.18, ry: 0.042, phase: 1.5, parallax: 1.2 },
  { x: 0.48, y: 0.95, rx: 0.20, ry: 0.040, phase: 2.8, parallax: 1.3 },
  { x: 0.12, y: 0.35, rx: 0.12, ry: 0.026, phase: 3.9, parallax: 0.9 },
  { x: 0.88, y: 0.30, rx: 0.13, ry: 0.028, phase: 5.1, parallax: 0.9 }
];

function createPetals(count = 30) {
  return Array.from({ length: count }, (_, i) => ({
    x: (i * 0.173) % 1, y: (i * 0.271) % 1,
    size: 2.2 + (i % 4) * 1.0, vx: -0.011 - (i % 3) * 0.006, vy: 0.026 + (i % 5) * 0.008, phase: i * 0.7
  }));
}

function createFireflies(count = 20) {
  return Array.from({ length: count }, (_, i) => ({
    x: 0.16 + ((i * 0.19) % 0.68), y: 0.24 + ((i * 0.23) % 0.56), r: 1.3 + (i % 3) * 0.6, phase: i * 1.15
  }));
}

export function createSakura25DMap(container) {
  const host = document.createElement("div");
  host.className = "island-25d-host";
  host.innerHTML =
    '<div class="island-25d-stage">' +
      '<img class="island-25d-art is-dormant" src="assets/planet-sakura-mountain.jpg?v=cg-v55" draggable="false" alt="">' +
      '<img class="island-25d-art is-vivid" src="assets/planet-sakura-mountain.jpg?v=cg-v55" draggable="false" alt="">' +
      '<canvas class="island-25d-fx"></canvas>' +
      '<div class="island-25d-nodes"></div>' +
      '<div class="map25d-popups"></div>' +
    '</div>';
  container.appendChild(host);

  const stage = host.querySelector(".island-25d-stage");
  const dormantArt = host.querySelector(".island-25d-art.is-dormant");
  const vividArt = host.querySelector(".island-25d-art.is-vivid");
  const canvas = host.querySelector(".island-25d-fx");
  const ctx = canvas.getContext("2d");
  const nodesLayer = host.querySelector(".island-25d-nodes");
  const popupsLayer = host.querySelector(".map25d-popups");

  let activeSeason = 0;
  let activeCoords = FLOOR_COORDS;
  let renderedPlanetSig = "";
  let isWide = (container.clientWidth || 390) / Math.max(180, container.clientHeight || 844) >= 0.78;

  const spanScale = () => (isWide ? (PLANET_THEMES[activeSeason]?.wideSpan || 0.355) : 1);
  const mapStageX = (nx) => (isWide ? 0.5 + (nx - 0.5) * spanScale() : nx);

  let stageW = 392;
  let stageH = 702;
  let zoom = 1;
  let zoomGoal = 1;
  let panX = 0;
  let panY = 0;
  let panGoalX = 0;
  let panGoalY = 0;
  let ambientFloat = true;
  let paused = false;
  let visible = true;
  let rafId = 0;
  let shakeUntil = 0;
  let suppressClickUntil = 0;
  let selectedFloor = null;
  let selectedLandmark = null;
  let reviveProgress = 0;
  let reviveGoal = 0;
  let activeEffects = [];
  let highlightedFloors = new Map();
  let lastRenderOpts = null;

  const petals = createPetals(30);
  const fireflies = createFireflies(20);
  const floorPieces = new Map();
  let homeBtn = null;
  let padBtn = null;
  let ufoBtn = null;
  let pavilionBtn = null;
  let renderedLandmarkSig = "";
  let explorerEl = null;
  let explorerX = FLOOR_COORDS[0][0] + 0.036;
  let explorerY = FLOOR_COORDS[0][1] + 0.014;
  let explorerFromX = explorerX;
  let explorerFromY = explorerY;
  let explorerToX = explorerX;
  let explorerToY = explorerY;
  let explorerTween = 1;

  function getFloorCoord(floor) {
    const idx = Math.max(0, Math.min(activeCoords.length - 1, (Number(floor) || 1) - 1));
    return activeCoords[idx];
  }

  function applySelectionClasses() {
    floorPieces.forEach((piece, f) => {
      piece.btn.classList.toggle("is-selected", selectedFloor === f);
    });
    homeBtn?.classList.toggle("is-selected", selectedLandmark === "home");
    padBtn?.classList.toggle("is-selected", selectedLandmark === "pad");
    ufoBtn?.classList.toggle("is-selected", selectedLandmark === "ufo");
    pavilionBtn?.classList.toggle("is-selected", selectedLandmark === "pavilion");
  }

  function clearSelection() {
    if (selectedFloor === null && selectedLandmark === null) return;
    selectedFloor = null;
    selectedLandmark = null;
    applySelectionClasses();
  }

  function getDefaultPanY() {
    const vw = host.clientWidth || 390;
    const vh = host.clientHeight || 844;
    if (vw <= 540 && vh < 750 && stageH > vh * 0.92) {
      return Math.min(24, Math.max(8, (stageH - vh) * 0.32 + 12));
    }
    return 0;
  }

  function clampPan(px, py, z = zoomGoal) {
    const vw = host.clientWidth || 390;
    const vh = host.clientHeight || 844;
    const maxX = z <= 1.01
      ? (isWide ? Math.max(0, (stageW - vw) * 0.42) : 0)
      : Math.max(0, (stageW * z - vw) * 0.5);
    const maxY = Math.max(24, Math.abs(stageH * z - vh) * 0.5 + 36);
    return [Math.max(-maxX, Math.min(maxX, px)), Math.max(-maxY, Math.min(maxY, py))];
  }

  function syncThemeArt() {
    const theme = PLANET_THEMES[activeSeason] || PLANET_THEMES[0];
    const srcPath = isWide && theme.bgWide ? theme.bgWide : theme.bg;
    const imgUrl = `${srcPath}?v=cg-v55`;
    if (dormantArt && !dormantArt.src.endsWith(imgUrl)) dormantArt.src = imgUrl;
    if (vividArt && !vividArt.src.endsWith(imgUrl)) vividArt.src = imgUrl;
  }

  function repositionNodes() {
    if (homeBtn) homeBtn.style.left = `${(mapStageX(HOME_COORD[0]) * 100).toFixed(2)}%`;
    if (padBtn) padBtn.style.left = `${(mapStageX(PAD_COORD[0]) * 100).toFixed(2)}%`;
    if (ufoBtn) ufoBtn.style.left = `${(mapStageX(UFO_COORD[0]) * 100).toFixed(2)}%`;
    if (pavilionBtn) pavilionBtn.style.left = `${(mapStageX(PAVILION_COORD[0]) * 100).toFixed(2)}%`;
    floorPieces.forEach(({ btn }, f) => {
      const [fx, fy] = getFloorCoord(f);
      btn.style.left = `${(mapStageX(fx) * 100).toFixed(2)}%`;
      btn.style.top = `${(fy * 100).toFixed(2)}%`;
    });
    if (explorerEl) {
      explorerEl.style.left = `${(mapStageX(explorerX) * 100).toFixed(2)}%`;
    }
  }

  function layoutStage() {
    const w = Math.max(240, host.clientWidth || container.clientWidth || 390);
    const h = Math.max(180, host.clientHeight || container.clientHeight || 844);
    const prevWide = isWide;
    isWide = (w / h) >= 0.78;
    const firstLayout = Math.abs(panY) < 0.1 && Math.abs(panGoalY) < 0.1 && zoomGoal <= 1.01;
    if (!isWide) {
      stageW = Math.ceil(w + 2);
      stageH = Math.round(stageW / ART_RATIO);
    } else if (w / h > WIDE_RATIO) {
      stageW = Math.ceil(w + 2);
      stageH = Math.round(stageW / WIDE_RATIO);
    } else {
      stageH = Math.ceil(h + 2);
      stageW = Math.round(stageH * WIDE_RATIO);
    }
    stage.style.width = `${stageW}px`;
    stage.style.height = `${stageH}px`;
    const dpr = Math.min(window.devicePixelRatio || 1, (w <= 900 || h <= 540) ? 1.5 : 2);
    canvas.width = Math.max(1, Math.round(stageW * dpr));
    canvas.height = Math.max(1, Math.round(stageH * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    syncThemeArt();
    if (prevWide !== isWide) {
      repositionNodes();
      panGoalX = 0;
      panX = 0;
    }
    if (firstLayout) {
      const defY = getDefaultPanY();
      panGoalY = defY;
      panY = defY;
    }
    [panGoalX, panGoalY] = clampPan(panGoalX, panGoalY, zoomGoal);
    [panX, panY] = clampPan(panX, panY, zoom);
  }

  const resizeObserver = new ResizeObserver(layoutStage);
  resizeObserver.observe(host);

  const tipEl = document.getElementById("tile-tip");
  const tipObserver = tipEl ? new MutationObserver(() => {
    if (tipEl.hidden && selectedFloor !== null) {
      selectedFloor = null;
      applySelectionClasses();
    }
  }) : null;
  if (tipEl && tipObserver) tipObserver.observe(tipEl, { attributes: true, attributeFilter: ["hidden"] });

  function makeLandmarkBtn(type, coord, zIdx, onPick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `map25d-landmark-piece is-${type}`;
    btn.style.left = `${(mapStageX(coord[0]) * 100).toFixed(2)}%`;
    btn.style.top = `${(coord[1] * 100).toFixed(2)}%`;
    btn.style.zIndex = String(zIdx);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (performance.now() < suppressClickUntil) return;
      selectedFloor = null;
      selectedLandmark = type;
      applySelectionClasses();
      setTimeout(() => {
        if (selectedLandmark === type) {
          selectedLandmark = null;
          applySelectionClasses();
        }
      }, 1150);
      onPick();
    });
    nodesLayer.appendChild(btn);
    return btn;
  }

  function ensureStaticNodes(maxFloors, getFloorSpec, planetId) {
    if (!homeBtn) {
      homeBtn = makeLandmarkBtn("home", HOME_COORD, Math.round(HOME_COORD[1] * 100), () => {
        window.dispatchEvent(new CustomEvent("island-home-selected"));
      });
    }
    if (!padBtn) {
      padBtn = makeLandmarkBtn("pad", PAD_COORD, Math.round(PAD_COORD[1] * 100), () => {
        window.dispatchEvent(new CustomEvent("island-threat-selected"));
      });
    }
    if (!ufoBtn) {
      ufoBtn = makeLandmarkBtn("ufo", UFO_COORD, 96, () => {
        window.dispatchEvent(new CustomEvent("island-threat-selected"));
      });
    }
    if (!pavilionBtn) {
      pavilionBtn = makeLandmarkBtn("pavilion", PAVILION_COORD, Math.round(PAVILION_COORD[1] * 100), () => {
        window.dispatchEvent(new CustomEvent("island-pavilion-selected"));
      });
    }
    if (!explorerEl) {
      explorerEl = document.createElement("div");
      explorerEl.className = "map25d-explorer";
      explorerEl.innerHTML = renderExplorerHtml();
      nodesLayer.appendChild(explorerEl);
    }

    const cap = activeCoords.length;
    const densityScale = cap >= 28 ? 0.78 : cap >= 24 ? 0.84 : cap >= 19 ? 0.90 : 1.0;
    for (let f = 1; f <= cap; f++) {
      if (floorPieces.has(f)) continue;
      const [fx, fy] = getFloorCoord(f);
      const spec = getFloorSpec ? getFloorSpec(f, planetId) : window.GAME_CATALOG?.getFloorSpec?.(f, planetId) || { kind: "补给岛" };
      const depthScale = (f === cap ? 1.1 : (1.04 - Math.max(0, 0.73 - fy) * 0.44)) * densityScale;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map25d-piece";
      btn.dataset.floor = String(f);
      btn.style.left = `${(mapStageX(fx) * 100).toFixed(2)}%`;
      btn.style.top = `${(fy * 100).toFixed(2)}%`;
      btn.style.zIndex = String(Math.round(fy * 100));
      btn.style.setProperty("--piece-scale", depthScale.toFixed(3));
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (performance.now() < suppressClickUntil) return;
        selectedLandmark = null;
        selectedFloor = f;
        applySelectionClasses();
        window.dispatchEvent(new CustomEvent("map-tile-selected", { detail: { floor: f, index: f - 1 } }));
      });
      nodesLayer.appendChild(btn);
      floorPieces.set(f, { btn, spec, artSig: "" });
    }
  }

  function updateAccessibilityLabels() {
    if (homeBtn) { const l = t("星际基地"); homeBtn.title = l; homeBtn.setAttribute("aria-label", l); }
    if (padBtn) { const l = t("停机坪"); padBtn.title = l; padBtn.setAttribute("aria-label", l); }
    if (ufoBtn) { const l = t("停机坪"); ufoBtn.title = l; ufoBtn.setAttribute("aria-label", l); }
    if (pavilionBtn) { const l = t("云顶樱花金凉亭"); pavilionBtn.title = l; pavilionBtn.setAttribute("aria-label", l); }
    floorPieces.forEach(({ btn, spec }, f) => {
      const kLabel = t(spec.kind || "补给岛");
      const status = t(btn.classList.contains("is-locked") ? "未解锁" : btn.classList.contains("is-cleared-once") ? "已通关" : btn.classList.contains("is-current") ? "已到达，尚未通关" : "已解锁，尚未通关");
      btn.title = `${f} · ${kLabel} · ${status}`;
      btn.setAttribute("aria-label", btn.title);
    });
  }

  function updateReviveMask(p) {
    if (!vividArt) return;
    if (p >= 0.99) {
      vividArt.style.setProperty("--revive-solid", "100%");
      vividArt.style.setProperty("--revive-mid", "100%");
      vividArt.style.setProperty("--revive-soft", "100%");
      vividArt.style.setProperty("--revive-fade", "100%");
      return;
    }
    const solid = Math.max(10, Math.min(86, p * 100 - 11));
    const mid = Math.min(94, solid + 10);
    const soft = Math.min(98, solid + 19);
    const fade = Math.min(100, solid + 26);
    vividArt.style.setProperty("--revive-solid", `${solid.toFixed(1)}%`);
    vividArt.style.setProperty("--revive-mid", `${mid.toFixed(1)}%`);
    vividArt.style.setProperty("--revive-soft", `${soft.toFixed(1)}%`);
    vividArt.style.setProperty("--revive-fade", `${fade.toFixed(1)}%`);
  }

  function render(opts = {}) {
    lastRenderOpts = opts;
    const {
      planetId = 1,
      maxFloors = 15,
      season = 0,
      currentFloor = 1,
      highestFloor = 1,
      floorLevels = {},
      clearedFloors = [],
      baseUpgradesCount = 0,
      getFloorSpec = null,
      teleportMode = false,
      animate: shouldAnimate = false,
      homeLevel = 0,
      islandIntegrity = 100,
      threatAlert = false,
      bossSprite = "boss_gravity",
      planetCleared = false
    } = opts;

    const seasonNorm = ((Number(season) || 0) % 4 + 4) % 4;
    const theme = PLANET_THEMES[seasonNorm] || PLANET_THEMES[0];
    const pSig = `${planetId}|${maxFloors}|${seasonNorm}`;
    if (renderedPlanetSig !== pSig) {
      renderedPlanetSig = pSig;
      activeSeason = seasonNorm;
      activeCoords = buildMountainCoords(maxFloors, seasonNorm);
      host.className = `island-25d-host is-season-${seasonNorm}`;
      syncThemeArt();
      repositionNodes();
      floorPieces.forEach(({ btn }) => btn.remove());
      floorPieces.clear();
      reviveProgress = 0;
    }

    ensureStaticNodes(maxFloors, getFloorSpec, planetId);
    const cap = activeCoords.length;
    const clampedHighest = Math.min(cap, Math.max(1, Number(highestFloor) || 1));
    const curFloor = Math.min(cap, Math.max(1, Number(currentFloor) || 1));

    const pavilionAwakened = (planetCleared || clampedHighest >= cap) && (Number(homeLevel) || 0) >= 2 && (Number(baseUpgradesCount) || 0) >= 3;
    const [, frontierY] = getFloorCoord(clampedHighest);
    reviveGoal = planetCleared ? 1 : Math.max(0.25, Math.min(0.88, 1 - frontierY + 0.035));
    if (!shouldAnimate) {
      reviveProgress = reviveGoal;
      updateReviveMask(reviveProgress);
    } else {
      updateReviveMask(reviveProgress);
    }

    const lmSig = `${homeLevel}|${islandIntegrity < 100 ? 1 : 0}|${threatAlert ? 1 : 0}|${pavilionAwakened ? 1 : 0}|${bossSprite}`;
    if (lmSig !== renderedLandmarkSig) {
      renderedLandmarkSig = lmSig;
      if (homeBtn) homeBtn.innerHTML = renderLandmarkHtml("home", { homeLevel, islandIntegrity });
      if (padBtn) padBtn.innerHTML = renderLandmarkHtml("pad");
      if (ufoBtn) ufoBtn.innerHTML = renderLandmarkHtml("ufo", { threatAlert, bossSprite });
      if (pavilionBtn) pavilionBtn.innerHTML = renderLandmarkHtml("pavilion", { awakened: pavilionAwakened });
    }
    ufoBtn?.classList.toggle("is-alert", !!threatAlert);
    pavilionBtn?.classList.toggle("is-pavilion-locked", !pavilionAwakened);
    pavilionBtn?.classList.toggle("is-pavilion-awakened", pavilionAwakened);

    const clearedSet = new Set(Array.isArray(clearedFloors) ? clearedFloors.map(Number) : []);
    floorPieces.forEach((piece, f) => {
      const { btn, spec } = piece;
      const isLocked = f > clampedHighest;
      const isFrontier = f === clampedHighest;
      const isCurrent = f === curFloor;
      const isClearedOnce = !isLocked && clearedSet.has(f);
      const sig = `${isLocked ? 1 : 0}|${isClearedOnce ? 1 : 0}|${spec.kind}|${spec.bossTier || ""}|${spec.isPlanetFinale ? 1 : 0}`;
      if (piece.artSig !== sig) {
        piece.artSig = sig;
        btn.innerHTML = renderStageStructureHtml(spec, 1, isLocked, f, isClearedOnce);
      }
      btn.classList.toggle("is-locked", isLocked);
      btn.classList.toggle("is-cleared-once", isClearedOnce);
      btn.classList.toggle("is-frontier", isFrontier);
      btn.classList.toggle("is-current", isCurrent);
      btn.classList.toggle("is-teleport", !!teleportMode);
      btn.classList.remove("is-lv2", "is-lv3");
    });

    updateAccessibilityLabels();
    applySelectionClasses();

    const [txRaw, tyRaw] = getFloorCoord(curFloor);
    const tx = txRaw + 0.036;
    const ty = tyRaw + 0.014;
    explorerFromX = explorerX;
    explorerFromY = explorerY;
    explorerToX = tx;
    explorerToY = ty;
    if (shouldAnimate && (Math.abs(tx - explorerX) > 0.002 || Math.abs(ty - explorerY) > 0.002)) {
      explorerTween = 0;
    } else {
      explorerTween = 1;
      explorerX = tx;
      explorerY = ty;
      if (explorerEl) {
        explorerEl.style.left = `${(mapStageX(tx) * 100).toFixed(2)}%`;
        explorerEl.style.top = `${(ty * 100).toFixed(2)}%`;
        explorerEl.style.zIndex = String(Math.round(ty * 100) + 2);
      }
    }
  }

  function focusFloor(floorNum) {
    const [, fy] = getFloorCoord(floorNum);
    const vh = host.clientHeight || 844;
    if (zoomGoal < 1.1 && Math.abs(fy - 0.5) > 0.2) zoomGoal = 1.12;
    const desiredPanY = (0.48 - fy) * stageH * zoomGoal;
    if (stageH * zoomGoal > vh * 0.94) {
      [panGoalX, panGoalY] = clampPan(panGoalX, desiredPanY, zoomGoal);
    } else {
      panGoalY = 0;
    }
  }

  function resetCamera() {
    zoomGoal = 1;
    panGoalX = 0;
    panGoalY = getDefaultPanY();
  }

  function toggleRotate() {
    ambientFloat = !ambientFloat;
    return ambientFloat;
  }

  function playFloorBurst(floorNum, label, color = "#fde047") {
    const [fx, fy] = getFloorCoord(floorNum);
    const el = document.createElement("div");
    el.className = "map25d-popup";
    el.textContent = label;
    el.style.left = `${(mapStageX(fx) * 100).toFixed(2)}%`;
    el.style.top = `${(fy * 100).toFixed(2)}%`;
    el.style.color = color;
    popupsLayer.appendChild(el);
    setTimeout(() => el.remove(), 1250);
  }

  function playEffect(type, meta = null) {
    const now = performance.now();
    if (type === "siege-laser") shakeUntil = now + 700;
    else if (type === "turret-beam") shakeUntil = now + 520;
    activeEffects.push({
      type,
      start: now,
      duration: type === "turret-beam" ? 1150 : type === "siege-laser" ? 900 : 1550,
      floor: Number(meta) || 1
    });
  }

  function highlightTiles(floors = []) {
    const until = performance.now() + 6500;
    highlightedFloors.clear();
    (floors || []).forEach((f) => highlightedFloors.set(Number(f), until));
  }

  function drawFrame(nowMs) {
    rafId = requestAnimationFrame(drawFrame);
    if (!visible || paused || window.SDK_MANAGER?.isPaused?.()) return;

    zoom += (zoomGoal - zoom) * 0.14;
    panX += (panGoalX - panX) * 0.14;
    panY += (panGoalY - panY) * 0.14;
    if (Math.abs(reviveGoal - reviveProgress) > 0.002) {
      reviveProgress += (reviveGoal - reviveProgress) * 0.08;
      updateReviveMask(reviveProgress);
    }

    const nowSec = nowMs * 0.001;
    const floatY = ambientFloat ? Math.sin(nowSec * 1.45) * 3.5 : 0;
    const shakeX = nowMs < shakeUntil ? (Math.random() - 0.5) * 6 : 0;
    const shakeY = nowMs < shakeUntil ? (Math.random() - 0.5) * 6 : 0;
    stage.style.transform = `translate3d(${(panX + shakeX).toFixed(1)}px, ${(panY + floatY + shakeY).toFixed(1)}px, 0) scale(${zoom.toFixed(4)})`;

    if (explorerTween < 1 && explorerEl) {
      explorerTween = Math.min(1, explorerTween + 0.075);
      const ease = explorerTween * explorerTween * (3 - 2 * explorerTween);
      explorerX = explorerFromX + (explorerToX - explorerFromX) * ease;
      const hop = Math.sin(explorerTween * Math.PI) * 0.032;
      explorerY = explorerFromY + (explorerToY - explorerFromY) * ease - hop;
      explorerEl.style.left = `${(mapStageX(explorerX) * 100).toFixed(2)}%`;
      explorerEl.style.top = `${(explorerY * 100).toFixed(2)}%`;
      explorerEl.style.zIndex = String(Math.round(explorerY * 100) + 2);
    }

    ctx.clearRect(0, 0, stageW, stageH);

    // 1. Animated scrolling waterfalls + splash mist
    for (const wf of WATERFALLS) {
      const wx = mapStageX(wf.x) * stageW;
      const wy0 = wf.y0 * stageH;
      const wy1 = wf.y1 * stageH;
      const ww = wf.w * spanScale() * stageW;
      const wh = wy1 - wy0;
      ctx.save();
      const grad = ctx.createLinearGradient(wx, wy0, wx, wy1);
      grad.addColorStop(0, "rgba(255,255,255,0.04)");
      grad.addColorStop(0.5, "rgba(180,252,255,0.28)");
      grad.addColorStop(1, "rgba(255,255,255,0.02)");
      ctx.fillStyle = grad;
      ctx.fillRect(wx - ww * 0.5, wy0, ww, wh);
      for (let s = 0; s < 4; s++) {
        const prog = ((nowSec * (0.85 + s * 0.14) + s * 0.25) % 1);
        const sy = wy0 + prog * (wh - 14);
        const sx = wx + (s - 1.5) * (ww * 0.22);
        ctx.fillStyle = `rgba(255,255,255,${(Math.sin(prog * Math.PI) * 0.55).toFixed(2)})`;
        ctx.fillRect(sx - 1, sy, 2, 14);
      }
      if (wf.mist) {
        const mr = ww * (1.2 + Math.sin(nowSec * 2.8 + wf.x * 10) * 0.18);
        const mg = ctx.createRadialGradient(wx, wy1 - 6, 2, wx, wy1 - 6, mr);
        mg.addColorStop(0, "rgba(235,254,255,0.5)");
        mg.addColorStop(1, "rgba(235,254,255,0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(wx, wy1 - 6, mr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Volumetric drifting cloud-mist seam smoothing gray-to-color transition
    const activeTheme = PLANET_THEMES[activeSeason] || PLANET_THEMES[0];
    if (reviveProgress < 0.985) {
      const beltY = Math.max(0.14, Math.min(0.84, 1 - reviveProgress));
      const cutY = beltY * stageH;
      ctx.save();
      const fogGrad = ctx.createLinearGradient(0, Math.max(0, cutY - stageH * 0.24), 0, cutY + stageH * 0.14);
      fogGrad.addColorStop(0, "rgba(218,229,246,0.34)");
      fogGrad.addColorStop(0.55, "rgba(228,238,252,0.22)");
      fogGrad.addColorStop(1, "rgba(228,238,252,0)");
      ctx.fillStyle = fogGrad;
      ctx.fillRect(0, 0, stageW, cutY + stageH * 0.14);

      for (let i = 0; i < 14; i++) {
        const phase = i * 0.72;
        const speed = 0.28 + (i % 3) * 0.08;
        const cx = ((i / 13) * 0.92 + 0.04 + Math.sin(nowSec * speed + phase) * 0.035) * stageW;
        const offsetLayer = ((i % 4) - 1.5) * 0.036 * stageH;
        const cy = cutY + offsetLayer + Math.cos(nowSec * 0.55 + phase) * 4.5;
        const radX = stageW * (0.14 + (i % 3) * 0.035);
        const radY = radX * 0.58;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, radY / radX);
        const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, radX);
        cg.addColorStop(0, "rgba(244,248,255,0.58)");
        cg.addColorStop(0.5, "rgba(224,235,250,0.28)");
        cg.addColorStop(1, "rgba(224,235,250,0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, radX, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < 10; i++) {
        const sx = (0.2 + ((i * 0.068 + Math.sin(nowSec * 0.4 + i) * 0.02))) * stageW;
        const sy = cutY + Math.sin(nowSec * 1.3 + i * 0.9) * 14;
        const r = 9 + (i % 3) * 4;
        const a = 0.16 + Math.sin(nowSec * 2.1 + i) * 0.08;
        const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
        g.addColorStop(0, `${activeTheme.mistCol}${Math.max(0, a).toFixed(2)})`);
        g.addColorStop(1, `${activeTheme.mistCol}0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. UFO alert tractor beam when siege active
    if (lastRenderOpts?.threatAlert) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const ux = mapStageX(UFO_COORD[0]) * stageW;
      const uy = (UFO_COORD[1] + 0.025) * stageH;
      const pulse = 0.2 + Math.sin(nowSec * 5.2) * 0.12;
      const beam = ctx.createLinearGradient(ux, uy, ux, 0.28 * stageH);
      beam.addColorStop(0, `rgba(244,63,94,${pulse.toFixed(2)})`);
      beam.addColorStop(1, "rgba(244,63,94,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(ux - stageW * 0.03 * spanScale(), uy);
      ctx.lineTo(ux + stageW * 0.03 * spanScale(), uy);
      ctx.lineTo(ux + stageW * 0.11 * spanScale(), 0.28 * stageH);
      ctx.lineTo(ux - stageW * 0.11 * spanScale(), 0.28 * stageH);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 4. Drifting foreground clouds with gentle parallax
    for (const c of CLOUD_PUFFS) {
      const drift = ambientFloat ? Math.sin(nowSec * 0.35 + c.phase) * 0.045 : 0;
      const cx = (c.x + drift) * stageW + panX * 0.06 * c.parallax;
      const cy = c.y * stageH;
      const rx = c.rx * stageW;
      const ry = c.ry * stageH;
      const cg = ctx.createRadialGradient(cx, cy - ry * 0.15, rx * 0.1, cx, cy, rx);
      cg.addColorStop(0, "rgba(255,250,244,0.4)");
      cg.addColorStop(0.65, "rgba(255,224,205,0.2)");
      cg.addColorStop(1, "rgba(255,224,205,0)");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Biome-specific drifting particles (petals / bubbles / leaves / snowflakes) & warm fireflies
    const dt = 0.016;
    for (const p of petals) {
      if (ambientFloat) {
        p.x += (p.vx + Math.sin(nowSec * 1.4 + p.phase) * 0.014) * dt;
        p.y += p.vy * dt;
        if (p.y > 0.96) { p.y = 0.08; p.x = (p.x + 0.37) % 1; }
        if (p.x < 0) p.x += 1;
      }
      ctx.save();
      ctx.translate(p.x * stageW, p.y * stageH);
      ctx.rotate(nowSec * 1.5 + p.phase);
      ctx.fillStyle = activeTheme.particleCol;
      ctx.beginPath();
      if (activeTheme.shape === "bubble" || activeTheme.shape === "snow") {
        ctx.arc(0, 0, p.size * 0.68, 0, Math.PI * 2);
      } else {
        ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    }

    for (const f of fireflies) {
      const alpha = 0.3 + Math.sin(nowSec * 3.1 + f.phase) * 0.25;
      ctx.fillStyle = `rgba(255,238,145,${Math.max(0, alpha).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x * stageW, f.y * stageH, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Tile beacons & active effects
    highlightedFloors.forEach((until, fl) => {
      if (nowMs >= until) { highlightedFloors.delete(fl); return; }
      const [fx, fy] = getFloorCoord(fl);
      const pulseR = 22 + Math.sin(nowSec * 6) * 4;
      ctx.strokeStyle = "rgba(250,204,21,0.92)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mapStageX(fx) * stageW, fy * stageH, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    });

    activeEffects = activeEffects.filter((fx) => {
      const u = (nowMs - fx.start) / fx.duration;
      if (u >= 1) return false;
      ctx.save();
      if (fx.type === "shield-push") {
        const r = stageW * spanScale() * (0.28 + u * 0.26);
        ctx.strokeStyle = `rgba(56,189,248,${(0.85 * (1 - u)).toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0.5 * stageW, 0.72 * stageH, r, r * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.type === "turret-beam") {
        const [tx, ty] = getFloorCoord(fx.floor || 1);
        const x0 = mapStageX(tx) * stageW, y0 = (ty - 0.018) * stageH;
        const x1 = mapStageX(UFO_COORD[0]) * stageW, y1 = (UFO_COORD[1] + 0.01) * stageH;
        const fade = Math.max(0, 1 - u * 0.45);
        ctx.lineCap = "round";
        ctx.strokeStyle = `rgba(56,189,248,${(0.45 * fade).toFixed(2)})`;
        ctx.lineWidth = 14 * fade;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = `rgba(240,253,255,${(0.95 * fade).toFixed(2)})`;
        ctx.lineWidth = 4.5 * fade;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = `rgba(253,224,71,${(0.88 * (1 - u)).toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x1, y1, 10 + u * 34, 0, Math.PI * 2); ctx.stroke();
      } else if (fx.type === "siege-laser") {
        ctx.strokeStyle = `rgba(251,113,133,${(0.92 * (1 - u)).toFixed(2)})`;
        ctx.lineWidth = 5 * (1 - u * 0.5);
        ctx.beginPath();
        ctx.moveTo(mapStageX(UFO_COORD[0]) * stageW, (UFO_COORD[1] + 0.02) * stageH);
        ctx.lineTo(mapStageX(HOME_COORD[0]) * stageW, HOME_COORD[1] * stageH);
        ctx.stroke();
      } else if (fx.type === "upgrade-glow") {
        const gx = mapStageX(HOME_COORD[0]) * stageW;
        const gy = HOME_COORD[1] * stageH;
        const colGrad = ctx.createLinearGradient(gx, gy - stageH * 0.25, gx, gy);
        colGrad.addColorStop(0, "rgba(253,224,71,0)");
        colGrad.addColorStop(1, `rgba(253,224,71,${(0.72 * (1 - u)).toFixed(2)})`);
        ctx.fillStyle = colGrad;
        ctx.fillRect(gx - 22, gy - stageH * 0.25, 44, stageH * 0.25);
      }
      ctx.restore();
      return true;
    });
  }

  const pointers = new Map();
  let dragMoved = false;
  let lastSingle = null;
  let lastPinchDist = 0;

  host.addEventListener("pointerdown", (e) => {
    if (!e.target.closest('button')) host.focus({ preventScroll: true });
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      dragMoved = false;
      lastSingle = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  host.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 0) {
        zoomGoal = Math.max(1, Math.min(2.15, zoomGoal * (dist / lastPinchDist)));
        [panGoalX, panGoalY] = clampPan(panGoalX, panGoalY, zoomGoal);
        dragMoved = true;
      }
      lastPinchDist = dist;
    } else if (pointers.size === 1 && lastSingle) {
      if (Math.hypot(e.clientX - lastSingle.sx, e.clientY - lastSingle.sy) > 8) dragMoved = true;
      if (dragMoved) {
        [panGoalX, panGoalY] = clampPan(panGoalX + (e.clientX - lastSingle.x), panGoalY + (e.clientY - lastSingle.y), zoomGoal);
      }
      lastSingle.x = e.clientX;
      lastSingle.y = e.clientY;
    }
  });

  const endPointer = (e) => {
    pointers.delete(e.pointerId);
    if (dragMoved) suppressClickUntil = performance.now() + 120;
    else if (!e.target.closest?.(".map25d-piece, .map25d-landmark-piece")) {
      clearSelection();
      if (tipEl) tipEl.hidden = true;
    }
    if (pointers.size < 2) lastPinchDist = 0;
    if (pointers.size === 1) {
      const [only] = pointers.values();
      lastSingle = { x: only.x, y: only.y, sx: only.x, sy: only.y };
    } else {
      lastSingle = null;
    }
  };
  host.addEventListener("pointerup", endPointer);
  host.addEventListener("pointercancel", endPointer);
  host.tabIndex = 0;
  host.addEventListener('keydown', event => {
    if (event.target !== host || !['ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') resetCamera();
    else [panGoalX, panGoalY] = clampPan(panGoalX, panGoalY + (event.key === 'ArrowUp' ? 100 : -100), zoomGoal);
  });

  host.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoomGoal = Math.max(1, Math.min(2.15, zoomGoal * (e.deltaY < 0 ? 1.1 : 0.91)));
    [panGoalX, panGoalY] = clampPan(panGoalX, panGoalY, zoomGoal);
  }, { passive: false });

  const unsubscribeLang = onLangChange(updateAccessibilityLabels);
  layoutStage();
  rafId = requestAnimationFrame(drawFrame);

  return {
    render,
    playEffect,
    playFloorBurst,
    highlightTiles,
    focusFloor,
    resetCamera,
    toggleRotate,
    setPaused(flag) { paused = !!flag; },
    setVisible(flag) {
      visible = !!flag;
      host.hidden = !visible;
      if (visible) layoutStage();
    },
    getDebugBounds() {
      const tiles = [...floorPieces.entries()].map(([floor, { btn }]) => {
        const r = btn.getBoundingClientRect();
        return { floor, index: floor - 1, x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      return { camPos: [Number(panX.toFixed(2)), Number(panY.toFixed(2)), Number(zoom.toFixed(3))], tiles, reviveProgress: Number(reviveProgress.toFixed(3)) };
    },
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      tipObserver?.disconnect();
      unsubscribeLang?.();
      host.remove();
    }
  };
}

let standaloneView = null;
let standalonePaused = false;

window.ISLAND_MAP = Object.freeze({
  stepDuration: 320,
  render(container, opts = {}) {
    if (!container) return;
    container.classList.add("island-3d-host");
    const nextPid = Math.max(1, Number(opts.planetId) || 1);
    const nextMax = Math.max(5, Number(opts.maxFloors) || 15);
    const seasonNorm = ((Number(opts.season) || 0) % 4 + 4) % 4;
    const curFloor = Math.min(nextMax, Math.max(1, Number(opts.currentFloor) || 1));
    const hiFloor = Math.min(nextMax, Math.max(1, Number(opts.highestFloor) || 1));
    if (!standaloneView) standaloneView = createSakura25DMap(container);
    standaloneView.setVisible(true);
    standaloneView.setPaused(standalonePaused);
    standaloneView.render(opts);
    container.dataset.ready = "1";
    container.dataset.planetId = String(nextPid);
    container.dataset.position = String(curFloor);
    container.dataset.highestFloor = String(hiFloor);
    container.dataset.homeLevel = String(opts.homeLevel || 0);
    container.dataset.season = String(seasonNorm);
    container.dataset.threatWave = String(opts.threatWave || 1);
    container.dataset.threatAlert = opts.threatAlert ? "1" : "0";
  },
  playEffect(kind) { standaloneView?.playEffect?.(kind); },
  playFloorBurst(floorNum, text, color) { standaloneView?.playFloorBurst?.(floorNum, text, color); },
  highlightTiles(indices) { standaloneView?.highlightTiles?.(indices); },
  focusFloor(floorNum) { standaloneView?.focusFloor?.(floorNum); },
  resetCamera() { standaloneView?.resetCamera?.(); },
  toggleRotate() { return standaloneView ? standaloneView.toggleRotate() : false; },
  setPaused(flag) {
    standalonePaused = !!flag;
    standaloneView?.setPaused?.(standalonePaused);
  },
  getDebugBounds() { return standaloneView ? standaloneView.getDebugBounds() : null; }
});

window.addEventListener("pagehide", () => {
  standaloneView?.dispose?.();
});
