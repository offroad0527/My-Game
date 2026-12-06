/**
 * Three.js island diorama.
 *
 * Owns only the WebGL scene, orbit camera, route platforms, and explorer model.
 * Game rules remain in game.js; its existing render() contract is preserved.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { t, onLangChange } from "./i18n.js?v=cg-v14";
import { applyDioramaEnv, createGlowSprite } from "./scene3d-shared.js?v=cg-v14";

const TOTAL_TILES = window.GAME_DATA.boardKinds.length;
const ROUTE = Array.from({ length: TOTAL_TILES }, (_, index) => {
  const angle = (-Math.PI / 2) + (index / TOTAL_TILES) * Math.PI * 2;
  const tNorm = index / Math.max(1, TOTAL_TILES - 1);
  return {
    x: Math.cos(angle) * (4.65 - tNorm * 0.72),
    y: 1.48 + tNorm * 1.38,
    z: Math.sin(angle) * (3.95 - tNorm * 0.62),
    angle
  };
});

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
  "终点": "#e9c766",
};

const SEASON_THEMES = [
  { // 0: 春 (Spring - Sakura Diorama)
    sky: "#1b2e4c",
    hemiSky: "#d7e8ff",
    hemiGround: "#3b565c",
    sunColor: "#ffe1c4",
    sunIntensity: 2.9,
    rimColor: "#8ec5ff",
    grass: "#6da972",
    topEdge: "#92c882",
    mountain: "#69857d",
    snowCap: "#f2f6ee",
    treeColors: ["#f29ec0", "#61a874", "#ffbed6", "#4f9768", "#f4a8c5", "#6db57d"],
    water: "#33d6e8",
    waterEmissive: "#0ea5c6",
    particleColor: "#ffb8d9",
    particleSpeedY: -0.55,
    cloudColor: "#eef2ff",
    sailA: "#f7dfb6",
    sailB: "#d6ebd9",
    sailC: "#f6c9a8"
  },
  { // 1: 夏 (Summer - Sunlit Turquoise Lagoon Diorama)
    sky: "#163554",
    hemiSky: "#e6f5ff",
    hemiGround: "#365c52",
    sunColor: "#fff0bf",
    sunIntensity: 3.3,
    rimColor: "#6fe0ff",
    grass: "#59a363",
    topEdge: "#7ec474",
    mountain: "#5a8274",
    snowCap: "#eaf4e8",
    treeColors: ["#3c915d", "#51aa6e", "#2f7f50", "#62b978", "#449c64", "#54ae72"],
    water: "#29dfed",
    waterEmissive: "#0fb7d4",
    particleColor: "#ffe680",
    particleSpeedY: 0.22,
    cloudColor: "#f5f8ff",
    sailA: "#f7e5b4",
    sailB: "#ccebdc",
    sailC: "#f6d28e"
  },
  { // 2: 秋 (Autumn - Golden Amber Citadel Diorama)
    sky: "#251e37",
    hemiSky: "#ffd9b5",
    hemiGround: "#4b384c",
    sunColor: "#ffbe78",
    sunIntensity: 3.1,
    rimColor: "#a28cff",
    grass: "#b58d4a",
    topEdge: "#d2ab5c",
    mountain: "#7d6864",
    snowCap: "#f3e3cf",
    treeColors: ["#df6738", "#ebb044", "#c9483b", "#e68536", "#d95738", "#f0ba4d"],
    water: "#31c9db",
    waterEmissive: "#0d91a8",
    particleColor: "#ff9e4a",
    particleSpeedY: -0.68,
    cloudColor: "#f7e4d4",
    sailA: "#f7d49c",
    sailB: "#e6c5a8",
    sailC: "#f0a969"
  },
  { // 3: 冬 (Winter - Polar Crystal Snow Diorama)
    sky: "#13233b",
    hemiSky: "#cde4ff",
    hemiGround: "#2e466b",
    sunColor: "#e2f0ff",
    sunIntensity: 2.75,
    rimColor: "#7dd3fc",
    grass: "#d6e9f8",
    topEdge: "#eef7ff",
    mountain: "#5b7391",
    snowCap: "#ffffff",
    treeColors: ["#e6f4ff", "#8eb7d9", "#ffffff", "#7ba6cc", "#dbeeff", "#9bc4e2"],
    water: "#38e8ff",
    waterEmissive: "#14b8d4",
    particleColor: "#e8f6ff",
    particleSpeedY: -0.82,
    cloudColor: "#e5effc",
    sailA: "#d9ecff",
    sailB: "#c8e0f5",
    sailC: "#b4d5f2"
  }
];

let scene;
let camera;
let renderer;
let controls;
let mapHost;
let tileNodes = [];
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
let currentActiveTiles = TOTAL_TILES;
let activeEffects = [];
let cameraShakeUntil = 0;
let alienPushBoost = 0;
const threatState = { wave: 1, ratio: 0, alert: false, color: "#a855f7" };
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

function updateHome(level, style = 'teal', furniture = [], gardenTrees = 0, islandIntegrity = 100, matureTrees = 0, yardDecors = [], yardPlacements = null) {
  const uniqueDecors = [...new Set((yardDecors || []).filter(Boolean))].sort();
  const decorSig = Array.isArray(yardPlacements)
    ? yardPlacements.map(p => `${p.id}@${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(';')
    : uniqueDecors.join(',');
  const state = [level, style, [...furniture].sort().join(','), gardenTrees, islandIntegrity, matureTrees, decorSig].join('|');
  if (renderedHomeState === state) return;
  renderedHomeState = state;
  homeDamageSmoke = [];
  if (homeGroup) {
    scene.remove(homeGroup);
    homeGroup.traverse(object => {
      if (object.geometry?.dispose) object.geometry.dispose();
      const mats = Array.isArray(object.material) ? object.material : object.material ? [object.material] : [];
      mats.forEach(m => { if (m.map?.dispose) m.map.dispose(); m.dispose?.(); });
    });
  }
  homeGroup = new THREE.Group();
  // Placed proudly on the upper central plaza of the terraced floating island
  homeGroup.position.set(0.05, 2.66, 0.15);
  const part = (geometry, color, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material(color));
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; homeGroup.add(mesh); return mesh;
  };
  part(new THREE.CylinderGeometry(1.18, 1.24, 0.1, 10), '#d3d5a5', 0, 0, 0);
  if (level === 0) {
    // Cozy build-ready foundation pad + tent stake & flag
    part(new THREE.BoxGeometry(0.95, 0.1, 0.78), '#ccb892', 0, 0.08, 0);
    part(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), '#9d7858', -0.38, 0.42, -0.25);
    part(new THREE.BoxGeometry(0.36, 0.22, 0.03), '#f2aa63', -0.2, 0.66, -0.25);
  }
  for (let index = 0; index < Math.min(gardenTrees, 6); index++) {
    const angle = (index * Math.PI * 2) / 6 + 0.35, x = Math.cos(angle) * 1.15, z = Math.sin(angle) * 0.96;
    part(new THREE.CylinderGeometry(.04, .055, .28, 6), '#8e694a', x, .16, z);
    part(new THREE.ConeGeometry(.20, .44, 7), '#67aa72', x, .50, z);
    if (index < matureTrees) {
      part(new THREE.SphereGeometry(0.055, 6, 5), '#e84a3c', x + 0.1, 0.46, z + 0.1);
      part(new THREE.SphereGeometry(0.055, 6, 5), '#e84a3c', x - 0.1, 0.56, z - 0.08);
    }
  }
  if (level > 0) {
    part(new THREE.BoxGeometry(1.16, 0.98, 0.94), ['', '#f4dfb7', '#d6e4bc', '#d5c9eb', '#bfd8f2', '#f7e5b7'][level] || '#d5c9eb', 0, 0.52, 0);
    part(new THREE.ConeGeometry(0.98, 0.56, 4), { teal: '#619aa1', rose: '#d68e81', violet: '#796b9d' }[style] || '#619aa1', 0, 1.24, 0).rotation.y = Math.PI / 4;
    part(new THREE.BoxGeometry(0.24, 0.5, 0.04), '#9d7858', 0, 0.3, 0.49);
    const winMat = new THREE.MeshStandardMaterial({
      color: '#ffdf88',
      emissive: '#ffae38',
      emissiveIntensity: 1.5,
      roughness: 0.25
    });
    [-0.35, 0.35].forEach(x => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.05), winMat);
      w.position.set(x, 0.65, 0.49);
      homeGroup.add(w);
    });
    const homeGlow = new THREE.PointLight('#ffbe66', 1.4, 4.2, 1.5);
    homeGlow.position.set(0, 0.72, 0.85);
    homeGroup.add(homeGlow);
    if (level >= 2) [-0.78, 0.78].forEach(x => {
      part(new THREE.BoxGeometry(0.24, 0.2, 0.84), '#9f7653', x, 0.12, 0.22);
      [0, 0.32, 0.62].forEach(z => part(new THREE.SphereGeometry(0.14, 6, 5), '#84b885', x, 0.34, z));
    });
    if (level >= 3) {
      const telescope = part(new THREE.CylinderGeometry(0.13, 0.095, 0.75, 8), '#e6c97f', 0, 1.72, 0);
      telescope.rotation.z = -0.9;
      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 6),
        new THREE.MeshStandardMaterial({ color: '#89e4ff', emissive: '#38bdf8', emissiveIntensity: 0.7, roughness: 0.2, metalness: 0.3 })
      );
      lens.position.set(0.32, 1.96, 0);
      homeGroup.add(lens);
    }
    if (level >= 4) {
      // Lv.4 Floating Fortress: 4 glowing defense bastion pylons
      [[-0.95, -0.78], [0.95, -0.78], [-0.95, 0.78], [0.95, 0.78]].forEach(([bx, bz]) => {
        part(new THREE.CylinderGeometry(0.11, 0.14, 0.72, 6), '#64748b', bx, 0.38, bz);
        const beacon = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.12, 0),
          new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.2, roughness: 0.2 })
        );
        beacon.position.set(bx, 0.84, bz);
        homeGroup.add(beacon);
      });
    }
    if (level >= 5) {
      // Lv.5 Star Citadel: Golden energy halo & crystal spire
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.76, 0.045, 8, 28),
        new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 1.1, roughness: 0.25 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 1.78, 0);
      homeGroup.add(halo);
      const spire = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 0),
        new THREE.MeshStandardMaterial({ color: '#fff4b8', emissive: '#fbbf24', emissiveIntensity: 1.3, roughness: 0.15 })
      );
      spire.position.set(0, 2.08, 0);
      homeGroup.add(spire);
    }
    if (furniture.includes('cat-bed')) {
      part(new THREE.CylinderGeometry(0.24, 0.26, 0.09, 12), '#e5b894', -0.78, 0.12, 0.68);
      part(new THREE.SphereGeometry(0.13, 8, 6), '#f7d8a6', -0.78, 0.22, 0.68);
    }
    if (furniture.includes('reading-chair')) {
      part(new THREE.BoxGeometry(0.26, 0.08, 0.26), '#b88e67', 0.78, 0.2, 0.68);
      part(new THREE.BoxGeometry(0.26, 0.26, 0.07), '#b88e67', 0.78, 0.36, 0.79);
    }
    if (furniture.includes('ship-lamp')) {
      part(new THREE.CylinderGeometry(0.06, 0.1, 0.42, 7), '#7ca2c9', -0.68, 0.24, -0.52);
      part(new THREE.SphereGeometry(0.13, 8, 6), '#7be3ff', -0.68, 0.52, -0.52);
    }
    if (furniture.includes('hull-sofa')) {
      part(new THREE.BoxGeometry(0.44, 0.16, 0.24), '#879cb0', 0.72, 0.14, -0.48);
    }
  }
  // Courtyard free-placement miniature 3D props mirrored around the plaza perimeter
  const yardSpots = [
    [-1.08, 0.25], [1.08, 0.25], [-0.92, -0.82], [0.92, -0.82],
    [-0.45, 0.92], [0.45, 0.92], [-1.18, -0.25], [1.18, -0.25]
  ];
  const mirrorItems = Array.isArray(yardPlacements) && yardPlacements.length
    ? yardPlacements.slice(0, 12).map((p) => {
        let sx = (p.x / 3.6) * 1.18;
        let sz = (p.z / 2.7) * 0.95;
        if (Math.hypot(sx, sz) < 0.72) {
          const ang = Math.atan2(sz || 0.5, sx || 0.5);
          sx = Math.cos(ang) * 0.88;
          sz = Math.sin(ang) * 0.88;
        }
        return { id: p.id, x: sx, z: sz };
      })
    : (yardDecors || []).filter(Boolean).slice(0, 8).map((id, i) => ({
        id,
        x: yardSpots[i][0],
        z: yardSpots[i][1]
      }));

  mirrorItems.forEach(({ id, x: yx, z: yz }) => {
    if (id === 'sakura') {
      part(new THREE.CylinderGeometry(0.035, 0.045, 0.24, 6), '#7c563a', yx, 0.14, yz);
      part(new THREE.SphereGeometry(0.18, 8, 6), '#f9a8d4', yx, 0.34, yz);
    } else if (id === 'lantern') {
      part(new THREE.CylinderGeometry(0.025, 0.035, 0.32, 6), '#475569', yx, 0.18, yz);
      part(new THREE.SphereGeometry(0.09, 8, 6), '#fde047', yx, 0.38, yz);
    } else if (id === 'fountain') {
      part(new THREE.CylinderGeometry(0.2, 0.22, 0.09, 10), '#cbd5e1', yx, 0.08, yz);
      part(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 10), '#38bdf8', yx, 0.13, yz);
    } else if (id === 'stargazer') {
      part(new THREE.CylinderGeometry(0.04, 0.08, 0.24, 6), '#eab308', yx, 0.15, yz);
      part(new THREE.OctahedronGeometry(0.11, 0), '#7dd3fc', yx, 0.33, yz);
    } else if (id === 'swing') {
      part(new THREE.BoxGeometry(0.24, 0.26, 0.08), '#92400e', yx, 0.16, yz);
      part(new THREE.BoxGeometry(0.16, 0.05, 0.1), '#fbbf24', yx, 0.1, yz);
    } else if (id === 'catnest') {
      part(new THREE.CylinderGeometry(0.12, 0.14, 0.24, 8), '#d6b084', yx, 0.14, yz);
      part(new THREE.SphereGeometry(0.07, 6, 5), '#f59e0b', yx, 0.28, yz);
    } else if (id === 'bench') {
      part(new THREE.BoxGeometry(0.26, 0.08, 0.14), '#c08956', yx, 0.1, yz);
    } else {
      part(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 8), id === 'flowerbed' ? '#fb7185' : '#eab308', yx, 0.08, yz);
    }
  });
  if (islandIntegrity < 100) {
    // Damage crack & dark smoke puffs when aliens damaged the island
    part(new THREE.BoxGeometry(0.55, 0.05, 0.14), '#3d373f', 0.3, 0.06, 0.72);
    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.15, 0),
        new THREE.MeshStandardMaterial({ color: '#5c636e', transparent: true, opacity: 0.78, roughness: 0.9 })
      );
      puff.position.set(0.25 + (s - 1) * 0.18, 1.3 + s * 0.25, 0.25);
      homeGroup.add(puff);
      homeDamageSmoke.push({ mesh: puff, baseY: 1.2 + s * 0.2, phase: s * 1.4 });
    }
  }

  // Clickable home hit area + floating label sprite
  const hitCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 1.9, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitCyl.position.y = 0.95;
  hitCyl.userData.isHome = true;
  homeGroup.add(hitCyl);

  const hCanvas = document.createElement('canvas');
  hCanvas.width = 240; hCanvas.height = 56;
  const hCtx = hCanvas.getContext('2d');
  const hTex = new THREE.CanvasTexture(hCanvas);
  hTex.colorSpace = THREE.SRGBColorSpace;
  redrawHomeTag = () => {
    hCtx.clearRect(0, 0, hCanvas.width, hCanvas.height);
    hCtx.fillStyle = islandIntegrity < 100 ? '#fff0ec' : '#fffbea';
    hCtx.strokeStyle = islandIntegrity < 100 ? '#d96b59' : '#85a889';
    hCtx.lineWidth = 4;
    hCtx.beginPath(); hCtx.roundRect(4, 4, 232, 48, 20); hCtx.fill(); hCtx.stroke();
    hCtx.fillStyle = islandIntegrity < 100 ? '#9e382b' : '#2d5745';
    hCtx.textAlign = 'center'; hCtx.textBaseline = 'middle';
    drawFittedText(hCtx, (islandIntegrity < 100 ? '🔧 ' : '🏡 ') + t('小修的家'), 120, 29, 208, 24, 14, false);
    hTex.needsUpdate = true;
  };
  redrawHomeTag();
  const hTag = new THREE.Sprite(new THREE.SpriteMaterial({ map: hTex, transparent: true, depthTest: true, depthWrite: false }));
  hTag.scale.set(1.22, 0.29, 1);
  hTag.position.y = level >= 4 ? 2.48 : level === 3 ? 2.15 : level > 0 ? 1.85 : 1.08;
  homeGroup.add(hTag);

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

function makeTileLabel(index, kind, icon, zone) {
  // Canvas sprites are rendered inside the 3D depth buffer, so rear tiles hide naturally.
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
    drawFittedText(context, locked ? `${index + 1} 🔒` : `${index + 1} ${t(kind)}${starTag}`, 160, 32, 294, 27, 15, true);
    texture.needsUpdate = true;
  };
  redrawLabel(false, 1);

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  }));
  sprite.scale.set(1.38, 0.28, 1);
  sprite.position.y = 1.18;
  return { sprite, redrawLabel };
}

function tileShape(group,kind){
  const shape=new THREE.Group();shape.position.set(0,.28,0);group.add(shape);
  if(kind==='故障格')group.userData.floatingShape=shape;
  const part=(geometry,color,x,y,z)=>{const mesh=new THREE.Mesh(geometry,material(color));mesh.position.set(x,y,z);mesh.castShadow=true;shape.add(mesh);return mesh;};
  if(kind==='森林关'){
    for(const x of [-.23,.25]){part(new THREE.CylinderGeometry(.055,.08,.3,6),'#895e3e',x,.14,0);part(new THREE.ConeGeometry(.27,.55,7),x<0?'#438e68':'#6aad70',x,.50,0)}
  }else if(kind==='故障格'){
    const left=part(new THREE.DodecahedronGeometry(.4,0),'#776d7c',-.21,.36,0);left.scale.set(.75,1,.8);left.rotation.z=.20;
    const right=part(new THREE.DodecahedronGeometry(.38,0),'#625e73',.23,.50,0);right.scale.set(.75,.95,.8);right.rotation.z=-.25;
    part(new THREE.OctahedronGeometry(.075,0),'#ed9c74',.02,.42,.12);
  }else if(kind==='物品关'){
    part(new THREE.BoxGeometry(.62,.38,.48),'#bb8b57',0,.22,0);part(new THREE.BoxGeometry(.64,.07,.5),'#ead0a1',0,.44,0);part(new THREE.SphereGeometry(.09,8,6),'#799dad',-.18,.52,.05);part(new THREE.BoxGeometry(.15,.17,.15),'#d6a962',.15,.55,.06);
  }else if(kind==='工坊关'){
    const gear=part(new THREE.CylinderGeometry(.33,.33,.12,10),'#7592b9',0,.43,0);gear.rotation.x=Math.PI/2;
    for(let i=0;i<8;i++){const angle=i*Math.PI/4;part(new THREE.BoxGeometry(.11,.15,.12),'#7592b9',Math.cos(angle)*.35,.43+Math.sin(angle)*.35,0).rotation.z=angle;}
    part(new THREE.SphereGeometry(.10,10,8),'#e3d8bc',0,.43,.09);
  }else if(kind==='建筑格'){
    part(new THREE.BoxGeometry(.48,.4,.38),'#f1d5ae',0,.22,0);const roof=part(new THREE.ConeGeometry(.43,.3,4),'#729da0',0,.58,0);roof.rotation.y=Math.PI/4;part(new THREE.BoxGeometry(.12,.23,.03),'#8e6954',0,.16,.2);
  }else if(kind==='探险格'){
    part(new THREE.CylinderGeometry(.32,.36,.1,8),'#eed495',0,.08,0);part(new THREE.CylinderGeometry(.04,.06,.45,6),'#8a5f3b',-.1,.32,0);part(new THREE.ConeGeometry(.24,.22,6),'#56ab68',-.1,.62,0);part(new THREE.OctahedronGeometry(.14,0),'#4dc3e0',.16,.34,.06);
  }else if(kind==='解答关'){
    const book=part(new THREE.BoxGeometry(.58,.38,.13),'#80b8bd',0,.38,0);book.rotation.z=-.15;part(new THREE.BoxGeometry(.47,.05,.14),'#fff3d7',0,.38,.08);
  }else if(kind==='挑战关'){
    const dial=part(new THREE.CylinderGeometry(.29,.29,.10,18),'#b28bc1',0,.42,0);dial.rotation.x=Math.PI/2;const hand=part(new THREE.BoxGeometry(.04,.18,.04),'#fff4d6',0,.47,.08);hand.rotation.z=-.6;
  }else if(kind==='奇遇格'){
    part(new THREE.BoxGeometry(.45,.4,.4),'#e5b25c',0,.23,0);part(new THREE.BoxGeometry(.08,.43,.42),'#f8e4b1',0,.23,0);part(new THREE.BoxGeometry(.48,.09,.43),'#eebd70',0,.46,0);
  }else if(kind==='悠闲格'){
    part(new THREE.SphereGeometry(.29,12,8),'#ead5af',0,.40,0);part(new THREE.SphereGeometry(.11,8,6),'#edc493',.22,.31,.18);part(new THREE.ConeGeometry(.09,.18,5),'#edc493',.16,.43,.17);part(new THREE.ConeGeometry(.09,.18,5),'#edc493',.27,.43,.17);
  }else if(kind==='回退格'){
    const ring=part(new THREE.TorusGeometry(.27,.07,6,18,Math.PI*1.65),'#be8bac',0,.43,0);ring.rotation.z=.3;const arrow=part(new THREE.ConeGeometry(.13,.2,4),'#be8bac',-.29,.42,0);arrow.rotation.z=-Math.PI/2;
  }else{
    part(new THREE.CylinderGeometry(.025,.025,.65,6),'#b18d57',-.2,.36,0);part(new THREE.BoxGeometry(.42,.22,.04),'#f1cf69',.02,.60,0);
  }
}

function createPlatform(index, kind, icon, zoneAt) {
  const point = ROUTE[index];
  const group = new THREE.Group();
  group.position.set(point.x, point.y, point.z);
  const accent = TILE_COLORS[kind] || "#7396b4";

  // Solid stone masonry buttress anchoring the platform directly into the island rock slope
  const buttress = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 1.02, 1.85, 8),
    material("#566382", 0.92),
  );
  buttress.position.y = -0.88;
  buttress.castShadow = true;
  buttress.receiveShadow = true;
  group.add(buttress);

  // Inward stone retaining bridge connecting tile platform to island hillside
  const dirToCenter = new THREE.Vector3(-point.x, 0, -point.z).normalize();
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.42, 1.35),
    material("#66718c", 0.9)
  );
  bridge.position.set(dirToCenter.x * 0.75, -0.18, dirToCenter.z * 0.75);
  bridge.rotation.y = Math.atan2(dirToCenter.x, dirToCenter.z);
  bridge.castShadow = true;
  bridge.receiveShadow = true;
  group.add(bridge);

  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.78, 0.16, 8),
    material("#f4edd5"),
  );
  top.position.y = 0.12;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.055, 5, 18),
    new THREE.MeshStandardMaterial({ color: accent, roughness: 0.48 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.22;
  group.add(rim);

  // Monopoly tile level crown (Lv.2 silver collar, Lv.3 golden star pylon)
  const levelRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.71, 0.04, 6, 18),
    new THREE.MeshStandardMaterial({ color: "#fbbf24", emissive: "#f59e0b", emissiveIntensity: 0.65, roughness: 0.25 })
  );
  levelRing.rotation.x = Math.PI / 2;
  levelRing.position.y = 0.24;
  levelRing.visible = false;
  group.add(levelRing);

  const starCrown = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({ color: "#fde047", emissive: "#f59e0b", emissiveIntensity: 0.9, roughness: 0.2 })
  );
  starCrown.position.set(0, 1.5, 0);
  starCrown.visible = false;
  group.add(starCrown);

  tileShape(group, kind);
  const shapeGroup = group.children[group.children.length - 1];
  const { sprite: label, redrawLabel } = makeTileLabel(index, kind, icon, zoneAt(index));
  group.add(label);
  scene.add(group);

  return { group, baseY: point.y, top, rim, levelRing, starCrown, shapeGroup, label, accent, redrawLabel, locked: false, tileLevel: 1 };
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

function createRoute(kinds, icons, zoneAt) {
  tileNodes = kinds.map((kind, index) => createPlatform(index, kind, icons[kind], zoneAt));

  // Build stepped stone flights & wooden outer handrails connecting every adjacent tile around the island
  const stepMat = material("#d8cfb8", 0.86);
  const postMat = material("#7c583c", 0.88);
  const railMat = new THREE.MeshStandardMaterial({ color: "#caa878", roughness: 0.65 });

  for (let i = 0; i < ROUTE.length; i++) {
    const a = ROUTE[i];
    const b = ROUTE[(i + 1) % ROUTE.length];
    const pA = new THREE.Vector3(a.x, a.y + 0.06, a.z);
    const pB = new THREE.Vector3(b.x, b.y + 0.06, b.z);
    const stepsCount = 4;
    const tangent = new THREE.Vector3().subVectors(pB, pA);
    const yaw = Math.atan2(tangent.x, tangent.z);
    const radialOut = new THREE.Vector3((a.x + b.x) * 0.5, 0, (a.z + b.z) * 0.5).normalize().multiplyScalar(0.36);

    for (let s = 1; s <= stepsCount; s++) {
      const k = s / (stepsCount + 1);
      const pos = new THREE.Vector3().lerpVectors(pA, pB, k);
      const stair = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.34), stepMat);
      stair.position.copy(pos);
      stair.rotation.y = yaw;
      stair.castShadow = true;
      stair.receiveShadow = true;
      scene.add(stair);

      if (s === 2 || s === 3) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.42, 6), postMat);
        post.position.set(pos.x + radialOut.x, pos.y + 0.24, pos.z + radialOut.z);
        post.castShadow = true;
        scene.add(post);
      }
    }

    // Continuous outer timber handrail beam along each stair flight
    const railStart = pA.clone().add(new THREE.Vector3(radialOut.x, 0.42, radialOut.z));
    const railEnd = pB.clone().add(new THREE.Vector3(radialOut.x, 0.42, radialOut.z));
    const railDir = new THREE.Vector3().subVectors(railEnd, railStart);
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, railDir.length(), 6),
      railMat
    );
    rail.position.copy(railStart).add(railEnd).multiplyScalar(0.5);
    rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), railDir.normalize());
    scene.add(rail);
  }

  return tileNodes;
}

function moveExplorer(position, animate) {
  const point = ROUTE[position];
  if (!point || !player) return;
  const node = tileNodes[position];
  const lvlBoost = node && node.tileLevel >= 3 ? 0.26 : node && node.tileLevel >= 2 ? 0.13 : 0;
  playerStart.copy(player.position);
  targetPlayer.set(point.x, point.y + 0.32 + lvlBoost, point.z);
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

function highlightTiles(indices = []) {
  if (!scene || !Array.isArray(indices) || !indices.length) return;
  // Clear prior beacon rings before placing new ones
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
  indices.forEach((idx) => {
    const pt = ROUTE[idx];
    if (!pt) return;
    const mat = new THREE.MeshBasicMaterial({
      color: "#facc15",
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const beacon = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.08, 8, 24), mat);
    beacon.rotation.x = Math.PI / 2;
    beacon.position.set(pt.x, pt.y + 0.48, pt.z);
    scene.add(beacon);
    activeEffects.push({ type: "tile-beacon", mesh: beacon, mat, baseY: pt.y + 0.48, start: now, duration: 6500 });
  });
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
  controls.update();
  const nowMs = performance.now();
  if (nowMs < cameraShakeUntil && camera) {
    camera.position.x += (Math.random() - 0.5) * 0.08;
    camera.position.y += (Math.random() - 0.5) * 0.08;
  }
  for(const node of tileNodes){
    const shape=node.group.userData.floatingShape;
    if(shape)shape.position.y=.28+Math.sin(nowMs*.002+node.group.position.x)*.06;
    if(node.starCrown?.visible){node.starCrown.rotation.y=nowMs*0.0022;node.starCrown.position.y=1.48+Math.sin(nowMs*0.003+node.group.position.x)*0.08;}
  }
  const nowSec = nowMs * 0.001;
  if (alienPushBoost > 0) alienPushBoost = Math.max(0, alienPushBoost - 0.025);
  if (alienThreat) {
    const r = 5.6 - threatState.ratio * 3.8 + alienPushBoost;
    const y = 6.3 - threatState.ratio * 1.95 + Math.sin(nowSec * 2.1) * 0.18;
    const speed = threatState.alert ? 0.65 : 0.28 + threatState.ratio * 0.2;
    const theta = nowSec * speed;
    alienThreat.group.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r * 0.85);
    alienThreat.group.rotation.y = nowSec * (threatState.alert ? 2.4 : 0.9);
    const pulse = 0.55 + Math.sin(nowSec * 5.2) * 0.45;
    alienThreat.bulbMats.forEach(m => { m.emissiveIntensity = threatState.alert ? 0.8 + pulse * 1.1 : 0.65; });
    alienThreat.beamMesh.visible = !!threatState.alert;
    if (threatState.alert) alienThreat.beamMat.opacity = 0.12 + pulse * 0.15;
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
  controls.target.set(0, isMobile ? 1.25 : 1.35, 0);
  // Fit the entire sculpted floating island, all 15 spiral staircase tiles, labels & sails in viewport.
  const verticalFov = THREE.MathUtils.degToRad(camera.fov);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
  const fitRadius = isMobile ? 6.9 : 6.1;
  const distance = fitRadius / Math.sin(Math.min(verticalFov, horizontalFov) / 2);
  const direction = new THREE.Vector3(isMobile ? 9.8 : 10.6, isMobile ? 11.2 : 9.4, isMobile ? 16.5 : 15.2).normalize();
  camera.position.copy(controls.target).addScaledVector(direction, distance);
  controls.minDistance = distance * 0.65;
  controls.maxDistance = distance * 1.45;
  camera.far = Math.max(85, distance * 2.2);
  scene.fog.near = distance + 9.0;
  scene.fog.far = distance + 40;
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
  renderer.domElement.addEventListener('pointerup',event=>{
    if(!pressed||Math.hypot(event.clientX-pressed.x,event.clientY-pressed.y)>8){pressed=null;return}
    pressed=null;const rect=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);
    if (homeGroup) {
      const homeHits = raycaster.intersectObject(homeGroup, true);
      if (homeHits.length) { window.dispatchEvent(new CustomEvent('island-home-selected')); return; }
    }
    if (alienThreat) {
      const threatHits = raycaster.intersectObject(alienThreat.group, true);
      if (threatHits.length) { window.dispatchEvent(new CustomEvent('island-threat-selected')); return; }
    }
    const hits=raycaster.intersectObjects(tileNodes.map(node=>node.group),true);if(!hits.length)return;
    let target=hits[0].object;while(target.parent&&!tileNodes.some(node=>node.group===target))target=target.parent;
    const index=tileNodes.findIndex(node=>node.group===target);if(index>=0)window.dispatchEvent(new CustomEvent('map-tile-selected',{detail:{index}}));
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
  createRoute(kinds, icons, zoneAt);
  player = createExplorer();
  alienThreat = createAlienThreat();
  unsubscribeLang?.();
  unsubscribeLang = onLangChange(() => {
    tileNodes.forEach((node) => node.redrawLabel?.());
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
function render(container, { kinds, icons, zoneAt, position, animate: shouldAnimate = false, homeLevel = 0, homeStyle = 'teal', furniture = [], gardenTrees = 0, islandIntegrity = 100, matureTrees = 0, yardDecors = [], yardPlacements = null, tileLevels = [], season = 0, activeTileCount = TOTAL_TILES, threatWave = 1, threatRatio = 0, threatAlert = false, threatColor = "#a855f7" }) {
  if (!renderer) {
    const ready = initialize(container, kinds, icons, zoneAt);
    if (ready === false) return;
  }
  applySeasonTheme(season);
  currentActiveTiles = Math.max(1, Math.min(TOTAL_TILES, Number(activeTileCount) || TOTAL_TILES));
  threatState.wave = threatWave;
  threatState.ratio = Math.max(0, Math.min(1, threatRatio));
  threatState.alert = !!threatAlert;
  threatState.color = threatColor || "#a855f7";
  if (alienThreat?.domeMat) {
    alienThreat.domeMat.color.set(threatState.color);
    alienThreat.domeMat.emissive.set(threatState.color);
  }
  tileNodes.forEach((node, index) => {
    const isLocked = index >= currentActiveTiles;
    const tLv = isLocked ? 1 : Math.max(1, Math.min(3, Number(tileLevels?.[index]) || 1));
    if (node.locked !== isLocked || node.tileLevel !== tLv) {
      node.locked = isLocked;
      node.tileLevel = tLv;
      node.redrawLabel?.(isLocked, tLv);
    }
    node.group.position.y = node.baseY + (tLv >= 3 ? 0.26 : tLv === 2 ? 0.13 : 0);
    if (node.levelRing) {
      node.levelRing.visible = !isLocked && tLv >= 2;
      node.levelRing.material.color.set(tLv >= 3 ? "#fbbf24" : "#cbd5e1");
      node.levelRing.material.emissive.set(tLv >= 3 ? "#f59e0b" : "#38bdf8");
    }
    if (node.starCrown) node.starCrown.visible = !isLocked && tLv >= 3;
    node.top?.material?.color.set(isLocked ? "#3c4a64" : tLv >= 3 ? "#fef3c7" : "#f4edd5");
    if (node.shapeGroup) {
      node.shapeGroup.scale.setScalar(isLocked ? 0.68 : tLv >= 3 ? 1.12 : 1);
      node.shapeGroup.visible = !isLocked;
    }
    node.rim.material.color.set(isLocked ? "#526382" : index === position ? "#f28c55" : tLv >= 3 ? "#f59e0b" : node.accent);
  });
  moveExplorer(position, shouldAnimate);
  updateHome(homeLevel, homeStyle, furniture, gardenTrees, islandIntegrity, matureTrees, yardDecors, yardPlacements);
  container.dataset.ready = "1";
  container.dataset.position = String(position);
  container.dataset.nodeCount = String(kinds.length);
  container.dataset.activeTiles = String(currentActiveTiles);
  container.dataset.homeLevel = String(homeLevel);
  container.dataset.season = String(currentSeason);
  container.dataset.threatWave = String(threatWave);
  container.dataset.threatAlert = threatAlert ? "1" : "0";
}

window.ISLAND_MAP = Object.freeze({
  render,
  playEffect,
  highlightTiles,
  stepDuration: 360,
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
    const tiles = ROUTE.map((pt, idx) => {
      const v = new THREE.Vector3(pt.x, pt.y + 0.15, pt.z).project(camera);
      return {
        index: idx,
        x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-v.y * 0.5 + 0.5) * rect.height
      };
    });
    return {
      camPos: camera.position.toArray(),
      tiles
    };
  }
});

window.addEventListener("pagehide", () => {
  cancelAnimationFrame(rafId);
  resizeObserver?.disconnect();
  unsubscribeLang?.();
  controls?.dispose();
  renderer?.dispose();
});
