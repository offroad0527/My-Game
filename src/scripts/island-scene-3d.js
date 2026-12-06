/**
 * Three.js island diorama.
 *
 * Owns only the WebGL scene, orbit camera, route platforms, and explorer model.
 * Game rules remain in game.js; its existing render() contract is preserved.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { t, onLangChange } from "./i18n.js?v=cg-v17";
import { applyDioramaEnv, createGlowSprite, createPopupSprite } from "./scene3d-shared.js?v=cg-v17";

import { TILE_COLORS, SEASON_THEMES, buildHomePlazaGroup, buildFloorUpgradeDecor } from "./island-models-3d.js?v=cg-v17";

function getFloorPos(floor) {
  const f = Math.max(1, Math.floor(Number(floor) || 1));
  const angle = -Math.PI * 0.35 + (f - 1) * 0.78;
  const radius = 4.45 + Math.sin((f - 1) * 0.55) * 0.45;
  return {
    x: Math.cos(angle) * radius,
    y: 2.25 + (f - 1) * 0.96,
    z: Math.sin(angle) * (radius * 0.86),
    angle
  };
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
let currentSeason = -1;
let alienThreat = null;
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
  const state = [level, style, [...furniture].sort().join(","), gardenTrees, islandIntegrity, matureTrees, decorSig].join("|");
  if (renderedHomeState === state) return;
  renderedHomeState = state;
  if (homeGroup) {
    scene.remove(homeGroup);
    disposeObjectSubtree(homeGroup);
  }
  const built = buildHomePlazaGroup({
    level, style, furniture, gardenTrees, islandIntegrity, matureTrees, yardDecors, yardPlacements, drawFittedText, t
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

function addBeam(start, end, radius, color) {
  const from = new THREE.Vector3(...start);
  const to = new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(to, from);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, direction.length(), 6),
    material(color),
  );
  beam.position.copy(from).add(to).multiplyScalar(0.5);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  beam.castShadow = true;
  scene.add(beam);
  return beam;
}

function addTriangle(points, color, z) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(([x, y]) => shape.lineTo(x, y));
  shape.closePath();
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshStandardMaterial({
      color,
      side: THREE.DoubleSide,
      roughness: 0.76,
      flatShading: true,
    }),
  );
  mesh.position.z = z;
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}

function addTree(x, z, scale = 1, baseY = 2.18) {
  addMesh(new THREE.CylinderGeometry(0.07, 0.1, 0.38, 5), "#8b6548", [x, baseY + 0.18, z], {
    scale: [scale, scale, scale],
  });
  const crown = addMesh(new THREE.ConeGeometry(0.38, 0.92, 6), "#397e66", [x, baseY + 0.68, z]);
  crown.scale.set(scale, scale, scale);
  seasonRefs.treeCrownMats.push(crown.material);
}

function addIsland() {
  seasonRefs.peakMats = [];
  seasonRefs.snowCapMats = [];
  seasonRefs.treeCrownMats = [];
  seasonRefs.waterfalls = [];
  seasonRefs.mistSprites = [];

  // Multi-tiered terraced plateau supporting the spiral staircase and upper Home plaza
  const grass = addMesh(
    new THREE.CylinderGeometry(4.78, 4.5, 0.42, 14, 1),
    "#6da972",
    [0, 1.38, 0],
    { scale: [1, 1, 0.84] },
  );
  seasonRefs.grassMat = grass.material;

  addMesh(
    new THREE.CylinderGeometry(4.58, 3.98, 0.78, 12, 1),
    "#5b6d99",
    [0, 0.82, 0],
    { scale: [1, 1, 0.84] },
  );
  addMesh(
    new THREE.CylinderGeometry(3.98, 2.9, 1.05, 10, 1),
    "#445888",
    [0, -0.05, 0],
    { scale: [1, 1, 0.84] },
  );
  const underside = addMesh(new THREE.ConeGeometry(3.0, 3.6, 10, 1), "#2f426e", [0, -2.1, 0], {
    rotation: [Math.PI, 0.17, 0],
    scale: [1, 1, 0.84],
  });
  underside.material.flatShading = true;

  // Faceted cliff crystals hang below the island rim.
  const crystals = [
    [-2.9, -0.6, -1.8, "#596e9e"], [-1.7, -1.4, -2.4, "#385287"],
    [0.2, -1.6, -2.35, "#4f6798"], [2.0, -1.2, -1.9, "#3d5584"],
    [3.0, -0.4, -1.1, "#5d6e9a"], [-3.4, -0.3, -0.4, "#475c8e"],
    [3.2, -0.5, 0.3, "#34497a"], [-2.2, -1.3, 1.5, "#5c6c9c"],
    [1.3, -1.3, 2.0, "#3d5588"],
  ];
  crystals.forEach(([x, y, z, color], index) => {
    addMesh(
      new THREE.ConeGeometry(0.66 + (index % 3) * 0.12, 1.65 + (index % 2) * 0.48, 5),
      color,
      [x, y, z],
      { rotation: [Math.PI, 0, (index % 4) * 0.24] },
    );
  });

  // Mid terrace & upper cottage plaza plateau
  const topEdge = addMesh(new THREE.CylinderGeometry(3.45, 3.85, 0.56, 14), "#92c882", [0, 1.92, 0], {
    scale: [1, 1, 0.84],
  });
  seasonRefs.topEdgeMat = topEdge.material;

  addMesh(new THREE.CylinderGeometry(2.15, 2.55, 0.52, 12), "#7ab57b", [0.05, 2.4, 0.12], {
    scale: [1, 1, 0.86],
  });

  // Back ridge and snow-cut peaks.
  const peaks = [
    [-1.4, 3.12, -1.55, 1.05, "#69857d"],
    [-0.3, 3.45, -1.85, 1.45, "#7e958d"],
    [0.88, 3.15, -1.58, 1.1, "#5f7d73"],
    [1.75, 2.95, -1.15, 0.8, "#6c877c"],
  ];
  peaks.forEach(([x, y, z, size, color]) => {
    const pk = addMesh(new THREE.ConeGeometry(size * 0.62, size * 1.8, 6), color, [x, y, z]);
    seasonRefs.peakMats.push(pk.material);
    const sc = addMesh(new THREE.ConeGeometry(size * 0.32, size * 0.64, 6), "#eef6ee", [x - 0.06, y + size * 0.61, z + 0.03]);
    seasonRefs.snowCapMats.push(sc.material);
  });

  // Groves on the terraced hills (shift dynamically per season).
  [[-2.95, -0.35], [-2.55, 0.45], [-3.15, 1.0], [2.8, -0.45], [3.05, 0.35], [2.5, 0.95]].forEach(([x, z], i) => {
    addTree(x, z - 0.25, i % 2 ? 0.88 : 1.1);
  });

  // Glowing turquoise central lagoon + luminous cascading waterfalls.
  const water = new THREE.MeshStandardMaterial({
    color: "#33d6e8",
    emissive: "#0ea5c6",
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.25,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });
  seasonRefs.waterMat = water;

  const lagoon = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.95, 0.08, 18), water);
  lagoon.position.set(-1.55, 2.21, 0.85);
  lagoon.scale.set(1.1, 1, 0.78);
  lagoon.receiveShadow = true;
  scene.add(lagoon);

  const lagoonRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.08, 6, 18),
    material("#9cb5b0", 0.9)
  );
  lagoonRim.rotation.x = Math.PI / 2;
  lagoonRim.scale.set(1.12, 0.79, 1);
  lagoonRim.position.set(-1.55, 2.22, 0.85);
  scene.add(lagoonRim);

  const lagoonLight = new THREE.PointLight("#33e6ff", 1.5, 4.8, 1.6);
  lagoonLight.position.set(-1.55, 2.55, 0.85);
  scene.add(lagoonLight);
  seasonRefs.lagoonLight = lagoonLight;

  [[-3.65, 0.25], [3.4, 0.15], [-1.9, 1.65]].forEach(([x, z], index) => {
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.55 + index * 0.18), water);
    fall.position.set(x, 1.18, z);
    fall.rotation.x = -0.06;
    fall.rotation.y = x < 0 ? -0.45 : 0.45;
    scene.add(fall);
    seasonRefs.waterfalls.push({ mesh: fall, baseY: 1.18, phase: index * 1.1 });

    const mist = createGlowSprite("#9af3ff", 0.95, 0.48);
    mist.position.set(x, 0.35, z + 0.06);
    scene.add(mist);
    seasonRefs.mistSprites.push({ sprite: mist, phase: index * 1.4 });
  });
}

function addWingsAndSails() {
  // Swept side wings attach to the rear half of the flying island.
  addTriangle([[-3.2, 2.1], [-6.3, 1.0], [-4.1, 2.9], [-2.9, 2.7]], "#a7d8d0", -1.45);
  addTriangle([[3.0, 2.2], [6.2, 1.05], [4.0, 3.0], [2.8, 2.75]], "#8fc6d0", -1.45);
  addBeam([-5.9, 1.18, -1.38], [-3.0, 2.6, -1.38], 0.045, "#6c8e9d");
  addBeam([5.8, 1.25, -1.38], [3.0, 2.58, -1.38], 0.045, "#6c8e9d");
  [-0.4, 0.25, 0.9].forEach((offset) => {
    addBeam([-5.25, 1.55 + offset * 0.17, -1.35], [-3.4, 2.43 + offset * 0.12, -1.35], 0.025, "#f0e8cb");
    addBeam([5.25, 1.62 + offset * 0.16, -1.35], [3.4, 2.45 + offset * 0.12, -1.35], 0.025, "#f0e8cb");
  });

  // Two cloth sails stand behind the mountain ridge on visible masts.
  addBeam([-2.7, 2.35, -2.75], [-2.7, 6.0, -2.75], 0.075, "#765f49");
  addBeam([2.5, 2.4, -2.4], [2.5, 5.1, -2.4], 0.065, "#765f49");
  const sA = addTriangle([[-2.62, 5.86], [-0.7, 4.12], [-2.62, 4.35]], "#f4e4b9", -2.7);
  const sB = addTriangle([[-2.78, 5.25], [-4.25, 4.08], [-2.78, 4.0]], "#d5e9db", -2.7);
  const sC = addTriangle([[2.57, 4.98], [4.12, 3.8], [2.57, 3.72]], "#f6d394", -2.4);
  seasonRefs.sailMats = [sA.material, sB.material, sC.material];
  addBeam([-2.7, 4.05, -2.68], [-0.7, 4.12, -2.68], 0.035, "#765f49");
  addBeam([2.5, 3.76, -2.38], [4.1, 3.8, -2.38], 0.032, "#765f49");
}

function addClouds() {
  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: "#eef2ff",
    roughness: 1,
    transparent: true,
    opacity: 0.72,
  });
  seasonRefs.cloudMat = cloudMaterial;
  const cloudSpots = [
    [-7.2, -1.6, -2.5], [-6.5, -1.8, -1.8], [-5.8, -1.55, -2.7],
    [7.0, -1.7, -2.2], [7.7, -1.9, -1.6], [6.1, -1.55, -2.8],
    [-6.0, -3.0, 2.4], [-5.0, -3.1, 2.1], [6.0, -3.0, 2.4], [5.0, -3.2, 2.1],
  ];
  cloudSpots.forEach(([x, y, z], index) => {
    const cloud = new THREE.Mesh(
      new THREE.SphereGeometry(0.72 + (index % 3) * 0.2, 8, 6),
      cloudMaterial,
    );
    cloud.scale.set(1.55, 0.45, 0.8);
    cloud.position.set(x, y, z);
    scene.add(cloud);
  });
}

function addSeasonalParticles() {
  const count = 130;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = 1.6 + Math.random() * 5.6;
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
  if (currentSeason === s || !scene) return;
  currentSeason = s;
  const theme = SEASON_THEMES[s];

  scene.background?.set(theme.sky);
  if (scene.fog) scene.fog.color.set(theme.sky);
  renderer?.setClearColor?.(theme.sky, 1);

  if (seasonRefs.hemi) {
    seasonRefs.hemi.color.set(theme.hemiSky);
    seasonRefs.hemi.groundColor.set(theme.hemiGround);
  }
  if (seasonRefs.sun) {
    seasonRefs.sun.color.set(theme.sunColor);
    seasonRefs.sun.intensity = theme.sunIntensity;
  }
  if (seasonRefs.rim) {
    seasonRefs.rim.color.set(theme.rimColor);
  }
  seasonRefs.grassMat?.color.set(theme.grass);
  seasonRefs.topEdgeMat?.color.set(theme.topEdge);
  seasonRefs.peakMats.forEach((m) => m.color.set(theme.mountain));
  seasonRefs.snowCapMats.forEach((m) => m.color.set(theme.snowCap));
  seasonRefs.treeCrownMats.forEach((m, i) => m.color.set(theme.treeColors[i % theme.treeColors.length]));
  if (seasonRefs.waterMat) {
    seasonRefs.waterMat.color.set(theme.water);
    seasonRefs.waterMat.emissive.set(theme.waterEmissive);
  }
  if (seasonRefs.lagoonLight) seasonRefs.lagoonLight.color.set(theme.water);
  seasonRefs.cloudMat?.color.set(theme.cloudColor);
  seasonRefs.sailMats.forEach((m, i) => {
    const col = i === 0 ? theme.sailA : i === 1 ? theme.sailB : theme.sailC;
    m.color.set(col);
  });
  if (seasonRefs.particleMat) seasonRefs.particleMat.color.set(theme.particleColor);
  seasonRefs.particleSpeedY = theme.particleSpeedY;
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

  const islandCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.76, 1.05, 8),
    material("#526382", 0.92)
  );
  islandCone.rotation.x = Math.PI;
  islandCone.position.y = -0.52;
  islandCone.castShadow = true;
  group.add(islandCone);

  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.8, 0.18, 8),
    material("#f4edd5")
  );
  top.position.y = 0.08;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.055, 5, 18),
    new THREE.MeshStandardMaterial({ color: accent, roughness: 0.45 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.2;
  group.add(rim);

  const levelRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.74, 0.045, 6, 20),
    new THREE.MeshStandardMaterial({ color: "#fbbf24", emissive: "#f59e0b", emissiveIntensity: 0.65, roughness: 0.25 })
  );
  levelRing.rotation.x = Math.PI / 2;
  levelRing.position.y = 0.22;
  levelRing.visible = false;
  group.add(levelRing);

  const frontierBeacon = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.045, 6, 24),
    new THREE.MeshBasicMaterial({ color: "#fb923c", transparent: true, opacity: 0.9 })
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

  tileShape(group, spec.kind);
  const shapeGroup = group.children[group.children.length - 1];
  const { sprite: label, redrawLabel } = makeFloorLabel(floor, spec.kind);
  group.add(label);
  towerGroup.add(group);

  return { group, floor, spec, baseY: point.y, top, rim, levelRing, frontierBeacon, starCrown, shapeGroup, label, accent, redrawLabel, locked: false, tileLevel: 1 };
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
  const g = new THREE.Group();
  const stoneMat = material("#d8cfb8", 0.86);
  for (let s = 1; s <= 3; s++) {
    const k = s / 4;
    const step = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 8), stoneMat);
    step.position.set(
      pA.x + (pB.x - pA.x) * k,
      pA.y + (pB.y - pA.y) * k + 0.05,
      pA.z + (pB.z - pA.z) * k
    );
    step.castShadow = true;
    g.add(step);
  }
  bridgeGroup.add(g);
  return g;
}

function syncVisibleFloors(focusFloor, highestFloor, floorLevels, getSpec, maxFloors = 15) {
  if (!towerGroup || !bridgeGroup) return;
  const cap = Math.max(1, Number(maxFloors) || 15);
  const clampedHighest = Math.min(cap, Math.max(1, highestFloor));
  const minF = Math.max(1, Math.min(focusFloor, clampedHighest) - 6);
  const maxF = Math.min(cap, Math.max(clampedHighest + 5, focusFloor + 7));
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
    node.top?.material?.color.set(isLocked ? "#3c4a64" : tLv >= 3 ? "#fef3c7" : tLv === 2 ? "#e0f2fe" : "#f4edd5");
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
    new THREE.CylinderGeometry(0.46, 0.62, 0.19, 14),
    material("#566b85", 0.35)
  );
  saucer.castShadow = true;
  group.add(saucer);

  const domeMat = new THREE.MeshStandardMaterial({
    color: "#a855f7",
    emissive: "#a855f7",
    emissiveIntensity: 0.55,
    roughness: 0.2,
    transparent: true,
    opacity: 0.88
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    domeMat
  );
  dome.position.y = 0.08;
  group.add(dome);

  const bulbMats = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bMat = new THREE.MeshStandardMaterial({
      color: "#f43f5e",
      emissive: "#f43f5e",
      emissiveIntensity: 0.9
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), bMat);
    bulb.position.set(Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52);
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
  if (!scene || !popupGroup) return;
  const pt = getFloorPos(floorNum);
  const p = createPopupSprite(label, color);
  p.sprite.position.set(pt.x, pt.y + 1.45, pt.z);
  popupGroup.add(p.sprite);
  burstPopups.push({ ...p, life: 1.25 });
}

function playEffect(type) {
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
  if (paused || window.SDK_MANAGER?.isPaused?.()) return;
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
  }
  const nowSec = nowMs * 0.001;
  if (alienPushBoost > 0) alienPushBoost = Math.max(0, alienPushBoost - 0.025);
  if (alienThreat) {
    const bossPt = getFloorPos(threatState.bossFloor || 5);
    const orbitR = 2.4 + alienPushBoost;
    const speed = threatState.alert ? 0.85 : 0.42;
    const theta = nowSec * speed;
    alienThreat.group.position.set(
      bossPt.x + Math.cos(theta) * orbitR,
      bossPt.y + 2.35 + Math.sin(nowSec * 2.1) * 0.16,
      bossPt.z + Math.sin(theta) * orbitR * 0.85
    );
    alienThreat.group.rotation.y = nowSec * (threatState.alert ? 2.4 : 0.9);
    const pulse = 0.55 + Math.sin(nowSec * 5.2) * 0.45;
    alienThreat.bulbMats.forEach((m) => { m.emissiveIntensity = threatState.alert ? 0.8 + pulse * 1.1 : 0.65; });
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
    const vy = seasonRefs.particleSpeedY * 0.016;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 1] += vy;
      arr[i] += Math.sin(nowSec + i) * 0.004;
      if (arr[i + 1] < 1.3) arr[i + 1] = 7.0;
      if (arr[i + 1] > 7.2) arr[i + 1] = 1.6;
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

function setCameraPreset(isMobile) {
  if (!camera || !controls) return;
  mobileCameraMode = isMobile;
  camera.fov = isMobile ? 48 : 34;
  camTargetGoalY = currentFocusFloor <= 2 ? (isMobile ? 1.8 : 1.9) : getFloorPos(currentFocusFloor).y - 0.4;
  controls.target.set(0, camTargetGoalY, 0);
  const verticalFov = THREE.MathUtils.degToRad(camera.fov);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
  const fitRadius = isMobile ? 7.1 : 6.3;
  const distance = fitRadius / Math.sin(Math.min(verticalFov, horizontalFov) / 2);
  const direction = new THREE.Vector3(isMobile ? 9.8 : 10.6, isMobile ? 10.6 : 8.8, isMobile ? 16.5 : 15.2).normalize();
  camera.position.copy(controls.target).addScaledVector(direction, distance);
  controls.minDistance = distance * 0.65;
  controls.maxDistance = distance * 1.55;
  camera.far = Math.max(120, distance * 2.5);
  scene.fog.near = distance + 12.0;
  scene.fog.far = distance + 48;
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
  container.innerHTML = "";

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
  renderer.toneMappingExposure = 1.08;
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

  applyDioramaEnv(renderer, scene, { intensity: 0.72 });

  const hemi = new THREE.HemisphereLight("#d7e8ff", "#3b565c", 1.55);
  scene.add(hemi);
  seasonRefs.hemi = hemi;

  const sun = new THREE.DirectionalLight("#ffe1c4", 2.9);
  sun.position.set(-7, 13, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);
  seasonRefs.sun = sun;

  const rim = new THREE.DirectionalLight("#8ec5ff", 1.15);
  rim.position.set(8, 5, -9);
  scene.add(rim);
  seasonRefs.rim = rim;

  addIsland();
  addWingsAndSails();
  addClouds();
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
  controls.target.set(0, 0.65, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.32;
  controls.minPolarAngle = 0.54;
  controls.maxPolarAngle = 1.45;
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
  if (!renderer) {
    const ready = initialize(container, kinds, icons, zoneAt);
    if (ready === false) return;
  }
  const nextPid = Math.max(1, Number(planetId) || 1);
  if (nextPid !== currentPlanetId) {
    currentPlanetId = nextPid;
    floorMap.forEach((node) => { towerGroup?.remove(node.group); disposeObjectSubtree(node.group); });
    floorMap.clear();
    bridgeMap.forEach((br) => { bridgeGroup?.remove(br); disposeObjectSubtree(br); });
    bridgeMap.clear();
  }
  currentMaxFloors = Math.max(5, Number(maxFloors) || 15);
  applySeasonTheme(season);
  currentHighestFloor = Math.min(currentMaxFloors, Math.max(1, Number(highestFloor) || 1));
  currentFloorNum = Math.min(currentMaxFloors, Math.max(1, Number(currentFloor) || 1));
  currentFocusFloor = Math.min(currentMaxFloors, Math.max(0, Number(focusFloor) || 0));
  teleportModeActive = !!teleportMode;
  camTargetGoalY = currentFocusFloor <= 2 ? (mapHost.clientWidth < 600 ? 1.8 : 1.9) : getFloorPos(currentFocusFloor).y - 0.4;

  threatState.wave = threatWave;
  threatState.bossFloor = Math.min(currentMaxFloors, Math.ceil(currentHighestFloor / 5) * 5);
  threatState.ratio = Math.max(0, Math.min(1, threatRatio));
  threatState.alert = !!threatAlert;
  threatState.color = threatColor || "#a855f7";
  if (alienThreat?.domeMat) {
    alienThreat.domeMat.color.set(threatState.color);
    alienThreat.domeMat.emissive.set(threatState.color);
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
    currentFocusFloor = Math.max(0, Number(floorNum) || 0);
    camTargetGoalY = currentFocusFloor <= 2 ? (mapHost?.clientWidth < 600 ? 1.8 : 1.9) : getFloorPos(currentFocusFloor).y - 0.4;
  },
  stepDuration: 320,
  resetCamera() {
    if (!controls || !camera) return;
    setCameraPreset(mapHost.clientWidth < 600);
  },
  toggleRotate() {
    if (!controls) return false;
    controls.autoRotate = !controls.autoRotate;
    return controls.autoRotate;
  },
  setPaused(flag) {
    paused = !!flag;
  },
  getDebugBounds() {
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
  controls?.dispose();
  renderer?.dispose();
});
