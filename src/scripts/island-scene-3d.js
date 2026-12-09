/**
 * Three.js island diorama.
 *
 * Owns only the WebGL scene, orbit camera, route platforms, and explorer model.
 * Game rules remain in game.js; its existing render() contract is preserved.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { t, onLangChange } from "./i18n.js?v=cg-v35";
import { applyDioramaEnv, createGlowSprite, createPopupSprite } from "./scene3d-shared.js?v=cg-v35";
import { createSakura25DMap } from "./island-scene-25d.js?v=cg-v35";

import {
  TILE_COLORS,
  SEASON_THEMES,
  buildHomePlazaGroup,
  buildFloorUpgradeDecor,
  getMountainFloorPos,
  createSkyDome,
  updateSkyDome,
  buildSkyMountainGroup,
  buildStaircaseSpan,
  buildSummitShrine
} from "./island-models-3d.js?v=cg-v35";

function getFloorPos(floor) {
  return getMountainFloorPos(floor, currentMaxFloors, Math.max(0, currentSeason));
}

let scene;
let camera;
let renderer;
let controls;
let mapHost;
let floorMap = new Map();
let bridgeMap = new Map();
let towerGroup = null;
let bridgeGroup = null;
let popupGroup = null;
let burstPopups = [];
let player;
let targetPlayer = new THREE.Vector3();
let playerStart = new THREE.Vector3();
let playerTween = 1;
let rafId = 0;
let resizeObserver;
let mobileCameraMode = null;
let homeGroup;
let renderedHomeState = '';
let redrawExplorerTag = null;
let redrawHomeTag = null;
let homeDamageSmoke = [];
let unsubscribeLang = null;
let paused = false;
let view25D = null;
let using25D = false;
let currentSeason = -1;
let alienThreat = null;
let skyDome = null;
let mountainGroup = null;
let renderedMountainKey = "";
let mountainAnimRefs = { spinGears: [], waterfalls: [], mistSprites: [], auroraHalo: null, clouds: [], floatingRocks: [] };
let currentPlanetId = 1;
let currentMaxFloors = 15;
let currentHighestFloor = 1;
let currentFloorNum = 1;
let currentFocusFloor = 1;
let camTargetGoalY = 1.6;
let teleportModeActive = false;
let activeEffects = [];
let cameraShakeUntil = 0;
let alienPushBoost = 0;
const threatState = { wave: 1, bossFloor: 5, ratio: 0, alert: false, color: "#a855f7" };
const seasonRefs = {
  hemi: null,
  sun: null,
  rim: null,
  grassMat: null,
  topEdgeMat: null,
  waterMat: null,
  cloudMat: null,
  peakMats: [],
  snowCapMats: [],
  treeCrownMats: [],
  waterfalls: [],
  mistSprites: [],
  lagoonLight: null,
  particles: null,
  particleMat: null,
  particleSpeedY: -0.5,
  sailMats: []
};

function drawFittedText(context, text, x, y, maxWidth, baseSize, minSize, stroke = false) {
  let size = baseSize;
  context.font = `700 ${size}px sans-serif`;
  while (size > minSize && context.measureText(text).width > maxWidth) {
    size -= 1;
    context.font = `700 ${size}px sans-serif`;
  }
  let output = text;
  if (context.measureText(output).width > maxWidth) {
    while (output.length > 1 && context.measureText(`${output}…`).width > maxWidth) {
      output = output.slice(0, -1);
    }
    output = `${output}…`;
  }
  if (stroke) {
    context.strokeText(output, x, y);
  }
  context.fillText(output, x, y);
}

function updateHome(level, style = "teal", furniture = [], gardenTrees = 0, islandIntegrity = 100, matureTrees = 0, yardDecors = [], yardPlacements = null) {
  const uniqueDecors = [...new Set((yardDecors || []).filter(Boolean))].sort();
  const decorSig = Array.isArray(yardPlacements)
    ? yardPlacements.map((p) => `${p.id}@${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(";")
    : uniqueDecors.join(",");
  const seasonIdx = Math.max(0, currentSeason);
  const state = [seasonIdx, level, style, [...furniture].sort().join(","), gardenTrees, islandIntegrity, matureTrees, decorSig].join("|");
  if (renderedHomeState === state) return;
  renderedHomeState = state;
  if (homeGroup) {
    scene.remove(homeGroup);
    disposeObjectSubtree(homeGroup);
  }
  const built = buildHomePlazaGroup({
    level, style, furniture, gardenTrees, islandIntegrity, matureTrees, yardDecors, yardPlacements, drawFittedText, t, season: seasonIdx
  });
  homeGroup = built.homeGroup;
  homeDamageSmoke = built.homeDamageSmoke;
  redrawHomeTag = built.redrawHomeTag;
  scene.add(homeGroup);
}

function material(color, roughness = 0.88) {
  return new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
}

function addMesh(geometry, color, position, options = {}) {
  const mesh = new THREE.Mesh(geometry, material(color, options.roughness));
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (options.scale) mesh.scale.set(...options.scale);
  if (options.rotation) mesh.rotation.set(...options.rotation);
  scene.add(mesh);
  return mesh;
}

function syncMountain(seasonIdx = 0, maxFloors = 15) {
  if (!scene) return;
  const key = `${seasonIdx}|${maxFloors}`;
  if (key === renderedMountainKey && mountainGroup) return;
  renderedMountainKey = key;
  if (mountainGroup) {
    scene.remove(mountainGroup);
    disposeObjectSubtree(mountainGroup);
  }
  const built = buildSkyMountainGroup(seasonIdx, maxFloors, createGlowSprite);
  mountainGroup = built.group;
  mountainAnimRefs = built.animatedRefs;
  scene.add(mountainGroup);
}

function addSeasonalParticles() {
  const count = 140;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = 1.6 + Math.random() * 16.5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: "#ffb8d9",
    size: 0.14,
    transparent: true,
    opacity: 0.88,
    depthWrite: false
  });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  seasonRefs.particles = pts;
  seasonRefs.particleMat = mat;
}

function applySeasonTheme(seasonIdx = 0) {
  const s = ((Number(seasonIdx) || 0) % 4 + 4) % 4;
  if (!scene) return false;
  const prevIsSakura = currentSeason === 0;
  const theme = SEASON_THEMES[s];
  if (currentSeason !== s) {
    currentSeason = s;
    scene.background?.set(theme.sky);
    if (scene.fog) scene.fog.color.set(theme.fog || theme.sky);
    renderer?.setClearColor?.(theme.sky, 1);
    updateSkyDome(skyDome, theme);
    if (seasonRefs.hemi) {
      seasonRefs.hemi.color.set(s === 0 ? "#ddf4ff" : theme.hemiSky);
      seasonRefs.hemi.groundColor.set(s === 0 ? "#ffccb8" : theme.hemiGround);
      seasonRefs.hemi.intensity = s === 0 ? 1.55 : 1.65;
    }
    if (seasonRefs.sun) {
      seasonRefs.sun.color.set(s === 0 ? "#fff4d6" : theme.sunColor);
      seasonRefs.sun.intensity = s === 0 ? 2.85 : theme.sunIntensity;
    }
    if (seasonRefs.rim) {
      seasonRefs.rim.color.set(s === 0 ? "#ffd0e6" : theme.rimColor);
      seasonRefs.rim.intensity = s === 0 ? 1.35 : 1.15;
    }
    if (seasonRefs.particleMat) seasonRefs.particleMat.color.set(theme.particleColor);
    seasonRefs.particleSpeedY = theme.particleSpeedY;
  }
  syncMountain(s, currentMaxFloors);
  return prevIsSakura !== (s === 0);
}

function makeFloorLabel(floor, kind) {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let lastLocked = false;
  let lastTileLevel = 1;

  const redrawLabel = (locked = lastLocked, tileLevel = lastTileLevel) => {
    lastLocked = !!locked;
    lastTileLevel = Math.max(1, Number(tileLevel) || 1);
    const starTag = !locked && lastTileLevel >= 2 ? (lastTileLevel >= 3 ? " ★★" : " ★") : "";
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineWidth = 7;
    context.strokeStyle = locked ? "#1e293b" : lastTileLevel >= 3 ? "#fef08a" : "#fffbea";
    context.fillStyle = locked ? "#94a3b8" : lastTileLevel >= 3 ? "#92400e" : "#294a42";
    drawFittedText(context, locked ? `F${floor} 🔒` : `F${floor} ${t(kind)}${starTag}`, 160, 32, 294, 27, 15, true);
    texture.needsUpdate = true;
  };
  redrawLabel(false, 1);

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  }));
  sprite.scale.set(1.42, 0.29, 1);
  sprite.position.y = 1.18;
  return { sprite, redrawLabel };
}

function tileShape(group, kind) {
  const shape = new THREE.Group();
  shape.position.set(0, 0.28, 0);
  group.add(shape);
  if (kind === "故障格" || kind === "补给岛" || kind === "星舰首领") group.userData.floatingShape = shape;
  const part = (geometry, color, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    shape.add(mesh);
    return mesh;
  };
  if (kind === "森林关") {
    for (const x of [-0.23, 0.25]) {
      part(new THREE.CylinderGeometry(0.055, 0.08, 0.3, 6), "#895e3e", x, 0.14, 0);
      part(new THREE.ConeGeometry(0.27, 0.55, 7), x < 0 ? "#438e68" : "#6aad70", x, 0.50, 0);
    }
  } else if (kind === "补给岛") {
    part(new THREE.BoxGeometry(0.5, 0.32, 0.38), "#b45309", 0, 0.2, 0);
    part(new THREE.BoxGeometry(0.54, 0.12, 0.42), "#facc15", 0, 0.39, 0);
    part(new THREE.OctahedronGeometry(0.14, 0), "#fde047", 0, 0.62, 0);
  } else if (kind === "炮台岛") {
    part(new THREE.CylinderGeometry(0.28, 0.36, 0.24, 8), "#334155", 0, 0.14, 0);
    const cannon = part(new THREE.CylinderGeometry(0.08, 0.11, 0.54, 8), "#38bdf8", 0.08, 0.36, 0);
    cannon.rotation.z = -0.75;
    part(new THREE.SphereGeometry(0.14, 8, 6), "#7dd3fc", -0.06, 0.3, 0);
  } else if (kind === "星门机关") {
    part(new THREE.TorusGeometry(0.32, 0.075, 8, 18), "#a855f7", 0, 0.42, 0);
    part(new THREE.OctahedronGeometry(0.14, 0), "#e9d5ff", 0, 0.42, 0);
  } else if (kind === "星舰首领") {
    part(new THREE.CylinderGeometry(0.4, 0.52, 0.16, 12), "#64748b", 0, 0.36, 0);
    part(new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), "#f43f5e", 0, 0.44, 0);
    part(new THREE.OctahedronGeometry(0.11, 0), "#fda4af", 0, 0.72, 0);
  } else if (kind === "故障格") {
    const left = part(new THREE.DodecahedronGeometry(0.4, 0), "#776d7c", -0.21, 0.36, 0);
    left.scale.set(0.75, 1, 0.8); left.rotation.z = 0.20;
    const right = part(new THREE.DodecahedronGeometry(0.38, 0), "#625e73", 0.23, 0.50, 0);
    right.scale.set(0.75, 0.95, 0.8); right.rotation.z = -0.25;
    part(new THREE.OctahedronGeometry(0.075, 0), "#ed9c74", 0.02, 0.42, 0.12);
  } else if (kind === "物品关") {
    part(new THREE.BoxGeometry(0.62, 0.38, 0.48), "#bb8b57", 0, 0.22, 0);
    part(new THREE.BoxGeometry(0.64, 0.07, 0.5), "#ead0a1", 0, 0.44, 0);
    part(new THREE.SphereGeometry(0.09, 8, 6), "#799dad", -0.18, 0.52, 0.05);
    part(new THREE.BoxGeometry(0.15, 0.17, 0.15), "#d6a962", 0.15, 0.55, 0.06);
  } else if (kind === "工坊关") {
    const gear = part(new THREE.CylinderGeometry(0.33, 0.33, 0.12, 10), "#7592b9", 0, 0.43, 0);
    gear.rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      part(new THREE.BoxGeometry(0.11, 0.15, 0.12), "#7592b9", Math.cos(a) * 0.35, 0.43 + Math.sin(a) * 0.35, 0).rotation.z = a;
    }
    part(new THREE.SphereGeometry(0.10, 10, 8), "#e3d8bc", 0, 0.43, 0.09);
  } else if (kind === "探险格") {
    part(new THREE.CylinderGeometry(0.32, 0.36, 0.1, 8), "#eed495", 0, 0.08, 0);
    part(new THREE.CylinderGeometry(0.04, 0.06, 0.45, 6), "#8a5f3b", -0.1, 0.32, 0);
    part(new THREE.ConeGeometry(0.24, 0.22, 6), "#56ab68", -0.1, 0.62, 0);
    part(new THREE.OctahedronGeometry(0.14, 0), "#4dc3e0", 0.16, 0.34, 0.06);
  } else {
    part(new THREE.BoxGeometry(0.45, 0.4, 0.4), "#e5b25c", 0, 0.23, 0);
    part(new THREE.BoxGeometry(0.48, 0.09, 0.43), "#eebd70", 0, 0.46, 0);
  }
}

function createFloorPlatform(floor, spec) {
  const point = getFloorPos(floor);
  const group = new THREE.Group();
  group.position.set(point.x, point.y, point.z);
  group.userData.floor = floor;
  const accent = TILE_COLORS[spec.kind] || "#7396b4";
  const isSakura = Math.max(0, currentSeason) === 0;
  const theme = SEASON_THEMES[Math.max(0, currentSeason)] || SEASON_THEMES[0];
  const deckRadius = point.isSummit ? (isSakura ? 1.22 : 1.12) : (isSakura ? 0.86 : 0.84);

  // Mountain cliff buttress anchoring the terrace directly into the central mountain slope
  const buttress = new THREE.Mesh(
    new THREE.CylinderGeometry(deckRadius * 0.96, deckRadius * 0.62, isSakura ? 0.86 : 0.72, 8),
    material(isSakura ? "#1a995d" : (theme.mountainPalette?.[1] || "#4e7a6d"), 0.88)
  );
  buttress.position.y = isSakura ? -0.38 : -0.32;
  buttress.castShadow = true;
  group.add(buttress);

  if (!point.isSummit) {
    const anchor = new THREE.Mesh(
      new THREE.BoxGeometry(isSakura ? 1.15 : 0.95, 0.62, isSakura ? 1.05 : 0.95),
      material(isSakura ? "#158050" : (theme.mountainPalette?.[0] || "#3c6858"), 0.9)
    );
    const inDir = new THREE.Vector3(-point.x, 0, -point.z).normalize().multiplyScalar(isSakura ? 0.62 : 0.55);
    anchor.position.set(inDir.x, -0.24, inDir.z);
    anchor.rotation.y = -point.angle;
    group.add(anchor);
  }

  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(deckRadius, deckRadius * 1.04, 0.22, 8),
    material(isSakura ? "#82df3c" : "#f4edd5")
  );
  top.position.y = 0.08;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  let medallion = null;
  if (isSakura) {
    medallion = new THREE.Mesh(
      new THREE.CylinderGeometry(deckRadius * 0.72, deckRadius * 0.76, 0.06, 8),
      material("#f3ebd4")
    );
    medallion.position.y = 0.19;
    medallion.receiveShadow = true;
    group.add(medallion);
  }

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(deckRadius * (isSakura ? 0.74 : 0.88), 0.052, 5, 18),
    new THREE.MeshStandardMaterial({ color: accent, roughness: 0.42 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = isSakura ? 0.22 : 0.2;
  group.add(rim);

  const levelRing = new THREE.Mesh(
    new THREE.TorusGeometry(deckRadius * 0.98, 0.045, 6, 20),
    new THREE.MeshStandardMaterial({ color: "#fbbf24", emissive: "#f59e0b", emissiveIntensity: 0.65, roughness: 0.25 })
  );
  levelRing.rotation.x = Math.PI / 2;
  levelRing.position.y = 0.22;
  levelRing.visible = false;
  group.add(levelRing);

  const frontierBeacon = new THREE.Mesh(
    new THREE.TorusGeometry(deckRadius * 1.12, 0.048, 6, 24),
    new THREE.MeshBasicMaterial({ color: "#fb923c", transparent: true, opacity: 0.92 })
  );
  frontierBeacon.rotation.x = Math.PI / 2;
  frontierBeacon.position.y = 0.26;
  frontierBeacon.visible = false;
  group.add(frontierBeacon);

  const starCrown = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({ color: "#fde047", emissive: "#f59e0b", emissiveIntensity: 0.95, roughness: 0.2 })
  );
  starCrown.position.set(0, 1.5, 0);
  starCrown.visible = false;
  group.add(starCrown);

  if (spec.isPlanetFinale || point.isSummit) {
    group.add(buildSummitShrine(theme));
  } else {
    tileShape(group, spec.kind);
  }
  const shapeGroup = group.children[group.children.length - 1];
  const { sprite: label, redrawLabel } = makeFloorLabel(floor, spec.kind);
  group.add(label);
  towerGroup.add(group);

  return { group, floor, spec, baseY: point.y, top, medallion, isSakura, rim, levelRing, frontierBeacon, starCrown, shapeGroup, label, accent, redrawLabel, locked: false, tileLevel: 1 };
}

function disposeObjectSubtree(root) {
  root.traverse?.((obj) => {
    if (obj.geometry?.dispose) obj.geometry.dispose();
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    mats.forEach((m) => {
      if (m.map?.dispose) m.map.dispose();
      m.dispose?.();
    });
  });
}

function createBridgeSpan(floor) {
  const pA = getFloorPos(floor);
  const pB = getFloorPos(floor + 1);
  const theme = SEASON_THEMES[Math.max(0, currentSeason)] || SEASON_THEMES[0];
  const g = buildStaircaseSpan(pA, pB, theme);
  bridgeGroup.add(g);
  return g;
}

function syncVisibleFloors(focusFloor, highestFloor, floorLevels, getSpec, maxFloors = 15) {
  if (!towerGroup || !bridgeGroup) return;
  const cap = Math.max(1, Number(maxFloors) || 15);
  const clampedHighest = Math.min(cap, Math.max(1, highestFloor));
  const minF = cap <= 18 ? 1 : Math.max(1, Math.min(focusFloor, clampedHighest) - 6);
  const maxF = cap <= 18 ? cap : Math.min(cap, Math.max(clampedHighest + 5, focusFloor + 7));
  const want = new Set();
  for (let f = minF; f <= maxF; f++) want.add(f);

  for (const [f, node] of floorMap.entries()) {
    if (!want.has(f)) {
      towerGroup.remove(node.group);
      disposeObjectSubtree(node.group);
      floorMap.delete(f);
    }
  }
  for (const [f, br] of bridgeMap.entries()) {
    if (!want.has(f) || !want.has(f + 1)) {
      bridgeGroup.remove(br);
      disposeObjectSubtree(br);
      bridgeMap.delete(f);
    }
  }
  for (let f = minF; f <= maxF; f++) {
    if (!floorMap.has(f)) {
      const spec = getSpec ? getSpec(f) : window.GAME_CATALOG?.getFloorSpec?.(f, currentPlanetId) || { kind: "补给岛" };
      floorMap.set(f, createFloorPlatform(f, spec));
    }
    if (f < maxF && f < cap && !bridgeMap.has(f)) {
      bridgeMap.set(f, createBridgeSpan(f));
    }
  }

  floorMap.forEach((node, f) => {
    const isLocked = f > clampedHighest;
    const isFrontier = f === clampedHighest;
    const isCurrent = f === currentFloorNum;
    const tLv = isLocked ? 1 : Math.max(1, Math.min(3, Number(floorLevels?.[f]) || 1));
    if (node.locked !== isLocked || node.tileLevel !== tLv) {
      node.locked = isLocked;
      node.tileLevel = tLv;
      node.redrawLabel?.(isLocked, tLv);
    }
    if (node.renderedUpgradeLv !== tLv) {
      if (node.upgradeGroup) {
        node.group.remove(node.upgradeGroup);
        disposeObjectSubtree(node.upgradeGroup);
      }
      node.upgradeGroup = buildFloorUpgradeDecor(tLv, node.accent);
      node.group.add(node.upgradeGroup);
      node.renderedUpgradeLv = tLv;
    }
    node.group.position.y = node.baseY + (tLv >= 3 ? 0.24 : tLv === 2 ? 0.12 : 0);
    if (node.levelRing) {
      node.levelRing.visible = !isLocked && tLv >= 2;
      node.levelRing.material.color.set(tLv >= 3 ? "#fbbf24" : "#bae6fd");
      node.levelRing.material.emissive.set(tLv >= 3 ? "#f59e0b" : "#38bdf8");
    }
    if (node.frontierBeacon) {
      node.frontierBeacon.visible = isFrontier || teleportModeActive || !!node.spec?.isBoss;
      const bossTint = node.spec?.bossTier === "extreme" ? "#f43f5e" : node.spec?.bossTier === "hard" ? "#f97316" : "#22c55e";
      node.frontierBeacon.material.color.set(teleportModeActive ? "#38bdf8" : node.spec?.isBoss ? bossTint : "#fb923c");
    }
    if (node.starCrown) node.starCrown.visible = !isLocked && tLv >= 3;
    if (node.isSakura) {
      node.top?.material?.color.set(isLocked ? "#4f8d4e" : "#82df3c");
      node.medallion?.material?.color.set(isLocked ? "#4b5c78" : tLv >= 3 ? "#fef3c7" : tLv === 2 ? "#e0f2fe" : "#f3ebd4");
    } else {
      node.top?.material?.color.set(isLocked ? "#3c4a64" : tLv >= 3 ? "#fef3c7" : tLv === 2 ? "#e0f2fe" : "#f4edd5");
    }
    if (node.shapeGroup) {
      node.shapeGroup.scale.setScalar(isLocked ? 0.72 : tLv >= 3 ? 1.24 : tLv === 2 ? 1.12 : 1.0);
      node.shapeGroup.visible = true;
    }
    const bossRim = node.spec?.bossTier === "extreme" ? "#f43f5e" : node.spec?.bossTier === "hard" ? "#f97316" : node.spec?.bossTier === "normal" ? "#22c55e" : node.accent;
    node.rim.material.color.set(
      teleportModeActive ? "#38bdf8"
      : isFrontier ? "#fb923c"
      : isLocked ? "#526382"
      : isCurrent ? "#22c55e"
      : tLv >= 3 ? "#f59e0b"
      : bossRim
    );
  });
}

function createExplorer() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.22, 0.42, 3, 6),
    material("#4c997b"),
  );
  body.position.y = 0.44;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), material("#e7b18c"));
  head.position.set(0, 0.84, 0.02);
  head.castShadow = true;
  group.add(head);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.58),
    material("#e6cc73"),
  );
  helmet.position.set(0, 0.93, 0.01);
  helmet.castShadow = true;
  group.add(helmet);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.16), material("#8b7054"));
  pack.position.set(0, 0.42, -0.23);
  pack.castShadow = true;
  group.add(pack);

  const tagCanvas = document.createElement("canvas");
  tagCanvas.width = 180;
  tagCanvas.height = 72;
  const ctx = tagCanvas.getContext("2d");
  const tagTexture = new THREE.CanvasTexture(tagCanvas);
  tagTexture.colorSpace = THREE.SRGBColorSpace;
  redrawExplorerTag = () => {
    ctx.clearRect(0, 0, tagCanvas.width, tagCanvas.height);
    ctx.fillStyle = "#fffde9";
    ctx.strokeStyle = "#d4dfc4";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(4, 4, 172, 64, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#315e49";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawFittedText(ctx, t("小修"), 90, 37, 152, 36, 20, false);
    tagTexture.needsUpdate = true;
  };
  redrawExplorerTag();
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tagTexture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  }));
  tag.scale.set(0.58, 0.24, 1);
  tag.position.y = 1.38;
  group.add(tag);

  scene.add(group);
  return group;
}

function moveExplorer(floorNum, animate) {
  const point = getFloorPos(floorNum);
  if (!point || !player) return;
  const node = floorMap.get(floorNum);
  const lvlBoost = node && node.tileLevel >= 3 ? 0.22 : node && node.tileLevel >= 2 ? 0.11 : 0;
  playerStart.copy(player.position);
  targetPlayer.set(point.x, point.y + 0.28 + lvlBoost, point.z);
  playerTween = animate ? 0 : 1;
  if (!animate) player.position.copy(targetPlayer);
}

function createAlienThreat() {
  const group = new THREE.Group();
  const saucer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.78, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: "#e6b84c", metalness: 0.45, roughness: 0.28, flatShading: true })
  );
  saucer.castShadow = true;
  group.add(saucer);

  const rimBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.79, 0.64, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: "#f7d472", metalness: 0.42, roughness: 0.24, flatShading: true })
  );
  rimBand.position.y = -0.04;
  group.add(rimBand);

  const underGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.44, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: "#ffe066", emissive: "#ffd24c", emissiveIntensity: 1.25, roughness: 0.2 })
  );
  underGlow.position.y = -0.11;
  group.add(underGlow);

  const domeMat = new THREE.MeshStandardMaterial({
    color: "#fbbf24",
    emissive: "#f59e0b",
    emissiveIntensity: 0.65,
    roughness: 0.18,
    transparent: true,
    opacity: 0.9
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    domeMat
  );
  dome.position.y = 0.09;
  group.add(dome);

  const bulbMats = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bMat = new THREE.MeshStandardMaterial({
      color: "#fff3b0",
      emissive: "#ffd166",
      emissiveIntensity: 1.05
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 6), bMat);
    bulb.position.set(Math.cos(a) * 0.64, 0.01, Math.sin(a) * 0.64);
    group.add(bulb);
    bulbMats.push(bMat);
  }

  const beamMat = new THREE.MeshBasicMaterial({
    color: "#f43f5e",
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const beamMesh = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.3, 14, 1, true), beamMat);
  beamMesh.position.y = -1.25;
  beamMesh.visible = false;
  group.add(beamMesh);

  group.position.set(5.4, 6.2, 0);
  scene.add(group);
  return { group, domeMat, bulbMats, beamMesh, beamMat };
}

function highlightTiles(floors = []) {
  if (using25D && view25D) { view25D.highlightTiles(floors); return; }
  if (!scene || !Array.isArray(floors) || !floors.length) return;
  activeEffects = activeEffects.filter((fx) => {
    if (fx.type === "tile-beacon") {
      scene.remove(fx.mesh);
      fx.mesh.geometry?.dispose?.();
      fx.mat?.dispose?.();
      return false;
    }
    return true;
  });
  const now = performance.now();
  floors.forEach((fl) => {
    const pt = getFloorPos(fl);
    const mat = new THREE.MeshBasicMaterial({
      color: "#facc15",
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const beacon = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.08, 8, 24), mat);
    beacon.rotation.x = Math.PI / 2;
    beacon.position.set(pt.x, pt.y + 0.45, pt.z);
    scene.add(beacon);
    activeEffects.push({ type: "tile-beacon", mesh: beacon, mat, baseY: pt.y + 0.45, start: now, duration: 6500 });
  });
}

function playFloorBurst(floorNum, label, color = "#fde047") {
  if (using25D && view25D) { view25D.playFloorBurst(floorNum, label, color); return; }
  if (!scene || !popupGroup) return;
  const pt = getFloorPos(floorNum);
  const p = createPopupSprite(label, color);
  p.sprite.position.set(pt.x, pt.y + 1.45, pt.z);
  popupGroup.add(p.sprite);
  burstPopups.push({ ...p, life: 1.25 });
}

function playEffect(type, meta = null) {
  if (using25D && view25D) { view25D.playEffect(type, meta); return; }
  if (!scene || !renderer) return;
  const now = performance.now();
  if (type === "shield-push") {
    alienPushBoost = 2.4;
    const mat = new THREE.MeshBasicMaterial({
      color: "#38bdf8",
      transparent: true,
      opacity: 0.42,
      wireframe: true,
      depthWrite: false
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4.5, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
    dome.position.set(0, 1.4, 0);
    scene.add(dome);
    activeEffects.push({ type, mesh: dome, mat, start: now, duration: 1550 });
  } else if (type === "siege-laser" && alienThreat) {
    cameraShakeUntil = now + 700;
    const from = alienThreat.group.position.clone();
    const to = new THREE.Vector3(0.05, 3.1, 0.15);
    const dir = new THREE.Vector3().subVectors(to, from);
    const mat = new THREE.MeshBasicMaterial({
      color: "#fb7185",
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, Math.max(0.5, dir.length()), 8), mat);
    beam.position.copy(from).add(to).multiplyScalar(0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    scene.add(beam);
    activeEffects.push({ type, mesh: beam, mat, start: now, duration: 850 });
  } else if (type === "upgrade-glow") {
    const mat = new THREE.MeshBasicMaterial({
      color: "#fde047",
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, 4.2, 20, 1, true), mat);
    pillar.position.set(0.05, 4.6, 0.15);
    scene.add(pillar);
    activeEffects.push({ type, mesh: pillar, mat, start: now, duration: 1500 });
  }
}

function animate() {
  rafId = requestAnimationFrame(animate);
  if (using25D || paused || window.SDK_MANAGER?.isPaused?.()) return;
  if (camera && controls) {
    const dy = (camTargetGoalY - controls.target.y) * 0.08;
    if (Math.abs(dy) > 0.002) {
      controls.target.y += dy;
      camera.position.y += dy;
    }
  }
  controls.update();
  const nowMs = performance.now();
  if (nowMs < cameraShakeUntil && camera) {
    camera.position.x += (Math.random() - 0.5) * 0.08;
    camera.position.y += (Math.random() - 0.5) * 0.08;
  }
  for (const node of floorMap.values()) {
    const shape = node.group.userData.floatingShape;
    if (shape) shape.position.y = 0.28 + Math.sin(nowMs * 0.002 + node.group.position.x) * 0.06;
    if (node.starCrown?.visible) {
      node.starCrown.rotation.y = nowMs * 0.0022;
      node.starCrown.position.y = 1.48 + Math.sin(nowMs * 0.003 + node.group.position.x) * 0.08;
    }
    if (node.frontierBeacon?.visible) {
      const s = 1 + Math.sin(nowMs * 0.006) * 0.1;
      node.frontierBeacon.scale.set(s, s, 1);
    }
    if (node.upgradeGroup?.userData?.orbitHalo) {
      node.upgradeGroup.userData.orbitHalo.rotation.z = nowMs * 0.0014;
    }
    node.shapeGroup?.traverse?.((obj) => {
      if (obj.userData.floatingGem) {
        obj.rotation.y = nowMs * 0.0018;
        obj.position.y = 1.05 + Math.sin(nowMs * 0.003) * 0.08;
      }
    });
  }
  const nowSec = nowMs * 0.001;
  if (skyDome && camera) {
    skyDome.position.set(0, camera.position.y * 0.45, 0);
  }
  for (const gear of mountainAnimRefs.spinGears) {
    gear.mesh.rotation.z = nowSec * gear.speed;
  }
  for (const wf of mountainAnimRefs.waterfalls) {
    if (wf.tex) {
      wf.tex.offset.y = (wf.tex.offset.y + (wf.speed || 0.018)) % 1;
    } else {
      wf.mesh.position.y = wf.baseY + Math.sin(nowSec * 3.2 + wf.phase) * 0.06;
    }
  }
  for (const fr of (mountainAnimRefs.floatingRocks || [])) {
    fr.mesh.position.y = fr.baseY + Math.sin(nowSec * 0.9 + fr.phase) * 0.22;
    fr.mesh.rotation.y += 0.002;
  }
  for (const m of mountainAnimRefs.mistSprites) {
    const p = 0.85 + Math.sin(nowSec * 2.6 + m.phase) * 0.16;
    m.sprite.scale.set(p, p * 0.72, 1);
  }
  for (const cl of mountainAnimRefs.clouds) {
    cl.mesh.position.x = cl.baseX + Math.sin(nowSec * 0.25 + cl.phase) * 0.42;
  }
  if (mountainAnimRefs.auroraHalo) {
    mountainAnimRefs.auroraHalo.rotation.z = nowSec * 0.18;
  }
  if (alienPushBoost > 0) alienPushBoost = Math.max(0, alienPushBoost - 0.025);
  if (alienThreat) {
    const isSummitPatrol = currentSeason === 0 && !threatState.alert && threatState.bossFloor === currentMaxFloors;
    if (isSummitPatrol) {
      const theta = nowSec * 0.35;
      const orbitR = 0.65 + alienPushBoost;
      alienThreat.group.position.set(
        Math.cos(theta) * orbitR,
        12.15 + Math.sin(nowSec * 1.8) * 0.18,
        -0.35 + Math.sin(theta) * orbitR * 0.7
      );
    } else {
      const bossPt = getFloorPos(threatState.bossFloor || 5);
      const orbitR = 2.4 + alienPushBoost;
      const speed = threatState.alert ? 0.85 : 0.42;
      const theta = nowSec * speed;
      alienThreat.group.position.set(
        bossPt.x + Math.cos(theta) * orbitR,
        bossPt.y + 2.35 + Math.sin(nowSec * 2.1) * 0.16,
        bossPt.z + Math.sin(theta) * orbitR * 0.85
      );
    }
    alienThreat.group.rotation.y = nowSec * (threatState.alert ? 2.4 : 0.9);
    const pulse = 0.55 + Math.sin(nowSec * 5.2) * 0.45;
    alienThreat.bulbMats.forEach((m) => { m.emissiveIntensity = threatState.alert ? 0.8 + pulse * 1.1 : 0.95; });
    alienThreat.beamMesh.visible = !!threatState.alert;
    if (threatState.alert) alienThreat.beamMat.opacity = 0.12 + pulse * 0.15;
  }
  for (let i = burstPopups.length - 1; i >= 0; i--) {
    const bp = burstPopups[i];
    bp.life -= 0.018;
    bp.sprite.position.y += 0.025;
    bp.sprite.material.opacity = Math.max(0, Math.min(1, bp.life * 1.2));
    if (bp.life <= 0) {
      popupGroup?.remove(bp.sprite);
      bp.dispose?.();
      burstPopups.splice(i, 1);
    }
  }
  if (activeEffects.length) {
    activeEffects = activeEffects.filter((fx) => {
      const u = (nowMs - fx.start) / fx.duration;
      if (u >= 1) {
        scene.remove(fx.mesh);
        fx.mesh.geometry?.dispose?.();
        fx.mat?.dispose?.();
        return false;
      }
      if (fx.type === "shield-push") {
        const sc = 0.72 + u * 0.45;
        fx.mesh.scale.set(sc, sc, sc);
        fx.mesh.rotation.y += 0.02;
        fx.mat.opacity = 0.48 * (1 - u);
      } else if (fx.type === "siege-laser") {
        fx.mat.opacity = 0.9 * (1 - u);
      } else if (fx.type === "upgrade-glow") {
        const sc = 0.8 + u * 0.6;
        fx.mesh.scale.set(sc, 1 + u * 0.4, sc);
        fx.mesh.position.y = 4.2 + u * 1.2;
        fx.mat.opacity = 0.5 * (1 - u);
      } else if (fx.type === "tile-beacon") {
        const pulse = 1 + Math.sin(nowMs * 0.008) * 0.14;
        fx.mesh.scale.set(pulse, pulse, 1);
        fx.mesh.position.y = fx.baseY + Math.sin(nowMs * 0.006) * 0.18;
        fx.mat.opacity = (u > 0.8 ? (1 - u) * 5 : 1) * 0.9;
      }
      return true;
    });
  }
  for (const s of homeDamageSmoke) {
    s.mesh.position.y = s.baseY + ((nowSec * 0.45 + s.phase) % 0.8);
    s.mesh.rotation.y += 0.02;
  }
  if (seasonRefs.waterMat) {
    seasonRefs.waterMat.emissiveIntensity = 0.65 + Math.sin(nowSec * 2.2) * 0.14;
  }
  for (const m of seasonRefs.mistSprites) {
    const pulse = 0.85 + Math.sin(nowSec * 2.6 + m.phase) * 0.18;
    m.sprite.scale.set(pulse, pulse * 0.75, 1);
  }
  if (seasonRefs.particles) {
    const pos = seasonRefs.particles.geometry.attributes.position;
    const arr = pos.array;
    const vy = seasonRefs.particleSpeedY * 0.018;
    const topCap = 12.0 + currentMaxFloors * 0.42;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 1] += vy;
      arr[i] += Math.sin(nowSec + i) * 0.004;
      if (arr[i + 1] < 1.3) arr[i + 1] = topCap;
      if (arr[i + 1] > topCap + 0.5) arr[i + 1] = 1.8;
    }
    pos.needsUpdate = true;
  }
  if (playerTween < 1) {
    playerTween = Math.min(1, playerTween + 0.075);
    const eased = playerTween * playerTween * (3 - (2 * playerTween));
    player.position.lerpVectors(playerStart, targetPlayer, eased);
    player.position.y += Math.sin(playerTween * Math.PI) * 0.1;
  }
  renderer.render(scene, camera);
}

function getGoalTargetY(focusFloor, isMobile) {
  if (currentSeason <= 0) {
    const cap = Math.max(5, Number(currentMaxFloors) || 15);
    const prog = (Math.min(cap, Math.max(1, Number(focusFloor) || 1)) - 1) / Math.max(1, cap - 1);
    return 3.95 + prog * 2.15;
  }
  return focusFloor <= 2 ? (isMobile ? 3.4 : 3.2) : getFloorPos(focusFloor).y - 0.4;
}

function setCameraPreset(isMobile) {
  if (!camera || !controls) return;
  mobileCameraMode = isMobile;
  const isSakura = currentSeason <= 0;
  camera.fov = isMobile ? (isSakura ? 44 : 48) : 34;
  camTargetGoalY = getGoalTargetY(currentFocusFloor, isMobile);
  controls.target.set(0, camTargetGoalY, 0);
  const verticalFov = THREE.MathUtils.degToRad(camera.fov);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
  const fitRadius = isSakura ? (isMobile ? 7.15 : 6.6) : (isMobile ? 7.1 : 6.3);
  const distance = fitRadius / Math.sin(Math.min(verticalFov, horizontalFov) / 2);
  const direction = isSakura
    ? new THREE.Vector3(isMobile ? 8.2 : 9.4, isMobile ? 5.6 : 5.2, isMobile ? 18.6 : 17.8).normalize()
    : new THREE.Vector3(isMobile ? 9.8 : 10.6, isMobile ? 10.6 : 8.8, isMobile ? 16.5 : 15.2).normalize();
  camera.position.copy(controls.target).addScaledVector(direction, distance);
  controls.minDistance = distance * (isSakura ? 0.55 : 0.65);
  controls.maxDistance = distance * 1.9;
  camera.far = Math.max(145, distance * 3.2);
  scene.fog.near = isSakura ? Math.max(62, distance * 2.2) : (distance + 12.0);
  scene.fog.far = isSakura ? Math.max(135, distance * 4.5) : (distance + 54);
  camera.updateProjectionMatrix();
  controls.update();
}

function resize() {
  if (!mapHost || !renderer || !camera) return;
  const width = Math.max(1, mapHost.clientWidth);
  const height = Math.max(1, mapHost.clientHeight);
  const isMobile = width < 600;
  const aspectChanged = Math.abs(camera.aspect - width / height) > 0.01;
  camera.aspect = width / height;
  if (mobileCameraMode !== isMobile || aspectChanged) setCameraPreset(isMobile);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

function initialize(container, kinds, icons, zoneAt) {
  mapHost = container;
  container.classList.add("island-3d-host");
  container.querySelectorAll(".scene-fallback, canvas.island-webgl").forEach((el) => el.remove());

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#a9d0ed");
  scene.fog = new THREE.Fog("#a9d0ed", 17, 34);

  camera = new THREE.PerspectiveCamera(34, 1, 0.1, 70);
  camera.position.set(10.8, 10.2, 15.5);
  camera.lookAt(0, 0.6, 0);

  try {
    renderer = new THREE.WebGLRenderer({
      alpha: false,
      antialias: true,
      powerPreference: "low-power",
      preserveDrawingBuffer: true
    });
  } catch (error) {
    console.error("WebGL is unavailable:", error);
    container.classList.add("scene-fallback");
    container.textContent = t("当前浏览器未开启 WebGL，暂时无法显示浮空岛。");
    unsubscribeLang?.();
    unsubscribeLang = onLangChange(() => {
      if (container.classList.contains("scene-fallback")) {
        container.textContent = t("当前浏览器未开启 WebGL，暂时无法显示浮空岛。");
      }
    });
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.className = "island-webgl";
  renderer.domElement.style.touchAction = "none";
  container.appendChild(renderer.domElement);
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let pressed=null;
  renderer.domElement.addEventListener('pointerdown',event=>{pressed={x:event.clientX,y:event.clientY};});
  renderer.domElement.addEventListener('pointerup', event => {
    if (!pressed || Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 8) { pressed = null; return; }
    pressed = null;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    if (homeGroup) {
      const homeHits = raycaster.intersectObject(homeGroup, true);
      if (homeHits.length) { window.dispatchEvent(new CustomEvent('island-home-selected')); return; }
    }
    if (alienThreat) {
      const threatHits = raycaster.intersectObject(alienThreat.group, true);
      if (threatHits.length) { window.dispatchEvent(new CustomEvent('island-threat-selected')); return; }
    }
    const floorGroups = [...floorMap.values()].map(node => node.group);
    const hits = raycaster.intersectObjects(floorGroups, true);
    if (!hits.length) return;
    let target = hits[0].object;
    while (target.parent && !target.userData.floor) target = target.parent;
    const floor = target.userData.floor;
    if (floor) window.dispatchEvent(new CustomEvent('map-tile-selected', { detail: { floor, index: floor - 1 } }));
  });
  renderer.domElement.addEventListener('pointercancel',()=>{pressed=null});

  applyDioramaEnv(renderer, scene, { intensity: 0.78 });

  const hemi = new THREE.HemisphereLight("#eef7ff", "#3b6b57", 1.65);
  scene.add(hemi);
  seasonRefs.hemi = hemi;

  const sun = new THREE.DirectionalLight("#fff1d0", 3.1);
  sun.position.set(-7, 15, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);
  seasonRefs.sun = sun;

  const rim = new THREE.DirectionalLight("#ffcae1", 1.15);
  rim.position.set(8, 6, -9);
  scene.add(rim);
  seasonRefs.rim = rim;

  skyDome = createSkyDome(SEASON_THEMES[0]);
  scene.add(skyDome);
  syncMountain(0, currentMaxFloors);
  addSeasonalParticles();
  bridgeGroup = new THREE.Group();
  towerGroup = new THREE.Group();
  popupGroup = new THREE.Group();
  scene.add(bridgeGroup, towerGroup, popupGroup);
  player = createExplorer();
  alienThreat = createAlienThreat();
  unsubscribeLang?.();
  unsubscribeLang = onLangChange(() => {
    floorMap.forEach((node) => node.redrawLabel?.());
    redrawExplorerTag?.();
    redrawHomeTag?.();
  });

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 3.2, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.30;
  controls.minPolarAngle = 0.48;
  controls.maxPolarAngle = 1.46;
  setCameraPreset(mapHost.clientWidth < 600);

  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();
  animate();

  return true;
}

/**
 * Create the scene lazily on the first game render call.
 * This keeps the module load independent from the page's game data boot order.
 */
