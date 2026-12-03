/**
 * HD Miniature-Diorama Floating Island Map Stage.
 * Renders seasonal diorama artwork with 3D perspective parallax tilt, live canvas
 * seasonal particles & waterfall glints, elliptical 15-tile route medallions,
 * animated Tinker explorer token, and clickable central Home medallion.
 * Preserves window.ISLAND_MAP contract and events for game.js.
 */
import { t, onLangChange } from "./i18n.js?v=cg-v7";

const SEASON_ART = [
  "assets/diorama/island-spring.webp",
  "assets/diorama/island-summer.webp",
  "assets/diorama/island-autumn.webp",
  "assets/diorama/island-winter.webp"
];

const SEASON_FX = [
  { particle: "#ffb8d9", glow: "rgba(255,180,218,0.65)", sky: "#101b32", vy: 0.45, vx: 0.28 },
  { particle: "#ffe680", glow: "rgba(110,231,255,0.65)", sky: "#0f2036", vy: -0.22, vx: 0.18 },
  { particle: "#ff9f43", glow: "rgba(255,190,110,0.65)", sky: "#17172b", vy: 0.52, vx: 0.35 },
  { particle: "#e8f6ff", glow: "rgba(125,211,252,0.7)", sky: "#0b1629", vy: 0.62, vx: 0.14 }
];

const TILE_COLORS = {
  "森林关": "#4d9b6f",
  "物品关": "#58a677",
  "奇遇格": "#e5ad55",
  "工坊关": "#6b8dc3",
  "挑战关": "#b17fc0",
  "解答关": "#6fa8b0",
  "故障格": "#df7b62",
  "悠闲格": "#9d88c1",
  "回退格": "#b57492",
  "建筑格": "#639fad",
  "探险格": "#2ea3b8",
  "终点": "#e9c766"
};

// Elliptical orbital coordinates (% of stage) framing the center floating island artwork
const ROUTE_COORDS = Array.from({ length: window.GAME_DATA.boardKinds.length }, (_, i) => {
  const total = window.GAME_DATA.boardKinds.length;
  const angle = -Math.PI * 0.5 + (i / total) * Math.PI * 2;
  const bob = (i % 2 === 0 ? -1.4 : 1.4);
  return {
    xPct: 50 + Math.cos(angle) * 40.5,
    yPct: 50 + Math.sin(angle) * 35.5 + bob
  };
});

let hostEl = null;
let stageEl = null;
let planeEl = null;
let imgEl = null;
let canvasEl = null;
let ctx = null;
let homeBtn = null;
let explorerEl = null;
let tileButtons = [];

let autoFloat = true;
let paused = false;
let currentSeason = -1;
let curPos = 0;
let fromPos = 0;
let toPos = 0;
let moveTween = 1;
let curHomeLevel = 0;
let curIntegrity = 100;
let curMature = 0;

let rotX = 4;
let rotY = 0;
let targetRotX = 4;
let targetRotY = 0;
let dragStart = null;
let rafId = 0;
let ro = null;
let unsubLang = null;

const particles = Array.from({ length: 48 }, (_, i) => ({
  x: Math.random(),
  y: Math.random(),
  r: 2 + (i % 3) * 1.4,
  phase: i * 0.7
}));

function syncLabels(kinds) {
  tileButtons.forEach((btn, i) => {
    const labelEl = btn.querySelector(".tile-node-name");
    if (labelEl) labelEl.textContent = `${i + 1} ${t(kinds[i])}`;
  });
  if (explorerEl) {
    const tag = explorerEl.querySelector(".explorer-tag");
    if (tag) tag.textContent = t("小修");
  }
  syncHomeNode();
}

function syncHomeNode() {
  if (!homeBtn) return;
  const icon = curIntegrity < 100 ? "🔧" : "🏡";
  const badge = curMature > 0 ? ` · 🍎${curMature}` : "";
  const lvTag = curHomeLevel > 0 ? ` Lv.${curHomeLevel}` : "";
  homeBtn.classList.toggle("is-damaged", curIntegrity < 100);
  homeBtn.innerHTML = `<span class="home-node-dot">${icon}</span><b>${t("小修的家")}${lvTag}${badge}</b>`;
}

function setExplorerAt(xPct, yPct, hop = 0) {
  if (!explorerEl) return;
  explorerEl.style.left = `${xPct}%`;
  explorerEl.style.top = `${yPct - hop * 4.5}%`;
}

