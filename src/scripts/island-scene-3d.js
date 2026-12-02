/**
 * Three.js island diorama.
 *
 * Owns only the WebGL scene, orbit camera, route platforms, and explorer model.
 * Game rules remain in game.js; its existing render() contract is preserved.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const ROUTE = Array.from({ length: window.GAME_DATA.boardKinds.length }, (_, index) => {
  const angle = (-Math.PI / 2) + (index / window.GAME_DATA.boardKinds.length) * Math.PI * 2;
  const heights = [2.5, 3.55, 2.7, 3.45, 2.55, 3.5, 2.65, 3.6, 2.55, 3.45, 2.7, 3.55];
  return {
    x: Math.cos(angle) * 5.15,
    y: heights[index % heights.length],
    z: Math.sin(angle) * 4.35,
  };
});

const TILE_COLORS = {
  "物品关": "#58a677",
  "奇遇格": "#e5ad55",
  "工坊关": "#6b8dc3",
  "挑战关": "#b17fc0",
  "解答关": "#6fa8b0",
  "故障格": "#df7b62",
  "悠闲格": "#9d88c1",
  "回退格": "#b57492",
  "建筑格": "#639fad",
  "终点": "#e9c766",
};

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

function updateHome(level, style = 'teal', furniture = []) {
  const state = [level, style, [...furniture].sort().join(',')].join('|');
  if (renderedHomeState === state) return;
  renderedHomeState = state;
  if (homeGroup) {
    scene.remove(homeGroup);
    homeGroup.traverse(object => { if (object.isMesh) { object.geometry.dispose(); object.material.dispose(); } });
  }
  homeGroup = new THREE.Group();
  homeGroup.position.set(-1.5, 2.35, 1.3);
  const part = (geometry, color, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material(color));
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; homeGroup.add(mesh); return mesh;
  };
  part(new THREE.CylinderGeometry(0.85, 0.88, 0.08, 8), '#c4c793', 0, 0, 0);
  if (level > 0) {
    part(new THREE.BoxGeometry(1.05, 0.9, 0.85), ['','#f4dfb7','#d6e4bc','#d5c9eb'][level], 0, 0.48, 0);
    part(new THREE.ConeGeometry(0.9, 0.52, 4), {teal:'#619aa1',rose:'#d68e81',violet:'#796b9d'}[style] || '#619aa1', 0, 1.15, 0).rotation.y = Math.PI / 4;
    part(new THREE.BoxGeometry(0.22, 0.48, 0.04), '#9d7858', 0, 0.28, 0.45);
    [-0.32,0.32].forEach(x => part(new THREE.BoxGeometry(0.2, 0.22, 0.04), '#ffe6a0', x, 0.6, 0.45));
    if (level >= 2) [-0.72,0.72].forEach(x => {
      part(new THREE.BoxGeometry(0.22, 0.2, 0.8), '#9f7653', x, 0.12, 0.2);
      [0,0.3,0.6].forEach(z => part(new THREE.SphereGeometry(0.14, 6, 5), '#84b885', x, 0.33, z));
    });
    if (level === 3) {
      const telescope = part(new THREE.CylinderGeometry(0.12, 0.09, 0.7, 8), '#e6c97f', 0, 1.6, 0);
      telescope.rotation.z = -0.9;
      part(new THREE.SphereGeometry(0.14, 8, 6), '#89c8de', 0.3, 1.83, 0);
    }
    if (furniture.includes('cat-bed')) {
      part(new THREE.CylinderGeometry(0.22, 0.24, 0.08, 12), '#e5b894', -0.7, 0.11, 0.62);
      part(new THREE.SphereGeometry(0.13, 8, 6), '#f7d8a6', -0.7, 0.2, 0.62);
    }
    if (furniture.includes('reading-chair')) {
      part(new THREE.BoxGeometry(0.25, 0.08, 0.25), '#b88e67', 0.72, 0.2, 0.63);
      part(new THREE.BoxGeometry(0.25, 0.26, 0.07), '#b88e67', 0.72, 0.35, 0.74);
    }
  }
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

function addTree(x, z, scale = 1) {
  addMesh(new THREE.CylinderGeometry(0.07, 0.1, 0.38, 5), "#8b6548", [x, 2.43, z], {
    scale: [scale, scale, scale],
  });
  const crown = addMesh(new THREE.ConeGeometry(0.38, 0.92, 6), "#397e66", [x, 2.93, z]);
  crown.scale.set(scale, scale, scale);
}

function addIsland() {
  // Broad top, stepped strata, and an inverted point form one visible floating body.
  const grass = addMesh(
    new THREE.CylinderGeometry(4.72, 4.48, 0.42, 12, 1),
    "#91c983",
    [0, 2.03, 0],
    { scale: [1, 1, 0.82] },
  );
  grass.material.color.set("#91c983");

  addMesh(
    new THREE.CylinderGeometry(4.55, 3.95, 0.8, 10, 1),
    "#67749c",
    [0, 1.38, 0],
    { scale: [1, 1, 0.82] },
  );
  addMesh(
    new THREE.CylinderGeometry(3.98, 2.9, 1.05, 9, 1),
    "#4e608c",
    [0, 0.46, 0],
    { scale: [1, 1, 0.82] },
  );
  const underside = addMesh(new THREE.ConeGeometry(3.0, 3.7, 9, 1), "#374b78", [0, -1.75, 0], {
    rotation: [Math.PI, 0.17, 0],
    scale: [1, 1, 0.84],
  });
  underside.material.flatShading = true;

  // Faceted cliff crystals hang below the island rim.
  const crystals = [
    [-2.9, -0.4, -1.8, "#60729e"], [-1.7, -1.3, -2.4, "#3d5688"],
    [0.2, -1.5, -2.35, "#566b98"], [2.0, -1.0, -1.9, "#415783"],
    [3.0, -0.2, -1.1, "#64729a"], [-3.4, -0.1, -0.4, "#4b5e8c"],
    [3.2, -0.3, 0.3, "#394d7a"], [-2.2, -1.2, 1.5, "#65739c"],
    [1.3, -1.2, 2.0, "#435986"],
  ];
  crystals.forEach(([x, y, z, color], index) => {
    addMesh(
      new THREE.ConeGeometry(0.66 + (index % 3) * 0.12, 1.65 + (index % 2) * 0.48, 5),
      color,
      [x, y, z],
      { rotation: [Math.PI, 0, (index % 4) * 0.24] },
    );
  });

  // The island top is a separate walkable plateau with cliff edge highlights.
  addMesh(new THREE.CylinderGeometry(4.72, 4.62, 0.16, 12), "#b2dc8f", [0, 2.25, 0], {
    scale: [1, 1, 0.82],
  });

  // Back ridge and snow-cut peaks.
  const peaks = [
    [-1.5, 3.08, -1.65, 1.05, "#758e83"],
    [-0.35, 3.35, -2.05, 1.45, "#8da293"],
    [0.85, 3.08, -1.78, 1.1, "#688779"],
    [1.85, 2.93, -1.25, 0.8, "#779286"],
  ];
  peaks.forEach(([x, y, z, size, color]) => {
    addMesh(new THREE.ConeGeometry(size * 0.62, size * 1.8, 6), color, [x, y, z]);
    addMesh(new THREE.ConeGeometry(size * 0.28, size * 0.58, 6), "#e6efdd", [x - 0.08, y + size * 0.63, z + 0.03]);
  });

  // A small central workshop gives the island a recognizable landmark.
  addMesh(new THREE.BoxGeometry(0.92, 0.95, 0.82), "#a87959", [0.12, 2.8, 0.08]);
  addMesh(new THREE.ConeGeometry(0.78, 0.42, 4), "#e9bd6e", [0.12, 3.47, 0.08], {
    rotation: [0, Math.PI / 4, 0],
  });
  addMesh(new THREE.BoxGeometry(0.14, 0.25, 0.04), "#bde6db", [-0.16, 2.78, 0.51]);
  addMesh(new THREE.BoxGeometry(0.14, 0.25, 0.04), "#bde6db", [0.36, 2.78, 0.51]);

  // Groves on the left and right terraces.
  [[-3.25, -0.2], [-2.78, 0.55], [-3.45, 1.1], [3.05, -0.55], [3.35, 0.35], [2.8, 1.0]].forEach(([x, z], i) => {
    addTree(x, z, i % 2 ? 0.9 : 1.15);
  });

  // Short falls below the rim make the island feel suspended above clouds.
  const water = new THREE.MeshStandardMaterial({
    color: "#75d2df",
    roughness: 0.25,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
  });
  [[-3.7, 0.2], [3.45, 0.1], [0.7, 1.7]].forEach(([x, z], index) => {
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 1.15 + index * 0.16), water);
    fall.position.set(x, 1.58, z);
    fall.rotation.x = -0.08;
    scene.add(fall);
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
  addTriangle([[-2.62, 5.86], [-0.7, 4.12], [-2.62, 4.35]], "#f4e4b9", -2.7);
  addTriangle([[-2.78, 5.25], [-4.25, 4.08], [-2.78, 4.0]], "#d5e9db", -2.7);
  addTriangle([[2.57, 4.98], [4.12, 3.8], [2.57, 3.72]], "#f6d394", -2.4);
  addBeam([-2.7, 4.05, -2.68], [-0.7, 4.12, -2.68], 0.035, "#765f49");
  addBeam([2.5, 3.76, -2.38], [4.1, 3.8, -2.38], 0.032, "#765f49");
}

function addClouds() {
  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: "#f5f5eb",
    roughness: 1,
    transparent: true,
    opacity: 0.72,
  });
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

function makeTileLabel(index, kind, icon, zone) {
  // Canvas sprites are rendered inside the 3D depth buffer, so rear tiles hide naturally.
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 288;
  const context = canvas.getContext("2d");
  context.fillStyle = "#f7f0d9";
  context.strokeStyle = TILE_COLORS[kind] || "#8096a2";
  context.lineWidth = 9;
  context.beginPath();
  context.roundRect(16, 14, 224, 260, 27);
  context.fill();
  context.stroke();
  context.fillStyle = "#81908b";
  context.font = "700 22px sans-serif";
  context.textAlign = "left";
  context.fillText(String(index + 1).padStart(2, "0"), 32, 44);
  context.textAlign = "center";
  context.font = "64px sans-serif";
  context.fillText(icon, 128, 132);
  context.fillStyle = "#3e5751";
  context.font = "700 27px sans-serif";
  context.fillText(kind, 128, 186);
  context.fillStyle = "#738276";
  context.font = "22px sans-serif";
  context.fillText(zone, 128, 222);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  }));
  sprite.scale.set(1.08, 1.22, 1);
  sprite.position.y = 0.98;
  return sprite;
}

function createPlatform(index, kind, icon, zoneAt) {
  const point = ROUTE[index];
  const group = new THREE.Group();
  group.position.set(point.x, point.y, point.z);
  const accent = TILE_COLORS[kind] || "#7396b4";

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.88, 0.28, 8),
    material("#665e7d"),
  );
  base.position.y = -0.08;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.76, 0.16, 8),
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

  const label = makeTileLabel(index, kind, icon, zoneAt(index));
  group.add(label);
  scene.add(group);

  return { group, rim, label, accent };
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
  ctx.fillStyle = "#fffde9";
  ctx.strokeStyle = "#d4dfc4";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(4, 4, 172, 64, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#315e49";
  ctx.font = "700 38px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("小修", 90, 37);
  const tagTexture = new THREE.CanvasTexture(tagCanvas);
  tagTexture.colorSpace = THREE.SRGBColorSpace;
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
  const curvePoints = ROUTE.map((point) => new THREE.Vector3(point.x, point.y + 0.12, point.z));
  curvePoints.push(curvePoints[0].clone());
  const route = new THREE.CatmullRomCurve3(curvePoints, true, "catmullrom", 0.18);
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(route, 180, 0.035, 5, true),
    new THREE.MeshStandardMaterial({ color: "#f4dda1", roughness: 0.45 }),
  );
  tube.castShadow = false;
  scene.add(tube);

  return tileNodes;
}

function moveExplorer(position, animate) {
  const point = ROUTE[position];
  if (!point || !player) return;
  playerStart.copy(player.position);
  targetPlayer.set(point.x, point.y + 0.32, point.z);
  playerTween = animate ? 0 : 1;
  if (!animate) player.position.copy(targetPlayer);
}

function animate() {
  rafId = requestAnimationFrame(animate);
  controls.update();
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
  camera.fov = isMobile ? 49 : 34;
  controls.target.set(0, 0.65, 0);
  // Fit the island, route labels and sails in the narrower field of view.
  // A tall phone viewport has a much smaller horizontal field of view.
  const verticalFov = THREE.MathUtils.degToRad(camera.fov);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
  const distance = 8.6 / Math.sin(Math.min(verticalFov, horizontalFov) / 2);
  const direction = new THREE.Vector3(isMobile ? 11.5 : 10.8, isMobile ? 11.55 : 9.55, isMobile ? 17.5 : 15.5).normalize();
  camera.position.copy(controls.target).addScaledVector(direction, distance);
  controls.minDistance = distance * 0.75;
  controls.maxDistance = distance * 1.35;
  camera.far = Math.max(70, distance * 2);
  scene.fog.near = distance + 8.6;
  scene.fog.far = distance + 35;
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
    });
  } catch (error) {
    console.error("WebGL is unavailable:", error);
    container.classList.add("scene-fallback");
    container.textContent = "当前浏览器未开启 WebGL，暂时无法显示 3D 飞行岛。";
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.domElement.className = "island-webgl";
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight("#f8fbff", "#58746a", 2.15));
  const sun = new THREE.DirectionalLight("#fff2cf", 3.2);
  sun.position.set(-7, 13, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  addIsland();
  addWingsAndSails();
  addClouds();
  createRoute(kinds, icons, zoneAt);
  player = createExplorer();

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
function render(container, { kinds, icons, zoneAt, position, animate: shouldAnimate = false, homeLevel = 0, homeStyle = 'teal', furniture = [] }) {
  if (!renderer) {
    const ready = initialize(container, kinds, icons, zoneAt);
    if (ready === false) return;
  }
  tileNodes.forEach((node, index) => {
    node.rim.material.color.set(index === position ? "#f28c55" : node.accent);
  });
  moveExplorer(position, shouldAnimate);
  updateHome(homeLevel, homeStyle, furniture);
  container.dataset.ready = "1";
  container.dataset.position = String(position);
  container.dataset.nodeCount = String(kinds.length);
  container.dataset.homeLevel = String(homeLevel);
}

window.ISLAND_MAP = Object.freeze({
  render,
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
});

window.addEventListener("pagehide", () => {
  cancelAnimationFrame(rafId);
  resizeObserver?.disconnect();
  controls?.dispose();
  renderer?.dispose();
});