function render(container, opts = {}) {
  const {
    kinds = [], icons = {}, zoneAt = () => "森林",
    planetId = 1, maxFloors = 15,
    currentFloor = 1, highestFloor = 1, focusFloor = currentFloor,
    floorLevels = {}, getFloorSpec = null, teleportMode = false,
    animate: shouldAnimate = false, homeLevel = 0, homeStyle = 'teal',
    furniture = [], gardenTrees = 0, islandIntegrity = 100, matureTrees = 0,
    yardDecors = [], yardPlacements = null, season = 0,
    threatWave = 1, threatRatio = 0, threatAlert = false, threatColor = "#a855f7"
  } = opts;
  mapHost = container;
  container.classList.add("island-3d-host");
  const nextPid = Math.max(1, Number(planetId) || 1);
  const nextMax = Math.max(5, Number(maxFloors) || 15);
  const seasonNorm = ((Number(season) || 0) % 4 + 4) % 4;
  const want25D = true;
  currentHighestFloor = Math.min(nextMax, Math.max(1, Number(highestFloor) || 1));
  currentFloorNum = Math.min(nextMax, Math.max(1, Number(currentFloor) || 1));
  currentFocusFloor = Math.min(nextMax, Math.max(0, Number(focusFloor) || 0));

  if (want25D) {
    using25D = true;
    currentPlanetId = nextPid;
    currentMaxFloors = nextMax;
    currentSeason = seasonNorm;
    if (renderer?.domElement) renderer.domElement.style.display = "none";
    if (!view25D) view25D = createSakura25DMap(container);
    view25D.setVisible(true);
    view25D.setPaused(paused);
    view25D.render(opts);
    container.dataset.ready = "1";
    container.dataset.planetId = String(currentPlanetId);
    container.dataset.position = String(currentFloorNum);
    container.dataset.highestFloor = String(currentHighestFloor);
    container.dataset.homeLevel = String(homeLevel);
    container.dataset.season = String(currentSeason);
    container.dataset.threatWave = String(threatWave);
    container.dataset.threatAlert = threatAlert ? "1" : "0";
    return;
  }

  using25D = false;
  view25D?.setVisible(false);
  if (!renderer) {
    const ready = initialize(container, kinds, icons, zoneAt);
    if (ready === false) return;
  } else {
    renderer.domElement.style.display = "";
  }
  const planetChanged = nextPid !== currentPlanetId || nextMax !== currentMaxFloors;
  if (planetChanged) {
    currentPlanetId = nextPid;
    currentMaxFloors = nextMax;
  }
  const modeChanged = applySeasonTheme(season);
  if (planetChanged || modeChanged) {
    floorMap.forEach((node) => { towerGroup?.remove(node.group); disposeObjectSubtree(node.group); });
    floorMap.clear();
    bridgeMap.forEach((br) => { bridgeGroup?.remove(br); disposeObjectSubtree(br); });
    bridgeMap.clear();
  }
  teleportModeActive = !!teleportMode;
  if (planetChanged || modeChanged) setCameraPreset(mapHost.clientWidth < 600);
  camTargetGoalY = getGoalTargetY(currentFocusFloor, mapHost.clientWidth < 600);

  threatState.wave = threatWave;
  threatState.bossFloor = Math.min(currentMaxFloors, Math.ceil(currentHighestFloor / 5) * 5);
  threatState.ratio = Math.max(0, Math.min(1, threatRatio));
  threatState.alert = !!threatAlert;
  threatState.color = threatColor || "#a855f7";
  if (alienThreat?.domeMat) {
    const domeCol = currentSeason === 0 && !threatAlert ? "#fbbf24" : threatState.color;
    alienThreat.domeMat.color.set(domeCol);
    alienThreat.domeMat.emissive.set(domeCol);
  }
  syncVisibleFloors(currentFocusFloor || 1, currentHighestFloor, floorLevels, getFloorSpec, currentMaxFloors);
  moveExplorer(currentFloorNum, shouldAnimate);
  updateHome(homeLevel, homeStyle, furniture, gardenTrees, islandIntegrity, matureTrees, yardDecors, yardPlacements);
  container.dataset.ready = "1";
  container.dataset.planetId = String(currentPlanetId);
  container.dataset.position = String(currentFloorNum);
  container.dataset.highestFloor = String(currentHighestFloor);
  container.dataset.homeLevel = String(homeLevel);
  container.dataset.season = String(currentSeason);
  container.dataset.threatWave = String(threatWave);
  container.dataset.threatAlert = threatAlert ? "1" : "0";
}

