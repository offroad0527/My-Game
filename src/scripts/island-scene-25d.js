/* 2.5D illustrated floating-mountain diorama for Planet 1 (Sakura Cloud Homeworld). */
import { t, onLangChange } from "./i18n.js?v=cg-v20";

const ART_WIDTH = 768;
const ART_HEIGHT = 1376;
const ART_RATIO = ART_WIDTH / ART_HEIGHT;

const FLOOR_COORDS = [
  [0.455, 0.728], // F1: front village cobblestone crossroads
  [0.328, 0.678], // F2: bottom curve of lower stone stairs
  [0.415, 0.632], // F3: lower-left stair sweep
  [0.545, 0.608], // F4: mid lantern-lit staircase
  [0.635, 0.568], // F5: top of lower staircase (Normal Boss)
  [0.312, 0.518], // F6: left forest terrace overlooking waterfall
  [0.438, 0.528], // F7: center forest grove & golden chests
  [0.562, 0.520], // F8: glowing cyan mana crystal terrace
  [0.805, 0.432], // F9: golden cliffside pavilion
  [0.685, 0.435], // F10: purple stargate portal (Hard Boss)
  [0.562, 0.432], // F11: upper-mid stairs
  [0.478, 0.382], // F12: stair landing below left sakura tree
  [0.578, 0.340], // F13: upper-right ledge below right sakura tree
  [0.435, 0.305], // F14: top stone steps leading to summit temple
  [0.500, 0.258]  // F15: grand golden summit temple (Finale Boss)
];

const WATERFALLS = [
  { x: 0.210, y0: 0.768, y1: 0.945, w: 0.036, mist: true },
  { x: 0.892, y0: 0.752, y1: 0.945, w: 0.036, mist: true },
  { x: 0.220, y0: 0.525, y1: 0.625, w: 0.022, mist: false },
  { x: 0.678, y0: 0.535, y1: 0.650, w: 0.028, mist: true }
];

const GLOW_POINTS = [
  { x: 0.685, y: 0.422, r: 0.065, col: "168,85,247", base: 0.26, amp: 0.14 },
  { x: 0.562, y: 0.495, r: 0.055, col: "56,242,255", base: 0.28, amp: 0.14 },
  { x: 0.500, y: 0.215, r: 0.058, col: "103,247,255", base: 0.32, amp: 0.16 },
  { x: 0.505, y: 0.126, r: 0.072, col: "255,216,102", base: 0.30, amp: 0.15 },
  { x: 0.188, y: 0.728, r: 0.035, col: "255,204,92", base: 0.20, amp: 0.10 },
  { x: 0.652, y: 0.708, r: 0.030, col: "255,204,92", base: 0.18, amp: 0.09 },
  { x: 0.432, y: 0.626, r: 0.024, col: "255,214,102", base: 0.24, amp: 0.12 },
  { x: 0.558, y: 0.372, r: 0.024, col: "255,214,102", base: 0.24, amp: 0.12 }
];

const CLOUD_PUFFS = [
  { x: 0.14, y: 0.90, rx: 0.16, ry: 0.038, speed: 0.008, phase: 0.2, parallax: 1.2 },
  { x: 0.78, y: 0.91, rx: 0.18, ry: 0.042, speed: -0.007, phase: 1.5, parallax: 1.2 },
  { x: 0.48, y: 0.95, rx: 0.20, ry: 0.040, speed: 0.005, phase: 2.8, parallax: 1.3 },
  { x: 0.12, y: 0.35, rx: 0.12, ry: 0.026, speed: 0.006, phase: 3.9, parallax: 0.9 },
  { x: 0.88, y: 0.30, rx: 0.13, ry: 0.028, speed: -0.006, phase: 5.1, parallax: 0.9 }
];

function createPetals(count = 36) {
  return Array.from({ length: count }, (_, i) => ({
    x: (i * 0.173) % 1,
    y: (i * 0.271) % 1,
    size: 2.2 + (i % 4) * 1.1,
    vx: -0.012 - (i % 3) * 0.006,
    vy: 0.028 + (i % 5) * 0.008,
    phase: i * 0.7
  }));
}

function createFireflies(count = 20) {
  return Array.from({ length: count }, (_, i) => ({
    x: 0.15 + ((i * 0.19) % 0.7),
    y: 0.22 + ((i * 0.23) % 0.58),
    r: 1.4 + (i % 3) * 0.65,
    phase: i * 1.15
  }));
}