function resizeCanvas() {
  if (!stageEl || !canvasEl) return;
  const w = Math.max(1, stageEl.clientWidth);
  const h = Math.max(1, stageEl.clientHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvasEl.width = Math.round(w * dpr);
  canvasEl.height = Math.round(h * dpr);
}

function drawVfx(nowMs) {
  if (!ctx || !canvasEl) return;
  const w = canvasEl.width;
  const h = canvasEl.height;
  if (!w || !h) return;
  const sec = nowMs * 0.001;
  const fx = SEASON_FX[((currentSeason % 4) + 4) % 4];
  ctx.clearRect(0, 0, w, h);

  // Subtle glowing orbital dashed guide ring connecting all 15 tiles around the island
  ctx.save();
  ctx.strokeStyle = "rgba(255, 240, 194, 0.32)";
  ctx.lineWidth = Math.max(1.5, w * 0.0022);
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ROUTE_COORDS.forEach((pt, idx) => {
    const px = (pt.xPct / 100) * w;
    const py = (pt.yPct / 100) * h;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Animated shimmer glints over central turquoise lagoon & waterfall edge
  for (let i = 0; i < 6; i++) {
    const gx = w * (0.46 + Math.sin(sec * 0.9 + i * 1.4) * 0.07);
    const gy = h * (0.55 + (i % 3) * 0.06 + Math.cos(sec * 1.3 + i) * 0.015);
    const alpha = 0.25 + 0.35 * Math.sin(sec * 2.5 + i);
    const r = Math.max(4, w * 0.012);
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
    g.addColorStop(0, `rgba(186, 250, 255, ${Math.max(0, alpha)})`);
    g.addColorStop(1, "rgba(186, 250, 255, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Seasonal floating particles (petals / fireflies / autumn leaves / snow)
  ctx.fillStyle = fx.particle;
  for (const p of particles) {
    p.y += fx.vy * 0.0024;
    p.x += Math.sin(sec * 0.8 + p.phase) * 0.0008 + fx.vx * 0.0005;
    if (p.y > 1.04) p.y = -0.04;
    if (p.y < -0.04) p.y = 1.04;
    if (p.x > 1.04) p.x = -0.04;
    if (p.x < -0.04) p.x = 1.04;
    const px = p.x * w;
    const py = p.y * h;
    ctx.globalAlpha = 0.52 + 0.35 * Math.sin(sec * 2.2 + p.phase);
    ctx.beginPath();
    if (currentSeason === 0 || currentSeason === 2) {
      ctx.ellipse(px, py, p.r * 1.6, p.r * 0.85, sec + p.phase, 0, Math.PI * 2);
    } else {
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Smoke wisps rising from central cottage when aliens damaged the island
  if (curIntegrity < 100) {
    for (let s = 0; s < 5; s++) {
      const k = ((sec * 0.35 + s * 0.2) % 1);
      const sx = w * (0.52 + Math.sin(sec * 2 + s) * 0.02);
      const sy = h * (0.43 - k * 0.14);
      ctx.fillStyle = `rgba(92, 99, 110, ${(1 - k) * 0.45})`;
      ctx.beginPath();
      ctx.arc(sx, sy, w * (0.012 + k * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function tick(nowMs) {
  rafId = requestAnimationFrame(tick);
  if (paused || window.SDK_MANAGER?.isPaused?.()) return;

  const sec = nowMs * 0.001;
  const idleY = autoFloat ? Math.sin(sec * 0.55) * 4.2 : 0;
  const idleX = autoFloat ? Math.cos(sec * 0.4) * 1.6 : 0;
  rotX += (targetRotX + idleX - rotX) * 0.08;
  rotY += (targetRotY + idleY - rotY) * 0.08;
  const bobY = autoFloat ? Math.sin(sec * 1.15) * 4 : 0;

  if (planeEl) {
    planeEl.style.transform = `perspective(1200px) translateY(${bobY.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
  }

  if (moveTween < 1) {
    moveTween = Math.min(1, moveTween + 0.075);
    const e = moveTween * moveTween * (3 - 2 * moveTween);
    const a = ROUTE_COORDS[fromPos] || ROUTE_COORDS[0];
    const b = ROUTE_COORDS[toPos] || ROUTE_COORDS[0];
    const hop = Math.sin(moveTween * Math.PI);
    setExplorerAt(a.xPct + (b.xPct - a.xPct) * e, a.yPct + (b.yPct - a.yPct) * e, hop);
  }

  drawVfx(nowMs);
}

function initialize(container, kinds, icons) {
  hostEl = container;
  container.classList.add("island-3d-host");
  container.innerHTML =
    '<div class="island-diorama-stage">' +
      '<div class="island-diorama-plane">' +
        '<img class="island-diorama-art" alt="" draggable="false">' +
        '<canvas class="island-webgl"></canvas>' +
        '<div class="island-route-overlay"></div>' +
        '<button type="button" class="island-home-node"></button>' +
        '<div class="island-explorer-token">' +
          '<span class="explorer-avatar">🧑‍🔧</span>' +
          '<span class="explorer-tag"></span>' +
        '</div>' +
      '</div>' +
    '</div>';

  stageEl = container.querySelector(".island-diorama-stage");
  planeEl = container.querySelector(".island-diorama-plane");
  imgEl = container.querySelector(".island-diorama-art");
  canvasEl = container.querySelector("canvas.island-webgl");
  ctx = canvasEl.getContext("2d");
  const routeHost = container.querySelector(".island-route-overlay");
  homeBtn = container.querySelector(".island-home-node");
  explorerEl = container.querySelector(".island-explorer-token");

  tileButtons = kinds.map((kind, index) => {
    const pt = ROUTE_COORDS[index];
    const accent = TILE_COLORS[kind] || "#7396b4";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "island-tile-node";
    btn.style.left = `${pt.xPct}%`;
    btn.style.top = `${pt.yPct}%`;
    btn.style.setProperty("--tile-accent", accent);
    btn.innerHTML =
      `<span class="tile-node-badge">${icons[kind] || "⭐"}</span>` +
      `<span class="tile-node-name">${index + 1} ${t(kind)}</span>`;
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      window.dispatchEvent(new CustomEvent("map-tile-selected", { detail: { index } }));
    });
    routeHost.appendChild(btn);
    return btn;
  });

  homeBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    window.dispatchEvent(new CustomEvent("island-home-selected"));
  });

  // Gentle interactive pointer parallax tilt across the diorama stage
  stageEl.addEventListener("pointerdown", (ev) => {
    if (ev.target.closest("button")) return;
    dragStart = { x: ev.clientX, y: ev.clientY, rx: targetRotX, ry: targetRotY };
  });
  window.addEventListener("pointermove", (ev) => {
    if (!dragStart) return;
    const dx = ev.clientX - dragStart.x;
    const dy = ev.clientY - dragStart.y;
    targetRotY = Math.max(-14, Math.min(14, dragStart.ry + dx * 0.04));
    targetRotX = Math.max(-6, Math.min(12, dragStart.rx - dy * 0.03));
  });
  const endDrag = () => { dragStart = null; };
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  unsubLang?.();
  unsubLang = onLangChange(() => syncLabels(kinds));

  ro = new ResizeObserver(resizeCanvas);
  ro.observe(stageEl);
  resizeCanvas();

  const startPt = ROUTE_COORDS[0];
  setExplorerAt(startPt.xPct, startPt.yPct, 0);
  syncLabels(kinds);
  rafId = requestAnimationFrame(tick);
  return true;
}

function applySeason(seasonIdx = 0) {
  const s = ((Number(seasonIdx) || 0) % 4 + 4) % 4;
  if (currentSeason === s || !imgEl || !stageEl) return;
  currentSeason = s;
  imgEl.src = SEASON_ART[s];
  stageEl.style.background = SEASON_FX[s].sky;
}

function render(container, { kinds, icons, position, animate: shouldAnimate = false, homeLevel = 0, islandIntegrity = 100, matureTrees = 0, season = 0 }) {
  if (!stageEl) {
    initialize(container, kinds, icons);
  }
  applySeason(season);

  curHomeLevel = homeLevel;
  curIntegrity = islandIntegrity;
  curMature = matureTrees;
  syncHomeNode();

  tileButtons.forEach((btn, idx) => {
    btn.classList.toggle("is-current", idx === position);
  });

  if (shouldAnimate && position !== curPos) {
    fromPos = curPos;
    toPos = position;
    moveTween = 0;
  } else {
    fromPos = position;
    toPos = position;
    moveTween = 1;
    const pt = ROUTE_COORDS[position] || ROUTE_COORDS[0];
    setExplorerAt(pt.xPct, pt.yPct, 0);
  }
  curPos = position;

  container.dataset.ready = "1";
  container.dataset.position = String(position);
  container.dataset.nodeCount = String(kinds.length);
  container.dataset.homeLevel = String(homeLevel);
  container.dataset.season = String(currentSeason);
}

window.ISLAND_MAP = Object.freeze({
  render,
  stepDuration: 360,
  resetCamera() {
    targetRotX = 4;
    targetRotY = 0;
  },
  toggleRotate() {
    autoFloat = !autoFloat;
    return autoFloat;
  },
  setPaused(flag) {
    paused = !!flag;
  }
});

window.addEventListener("pagehide", () => {
  cancelAnimationFrame(rafId);
  ro?.disconnect();
  unsubLang?.();
});