window.ISLAND_MAP = Object.freeze({
  render,
  playEffect,
  playFloorBurst,
  highlightTiles,
  focusFloor(floorNum) {
    if (using25D && view25D) { view25D.focusFloor(floorNum); return; }
    currentFocusFloor = Math.max(0, Number(floorNum) || 0);
    camTargetGoalY = getGoalTargetY(currentFocusFloor, (mapHost?.clientWidth || 800) < 600);
  },
  stepDuration: 320,
  resetCamera() {
    if (using25D && view25D) { view25D.resetCamera(); return; }
    if (!controls || !camera) return;
    setCameraPreset(mapHost.clientWidth < 600);
  },
  toggleRotate() {
    if (using25D && view25D) return view25D.toggleRotate();
    if (!controls) return false;
    controls.autoRotate = !controls.autoRotate;
    return controls.autoRotate;
  },
  setPaused(flag) {
    paused = !!flag;
    view25D?.setPaused(paused);
  },
  getDebugBounds() {
    if (using25D && view25D) return view25D.getDebugBounds();
    if (!renderer || !camera) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    const tiles = [...floorMap.values()].map((node) => {
      const pt = getFloorPos(node.floor);
      const v = new THREE.Vector3(pt.x, pt.y + 0.15, pt.z).project(camera);
      return {
        floor: node.floor,
        index: node.floor - 1,
        x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-v.y * 0.5 + 0.5) * rect.height
      };
    });
    return { camPos: camera.position.toArray(), tiles };
  }
});

window.addEventListener("pagehide", () => {
  cancelAnimationFrame(rafId);
  resizeObserver?.disconnect();
  unsubscribeLang?.();
  view25D?.dispose?.();
  controls?.dispose();
  renderer?.dispose();
});
