/* Fullscreen interactive spatial Home Courtyard Designer: place, drag, rotate, craft & store furniture models. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  makeMat,
  createRenderer,
  applyDioramaEnv,
  createTinker3D,
  createPopupSprite,
  disposeScene3D
} from "./scene3d-shared.js?v=cg-v18";

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);
const GRID_STEP = 0.9;
const GRID_COLS = [-3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.6];
const GRID_ROWS = [-2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7];

function isHouseFootprint(x, z) {
  return Math.abs(x) <= 1.15 && Math.abs(z) <= 1.05;
}

function snapCoord(v, min, max) {
  const snapped = Math.round(v / GRID_STEP) * GRID_STEP;
  return Math.max(min, Math.min(max, Number(snapped.toFixed(2))));
}

function cellKey(x, z) {
  return `${Math.round(x * 10)}_${Math.round(z * 10)}`;
}

function buildCottageModel(level, style) {
  const g = new THREE.Group();
  const roofHex = ({ teal: "#4e9299", rose: "#d97b74", violet: "#7668a6" })[style] || "#4e9299";
  const part = (geom, col, x, y, z, rotY = 0) => {
    const m = new THREE.Mesh(geom, makeMat(col, { roughness: 0.78 }));
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  if (level <= 0) {
    part(new THREE.BoxGeometry(1.5, 0.16, 1.3), "#d4bf98", 0, 0.08, 0);
    part(new THREE.CylinderGeometry(0.05, 0.06, 1.35, 6), "#7c583c", -0.45, 0.72, -0.35);
    const flag = part(new THREE.BoxGeometry(0.55, 0.34, 0.05), "#f59e0b", -0.15, 1.16, -0.35);
    flag.rotation.y = 0.15;
    part(new THREE.BoxGeometry(0.45, 0.35, 0.35), "#b48653", 0.38, 0.32, 0.25);
    return g;
  }
  const wallHex = ["", "#f7e6c4", "#ddeacc", "#e0d4f5", "#cbe0f5", "#fef0c3"][level] || "#f7e6c4";
  const scale = level >= 4 ? 1.08 : 1.0;
  part(new THREE.BoxGeometry(1.65 * scale, 0.14, 1.45 * scale), "#b8b4aa", 0, 0.07, 0);
  part(new THREE.BoxGeometry(1.38 * scale, 0.92 * scale, 1.18 * scale), wallHex, 0, 0.56 * scale, 0);
  if (level >= 3) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.76 * scale, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      makeMat(roofHex, { roughness: 0.65 })
    );
    dome.position.y = 1.02 * scale;
    dome.castShadow = true;
    g.add(dome);
    const tube = part(new THREE.CylinderGeometry(0.08, 0.06, 0.68, 8), "#eab308", 0.16, 1.42 * scale, 0.12);
    tube.rotation.z = -0.78;
    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 6),
      makeMat("#7dd3fc", { emissive: "#38bdf8", emissiveIntensity: 0.75 })
    );
    lens.position.set(0.42, 1.66 * scale, 0.12);
    g.add(lens);
  } else {
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.06 * scale, 0.68 * scale, 4),
      makeMat(roofHex, { roughness: 0.7 })
    );
    roof.position.y = 1.32 * scale;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);
  }
  // Door & glowing windows
  part(new THREE.BoxGeometry(0.32, 0.52, 0.06), "#7c5338", 0, 0.38, 0.6 * scale);
  [-0.4, 0.4].forEach((wx) => {
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.06),
      makeMat("#fde68a", { emissive: "#fbbf24", emissiveIntensity: 0.45 })
    );
    win.position.set(wx, 0.66, 0.6 * scale);
    g.add(win);
  });
  if (level >= 2) {
    part(new THREE.CylinderGeometry(0.1, 0.12, 0.52, 6), "#a1725d", 0.42, 1.24, -0.35);
  }
  if (level >= 4) {
    [[-0.88, -0.72], [0.88, -0.72], [-0.88, 0.72], [0.88, 0.72]].forEach(([px, pz]) => {
      part(new THREE.CylinderGeometry(0.08, 0.11, 0.72, 6), "#64748b", px, 0.38, pz);
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        makeMat("#38bdf8", { emissive: "#0ea5e9", emissiveIntensity: 0.9 })
      );
      gem.position.set(px, 0.84, pz);
      g.add(gem);
    });
  }
  if (level >= 5) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.04, 8, 24),
      makeMat("#fde047", { emissive: "#f59e0b", emissiveIntensity: 0.95 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.92;
    g.add(halo);
  }
  return g;
}

function buildDecorModel3D(id) {
  const root = new THREE.Group();
  let animRef = null;
  const part = (geom, col, x, y, z, opts = {}) => {
    const m = new THREE.Mesh(geom, makeMat(col, opts));
    m.position.set(x, y, z);
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.rz) m.rotation.z = opts.rz;
    if (opts.ry) m.rotation.y = opts.ry;
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };
  if (id === "sakura") {
    part(new THREE.CylinderGeometry(0.08, 0.13, 0.64, 7), "#7c5338", 0, 0.32, 0);
    part(new THREE.SphereGeometry(0.36, 10, 8), "#f9a8d4", 0, 0.78, 0, { roughness: 0.9 });
    part(new THREE.SphereGeometry(0.24, 8, 6), "#fbcfe8", -0.22, 0.68, 0.14);
    part(new THREE.SphereGeometry(0.22, 8, 6), "#f472b6", 0.21, 0.72, -0.1);
  } else if (id === "lantern") {
    part(new THREE.CylinderGeometry(0.06, 0.09, 0.12, 8), "#475569", 0, 0.06, 0);
    part(new THREE.CylinderGeometry(0.04, 0.045, 0.76, 8), "#334155", 0, 0.44, 0);
    part(new THREE.BoxGeometry(0.2, 0.05, 0.06), "#334155", 0.07, 0.8, 0);
    const bulb = part(new THREE.SphereGeometry(0.12, 10, 8), "#fef08a", 0.15, 0.68, 0, {
      emissive: "#fbbf24",
      emissiveIntensity: 0.95
    });
    animRef = { bulb };
  } else if (id === "flowerbed") {
    part(new THREE.BoxGeometry(0.68, 0.16, 0.48), "#9a6b49", 0, 0.08, 0);
    part(new THREE.BoxGeometry(0.58, 0.08, 0.38), "#5b8f4d", 0, 0.16, 0);
    [[-0.17, "#fb7185"], [0, "#facc15"], [0.17, "#f472b6"]].forEach(([fx, col]) => {
      part(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 5), "#4d915e", fx, 0.24, 0.04);
      part(new THREE.SphereGeometry(0.075, 7, 6), col, fx, 0.32, 0.04);
    });
  } else if (id === "bench") {
    [-0.24, 0.24].forEach((lx) => {
      part(new THREE.BoxGeometry(0.06, 0.2, 0.32), "#475569", lx, 0.1, 0);
    });
    part(new THREE.BoxGeometry(0.66, 0.06, 0.34), "#c08956", 0, 0.22, 0);
    part(new THREE.BoxGeometry(0.66, 0.24, 0.06), "#b57a47", 0, 0.38, -0.14);
  } else if (id === "fountain") {
    part(new THREE.CylinderGeometry(0.38, 0.42, 0.16, 12), "#cbd5e1", 0, 0.08, 0);
    part(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 12), "#38bdf8", 0, 0.16, 0, {
      emissive: "#0ea5e9",
      emissiveIntensity: 0.45,
      roughness: 0.2
    });
    part(new THREE.CylinderGeometry(0.1, 0.14, 0.32, 10), "#e2e8f0", 0, 0.28, 0);
    const jet = part(new THREE.ConeGeometry(0.11, 0.26, 8), "#bae6fd", 0, 0.52, 0, {
      emissive: "#7dd3fc",
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.85
    });
    animRef = { jet };
  } else if (id === "swing") {
    [-0.3, 0.3].forEach((sx) => {
      part(new THREE.CylinderGeometry(0.035, 0.045, 0.82, 6), "#8a5e3d", sx, 0.4, 0.12, { rx: 0.16 });
      part(new THREE.CylinderGeometry(0.035, 0.045, 0.82, 6), "#8a5e3d", sx, 0.4, -0.12, { rx: -0.16 });
    });
    part(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 6), "#7c5338", 0, 0.78, 0, { rz: Math.PI / 2 });
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.76, 0);
    [-0.14, 0.14].forEach((rx) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), makeMat("#e6d8b5"));
      rope.position.set(rx, -0.25, 0);
      pivot.add(rope);
    });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.18), makeMat("#f59e0b"));
    seat.position.set(0, -0.5, 0);
    pivot.add(seat);
    root.add(pivot);
    animRef = { swingPivot: pivot };
  } else if (id === "catnest") {
    part(new THREE.CylinderGeometry(0.28, 0.3, 0.09, 10), "#d6b084", 0, 0.045, 0);
    part(new THREE.CylinderGeometry(0.06, 0.07, 0.58, 8), "#a6794f", -0.06, 0.34, 0);
    part(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 10), "#f3d5a5", -0.06, 0.64, 0);
    part(new THREE.BoxGeometry(0.24, 0.2, 0.24), "#e7b98a", 0.12, 0.18, 0.04);
    // Tiny curled cat on top platform
    part(new THREE.SphereGeometry(0.1, 8, 6), "#f59e0b", -0.06, 0.74, 0);
    part(new THREE.ConeGeometry(0.035, 0.07, 4), "#f59e0b", -0.1, 0.84, 0.04);
    part(new THREE.ConeGeometry(0.035, 0.07, 4), "#f59e0b", -0.02, 0.84, 0.04);
  } else {
    // stargazer
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.52, 6), makeMat("#78553b"));
      leg.position.set(Math.cos(a) * 0.14, 0.24, Math.sin(a) * 0.14);
      leg.rotation.z = Math.cos(a) * 0.36;
      leg.rotation.x = -Math.sin(a) * 0.36;
      root.add(leg);
    }
    const scope = part(new THREE.CylinderGeometry(0.08, 0.055, 0.56, 10), "#eab308", 0, 0.55, 0, { rz: -0.95 });
    const glass = part(new THREE.SphereGeometry(0.085, 8, 6), "#7dd3fc", 0.22, 0.7, 0, {
      emissive: "#38bdf8",
      emissiveIntensity: 0.7
    });
    animRef = { scope, glass };
  }
  // Hitbox cylinder for easy mobile tap/drag
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.9, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.45;
  root.add(hitMesh);
  return { root, hitMesh, animRef };
}

function mount({
  container,
  journey,
  getStars,
  addStars,
  spendResCost,
  getResCount,
  formatCost,
  formatMissingItems,
  onUpdate,
  onClose
}) {
  const C = window.GAME_CATALOG;
  const yardDecors = C?.YARD_DECORS || [];
  if (!journey.decorStock || typeof journey.decorStock !== "object") journey.decorStock = {};
  if (!Array.isArray(journey.yardPlacements)) journey.yardPlacements = [];

  window.ISLAND_MAP?.setPaused?.(true);
  let closed = false;
  let tab = "warehouse"; // "warehouse" | "craft"
  let selectedUid = journey.yardPlacements[0]?.uid || null;
  let draggingUid = null;
  let dragPrev = null;
  let dragValid = true;
  let adGiftClaimed = false;
  let feedbackMsg = "";

  const wrap = document.createElement("div");
  wrap.className = "decor3d-wrap";
  wrap.innerHTML =
    '<div class="decor3d-canvas-host"></div>' +
    '<div class="decor3d-top">' +
      '<div class="decor3d-stats">' +
        '<b id="d3-title">🏡 ' + t("立体庭院装扮") + '</b>' +
        '<span id="d3-prosperity"></span>' +
      '</div>' +
      '<button type="button" id="d3-save-exit" class="primary-button">✅ ' + t("保存返回") + '</button>' +
    '</div>' +
    '<div class="decor3d-hint" id="d3-hint">' + t("拖动家具自由摆放，单指滑动草地可旋转视角；从下方仓库拿取或打造新家具。") + '</div>' +
    '<div class="decor3d-selected-bar" id="d3-selected-bar" hidden></div>' +
    '<div class="decor3d-bottom">' +
      '<div class="decor3d-tabs">' +
        '<button type="button" class="decor3d-tab is-active" data-d3-tab="warehouse">📦 ' + t("我的仓库") + '</button>' +
        '<button type="button" class="decor3d-tab" data-d3-tab="craft">🛠️ ' + t("打造家具") + '</button>' +
        '<button type="button" class="decor3d-tab" id="d3-ad-gift">🎬 ' + t("广告礼盒") + '</button>' +
      '</div>' +
      '<div class="decor3d-shelf" id="d3-shelf"></div>' +
    '</div>';
  container.innerHTML = "";
  container.appendChild(wrap);

  const canvasHost = wrap.querySelector(".decor3d-canvas-host");
  let renderer, scene, camera, controls, resizeObserver, rafId = 0;

  try {
    renderer = createRenderer(canvasHost, "decor3d-canvas");
    renderer.domElement.style.touchAction = "none";
  } catch {
    onClose?.();
    return { dispose() {}, refreshLang() {} };
  }

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#b4dcef");
  scene.fog = new THREE.FogExp2("#b4dcef", 0.022);
  applyDioramaEnv(renderer, scene, { intensity: 0.72, bg: "#b4dcef" });

  camera = new THREE.PerspectiveCamera(42, 1.4, 0.1, 70);
  camera.position.set(0, 7.2, 8.8);
  camera.lookAt(0, 0.5, 0);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.4, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 5.4;
  controls.maxDistance = 13.5;
  controls.minPolarAngle = 0.42;
  controls.maxPolarAngle = 1.25;

  scene.add(new THREE.HemisphereLight("#eef8ff", "#537a57", 1.55));
  const sun = new THREE.DirectionalLight("#fff1d6", 2.4);
  sun.position.set(-6, 11, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  // Sculpted courtyard floating terrace deck
  const grassDeck = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.42, 6.8),
    makeMat("#7ec278", { roughness: 0.9 })
  );
  grassDeck.position.y = -0.21;
  grassDeck.receiveShadow = true;
  scene.add(grassDeck);

  const cliffBase = new THREE.Mesh(
    new THREE.CylinderGeometry(5.1, 3.2, 2.2, 10),
    makeMat("#5c6d92", { roughness: 0.92 })
  );
  cliffBase.position.y = -1.45;
  scene.add(cliffBase);

  // Courtyard stone entrance walk & picket corner posts
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.35, 0.06, 8),
      makeMat("#dfd8c0", { roughness: 0.88 })
    );
    step.position.set(0, 0.01, 1.3 + i * 0.55);
    step.receiveShadow = true;
    scene.add(step);
  }
  [[-4.1, -3.2], [4.1, -3.2], [-4.1, 3.2], [4.1, 3.2]].forEach(([fx, fz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.16), makeMat("#9c6e49"));
    post.position.set(fx, 0.22, fz);
    post.castShadow = true;
    scene.add(post);
  });

  // Subtle snap grid dots
  const gridDots = new THREE.Group();
  GRID_COLS.forEach((gx) => {
    GRID_ROWS.forEach((gz) => {
      if (isHouseFootprint(gx, gz)) return;
      const dot = new THREE.Mesh(
        new THREE.RingGeometry(0.12, 0.17, 12),
        makeMat("#ffffff", { transparent: true, opacity: 0.25, side: THREE.DoubleSide })
      );
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(gx, 0.015, gz);
      gridDots.add(dot);
    });
  });
  scene.add(gridDots);

  // Central Cottage + Tinker idling near house path
  const cottage = buildCottageModel(journey.homeLevel || 0, journey.homeStyle || "teal");
  scene.add(cottage);

  const tinker = createTinker3D({ scale: 0.78 });
  tinker.root.position.set(-1.35, 0, 1.35);
  tinker.root.rotation.y = 0.55;
  scene.add(tinker.root);

  // Placement indicator rings
  const selectRing = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.52, 20),
    makeMat("#fde047", { emissive: "#f59e0b", emissiveIntensity: 0.85, side: THREE.DoubleSide })
  );
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = 0.03;
  selectRing.visible = false;
  scene.add(selectRing);

  const dragGhostRing = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.5, 20),
    makeMat("#4ade80", { emissive: "#22c55e", emissiveIntensity: 0.85, side: THREE.DoubleSide })
  );
  dragGhostRing.rotation.x = -Math.PI / 2;
  dragGhostRing.position.y = 0.035;
  dragGhostRing.visible = false;
  scene.add(dragGhostRing);

  const rayPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  rayPlane.rotation.x = -Math.PI / 2;
  scene.add(rayPlane);

  const placedNodes = new Map();
  const popups = [];
  const popupGroup = new THREE.Group();
  scene.add(popupGroup);

  function emitPopup(x, y, z, text, col = "#fff9d6") {
    const p = createPopupSprite(text, col);
    p.sprite.position.set(x, y, z);
    popupGroup.add(p.sprite);
    popups.push({ ...p, life: 1.0 });
  }

  function syncPlacedMeshes() {
    const keepUids = new Set(journey.yardPlacements.map((p) => p.uid));
    for (const [uid, entry] of placedNodes.entries()) {
      if (!keepUids.has(uid)) {
        scene.remove(entry.root);
        placedNodes.delete(uid);
      }
    }
    journey.yardPlacements.forEach((item) => {
      let entry = placedNodes.get(item.uid);
      if (!entry) {
        const built = buildDecorModel3D(item.id);
        built.hitMesh.userData.decorUid = item.uid;
        entry = built;
        placedNodes.set(item.uid, entry);
        scene.add(entry.root);
      }
      entry.root.position.set(item.x, 0, item.z);
      entry.root.rotation.y = item.rot || 0;
    });
    const sel = journey.yardPlacements.find((p) => p.uid === selectedUid);
    if (sel) {
      selectRing.visible = true;
      selectRing.position.set(sel.x, 0.03, sel.z);
    } else {
      selectRing.visible = false;
    }
  }

  function canDropAt(x, z, ignoreUid = null) {
    if (Math.abs(x) > 3.65 || Math.abs(z) > 2.75) return false;
    if (isHouseFootprint(x, z)) return false;
    const key = cellKey(x, z);
    return !journey.yardPlacements.some((p) => p.uid !== ignoreUid && cellKey(p.x, p.z) === key);
  }

  function findOpenCell() {
    for (const z of GRID_ROWS) {
      for (const x of GRID_COLS) {
        if (canDropAt(x, z)) return { x, z };
      }
    }
    return null;
  }

  function calcProsperity() {
    return journey.yardPlacements.reduce((sum, p) => {
      const meta = yardDecors.find((d) => d.id === p.id);
      return sum + (meta?.prosperity || 0);
    }, 0);
  }

  function updateHud() {
    if (closed) return;
    const p = calcProsperity();
    const hpBonus = Math.floor(p / 20) * 5;
    const armBonus = Math.floor(p / 20);
    const prosEl = wrap.querySelector("#d3-prosperity");
    if (prosEl) prosEl.textContent = t("繁荣度 {p} (+{hp}岛血 +{arm}甲) · ✦{stars}", { p, hp: hpBonus, arm: armBonus, stars: getStars() });

    const sel = journey.yardPlacements.find((x) => x.uid === selectedUid);
    const selMeta = sel ? yardDecors.find((d) => d.id === sel.id) : null;
    const selBar = wrap.querySelector("#d3-selected-bar");
    if (selBar) {
      if (sel && selMeta) {
        selBar.hidden = false;
        selBar.innerHTML =
          '<span>' + selMeta.icon + ' <b>' + t(selMeta.name) + '</b> (+' + selMeta.prosperity + ')</span>' +
          '<button type="button" id="d3-rot-btn" class="item-choice">🔄 ' + t("旋转90°") + '</button>' +
          '<button type="button" id="d3-store-btn" class="item-choice">📦 ' + t("收回仓库") + '</button>' +
          '<button type="button" id="d3-deselect-btn" class="item-choice">✕</button>';
        selBar.querySelector("#d3-rot-btn").onclick = () => {
          sfx("click");
          sel.rot = (sel.rot || 0) + Math.PI / 2;
          syncPlacedMeshes();
          onUpdate?.();
        };
        selBar.querySelector("#d3-store-btn").onclick = () => {
          sfx("assemble");
          journey.yardPlacements = journey.yardPlacements.filter((x) => x.uid !== sel.uid);
          journey.decorStock[sel.id] = (journey.decorStock[sel.id] || 0) + 1;
          selectedUid = null;
          syncPlacedMeshes();
          onUpdate?.();
          updateHud();
        };
        selBar.querySelector("#d3-deselect-btn").onclick = () => {
          selectedUid = null;
          syncPlacedMeshes();
          updateHud();
        };
      } else {
        selBar.hidden = true;
      }
    }

    const hintEl = wrap.querySelector("#d3-hint");
    if (hintEl) {
      hintEl.textContent = feedbackMsg || t("点击或拖放家具到草地；已摆放家具可直接按住拖动或旋转。");
    }

    const adBtn = wrap.querySelector("#d3-ad-gift");
    if (adBtn) adBtn.disabled = adGiftClaimed;

    wrap.querySelectorAll("[data-d3-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.d3Tab === tab);
    });

    const shelf = wrap.querySelector("#d3-shelf");
    if (!shelf) return;
    if (tab === "warehouse") {
      const inStock = yardDecors.filter((d) => (journey.decorStock[d.id] || 0) > 0);
      shelf.innerHTML = inStock.length
        ? inStock.map((d) => {
            const cnt = journey.decorStock[d.id] || 0;
            return '<button type="button" class="decor3d-card" data-place-decor="' + d.id + '">' +
              '<em>' + d.icon + '</em><b>' + t(d.name) + '</b><small>×' + cnt + ' · +' + d.prosperity + '</small>' +
            '</button>';
          }).join("")
        : '<div class="decor3d-empty">' + t("仓库暂无闲置家具 · 可收回场上家具或切换「打造家具」制作") + '</div>';
      shelf.querySelectorAll("[data-place-decor]").forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.placeDecor;
          if ((journey.decorStock[id] || 0) <= 0) return;
          const cell = findOpenCell();
          if (!cell) {
            sfx("error");
            feedbackMsg = t("庭院空位已满，先收回几件再摆吧！");
            updateHud();
            return;
          }
          sfx("assemble");
          journey.decorStock[id]--;
          const uid = "yd-" + Date.now() + "-" + Math.floor(Math.random() * 999);
          journey.yardPlacements.push({ uid, id, x: cell.x, z: cell.z, rot: 0 });
          selectedUid = uid;
          feedbackMsg = t("已摆放「{name}」！可按住它直接拖动位置。", { name: t(yardDecors.find(x => x.id === id)?.name || id) });
          syncPlacedMeshes();
          emitPopup(cell.x, 1.25, cell.z, "+" + (yardDecors.find(x => x.id === id)?.prosperity || 10) + "✨", "#d4ffbe");
          onUpdate?.();
          updateHud();
        };
      });
    } else {
      shelf.innerHTML = yardDecors.map((d) => {
        const stockCnt = journey.decorStock[d.id] || 0;
        const placedCnt = journey.yardPlacements.filter((p) => p.id === d.id).length;
        const costText = d.costMat
          ? formatCost(d.costMat) + " + " + t("星币 ×{count}", { count: d.costStars })
          : t("星币 ×{count}", { count: d.costStars });
        const canCraft = getStars() >= d.costStars && (!d.costMat || Object.entries(d.costMat).every(([k, n]) => getResCount(k) >= n));
        return '<button type="button" class="decor3d-card is-craft ' + (canCraft ? "" : "is-locked") + '" data-craft-decor="' + d.id + '">' +
          '<em>' + d.icon + '</em><b>' + t(d.name) + ' (+' + d.prosperity + ')</b><small>' + costText + '</small>' +
          (stockCnt + placedCnt > 0 ? '<span class="d3-owned">' + t("拥有 {n}", { n: stockCnt + placedCnt }) + '</span>' : "") +
        '</button>';
      }).join("");
      shelf.querySelectorAll("[data-craft-decor]").forEach((btn) => {
        btn.onclick = () => {
          const d = yardDecors.find((x) => x.id === btn.dataset.craftDecor);
          if (!d) return;
          const missing = d.costMat ? Object.entries(d.costMat).filter(([k, n]) => getResCount(k) < n) : [];
          if (missing.length || getStars() < d.costStars) {
            sfx("error");
            feedbackMsg = t("还缺：{items}", { items: formatMissingItems(missing, d.costStars - getStars()) });
            updateHud();
            return;
          }
          sfx("victory");
          if (d.costMat) spendResCost(d.costMat);
          addStars(-d.costStars);
          if (!Array.isArray(journey.ownedDecors)) journey.ownedDecors = [];
          if (!journey.ownedDecors.includes(d.id)) journey.ownedDecors.push(d.id);
          journey.decorStock[d.id] = (journey.decorStock[d.id] || 0) + 1;
          tab = "warehouse";
          feedbackMsg = t("打造完成！「{name}」已放进我的仓库，点击即可摆进庭院。", { name: t(d.name) });
          onUpdate?.();
          updateHud();
        };
      });
    }
  }

  // Pointer drag & select on 3D canvas
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const canvasEl = renderer.domElement;

  const setRay = (e) => {
    const rect = canvasEl.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
  };

  const onPointerDown = (e) => {
    if (closed) return;
    setRay(e);
    const hits = raycaster.intersectObjects([...placedNodes.values()].map((n) => n.hitMesh), false);
    if (!hits.length) return;
    const uid = hits[0].object.userData.decorUid;
    const item = journey.yardPlacements.find((p) => p.uid === uid);
    if (!item) return;
    selectedUid = uid;
    draggingUid = uid;
    dragPrev = { x: item.x, z: item.z };
    dragValid = true;
    controls.enabled = false;
    selectRing.visible = true;
    selectRing.position.set(item.x, 0.03, item.z);
    dragGhostRing.visible = true;
    dragGhostRing.position.set(item.x, 0.035, item.z);
    dragGhostRing.material.color.set("#4ade80");
    sfx("click");
    updateHud();
  };

  const onPointerMove = (e) => {
    if (closed || !draggingUid) return;
    setRay(e);
    const groundHit = raycaster.intersectObject(rayPlane, false);
    if (!groundHit.length) return;
    const pt = groundHit[0].point;
    const sx = snapCoord(pt.x, -3.6, 3.6);
    const sz = snapCoord(pt.z, -2.7, 2.7);
    const item = journey.yardPlacements.find((p) => p.uid === draggingUid);
    if (!item) return;
    item.x = sx;
    item.z = sz;
    dragValid = canDropAt(sx, sz, draggingUid);
    const entry = placedNodes.get(draggingUid);
    if (entry) entry.root.position.set(sx, 0.12, sz);
    selectRing.position.set(sx, 0.03, sz);
    dragGhostRing.position.set(sx, 0.035, sz);
    dragGhostRing.material.color.set(dragValid ? "#4ade80" : "#f87171");
    dragGhostRing.material.emissive.set(dragValid ? "#22c55e" : "#ef4444");
  };

  const onPointerUp = () => {
    if (!draggingUid) return;
    const item = journey.yardPlacements.find((p) => p.uid === draggingUid);
    if (item) {
      if (!dragValid && dragPrev) {
        sfx("error");
        item.x = dragPrev.x;
        item.z = dragPrev.z;
        feedbackMsg = t("该位置已被占用或太靠近房屋，已自动退回原位。");
      } else {
        sfx("assemble");
        feedbackMsg = "";
        onUpdate?.();
      }
    }
    draggingUid = null;
    dragPrev = null;
    dragGhostRing.visible = false;
    controls.enabled = true;
    syncPlacedMeshes();
    updateHud();
  };

  canvasEl.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  wrap.querySelectorAll("[data-d3-tab]").forEach((btn) => {
    btn.onclick = () => {
      sfx("click");
      tab = btn.dataset.d3Tab;
      feedbackMsg = "";
      updateHud();
    };
  });
  wrap.querySelector("#d3-ad-gift").onclick = async () => {
    if (adGiftClaimed) return;
    const res = await window.SDK_MANAGER?.requestRewardedAd?.();
    if (!res?.rewarded) return;
    adGiftClaimed = true;
    const pick = yardDecors[Math.floor(Math.random() * yardDecors.length)];
    if (pick) {
      if (!Array.isArray(journey.ownedDecors)) journey.ownedDecors = [];
      if (!journey.ownedDecors.includes(pick.id)) journey.ownedDecors.push(pick.id);
      journey.decorStock[pick.id] = (journey.decorStock[pick.id] || 0) + 1;
      tab = "warehouse";
      feedbackMsg = t("🎁 广告礼盒开出「{name}」×1，已放进我的仓库！", { name: t(pick.name) });
    }
    sfx("victory");
    window.SDK_MANAGER?.happytime?.();
    onUpdate?.();
    updateHud();
  };
  wrap.querySelector("#d3-save-exit").onclick = () => {
    sfx("click");
    dispose();
    onClose?.();
  };

  const resize = () => {
    if (closed) return;
    const w = Math.max(240, canvasHost.clientWidth);
    const h = Math.max(220, canvasHost.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvasHost);
  resize();

  syncPlacedMeshes();
  updateHud();

  let lastTs = performance.now();
  const animate = (now) => {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    const timeSec = now * 0.001;
    tinker.animate(timeSec, { moving: false });
    placedNodes.forEach(({ animRef }) => {
      if (!animRef) return;
      if (animRef.swingPivot) animRef.swingPivot.rotation.x = Math.sin(timeSec * 2.1) * 0.18;
      if (animRef.jet) animRef.jet.scale.y = 0.85 + Math.sin(timeSec * 7) * 0.18;
    });
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.life -= dt * 1.1;
      p.sprite.position.y += dt * 0.8;
      p.sprite.material.opacity = Math.max(0, p.life);
      if (p.life <= 0) {
        popupGroup.remove(p.sprite);
        p.dispose();
        popups.splice(i, 1);
      }
    }
    controls.update();
    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(animate);

  function dispose() {
    if (closed) return;
    closed = true;
    canvasEl.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    window.ISLAND_MAP?.setPaused?.(false);
    controls?.dispose();
    disposeScene3D({ renderer, scene, rafId, resizeObserver });
  }

  return {
    dispose,
    refreshLang: updateHud
  };
}

window.HOME_DECOR_3D = Object.freeze({ mount });
