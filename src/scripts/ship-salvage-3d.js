/**
 * Original Three.js Aerospace Engineering Spaceship Deconstruction.
 * Inspect all 4 sides of derelict spacecrafts in 360° 3D, detach Layer 1 locking subsystems
 * (Cooling Fins, Hydraulic Clamps, Power Conduits, Sensor Radome), slide/hinge open Layer 2
 * armor bulkheads, and extract glowing Layer 3 Core Modules for crafting & island defense.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  makeMat,
  createRenderer,
  applyDioramaEnv,
  createGlowSprite,
  createPopupSprite,
  disposeScene3D
} from "./scene3d-shared.js?v=cg-v11";

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);

const SHIP_TYPES = [
  { id: "star-scout", name: "星际侦察艇", hullColor: "#5476a3", accentColor: "#d6e6f7", glow: "#38bdf8" },
  { id: "cargo-hauler", name: "陨石货运舰", hullColor: "#746296", accentColor: "#f0dfb6", glow: "#f59e0b" },
  { id: "saucer-cruiser", name: "外星幽浮碟", hullColor: "#3e827a", accentColor: "#bdf2df", glow: "#34d399" }
];

const CHAIN_SPECS = [
  {
    id: "plasmaCore",
    side: "前舷",
    dependsOn: "alloyBeam",
    depHint: "⚡ 前舷反应堆通着高压电！先转到「左舷」拉断电源总闸！",
    azimuth: 0.45,
    polar: 1.08,
    pos: [0, 0.25, 1.52],
    rotY: 0,
    lockType: "cooling",
    lockName: "散热鳍组",
    lockColor: "#f97316",
    bulkName: "反应堆隔热罩",
    bulkColor: "#6e7f96",
    coreName: "离子炮芯",
    coreEmoji: "🔫",
    coreColor: "#ff6e4e"
  },
  {
    id: "titaniumPlate",
    side: "右舷",
    dependsOn: null,
    pressures: 3,
    azimuth: Math.PI * 0.5,
    polar: 1.05,
    pos: [1.56, 0.18, 0],
    rotY: Math.PI * 0.5,
    lockType: "clamps",
    lockName: "液压泄压阀",
    lockColor: "#eab308",
    bulkName: "外层整流罩",
    bulkColor: "#5e758f",
    coreName: "钛合金板",
    coreEmoji: "🛡️",
    coreColor: "#67d5ff"
  },
  {
    id: "warpCoil",
    side: "舰尾",
    dependsOn: "titaniumPlate",
    depHint: "💨 舰尾被高压油管锁死！先转到「右舷」拧松泄压阀！",
    azimuth: Math.PI,
    polar: 1.06,
    pos: [0, 0.22, -1.56],
    rotY: Math.PI,
    lockType: "conduits",
    lockName: "高压供能导管",
    lockColor: "#22d3ee",
    bulkName: "推进器护壳",
    bulkColor: "#546b87",
    coreName: "曲速能量环",
    coreEmoji: "⚡",
    coreColor: "#ffe066"
  },
  {
    id: "alloyBeam",
    side: "左舷",
    dependsOn: null,
    azimuth: -Math.PI * 0.5,
    polar: 1.02,
    pos: [-1.56, 0.2, 0],
    rotY: -Math.PI * 0.5,
    lockType: "radome",
    lockName: "电源总闸",
    lockColor: "#a855f7",
    bulkName: "船体脊背舱盖",
    bulkColor: "#63738c",
    coreName: "星际合金梁",
    coreEmoji: "🪵",
    coreColor: "#7ae896"
  }
];

function createLockSubsystemMesh(spec) {
  const g = new THREE.Group();
  let animMesh = null;
  if (spec.lockType === "cooling") {
    for (let i = -1; i <= 1; i++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.46, 0.34),
        makeMat(spec.lockColor, { roughness: 0.35, metalness: 0.45, emissive: "#9a3412", emissiveIntensity: 0.35 })
      );
      fin.position.set(i * 0.24, 0, 0.14);
      g.add(fin);
    }
    const manifold = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.14, 0.22),
      makeMat("#cbd5e1", { roughness: 0.35, metalness: 0.6 })
    );
    manifold.position.set(0, -0.22, 0.12);
    g.add(manifold);
  } else if (spec.lockType === "clamps") {
    [-0.36, 0.36].forEach((x) => {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.54, 0.24),
        makeMat(spec.lockColor, { roughness: 0.35, metalness: 0.48 })
      );
      arm.position.set(x, 0, 0.12);
      g.add(arm);
      const piston = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.44, 8),
        makeMat("#e2e8f0", { roughness: 0.25, metalness: 0.7 })
      );
      piston.position.set(x * 0.72, 0, 0.24);
      g.add(piston);
    });
    const crossbar = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.12, 0.16),
      makeMat("#475569", { roughness: 0.4, metalness: 0.6 })
    );
    crossbar.position.set(0, 0, 0.24);
    g.add(crossbar);
  } else if (spec.lockType === "conduits") {
    [-0.18, 0.18].forEach((x) => {
      const cable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.68, 10),
        makeMat(spec.lockColor, { roughness: 0.2, metalness: 0.2, emissive: spec.lockColor, emissiveIntensity: 0.6 })
      );
      cable.position.set(x, 0, 0.18);
      g.add(cable);
    });
    const coupler = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.22, 0.26),
      makeMat("#334155", { roughness: 0.4, metalness: 0.55 })
    );
    coupler.position.set(0, 0, 0.2);
    g.add(coupler);
  } else {
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 0.24, 10),
      makeMat("#475569", { roughness: 0.4, metalness: 0.5 })
    );
    pedestal.rotation.x = Math.PI * 0.5;
    pedestal.position.z = 0.12;
    const dish = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 0.22, 14, 1, true),
      makeMat("#e9d5ff", { roughness: 0.3, metalness: 0.45, side: THREE.DoubleSide })
    );
    dish.rotation.x = -Math.PI * 0.5;
    dish.position.z = 0.32;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      makeMat(spec.lockColor, { emissive: spec.lockColor, emissiveIntensity: 0.85 })
    );
    beacon.position.z = 0.38;
    animMesh = dish;
    g.add(pedestal, dish, beacon);
  }

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.82, 0.58),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.z = 0.16;
  g.add(hitMesh);
  return { group: g, hitMesh, animMesh };
}

function createBulkheadMesh(spec) {
  const g = new THREE.Group();
  const plateMat = makeMat(spec.bulkColor, { roughness: 0.42, metalness: 0.52 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.72, 0.16), plateMat);
  plate.castShadow = true;
  plate.receiveShadow = true;
  g.add(plate);

  const stripeMat = makeMat("#f59e0b", { roughness: 0.5, metalness: 0.2 });
  [-0.38, 0.38].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.2), stripeMat);
    rail.position.x = x;
    g.add(rail);
  });

  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.1, 0.22),
    makeMat("#cbd5e1", { roughness: 0.3, metalness: 0.65 })
  );
  g.add(handle);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.04, 0.8, 0.35),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  g.add(hitMesh);
  return { group: g, hitMesh, plateMat };
}

function createCoreModuleMesh(spec) {
  const g = new THREE.Group();
  const mat = makeMat(spec.coreColor, {
    emissive: spec.coreColor,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.55
  });
  let mainMesh;
  if (spec.id === "plasmaCore") {
    mainMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), mat);
  } else if (spec.id === "titaniumPlate") {
    mainMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.16), mat);
  } else if (spec.id === "warpCoil") {
    mainMesh = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 10, 18), mat);
  } else {
    mainMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.52, 8), mat);
    mainMesh.rotation.z = Math.PI * 0.35;
  }
  const halo = createGlowSprite(spec.coreColor, 1.05, 0.72);
  halo.position.z = 0.08;
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  g.add(mainMesh, halo, hitMesh);
  return { group: g, mainMesh, halo, hitMesh };
}

function buildDerelictShipHull(shipType) {
  const ship = new THREE.Group();
  const hullMat = makeMat(shipType.hullColor, { roughness: 0.42, metalness: 0.45 });
  const trimMat = makeMat(shipType.accentColor, { roughness: 0.32, metalness: 0.52 });
  const darkMat = makeMat("#22324a", { roughness: 0.55, metalness: 0.55 });

  if (shipType.id === "star-scout") {
    const coreHull = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.38, 2.55, 8), hullMat);
    coreHull.rotation.x = Math.PI * 0.5;
    coreHull.scale.set(1.15, 1, 0.58);
    coreHull.castShadow = true;
    ship.add(coreHull);

    const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.1, 6), trimMat);
    noseCone.rotation.x = Math.PI * 0.5;
    noseCone.scale.set(1.1, 1, 0.52);
    noseCone.position.set(0, 0, 1.72);
    ship.add(noseCone);

    [-1, 1].forEach((s) => {
      const deltaWing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 1.65), trimMat);
      deltaWing.position.set(s * 1.48, -0.18, -0.2);
      deltaWing.rotation.y = s * -0.32;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.72), darkMat);
      fin.position.set(s * 1.1, 0.46, -0.95);
      fin.rotation.z = s * -0.22;
      ship.add(deltaWing, fin);
    });

    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      makeMat("#7dd3fc", { roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.82 })
    );
    canopy.scale.set(0.95, 0.85, 1.35);
    canopy.position.set(0, 0.58, 0.28);
    ship.add(canopy);
  } else if (shipType.id === "cargo-hauler") {
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.44, 2.7, 10), hullMat);
    hull.rotation.x = Math.PI * 0.5;
    hull.scale.set(1.05, 1, 0.78);
    hull.castShadow = true;
    ship.add(hull);
    [-1.42, 1.42].forEach((x) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.9, 8), trimMat);
      pod.rotation.x = Math.PI * 0.5;
      pod.position.set(x, -0.1, 0);
      ship.add(pod);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.65, 0.92), trimMat);
    bridge.position.set(0, 0.92, 0.42);
    ship.add(bridge);
  } else {
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.88, 0.76, 18), hullMat);
    saucer.castShadow = true;
    ship.add(saucer);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.08, 8, 28),
      makeMat(shipType.glow, { emissive: shipType.glow, emissiveIntensity: 0.7 })
    );
    ring.rotation.x = Math.PI * 0.5;
    ship.add(ring);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.92, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      makeMat("#80f2d0", { roughness: 0.18, metalness: 0.2, transparent: true, opacity: 0.78 })
    );
    dome.position.y = 0.36;
    ship.add(dome);
  }
  return ship;
}

function mount({ container, shipIndex = 0, starsCount = 0, onResult, onSkip }) {
  window.ISLAND_MAP?.setPaused?.(true);

  const shipType = SHIP_TYPES[((shipIndex % SHIP_TYPES.length) + SHIP_TYPES.length) % SHIP_TYPES.length];

  container.innerHTML =
    '<div class="scene3d-shell">' +
      '<div class="salvage-top-hud">' +
        '<div class="hud3d-pill" style="width:min(760px,100%);justify-content:space-between">' +
          '<span>🚀 <b id="sal-ship-title"></b></span>' +
          '<span id="sal-progress" style="color:#ffd970;font-weight:700"></span>' +
        '</div>' +
        '<div id="sal-chain-strip" class="salvage-chain-strip"></div>' +
      '</div>' +
      '<div class="hud3d-bottom">' +
        '<div id="sal-hint" class="hud3d-hint-chip"></div>' +
        '<div class="hud3d-bar" style="justify-content:space-between">' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            '<button id="sal-rot-left" class="hud3d-ghost-btn" type="button"></button>' +
            '<button id="sal-rot-right" class="hud3d-ghost-btn" type="button"></button>' +
            '<button id="sal-rot-reset" class="hud3d-ghost-btn" type="button"></button>' +
            '<button id="sal-skip" class="hud3d-ghost-btn" type="button"></button>' +
          '</div>' +
          '<button id="sal-finish" class="primary-button" type="button"></button>' +
        '</div>' +
      '</div>' +
    '</div>';

  const shell = container.querySelector(".scene3d-shell");
  const titleEl = shell.querySelector("#sal-ship-title");
  const progressEl = shell.querySelector("#sal-progress");
  const stripEl = shell.querySelector("#sal-chain-strip");
  const hintEl = shell.querySelector("#sal-hint");
  const rotLeftBtn = shell.querySelector("#sal-rot-left");
  const rotRightBtn = shell.querySelector("#sal-rot-right");
  const rotResetBtn = shell.querySelector("#sal-rot-reset");
  const skipBtn = shell.querySelector("#sal-skip");
  const finishBtn = shell.querySelector("#sal-finish");

  let renderer, scene, camera, controls, rafId = 0, ro = null;
  let closed = false, stepsCount = 0;
  let hintState = {
    key: "拖动旋转飞船！先找「左舷电源闸」断电、「右舷泄压阀」连点3下泄压，再拆解前舷与舰尾！",
    params: null
  };
  let targetCamSpherical = null;
  let secretFound = false;
  const collectedIds = [];
  const chains = [];
  const clickableTargets = [];
  const popups = [];
  const flyoffs = [];
  const conduits = [];
  let unsubLang = null;

  try {
    renderer = createRenderer(shell, "scene3d-canvas");
    renderer.domElement.style.touchAction = "none";
  } catch {
    renderer = null;
  }

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#0d192b");
  scene.fog = new THREE.FogExp2("#0d192b", 0.032);
  if (renderer) applyDioramaEnv(renderer, scene, { intensity: 0.78, bg: "#10203a" });

  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  camera.position.set(3.2, 2.5, 4.9);

  controls = renderer ? new OrbitControls(camera, renderer.domElement) : null;
  if (controls) {
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.minDistance = 3.2;
    controls.maxDistance = 9.0;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.target.set(0, 0.15, 0);
  }

  scene.add(new THREE.HemisphereLight("#d8eaff", "#22344d", 1.25));
  const keyLight = new THREE.DirectionalLight("#fff1d6", 2.4);
  keyLight.position.set(5, 8, 6);
  keyLight.castShadow = true;
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight("#5bbdff", 1.15);
  rimLight.position.set(-6, 3, -5);
  scene.add(rimLight);

  // Deep space floating dust & turntable ring
  const turntable = new THREE.Mesh(
    new THREE.RingGeometry(2.15, 2.35, 48),
    makeMat("#38bdf8", { emissive: "#0284c7", emissiveIntensity: 0.55, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  turntable.rotation.x = -Math.PI / 2;
  turntable.position.y = -1.1;
  scene.add(turntable);

  const starPts = new Float32Array(240 * 3);
  for (let i = 0; i < starPts.length; i += 3) {
    starPts[i] = (Math.random() - 0.5) * 28;
    starPts[i + 1] = (Math.random() - 0.5) * 18;
    starPts[i + 2] = (Math.random() - 0.5) * 28;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPts, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#cbd5e1", size: 0.09, transparent: true, opacity: 0.65 })));

  const shipGroup = buildDerelictShipHull(shipType);
  scene.add(shipGroup);

  // Pulsing guide ring highlights the next actionable subsystem
  const guideRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.56, 28),
    new THREE.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  scene.add(guideRing);

  // Build 4 engineering chains around all 4 sides of the ship
  CHAIN_SPECS.forEach((spec, idx) => {
    const mountRoot = new THREE.Group();
    mountRoot.position.set(...spec.pos);
    mountRoot.rotation.y = spec.rotY;
    shipGroup.add(mountRoot);

    const bay = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.64, 0.22),
      makeMat("#1e293b", { roughness: 0.7, metalness: 0.4 })
    );
    bay.position.z = -0.06;
    mountRoot.add(bay);

    const core = createCoreModuleMesh(spec);
    core.group.position.set(0, 0, 0.05);
    mountRoot.add(core.group);

    const bulkhead = createBulkheadMesh(spec);
    bulkhead.group.position.set(0, 0, 0.24);
    mountRoot.add(bulkhead.group);

    const lock = createLockSubsystemMesh(spec);
    lock.group.position.set(0, 0, 0.36);
    mountRoot.add(lock.group);

    const chain = {
      idx,
      spec,
      mountRoot,
      lockDetached: false,
      pressureLeft: spec.pressures || 1,
      bulkOpened: false,
      coreCollected: false,
      lock,
      bulkhead,
      core,
      shakeTimer: 0
    };
    chains.push(chain);

    lock.hitMesh.userData = { kind: "lock", chain };
    bulkhead.hitMesh.userData = { kind: "bulkhead", chain };
    core.hitMesh.userData = { kind: "core", chain };
    clickableTargets.push(lock.hitMesh, bulkhead.hitMesh, core.hitMesh);
  });

  // Cross-side glowing conduit pipes linking左舷->前舷 and 右舷->舰尾
  const makeConduitPipe = (pts, colorHex, fromId) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const mat = makeMat(colorHex, { emissive: colorHex, emissiveIntensity: 0.85, roughness: 0.25 });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.048, 8, false), mat);
    shipGroup.add(mesh);
    conduits.push({ mat, fromId });
  };
  makeConduitPipe([[-1.72, 0.42, 0.1], [-1.52, 0.78, 0.88], [-0.85, 0.72, 1.56], [0, 0.48, 1.72]], "#f43f5e", "alloyBeam");
  makeConduitPipe([[1.72, 0.4, -0.1], [1.52, 0.76, -0.92], [0.85, 0.7, -1.56], [0, 0.48, -1.72]], "#f59e0b", "titaniumPlate");

  // Dorsal Secret Hatch on top deck (pops open after >= 2 cores extracted)
  const secretGroup = new THREE.Group();
  secretGroup.position.set(0, 0.86, -0.45);
  const secretLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.14, 12),
    makeMat("#facc15", { emissive: "#eab308", emissiveIntensity: 0.7, metalness: 0.5 })
  );
  const secretHit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.7), new THREE.MeshBasicMaterial({ visible: false }));
  secretGroup.add(secretLid, secretHit);
  secretGroup.visible = false;
  secretHit.userData = { kind: "secret" };
  shipGroup.add(secretGroup);
  clickableTargets.push(secretHit);

  function spawnPopup(worldPos, text, color) {
    const pop = createPopupSprite(text, color);
    pop.sprite.position.copy(worldPos).add(new THREE.Vector3(0, 0.45, 0));
    scene.add(pop.sprite);
    popups.push({ pop, life: 1.05 });
  }

  function isChainReady(chain) {
    if (!chain.spec.dependsOn) return true;
    const dep = chains.find(x => x.spec.id === chain.spec.dependsOn);
    return !!dep?.lockDetached;
  }

  function updateGuideRing() {
    const nextChain = chains.find((c) => !c.coreCollected && isChainReady(c)) || chains.find((c) => !c.coreCollected);
    if (!nextChain) {
      guideRing.visible = false;
      return;
    }
    guideRing.visible = true;
    const targetObj = !nextChain.lockDetached
      ? nextChain.lock.group
      : !nextChain.bulkOpened
        ? nextChain.bulkhead.group
        : nextChain.core.group;
    targetObj.getWorldPosition(guideRing.position);
    const outDir = nextChain.spec.pos;
    guideRing.position.add(new THREE.Vector3(Math.sign(outDir[0]) * 0.25, 0, Math.sign(outDir[2]) * 0.25));
    guideRing.rotation.set(0, nextChain.spec.rotY, 0);
  }

  function refreshHud() {
    if (closed) return;
    titleEl.textContent = t(shipType.name);
    progressEl.textContent = t("核心配件 {n}/4", { n: collectedIds.length });
    hintEl.textContent = t(hintState.key, hintState.params || {});

    rotLeftBtn.textContent = "⟲ " + t("左转 90°");
    rotRightBtn.textContent = "⟳ " + t("右转 90°");
    rotResetBtn.textContent = "◎ " + t("重置视角");

    skipBtn.style.display = starsCount >= 3 && collectedIds.length < 4 ? "inline-flex" : "none";
    skipBtn.textContent = t("用 3 颗星跳过本关");

    if (collectedIds.length >= 4) {
      finishBtn.textContent = t("全部拆解完成 · 带走配件 (4/4)");
    } else if (collectedIds.length > 0) {
      finishBtn.textContent = t("带走已拆配件返回 ({n}/4)", { n: collectedIds.length });
    } else {
      finishBtn.textContent = t("撤离飞船");
    }

    stripEl.innerHTML = chains.map((c) => {
      const done = c.coreCollected;
      const stage = c.coreCollected ? 3 : c.bulkOpened ? 2 : c.lockDetached ? 1 : 0;
      const cls = done ? "chain-chip is-done" : stage > 0 ? "chain-chip is-open" : "chain-chip";
      const lockBadge = c.lockDetached ? "✓" : "🔒";
      const bulkBadge = c.bulkOpened ? "✓" : c.lockDetached ? "🔓" : "🛡";
      const coreBadge = c.coreCollected ? "✓" : c.bulkOpened ? c.spec.coreEmoji : "·";
      return (
        `<button type="button" class="${cls}" data-chain="${c.idx}">` +
          `<b>${t(c.spec.side)}</b>` +
          `<span>${lockBadge}→${bulkBadge}→${coreBadge}</span>` +
          `<small>${t(c.spec.coreName)}</small>` +
        `</button>`
      );
    }).join("");

    stripEl.querySelectorAll("[data-chain]").forEach((btn) => {
      btn.onclick = () => {
        if (closed) return;
        sfx("click");
        focusChain(Number(btn.dataset.chain));
      };
    });
    updateGuideRing();
  }

  function rotateBy(deltaRad) {
    const offset = camera.position.clone().sub(controls ? controls.target : new THREE.Vector3(0, 0.15, 0));
    const sph = new THREE.Spherical().setFromVector3(offset);
    targetCamSpherical = {
      radius: sph.radius,
      phi: THREE.MathUtils.clamp(sph.phi, 0.45, 1.38),
      theta: sph.theta + deltaRad
    };
  }

  function focusChain(idx) {
    const chain = chains[idx];
    if (!chain) return;
    targetCamSpherical = {
      radius: 5.1,
      phi: chain.spec.polar,
      theta: chain.spec.azimuth
    };
  }

  function handlePartClick(hitUserData) {
    const { kind, chain } = hitUserData;
    const worldPos = new THREE.Vector3();

    if (kind === "secret") {
      if (secretFound || collectedIds.length < 2) return;
      secretFound = true;
      secretGroup.visible = false;
      sfx("victory");
      secretGroup.getWorldPosition(worldPos);
      spawnPopup(worldPos, t("🎁 发现暗格秘宝！+2 星 +1 策略卡"), "#fde047");
      hintState = { key: "🎁 顶舱秘密暗格已回收！额外获 +2 星与 +1 策略卡！", params: null };
      refreshHud();
      return;
    }

    if (kind === "lock") {
      if (chain.lockDetached) return;
      if (!isChainReady(chain)) {
        sfx("error");
        chain.shakeTimer = 0.4;
        chain.lock.group.getWorldPosition(worldPos);
        spawnPopup(worldPos, t("⚡ 请先解除他侧联动！"), "#f43f5e");
        hintState = { key: chain.spec.depHint, params: null };
        const depChain = chains.find(x => x.spec.id === chain.spec.dependsOn);
        if (depChain) setTimeout(() => { if (!closed) focusChain(depChain.idx); }, 420);
        refreshHud();
        return;
      }
      if (chain.pressureLeft > 1) {
        chain.pressureLeft--;
        stepsCount++;
        sfx("hydraulic");
        chain.lock.group.rotation.z += Math.PI * 0.65;
        chain.lock.group.getWorldPosition(worldPos);
        spawnPopup(worldPos, t("💨 泄压中 ({done}/3)", { done: (chain.spec.pressures || 3) - chain.pressureLeft }), "#fde68a");
        hintState = {
          key: "💨 正在释放右舷高压蒸汽（还需点 {left} 下）…",
          params: { left: chain.pressureLeft }
        };
        refreshHud();
        return;
      }
      chain.lockDetached = true;
      stepsCount++;
      sfx("unlatch");
      conduits.forEach(cd => {
        if (cd.fromId === chain.spec.id) {
          cd.mat.color.set("#34d399");
          cd.mat.emissive.set("#10b981");
          cd.mat.emissiveIntensity = 0.9;
        }
      });
      chain.lock.group.getWorldPosition(worldPos);
      spawnPopup(worldPos, t("✓ 已拆除{part}", { part: t(chain.spec.lockName) }), "#7dd3fc");
      const outDir = new THREE.Vector3(0, 0.5, 1.8).applyAxisAngle(new THREE.Vector3(0, 1, 0), chain.spec.rotY);
      flyoffs.push({ mesh: chain.lock.group, vel: outDir, rotVel: 0.12, life: 0.55 });
      hintState = {
        key: "「{lock}」已解除锁定！联动管路转绿，现在可滑开「{bulk}」。",
        params: { lock: t(chain.spec.lockName), bulk: t(chain.spec.bulkName) }
      };
      refreshHud();
      return;
    }

    if (kind === "bulkhead") {
      if (chain.bulkOpened) return;
      if (!chain.lockDetached) {
        sfx("error");
        chain.shakeTimer = 0.35;
        chain.lock.group.getWorldPosition(worldPos);
        spawnPopup(worldPos, t("🔒 先拆 {part}", { part: t(chain.spec.lockName) }), "#fca5a5");
        hintState = {
          key: "工程受阻：需先拆除「{lock}」，才能打开「{bulk}」！",
          params: { lock: t(chain.spec.lockName), bulk: t(chain.spec.bulkName) }
        };
        refreshHud();
        return;
      }
      chain.bulkOpened = true;
      stepsCount++;
      sfx("hydraulic");
      chain.bulkhead.group.getWorldPosition(worldPos);
      spawnPopup(worldPos, t("⚙ 已开启{part}", { part: t(chain.spec.bulkName) }), "#fde047");
      const slideDir = new THREE.Vector3(1.5, 0.9, 0.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), chain.spec.rotY);
      flyoffs.push({ mesh: chain.bulkhead.group, vel: slideDir, rotVel: 0.06, life: 0.58 });
      hintState = {
        key: "「{bulk}」已开启！点击提取「{core}」。",
        params: { bulk: t(chain.spec.bulkName), core: t(chain.spec.coreName) }
      };
      refreshHud();
      return;
    }

    if (kind === "core") {
      if (chain.coreCollected) return;
      if (!chain.bulkOpened) {
        sfx("error");
        chain.shakeTimer = 0.3;
        hintState = {
          key: "舱门尚未开启：请先打开「{bulk}」！",
          params: { bulk: t(chain.spec.bulkName) }
        };
        refreshHud();
        return;
      }
      chain.coreCollected = true;
      stepsCount++;
      collectedIds.push(chain.spec.id);
      sfx(collectedIds.length >= 4 ? "victory" : "dismantle");
      chain.core.group.getWorldPosition(worldPos);
      spawnPopup(worldPos, `+1 ${chain.spec.coreEmoji} ${t(chain.spec.coreName)}`, "#86efac");
      chain.core.group.visible = false;
      if (collectedIds.length >= 2 && !secretFound && !secretGroup.visible) {
        secretGroup.visible = true;
        secretGroup.getWorldPosition(worldPos);
        spawnPopup(worldPos, t("🎁 顶舱暗格弹开！"), "#fde047");
      }
      hintState = collectedIds.length >= 4
        ? { key: "4 个核心配件全部拆解完成！点击右下角按钮带回工坊！", params: null }
        : secretGroup.visible && !secretFound
        ? { key: "🎁 顶舱秘密暗格已弹开！转动到船顶点击拾取，或继续拆解其余部位。", params: null }
        : {
            key: "已回收「{core}」({n}/4)！旋转飞船继续拆解其余部位。",
            params: { core: t(chain.spec.coreName), n: collectedIds.length }
          };
      refreshHud();
      if (collectedIds.length >= 4 && (!secretGroup.visible || secretFound)) {
        window.SDK_MANAGER?.happytime?.();
        setTimeout(() => {
          if (!closed) finishSalvage();
        }, 850);
      }
    }
  }

  function finishSalvage() {
    if (closed) return;
    const bonusStars = (collectedIds.length >= 4 ? 1 : 0) + (secretFound ? 2 : 0);
    cleanup();
    onResult?.({
      shipId: shipType.id,
      shipName: shipType.name,
      parts: [...collectedIds],
      bonusStars,
      secretBonus: secretFound,
      stepsCount
    });
  }

  rotLeftBtn.onclick = () => { sfx("click"); rotateBy(-Math.PI * 0.5); };
  rotRightBtn.onclick = () => { sfx("click"); rotateBy(Math.PI * 0.5); };
  rotResetBtn.onclick = () => {
    sfx("click");
    targetCamSpherical = { radius: 5.7, phi: 1.05, theta: 0.45 };
  };
  skipBtn.onclick = () => {
    if (closed) return;
    sfx("click");
    cleanup();
    onSkip?.();
  };
  finishBtn.onclick = () => {
    sfx("click");
    finishSalvage();
  };

  // Pointer click picking vs OrbitControls drag detection
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downPos = null;
  const onPointerDown = (e) => {
    downPos = { x: e.clientX, y: e.clientY };
    targetCamSpherical = null; // user manual orbit takes over immediately
  };
  const onPointerUp = (e) => {
    if (!downPos || closed || !renderer) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 8) return;
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(clickableTargets, false);
    for (const h of hits) {
      const ud = h.object.userData;
      if (ud.kind === "secret" && secretGroup.visible && !secretFound) { handlePartClick(ud); return; }
      if (ud.kind === "lock" && !ud.chain.lockDetached) { handlePartClick(ud); return; }
      if (ud.kind === "bulkhead" && !ud.chain.bulkOpened) { handlePartClick(ud); return; }
      if (ud.kind === "core" && ud.chain.bulkOpened && !ud.chain.coreCollected) { handlePartClick(ud); return; }
    }
  };
  renderer?.domElement.addEventListener("pointerdown", onPointerDown);
  renderer?.domElement.addEventListener("pointerup", onPointerUp);

  function resize() {
    if (!renderer || closed) return;
    const w = Math.max(1, shell.clientWidth);
    const h = Math.max(1, shell.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  ro = new ResizeObserver(resize);
  ro.observe(shell);
  resize();

  let prevTime = performance.now();
  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    const sec = now * 0.001;

    if (targetCamSpherical && controls) {
      const cur = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      let dTheta = targetCamSpherical.theta - cur.theta;
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;
      cur.theta += dTheta * Math.min(1, dt * 8);
      cur.phi += (targetCamSpherical.phi - cur.phi) * Math.min(1, dt * 8);
      cur.radius += (targetCamSpherical.radius - cur.radius) * Math.min(1, dt * 8);
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(cur));
      if (Math.abs(dTheta) < 0.01 && Math.abs(targetCamSpherical.phi - cur.phi) < 0.01) {
        targetCamSpherical = null;
      }
    }
    controls?.update();

    chains.forEach((c, i) => {
      if (c.lock.animMesh && !c.lockDetached) {
        c.lock.animMesh.rotation.z += dt * 1.4;
      }
      if (!c.coreCollected) {
        c.core.mainMesh.rotation.y += dt * 1.5;
        c.core.mainMesh.rotation.x = Math.sin(sec * 2 + i) * 0.15;
      }
      if (c.shakeTimer > 0) {
        c.shakeTimer = Math.max(0, c.shakeTimer - dt);
        c.bulkhead.group.position.x = Math.sin(sec * 55) * 0.05;
      } else if (!c.bulkOpened) {
        c.bulkhead.group.position.x = 0;
      }
    });

    if (guideRing.visible) {
      const s = 1 + Math.sin(sec * 5) * 0.12;
      guideRing.scale.set(s, s, 1);
    }

    for (let i = flyoffs.length - 1; i >= 0; i--) {
      const f = flyoffs[i];
      f.life -= dt;
      f.mesh.position.addScaledVector(f.vel, dt * 3.5);
      f.mesh.rotation.z += f.rotVel;
      f.mesh.scale.multiplyScalar(0.95);
      if (f.life <= 0) {
        f.mesh.visible = false;
        flyoffs.splice(i, 1);
      }
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.life -= dt;
      p.pop.sprite.position.y += dt * 0.55;
      p.pop.sprite.material.opacity = Math.max(0, p.life);
      if (p.life <= 0) {
        scene.remove(p.pop.sprite);
        p.pop.dispose();
        popups.splice(i, 1);
      }
    }

    renderer?.render(scene, camera);
  }
  rafId = requestAnimationFrame(animate);

  unsubLang = window.I18N?.onLangChange?.(refreshHud);
  refreshHud();

  function cleanup() {
    if (closed) return;
    closed = true;
    unsubLang?.();
    if (renderer) {
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
    }
    popups.forEach((p) => { scene.remove(p.pop.sprite); p.pop.dispose(); });
    popups.length = 0;
    delete container._salvageApi;
    disposeScene3D({ renderer, scene, controls, rafId, resizeObserver: ro });
  }

  container._salvageApi = {
    rotateStep: (dir = 1) => rotateBy(dir * Math.PI * 0.5),
    focusChain,
    getState: () => ({
      collected: [...collectedIds],
      chains: chains.map((c) => ({
        id: c.spec.id,
        lockDetached: c.lockDetached,
        bulkOpened: c.bulkOpened,
        coreCollected: c.coreCollected
      }))
    }),
    getTargets: () => {
      if (!renderer) return [];
      const rect = renderer.domElement.getBoundingClientRect();
      const out = [];
      const proj = (mesh, kind, chain, actionable, done) => {
        const v = new THREE.Vector3();
        mesh.getWorldPosition(v);
        v.project(camera);
        out.push({
          kind,
          chainId: chain.spec.id,
          actionable,
          done,
          visible: v.z < 1,
          x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
          y: rect.top + (-v.y * 0.5 + 0.5) * rect.height
        });
      };
      chains.forEach((c) => {
        proj(c.lock.group, "lock", c, !c.lockDetached, c.lockDetached);
        proj(c.bulkhead.group, "bulkhead", c, c.lockDetached && !c.bulkOpened, c.bulkOpened);
        proj(c.core.group, "core", c, c.bulkOpened && !c.coreCollected, c.coreCollected);
      });
      return out;
    },
    clickChainStep: (chainIdx, kind) => {
      const c = chains[chainIdx];
      if (c) handlePartClick({ kind, chain: c });
    }
  };

  return {
    refreshLang: refreshHud,
    dispose: cleanup
  };
}

window.SHIP_SALVAGE_3D = { mount };