export function createSakura25DMap(container) {
  const host = document.createElement("div");
  host.className = "island-25d-host";
  host.innerHTML =
    '<div class="island-25d-stage">' +
      '<img class="island-25d-art" src="assets/planet-sakura-mountain.jpg?v=cg-v20" draggable="false" alt="">' +
      '<canvas class="island-25d-fx"></canvas>' +
      '<div class="island-25d-nodes"></div>' +
      '<div class="map25d-popups"></div>' +
    '</div>';
  container.appendChild(host);

  const stage = host.querySelector(".island-25d-stage");
  const canvas = host.querySelector(".island-25d-fx");
  const ctx = canvas.getContext("2d");
  const nodesLayer = host.querySelector(".island-25d-nodes");
  const popupsLayer = host.querySelector(".map25d-popups");

  let stageW = 390;
  let stageH = 699;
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
  let activeEffects = [];
  let highlightedFloors = new Map();
  let lastRenderOpts = null;

  const petals = createPetals(36);
  const fireflies = createFireflies(20);
  const floorButtons = new Map();
  let homeBtn = null;
  let padBtn = null;
  let ufoBtn = null;
  let explorerEl = null;
  let explorerX = FLOOR_COORDS[0][0];
  let explorerY = FLOOR_COORDS[0][1];
  let explorerFromX = explorerX;
  let explorerFromY = explorerY;
  let explorerToX = explorerX;
  let explorerToY = explorerY;
  let explorerTween = 1;

  function getFloorCoord(floor) {
    const idx = Math.max(0, Math.min(FLOOR_COORDS.length - 1, (Number(floor) || 1) - 1));
    return FLOOR_COORDS[idx];
  }

  function clampPan(px, py, z = zoomGoal) {
    const vw = host.clientWidth || 390;
    const vh = host.clientHeight || 844;
    const scaledW = stageW * z;
    const scaledH = stageH * z;
    const maxX = Math.max(18, (scaledW - vw) * 0.5 + 24);
    const maxY = Math.max(48, Math.abs(scaledH - vh) * 0.5 + 72);
    return [
      Math.max(-maxX, Math.min(maxX, px)),
      Math.max(-maxY, Math.min(maxY, py))
    ];
  }

  function layoutStage() {
    const w = Math.max(240, host.clientWidth || container.clientWidth || 390);
    const h = Math.max(320, host.clientHeight || container.clientHeight || 844);
    if (w / h < 0.72) {
      stageW = w;
      stageH = Math.round(w / ART_RATIO);
    } else {
      stageH = Math.round(h * 0.98);
      stageW = Math.round(stageH * ART_RATIO);
    }
    stage.style.width = `${stageW}px`;
    stage.style.height = `${stageH}px`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(stageW * dpr));
    canvas.height = Math.max(1, Math.round(stageH * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    [panGoalX, panGoalY] = clampPan(panGoalX, panGoalY, zoomGoal);
    [panX, panY] = clampPan(panX, panY, zoom);
  }

  const resizeObserver = new ResizeObserver(layoutStage);
  resizeObserver.observe(host);

  function ensureStaticNodes(maxFloors, icons, getFloorSpec, planetId) {
    if (!homeBtn) {
      homeBtn = document.createElement("button");
      homeBtn.type = "button";
      homeBtn.className = "map25d-landmark is-home";
      homeBtn.style.left = "20.5%";
      homeBtn.style.top = "71.2%";
      homeBtn.addEventListener("click", () => {
        if (performance.now() < suppressClickUntil) return;
        window.dispatchEvent(new CustomEvent("island-home-selected"));
      });
      nodesLayer.appendChild(homeBtn);
    }
    if (!padBtn) {
      padBtn = document.createElement("button");
      padBtn.type = "button";
      padBtn.className = "map25d-landmark is-pad";
      padBtn.style.left = "77.5%";
      padBtn.style.top = "73.6%";
      padBtn.addEventListener("click", () => {
        if (performance.now() < suppressClickUntil) return;
        window.dispatchEvent(new CustomEvent("island-threat-selected"));
      });
      nodesLayer.appendChild(padBtn);
    }
    if (!ufoBtn) {
      ufoBtn = document.createElement("button");
      ufoBtn.type = "button";
      ufoBtn.className = "map25d-landmark is-ufo";
      ufoBtn.style.left = "50.5%";
      ufoBtn.style.top = "9.8%";
      ufoBtn.innerHTML = '<span class="map25d-ufo-ring"></span>';
      ufoBtn.addEventListener("click", () => {
        if (performance.now() < suppressClickUntil) return;
        window.dispatchEvent(new CustomEvent("island-threat-selected"));
      });
      nodesLayer.appendChild(ufoBtn);
    }
    if (!explorerEl) {
      explorerEl = document.createElement("div");
      explorerEl.className = "map25d-explorer";
      explorerEl.innerHTML =
        '<span class="map25d-explorer-shadow"></span>' +
        '<span class="map25d-explorer-body">🧑‍🚀</span>' +
        '<span class="map25d-explorer-tag"></span>';
      nodesLayer.appendChild(explorerEl);
    }

    const cap = Math.min(FLOOR_COORDS.length, Math.max(1, Number(maxFloors) || 15));
    for (let f = 1; f <= cap; f++) {
      if (floorButtons.has(f)) continue;
      const [fx, fy] = getFloorCoord(f);
      const spec = getFloorSpec ? getFloorSpec(f, planetId) : window.GAME_CATALOG?.getFloorSpec?.(f, planetId) || { kind: "补给岛" };
      const icon = spec.icon || icons?.[spec.kind] || "🏝️";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map25d-node";
      btn.dataset.floor = String(f);
      btn.style.left = `${(fx * 100).toFixed(2)}%`;
      btn.style.top = `${(fy * 100).toFixed(2)}%`;
      btn.innerHTML =
        '<span class="map25d-node-ring"></span>' +
        `<span class="map25d-node-core"><i class="map25d-ico">${icon}</i><b>F${f}</b></span>` +
        '<span class="map25d-node-stars"></span>';
      btn.addEventListener("click", () => {
        if (performance.now() < suppressClickUntil) return;
        window.dispatchEvent(new CustomEvent("map-tile-selected", { detail: { floor: f, index: f - 1 } }));
      });
      nodesLayer.appendChild(btn);
      floorButtons.set(f, { btn, spec, starsEl: btn.querySelector(".map25d-node-stars") });
    }
  }

  function updateLandmarkLabels() {
    const opts = lastRenderOpts;
    if (!opts) return;
    if (homeBtn) {
      const damaged = (opts.islandIntegrity ?? 100) < 100;
      homeBtn.classList.toggle("is-damaged", damaged);
      homeBtn.textContent = `${damaged ? "🔧" : "🏛️"} ${t("星际基地")}`;
    }
    if (padBtn) {
      padBtn.textContent = `🚀 ${t("停机坪")}`;
    }
    if (ufoBtn) {
      ufoBtn.classList.toggle("is-alert", !!opts.threatAlert);
      ufoBtn.setAttribute("aria-label", t("停机坪"));
    }
    const tag = explorerEl?.querySelector(".map25d-explorer-tag");
    if (tag) tag.textContent = t("小修");
    floorButtons.forEach(({ btn, spec }, f) => {
      const kLabel = t(spec.kind || "补给岛");
      btn.title = `F${f} ${kLabel}`;
      btn.setAttribute("aria-label", `F${f} ${kLabel}`);
    });
  }

  function render(opts = {}) {
    lastRenderOpts = opts;
    const {
      icons = {},
      planetId = 1,
      maxFloors = 15,
      currentFloor = 1,
      highestFloor = 1,
      floorLevels = {},
      getFloorSpec = null,
      teleportMode = false,
      animate: shouldAnimate = false,
      threatAlert = false
    } = opts;

    ensureStaticNodes(maxFloors, icons, getFloorSpec, planetId);
    const clampedHighest = Math.min(FLOOR_COORDS.length, Math.max(1, Number(highestFloor) || 1));
    const curFloor = Math.min(FLOOR_COORDS.length, Math.max(1, Number(currentFloor) || 1));

    floorButtons.forEach(({ btn, spec, starsEl }, f) => {
      const isLocked = f > clampedHighest;
      const isFrontier = f === clampedHighest;
      const isCurrent = f === curFloor;
      const tLv = isLocked ? 1 : Math.max(1, Math.min(3, Number(floorLevels?.[f]) || 1));
      btn.classList.toggle("is-locked", isLocked);
      btn.classList.toggle("is-frontier", isFrontier);
      btn.classList.toggle("is-current", isCurrent);
      btn.classList.toggle("is-teleport", !!teleportMode);
      btn.classList.toggle("is-lv2", !isLocked && tLv === 2);
      btn.classList.toggle("is-lv3", !isLocked && tLv >= 3);
      btn.classList.toggle("is-boss-normal", spec?.bossTier === "normal");
      btn.classList.toggle("is-boss-hard", spec?.bossTier === "hard");
      btn.classList.toggle("is-boss-extreme", spec?.bossTier === "extreme");
      if (starsEl) starsEl.textContent = !isLocked && tLv >= 2 ? (tLv >= 3 ? "★★" : "★") : "";
    });

    if (ufoBtn) ufoBtn.classList.toggle("is-alert", !!threatAlert);
    updateLandmarkLabels();

    const [tx, ty] = getFloorCoord(curFloor);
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
        explorerEl.style.left = `${(tx * 100).toFixed(2)}%`;
        explorerEl.style.top = `${(ty * 100).toFixed(2)}%`;
      }
    }
  }

  function focusFloor(floorNum) {
    const [, fy] = getFloorCoord(floorNum);
    const vh = host.clientHeight || 844;
    if (zoomGoal < 1.1 && Math.abs(fy - 0.5) > 0.2) {
      zoomGoal = 1.12;
    }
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
    panGoalY = 0;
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
    el.style.left = `${(fx * 100).toFixed(2)}%`;
    el.style.top = `${(fy * 100).toFixed(2)}%`;
    el.style.color = color;
    popupsLayer.appendChild(el);
    setTimeout(() => el.remove(), 1250);
  }

  function playEffect(type) {
    const now = performance.now();
    if (type === "siege-laser") shakeUntil = now + 700;
    activeEffects.push({ type, start: now, duration: type === "siege-laser" ? 900 : 1550 });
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
      explorerEl.style.left = `${(explorerX * 100).toFixed(2)}%`;
      explorerEl.style.top = `${(explorerY * 100).toFixed(2)}%`;
    }

    ctx.clearRect(0, 0, stageW, stageH);

    // 1. Animated scrolling waterfall shimmer + splash mist
    for (const wf of WATERFALLS) {
      const wx = wf.x * stageW;
      const wy0 = wf.y0 * stageH;
      const wy1 = wf.y1 * stageH;
      const ww = wf.w * stageW;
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
        const alpha = Math.sin(prog * Math.PI) * 0.55;
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.fillRect(sx - 1, sy, 2, 14);
      }
      if (wf.mist) {
        const mr = ww * (1.2 + Math.sin(nowSec * 2.8 + wf.x * 10) * 0.18);
        const mg = ctx.createRadialGradient(wx, wy1 - 6, 2, wx, wy1 - 6, mr);
        mg.addColorStop(0, "rgba(235,254,255,0.52)");
        mg.addColorStop(1, "rgba(235,254,255,0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(wx, wy1 - 6, mr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Pulsing additive light halos (stargate, crystals, lanterns, summit gem, UFO)
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const g of GLOW_POINTS) {
      const gx = g.x * stageW;
      const gy = g.y * stageH;
      const gr = g.r * stageW;
      const alpha = g.base + Math.sin(nowSec * 2.5 + g.x * 14) * g.amp;
      const rg = ctx.createRadialGradient(gx, gy, 1, gx, gy, gr);
      rg.addColorStop(0, `rgba(${g.col},${Math.max(0, alpha).toFixed(2)})`);
      rg.addColorStop(1, `rgba(${g.col},0)`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
    if (lastRenderOpts?.threatAlert) {
      const ux = 0.505 * stageW;
      const uy = 0.125 * stageH;
      const pulse = 0.16 + Math.sin(nowSec * 5.2) * 0.1;
      const beam = ctx.createLinearGradient(ux, uy, ux, 0.28 * stageH);
      beam.addColorStop(0, `rgba(244,63,94,${pulse.toFixed(2)})`);
      beam.addColorStop(1, "rgba(244,63,94,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(ux - stageW * 0.03, uy);
      ctx.lineTo(ux + stageW * 0.03, uy);
      ctx.lineTo(ux + stageW * 0.11, 0.28 * stageH);
      ctx.lineTo(ux - stageW * 0.11, 0.28 * stageH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. Drifting foreground clouds with gentle pan parallax
    for (const c of CLOUD_PUFFS) {
      const drift = ambientFloat ? Math.sin(nowSec * 0.35 + c.phase) * 0.045 : 0;
      const cx = (c.x + drift) * stageW + panX * 0.06 * c.parallax;
      const cy = c.y * stageH;
      const rx = c.rx * stageW;
      const ry = c.ry * stageH;
      const cg = ctx.createRadialGradient(cx, cy - ry * 0.15, rx * 0.1, cx, cy, rx);
      cg.addColorStop(0, "rgba(255,250,244,0.44)");
      cg.addColorStop(0.65, "rgba(255,224,205,0.22)");
      cg.addColorStop(1, "rgba(255,224,205,0)");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Falling sakura petals & subtle warm fireflies
    const dt = 0.016;
    for (const p of petals) {
      if (ambientFloat) {
        p.x += (p.vx + Math.sin(nowSec * 1.4 + p.phase) * 0.014) * dt;
        p.y += p.vy * dt;
        if (p.y > 0.96) { p.y = 0.08; p.x = (p.x + 0.37) % 1; }
        if (p.x < 0) p.x += 1;
      }
      const px = p.x * stageW;
      const py = p.y * stageH;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(nowSec * 1.5 + p.phase);
      ctx.fillStyle = "rgba(255,175,216,0.82)";
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const f of fireflies) {
      const alpha = 0.32 + Math.sin(nowSec * 3.1 + f.phase) * 0.28;
      ctx.fillStyle = `rgba(255,238,145,${Math.max(0, alpha).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x * stageW, f.y * stageH, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Highlight beacons & active battle/upgrade effects
    highlightedFloors.forEach((until, fl) => {
      if (nowMs >= until) { highlightedFloors.delete(fl); return; }
      const [fx, fy] = getFloorCoord(fl);
      const pulseR = 16 + Math.sin(nowSec * 6) * 4;
      ctx.strokeStyle = "rgba(250,204,21,0.92)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(fx * stageW, fy * stageH, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    });

    activeEffects = activeEffects.filter((fx) => {
      const u = (nowMs - fx.start) / fx.duration;
      if (u >= 1) return false;
      ctx.save();
      if (fx.type === "shield-push") {
        const cx = 0.5 * stageW;
        const cy = 0.72 * stageH;
        const r = stageW * (0.28 + u * 0.26);
        ctx.strokeStyle = `rgba(56,189,248,${(0.85 * (1 - u)).toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.type === "siege-laser") {
        ctx.strokeStyle = `rgba(251,113,133,${(0.92 * (1 - u)).toFixed(2)})`;
        ctx.lineWidth = 5 * (1 - u * 0.5);
        ctx.beginPath();
        ctx.moveTo(0.505 * stageW, 0.126 * stageH);
        ctx.lineTo(0.205 * stageW, 0.712 * stageH);
        ctx.stroke();
      } else if (fx.type === "upgrade-glow") {
        const gx = 0.205 * stageW;
        const gy = 0.712 * stageH;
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

  // Smooth drag-pan + pinch/wheel zoom without stealing button clicks
  const pointers = new Map();
  let dragMoved = false;
  let lastSingle = null;
  let lastPinchDist = 0;

  host.addEventListener("pointerdown", (e) => {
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
      const totalDist = Math.hypot(e.clientX - lastSingle.sx, e.clientY - lastSingle.sy);
      if (totalDist > 8) dragMoved = true;
      if (dragMoved) {
        const dx = e.clientX - lastSingle.x;
        const dy = e.clientY - lastSingle.y;
        [panGoalX, panGoalY] = clampPan(panGoalX + dx, panGoalY + dy, zoomGoal);
      }
      lastSingle.x = e.clientX;
      lastSingle.y = e.clientY;
    }
  });

  const endPointer = (e) => {
    pointers.delete(e.pointerId);
    if (dragMoved) suppressClickUntil = performance.now() + 120;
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

  host.addEventListener("wheel", (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    zoomGoal = Math.max(1, Math.min(2.15, zoomGoal * factor));
    [panGoalX, panGoalY] = clampPan(panGoalX, panGoalY, zoomGoal);
  }, { passive: false });

  const unsubscribeLang = onLangChange(updateLandmarkLabels);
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
      const tiles = [...floorButtons.entries()].map(([floor, { btn }]) => {
        const r = btn.getBoundingClientRect();
        return { floor, index: floor - 1, x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      return { camPos: [Number(panX.toFixed(2)), Number(panY.toFixed(2)), Number(zoom.toFixed(3))], tiles };
    },
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      unsubscribeLang?.();
      host.remove();
    }
  };
}
