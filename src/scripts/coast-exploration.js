/**
 * Fullscreen Low-Poly Three.js Coastal Tide Hunt scene.
 * Sloped sand, rising animated 3D waves, Tinker 3D runner/digger, 11 3D buried anchors, and 5-trash eco mission.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  makeMat,
  createRenderer,
  applyDioramaEnv,
  createTinker3D,
  createPopupSprite,
  disposeScene3D
} from "./scene3d-shared.js?v=cg-v19";

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);

const DURATION_MS = 28000;

function beachHeightAt(z) {
  // Smooth beach slope rising from -0.35 in deep surf (z=-6.5) to +0.35 near back ridge (z=5)
  return THREE.MathUtils.clamp(((z + 6.0) / 11.0) * 0.7 - 0.35, -0.38, 0.38);
}

function mount({ container, partsPool = [], onResult, startPaused = false }) {
  window.ISLAND_MAP?.setPaused?.(true);

  container.innerHTML =
    '<div class="scene3d-shell coast-3d-wrap coast-canvas-wrap" data-eco="0" data-dug="0">' +
      '<div class="hud3d-top">' +
        '<div class="hud3d-pill"><b id="coast-timer">🌊</b><div class="tide-meter"><i id="coast-tide-fill" style="width:0%"></i></div></div>' +
        '<div class="hud3d-pill"><span id="coast-loot-chip">⚡ 0 · ✦ 0</span></div>' +
      "</div>" +
      '<div class="hud3d-bottom" id="coast-bottom-hud" hidden>' +
        '<div class="hud3d-hint-chip" id="coast-banner-title">' + t("点击沙滩任意位置跑过去挖掘半埋宝物！") + "</div>" +
        '<div class="hud3d-bar">' +
          '<small id="coast-status" style="flex:1 1 220px;color:#d8ebfa;font-size:11px;line-height:1.45"></small>' +
          '<button id="coast-evac" class="primary-button">' + t("携带战利品撤离") + "</button>" +
        "</div>" +
      "</div>" +
      '<div id="coast-overlay-slot"></div>' +
    "</div>";

  const wrap = container.querySelector(".coast-3d-wrap");
  const bottomHud = container.querySelector("#coast-bottom-hud");
  const overlaySlot = container.querySelector("#coast-overlay-slot");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#214366");
  scene.fog = new THREE.Fog("#2c5478", 16, 38);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.2, 80);
  camera.position.set(0, 9.8, 11.2);
  camera.lookAt(0, 0.1, 0.2);

  let renderer = null;
  let controls = null;
  try {
    renderer = createRenderer(wrap, "scene3d-canvas coast-canvas coast-3d-canvas");
    renderer.domElement.style.touchAction = "none";
    wrap.prepend(renderer.domElement);
    applyDioramaEnv(renderer, scene, { intensity: 0.72, bg: "#1c3857" });
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.1, 0.2);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.minDistance = 6.5;
    controls.maxDistance = 18;
    controls.minPolarAngle = 0.4;
    controls.maxPolarAngle = 1.25;
    controls.update();
  } catch (err) {
    console.error("Coast WebGL unavailable:", err);
  }

  scene.add(new THREE.HemisphereLight("#f7fbff", "#877656", 2.1));
  const sun = new THREE.DirectionalLight("#fff1ca", 3.0);
  sun.position.set(-7, 13, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 36;
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 9;
  sun.shadow.camera.bottom = -9;
  scene.add(sun);

  // Wide sloped 3D golden sand slab so edges never expose void on ultrawide/portrait
  const sandGeo = new THREE.PlaneGeometry(44, 18, 36, 24);
  sandGeo.rotateX(-Math.PI / 2);
  const posAttr = sandGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const ripple = Math.sin(vx * 0.6) * 0.035;
    posAttr.setY(i, beachHeightAt(vz) + ripple);
  }
  sandGeo.computeVertexNormals();
  const sandMesh = new THREE.Mesh(sandGeo, makeMat("#edd497", { roughness: 0.92 }));
  sandMesh.receiveShadow = true;
  scene.add(sandMesh);

  // Invisible ray plane aligned with beach slope for crisp tap-to-walk
  const rayGeo = new THREE.PlaneGeometry(36, 16, 1, 1);
  rayGeo.rotateX(-Math.PI / 2);
  const rayPlane = new THREE.Mesh(rayGeo, new THREE.MeshBasicMaterial({ visible: false }));
  scene.add(rayPlane);

  // Coastal backdrop boulders, colorful beach umbrella & curved palm trees
  const rockMat = makeMat("#8b939c");
  [[-6.4, 3.6, 0.72], [6.2, 3.3, 0.8], [-5.9, -0.9, 0.45], [5.9, -1.3, 0.5]].forEach(([rx, rz, rr], i) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), rockMat);
    rock.position.set(rx, beachHeightAt(rz) + rr * 0.35, rz);
    rock.rotation.set(i, i * 0.8, 0);
    rock.castShadow = true;
    scene.add(rock);
  });

  // Striped red-and-cream beach umbrella on back ridge
  const umbGroup = new THREE.Group();
  umbGroup.position.set(-4.8, beachHeightAt(3.7), 3.7);
  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.45, 6), makeMat("#e8dec8"));
  umbPole.position.y = 0.72;
  const umbTop = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.42, 8), makeMat("#e85c4a"));
  umbTop.position.y = 1.45;
  const towel = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 0.75), makeMat("#5dbbe0"));
  towel.position.set(0.35, 0.03, 0.3);
  towel.rotation.y = 0.25;
  umbGroup.add(umbPole, umbTop, towel);
  scene.add(umbGroup);

  const makePalm = (px, pz, rot) => {
    const g = new THREE.Group();
    g.position.set(px, beachHeightAt(pz), pz);
    const lean = -Math.sin(rot) * 1.1;
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * 0.35, 0.9, 0.08),
      new THREE.Vector3(lean * 0.8, 1.75, 0.04),
      new THREE.Vector3(lean, 2.4, 0)
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.13, 7, false), makeMat("#8a5f3b"));
    trunk.castShadow = true;
    g.add(trunk);

    const crown = new THREE.Group();
    crown.position.set(lean, 2.42, 0);
    const cocoMat = makeMat("#5e3e26");
    for (let c = 0; c < 3; c++) {
      const ca = (c * Math.PI * 2) / 3;
      const nut = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), cocoMat);
      nut.position.set(Math.cos(ca) * 0.16, -0.08, Math.sin(ca) * 0.16);
      crown.add(nut);
    }
    const leafMat = makeMat("#56ab68");
    for (let f = 0; f < 6; f++) {
      const a = (f * Math.PI * 2) / 6;
      const frond = new THREE.Group();
      frond.rotation.y = a;
      const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.8), leafMat);
      seg1.position.set(0, 0.06, 0.42);
      seg1.rotation.x = 0.2;
      const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.65), leafMat);
      seg2.position.set(0, -0.08, 1.05);
      seg2.rotation.x = 0.52;
      frond.add(seg1, seg2);
      crown.add(frond);
    }
    g.add(crown);
    scene.add(g);
  };
  makePalm(-5.6, 4.4, 0.18);
  makePalm(5.4, 4.5, -0.2);
  makePalm(2.2, 5.0, 0.08);

  // Dynamic wide 3D Ocean waves + shallow turquoise band + frothy curved surf line
  const oceanGeo = new THREE.PlaneGeometry(48, 24, 36, 18);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanBase = oceanGeo.attributes.position.array.slice();
  const oceanMesh = new THREE.Mesh(
    oceanGeo,
    makeMat("#2188bf", { roughness: 0.28, metalness: 0.08, transparent: true, opacity: 0.86 })
  );
  oceanMesh.position.set(0, -0.08, -15.8);
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);

  const shallowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 2.2),
    makeMat("#56cce0", { transparent: true, opacity: 0.55, roughness: 0.25 })
  );
  shallowMesh.rotation.x = -Math.PI / 2;
  shallowMesh.position.set(0, -0.01, -4.7);
  scene.add(shallowMesh);

  const foamGeo = new THREE.BoxGeometry(46, 0.075, 0.42);
  const foamMesh = new THREE.Mesh(
    foamGeo,
    makeMat("#f0fbff", { emissive: "#c4f1ff", emissiveIntensity: 0.35 })
  );
  foamMesh.position.set(0, 0.03, -4.0);
  scene.add(foamMesh);

  // Gliding 3D seagulls overhead
  const gulls = [0, 1].map((idx) => {
    const g = new THREE.Group();
    const wingMat = makeMat("#ffffff");
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.12), wingMat);
    wl.position.x = -0.15;
    wl.rotation.z = 0.25;
    const wr = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.12), wingMat);
    wr.position.x = 0.15;
    wr.rotation.z = -0.25;
    g.add(wl, wr);
    g.position.set(idx === 0 ? -3 : 2, 4.4, -2.5 + idx * 1.5);
    scene.add(g);
    return { g, wl, wr, dir: idx === 0 ? 1 : -1 };
  });

  // Walk indicator ring
  const moveRing = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.36, 16),
    makeMat("#fff4a3", { emissive: "#ffd54f", emissiveIntensity: 0.6, side: THREE.DoubleSide })
  );
  moveRing.rotation.x = -Math.PI / 2;
  moveRing.visible = false;
  scene.add(moveRing);

  // 3D Tinker Explorer
  const tinker = createTinker3D({ scale: 0.92 });
  tinker.setTool("shovel");
  tinker.root.position.set(0, beachHeightAt(3.2), 3.2);
  scene.add(tinker.root);

  const propsGroup = new THREE.Group();
  scene.add(propsGroup);
  const popupGroup = new THREE.Group();
  scene.add(popupGroup);

  // All 11 Half-Buried 3D Anchors (spread clearly across sunlit beach)
  const anchorSpecs = [
    { kind: "starfish", x: -4.4, z: -2.0 },
    { kind: "shell", x: -1.8, z: -1.3 },
    { kind: "bottle", x: 1.5, z: -2.1 },
    { kind: "octopus", x: 4.2, z: -1.4 },
    { kind: "plastic", x: -0.2, z: 0.2 },
    { kind: "wirebox", x: -3.9, z: 0.6 },
    { kind: "crab", x: 3.4, z: 0.6 },
    { kind: "boot", x: -4.2, z: 2.3 },
    { kind: "scroll", x: -1.1, z: 2.3 },
    { kind: "ring", x: 1.8, z: 2.4 },
    { kind: "clam", x: 4.5, z: 2.3 }
  ];

  function createAnchorModel(kind) {
    const g = new THREE.Group();
    const mound = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.16, 8),
      makeMat("#dfc180")
    );
    mound.position.y = 0.05;
    g.add(mound);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.48, 16),
      makeMat("#fff0a8", { emissive: "#ffc947", emissiveIntensity: 0.45, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    g.add(ring);

    if (kind === "starfish") {
      const m = makeMat("#f06c5b");
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        const arm = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 5), m);
        arm.position.set(Math.cos(a) * 0.14, 0.15, Math.sin(a) * 0.14);
        arm.rotation.z = -Math.PI / 2;
        arm.rotation.y = -a;
        g.add(arm);
      }
    } else if (kind === "shell") {
      const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), makeMat("#ffd5df"));
      sh.scale.set(1.2, 0.55, 1.0);
      sh.position.y = 0.16;
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), makeMat("#ffffff", { emissive: "#d8f5ff", emissiveIntensity: 0.5 }));
      pearl.position.set(0, 0.22, 0.05);
      g.add(sh, pearl);
    } else if (kind === "bottle") {
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.36, 7), makeMat("#58ba7c", { transparent: true, opacity: 0.85 }));
      bot.position.y = 0.16;
      bot.rotation.z = 1.1;
      g.add(bot);
    } else if (kind === "octopus") {
      const tentMat = makeMat("#9c63c9");
      for (let i = 0; i < 3; i++) {
        const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.32, 6), tentMat);
        tent.position.set((i - 1) * 0.12, 0.18, (i % 2 ? 0.08 : -0.06));
        tent.rotation.z = (i - 1) * 0.35;
        g.add(tent);
      }
    } else if (kind === "plastic") {
      const bag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), makeMat("#f5fbff", { emissive: "#cdefff", emissiveIntensity: 0.25 }));
      bag.scale.set(1.2, 0.7, 0.85);
      bag.position.y = 0.2;
      const handleL = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 5, 10, Math.PI), makeMat("#e5f4fc"));
      handleL.position.set(-0.08, 0.3, 0);
      const handleR = handleL.clone();
      handleR.position.set(0.08, 0.3, 0);
      g.add(bag, handleL, handleR);
    } else if (kind === "wirebox") {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.28), makeMat("#996a42"));
      crate.position.y = 0.14;
      crate.rotation.set(0.15, 0.4, -0.1);
      g.add(crate);
    } else if (kind === "crab") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55), makeMat("#d8b674"));
      cap.position.y = 0.08;
      const eyeDot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), makeMat("#e55342"));
      eyeDot.position.set(0, 0.24, 0.06);
      g.add(cap, eyeDot);
    } else if (kind === "boot") {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.32, 8), makeMat("#f2c844"));
      shaft.position.y = 0.2;
      shaft.rotation.z = -0.35;
      g.add(shaft);
    } else if (kind === "scroll") {
      const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 8), makeMat("#f5e2af"));
      scroll.position.y = 0.16;
      scroll.rotation.set(0.3, 0.2, 1.2);
      g.add(scroll);
    } else if (kind === "ring") {
      const gear = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 6, 12), makeMat("#b87c45", { metalness: 0.4 }));
      gear.position.y = 0.18;
      gear.rotation.x = 1.0;
      g.add(gear);
    } else if (kind === "clam") {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), makeMat("#8a68a6"));
      shell.scale.set(1.25, 0.55, 1.0);
      shell.position.y = 0.14;
      g.add(shell);
    }

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.9, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.45;
    g.add(hitMesh);

    return { g, ring, hitMesh };
  }

  const anchors = anchorSpecs.map((a, idx) => {
    const model = createAnchorModel(a.kind);
    const y = beachHeightAt(a.z);
    model.g.position.set(a.x, y, a.z);
    model.hitMesh.userData = { targetKind: "anchor", id: idx };
    propsGroup.add(model.g);
    return { id: idx, kind: a.kind, x: a.x, z: a.z, dug: false, group: model.g, ring: model.ring, hitMesh: model.hitMesh };
  });

  // Gameplay state
  let active = !startPaused;
  let ecoActive = false;
  let ecoCompleted = false;
  let trashItems = [];
  const tempFX = [];
  const activePopups = [];

  let wires = 0;
  let gears = 0;
  let bonusStars = 0;
  let ecoStars = 0;
  let rollBonus = 0;
  const foundParts = [];
  let dugCount = 0;

  let elapsedTideMs = 0;
  let closed = false;
  let rafId = 0;
  let statusState = { key: "退潮露出 11 处可疑凸起，涨潮淹没前点击下方撤离即可带走全部战利品。" };
  let bannerState = { key: "点击沙滩任意位置跑过去挖掘半埋宝物！" };
  const keysDown = new Set();

  const player = {
    x: 0, z: 3.2, tx: 0, tz: 3.2,
    digUntil: 0, stunUntil: 0,
    targetAnchorId: null, targetTrashId: null
  };

  function addPopup3D(x, y, z, textKey, color = "#fff9d6", params = undefined) {
    const p = createPopupSprite(t(textKey, params), color);
    p.sprite.position.set(x, y, z);
    popupGroup.add(p.sprite);
    activePopups.push({ ...p, life: 1.0 });
  }

  function emitSand3D(x, y, z, color = "#e8c474", count = 10) {
    const geo = new THREE.DodecahedronGeometry(0.075, 0);
    const mat = makeMat(color);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y + 0.15, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.03 + Math.random() * 0.07;
      propsGroup.add(m);
      tempFX.push({ kind: "particle", mesh: m, vx: Math.cos(a) * spd, vy: 0.06 + Math.random() * 0.07, vz: Math.sin(a) * spd, life: 1.0 });
    }
  }

  function spawnGrumpyClock3D(x, z) {
    const g = new THREE.Group();
    g.position.set(x, beachHeightAt(z) + 0.45, z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 12), makeMat("#e85042"));
    body.rotation.x = Math.PI / 2;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), makeMat("#fff6db"));
    face.position.z = 0.09;
    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.04), makeMat("#222"));
    browL.position.set(-0.08, 0.08, 0.1);
    browL.rotation.z = -0.45;
    const browR = browL.clone();
    browR.position.set(0.08, 0.08, 0.1);
    browR.rotation.z = 0.45;
    g.add(body, face, browL, browR);
    propsGroup.add(g);
    tempFX.push({ kind: "angryClock", mesh: g, life: 3.4, nextSmoke: 0 });
  }

  function spawnCrab3D(x, z) {
    const g = new THREE.Group();
    g.position.set(x, beachHeightAt(z) + 0.15, z);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), makeMat("#e8523d"));
    shell.scale.set(1.3, 0.65, 1.0);
    g.add(shell);
    propsGroup.add(g);
    tempFX.push({ kind: "crab", mesh: g, vx: x > 0 ? 0.05 : -0.05, vz: -0.04, life: 1.8 });
  }

  function spawnOceanTrash3D() {
    const coords = [
      { type: "can", x: -4.1, z: -0.3, color: "#e35b49" },
      { type: "net", x: -1.7, z: 1.8, color: "#4daec9" },
      { type: "cup", x: 1.4, z: -0.4, color: "#f6fbff" },
      { type: "tire", x: 3.6, z: 2.2, color: "#323842" },
      { type: "foam", x: 4.5, z: -0.2, color: "#e8eef2" }
    ];
    trashItems = coords.map((item, idx) => {
      const g = new THREE.Group();
      g.position.set(item.x, beachHeightAt(item.z), item.z);

      const beacon = new THREE.Mesh(
        new THREE.RingGeometry(0.38, 0.5, 16),
        makeMat("#5bf09d", { emissive: "#2cd679", emissiveIntensity: 0.65, side: THREE.DoubleSide })
      );
      beacon.rotation.x = -Math.PI / 2;
      beacon.position.y = 0.03;
      g.add(beacon);

      const shape = item.type === "tire"
        ? new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.09, 6, 12), makeMat(item.color))
        : new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), makeMat(item.color));
      shape.position.y = 0.22;
      if (item.type === "tire") shape.rotation.x = Math.PI / 2;
      shape.castShadow = true;
      g.add(shape);

      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 1.0, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.5;
      hitMesh.userData = { targetKind: "trash", id: idx };
      g.add(hitMesh);

      propsGroup.add(g);
      return { id: idx, type: item.type, x: item.x, z: item.z, picked: false, group: g, beacon, hitMesh };
    });
  }

  function refreshDomHud() {
    if (closed) return;
    const pct = Math.min(100, Math.round((elapsedTideMs / DURATION_MS) * 100));
    const secLeft = Math.max(0, Math.ceil((DURATION_MS - elapsedTideMs) / 1000));
    const timerEl = wrap.querySelector("#coast-timer");
    const fillEl = wrap.querySelector("#coast-tide-fill");
    const lootEl = wrap.querySelector("#coast-loot-chip");
    const bannerEl = wrap.querySelector("#coast-banner-title");
    const statusEl = wrap.querySelector("#coast-status");
    const evacBtn = wrap.querySelector("#coast-evac");

    if (timerEl) {
      timerEl.textContent = ecoActive
        ? t("♻️ 海洋环保任务中（潮水已暂停）")
        : t("🌊 涨潮倒计时：{sec}秒 · 潮位 {pct}%", { sec: secLeft, pct });
    }
    if (fillEl) fillEl.style.width = pct + "%";
    if (lootEl) {
      lootEl.textContent = t("导线 ×{wires} · 齿轮 ×{gears} · 零件 ×{parts} · 星币 +{stars}", {
        wires, gears, parts: foundParts.length, stars: bonusStars + ecoStars
      });
    }
    if (bannerEl) bannerEl.textContent = t(bannerState.key, bannerState.params);
    if (statusEl) statusEl.textContent = t(statusState.key, statusState.params);
    if (evacBtn) {
      if (ecoActive) {
        const left = trashItems.filter((item) => !item.picked).length;
        evacBtn.disabled = true;
        evacBtn.textContent = t("清理海洋垃圾（还剩 {left}/5）", { left });
      } else {
        evacBtn.disabled = false;
        evacBtn.textContent = t("携带战利品撤离");
      }
    }
    wrap.dataset.eco = ecoActive ? "1" : "0";
    wrap.dataset.dug = String(dugCount);
  }

  function pickPart() {
    return partsPool.length ? partsPool[Math.floor(Math.random() * partsPool.length)] : null;
  }

  function digAnchor(anchor) {
    if (anchor.dug || closed) return;
    if (ecoActive) {
      sfx("error");
      bannerState = { key: "♻️ 环保清扫期间：其他宝物已冻结！" };
      statusState = { key: "请专心先捡完沙滩上剩余的海洋垃圾，才能继续挖掘宝藏。" };
      addPopup3D(anchor.x, beachHeightAt(anchor.z) + 1.0, anchor.z, "🔒♻️", "#ffb499");
      refreshDomHud();
      return;
    }
    anchor.dug = true;
    anchor.group.visible = false;
    dugCount++;
    player.digUntil = performance.now() + 340;
    const ay = beachHeightAt(anchor.z);
    emitSand3D(anchor.x, ay, anchor.z, "#ebd08a", 12);

    switch (anchor.kind) {
      case "starfish": {
        bonusStars += 2; sfx("assemble");
        bannerState = { key: "⭐ 翻出闪亮海星！" };
        statusState = { key: "拾取沙地海星，收获 +2 星币。" };
        addPopup3D(anchor.x, ay + 1.0, anchor.z, "+2 ★", "#ffe98c");
        break;
      }
      case "shell": {
        bonusStars += 3; sfx("victory");
        bannerState = { key: "🐚 打开大贝壳，发现珍珠！" };
        statusState = { key: "洁白珍珠闪闪发光，收获 +3 星币。" };
        addPopup3D(anchor.x, ay + 1.0, anchor.z, "+3 ★ ⚪", "#fff3e6");
        break;
      }
      case "bottle": {
        sfx("click");
        bannerState = { key: "🍾 挖到一个空酒瓶…" };
        statusState = { key: "里面只有半口咸海水和昨天沙蟹的吐槽：今天也没中奖。" };
        addPopup3D(anchor.x, ay + 1.0, anchor.z, "🍾💨", "#cfe8f2");
        break;
      }
      case "octopus": {
        wires += 1; gears += 1; sfx("error");
        spawnGrumpyClock3D(anchor.x, anchor.z);
        bannerState = { key: "🐙 拔起章鱼触手——竟然拽出个冒烟暴躁闹钟！" };
        statusState = { key: "它生气地噗噗冒烟丢下导线 ×1、齿轮 ×1 后跑去工坊串门了！" };
        addPopup3D(anchor.x, ay + 1.2, anchor.z, "⏰💢", "#ff9e85");
        break;
      }
      case "plastic": {
        ecoActive = true;
        tinker.setTool("grabber");
        sfx("dismantle");
        spawnOceanTrash3D();
        bannerState = { key: "🛍️ 触发海洋环保清扫任务（已暂停涨潮）！" };
        statusState = { key: "小修换上垃圾夹！捡完沙滩上 5 件海洋垃圾才可撤离。" };
        addPopup3D(anchor.x, ay + 1.1, anchor.z, "♻️ 0/5", "#9cffc8");
        break;
      }
      case "wirebox": {
        wires += 2; sfx("assemble");
        bannerState = { key: "📦 挖出漂流防潮木箱！" };
        statusState = { key: "箱子里捆着干爽的铜导线 ×2。" };
        addPopup3D(anchor.x, ay + 1.0, anchor.z, "+2 ⚡", "#c2f0ff");
        break;
      }
      case "crab": {
        wires += 1;
        const part = pickPart();
        if (part && !foundParts.some((p) => p.id === part.id)) foundParts.push(part);
        player.stunUntil = performance.now() + 500;
        sfx("error");
        spawnCrab3D(anchor.x, anchor.z);
        bannerState = { key: "🦀 横行小螃蟹冲了出来！" };
        statusState = part
          ? { key: "被吓了一跳！螃蟹留下一截导线与「{part}」。", params: { part: t(part.name) } }
          : { key: "被螃蟹钳子吓了一跳，捡到导线 ×1！" };
        addPopup3D(anchor.x, ay + 1.0, anchor.z, "🦀!", "#ffb099");
        break;
      }
      case "boot": {
        gears += 1; sfx("assemble");
        bannerState = { key: "🥾 捞到一只亮黄雨靴！" };
        statusState = { key: "倒出一只生锈却还挺顺滑的齿轮 ×1。" };
        addPopup3D(anchor.x, ay + 1.0, anchor.z, "+1 ⚙️", "#ffe599");
        break;
      }
      case "scroll": {
        rollBonus += 1; bonusStars += 1; sfx("victory");
        bannerState = { key: "📜 破译海盗漂流瓶！" };
        statusState = { key: "瓶内藏有顺风密语：+1 星币，下次掷骰点数 +1！" };
        addPopup3D(anchor.x, ay + 1.0, anchor.z, "+1 ★ 🎲+1", "#ffe6a8");
        break;
      }
      case "ring": {
        gears += 2; sfx("assemble");
        bannerState = { key: "⚙️ 发现沉船黄铜齿环！" };
        statusState = { key: "拆下完好的飞船齿轮 ×2。" };
        addPopup3D(anchor.x, ay + 1.0, anchor.z, "+2 ⚙️", "#ffd29e");
        break;
      }
      case "clam": {
        wires += 1; bonusStars += 1; sfx("click");
        bannerState = { key: "🌊 紫色蛤蜊猛打了个喷嚏！" };
        statusState = { key: "喷出一根亮晶晶的导线和 1 枚星币！" };
        addPopup3D(anchor.x, ay + 1.0, anchor.z, "+1 ⚡ +1 ★", "#c9f5ff");
        break;
      }
    }
    refreshDomHud();
  }

  function pickTrash(item) {
    if (item.picked || closed) return;
    item.picked = true;
    item.group.visible = false;
    player.digUntil = performance.now() + 260;
    sfx("click");
    const ty = beachHeightAt(item.z);
    emitSand3D(item.x, ty, item.z, "#7de8a6", 10);
    const done = trashItems.filter((it) => it.picked).length;
    addPopup3D(item.x, ty + 1.0, item.z, `♻️ ${done}/5`, "#a8ffcb");
    if (done >= trashItems.length) {
      ecoActive = false;
      ecoCompleted = true;
      ecoStars += 5;
      tinker.setTool("shovel");
      sfx("victory");
      bannerState = { key: "🏆 解锁成就「海洋卫士」！" };
      statusState = { key: "沙滩 5 件垃圾全部清理完毕！获赠 +5 星币，涨潮重新计时且可随时撤离。" };
      addPopup3D(player.x, ty + 1.5, player.z, "+5 ★ 🏆", "#ffe880");
    } else {
      bannerState = { key: "♻️ 已夹起海洋垃圾（{done}/5）", params: { done } };
      statusState = { key: "继续点击其余发光绿色圆环完成环保清扫！" };
    }
    refreshDomHud();
  }

  function finishHunt(success, reasonKey, reasonParams = undefined) {
    if (closed) return;
    dispose();
    onResult({
      success,
      wires,
      gears,
      stars: bonusStars + ecoStars,
      rollBonus,
      ecoCompleted,
      parts: foundParts,
      reasonKey,
      reasonParams
    });
  }

  // Pointer & keyboard movement
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const canvasEl = renderer?.domElement;
  let downPos = null;

  const onPointerDown = (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e) => {
    if (!downPos || closed || !active || !canvasEl || performance.now() < player.stunUntil) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 8) return; // Dragging orbited the camera
    const rect = canvasEl.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);

    const targets = ecoActive
      ? trashItems.filter((it) => !it.picked).map((it) => it.hitMesh)
      : [
          ...trashItems.filter((it) => !it.picked).map((it) => it.hitMesh),
          ...anchors.filter((a) => !a.dug).map((a) => a.hitMesh)
        ];
    const hits = raycaster.intersectObjects(targets, false);
    if (hits.length) {
      const meta = hits[0].object.userData;
      if (meta.targetKind === "trash") {
        const it = trashItems.find((q) => q.id === meta.id);
        if (it) {
          if (Math.hypot(player.x - it.x, player.z - it.z) < 0.95) pickTrash(it);
          else { player.tx = it.x; player.tz = it.z; player.targetTrashId = it.id; player.targetAnchorId = null; }
          return;
        }
      }
      if (meta.targetKind === "anchor") {
        const anc = anchors.find((q) => q.id === meta.id);
        if (anc) {
          if (Math.hypot(player.x - anc.x, player.z - anc.z) < 0.95) digAnchor(anc);
          else { player.tx = anc.x; player.tz = anc.z; player.targetAnchorId = anc.id; player.targetTrashId = null; }
          return;
        }
      }
    }

    const groundHit = raycaster.intersectObject(rayPlane, false);
    if (groundHit.length) {
      const pt = groundHit[0].point;
      player.tx = THREE.MathUtils.clamp(pt.x, -5.6, 5.6);
      player.tz = THREE.MathUtils.clamp(pt.z, -3.8, 3.8);
      player.targetAnchorId = null;
      player.targetTrashId = null;
    }
  };
  canvasEl?.addEventListener("pointerdown", onPointerDown);
  canvasEl?.addEventListener("pointerup", onPointerUp);

  const onKeyDown = (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) keysDown.add(e.code);
  };
  const onKeyUp = (e) => { keysDown.delete(e.code); };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  wrap.querySelector("#coast-evac").onclick = () => {
    if (ecoActive || closed) return;
    sfx("victory");
    finishHunt(true, "赶在涨潮前安全撤离！带走导线 ×{wires}、齿轮 ×{gears}、星币 +{stars}。", {
      wires, gears, stars: bonusStars + ecoStars
    });
  };

  let initialMobile = null;
  function resize() {
    if (!renderer || !wrap) return;
    const w = Math.max(1, wrap.clientWidth);
    const h = Math.max(1, wrap.clientHeight);
    const isMobile = w < 620;
    camera.aspect = w / h;
    camera.fov = isMobile ? 52 : 40;
    if (initialMobile !== isMobile) {
      initialMobile = isMobile;
      camera.position.set(0, isMobile ? 10.6 : 9.4, isMobile ? 11.8 : 10.6);
      controls?.update();
    }
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(wrap);
  resize();

  let lastMs = performance.now();
  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
    lastMs = now;
    const timeSec = now * 0.001;

    // 3D Ocean vertex waves
    const arr = oceanGeo.attributes.position.array;
    for (let i = 0; i < arr.length; i += 3) {
      const bx = oceanBase[i];
      const bz = oceanBase[i + 2];
      arr[i + 1] = Math.sin(bx * 0.75 + timeSec * 2.4) * 0.07 + Math.cos(bz * 0.9 + timeSec * 1.9) * 0.05;
    }
    oceanGeo.attributes.position.needsUpdate = true;

    // Tide advancement
    if (active && !ecoActive) {
      elapsedTideMs = Math.min(DURATION_MS, elapsedTideMs + dt * 1000);
      if (Math.random() < 0.14) refreshDomHud();
      if (elapsedTideMs >= DURATION_MS) {
        const lostW = wires > 1 ? Math.floor(wires / 2) : 0;
        const lostG = gears > 1 ? Math.floor(gears / 2) : 0;
        wires -= lostW;
        gears -= lostG;
        sfx("error");
        finishHunt(false, "涨潮慢了一步被海水打湿撤离，冲掉了部分收获，仅保住导线 ×{wires}、齿轮 ×{gears}。", { wires, gears });
        return;
      }
    }

    const tideProgress = elapsedTideMs / DURATION_MS;
    const tideZ = -4.2 + tideProgress * 7.4;
    const waveBounce = Math.sin(timeSec * 2.8) * 0.25;
    oceanMesh.position.z = tideZ - 11.9 + waveBounce;
    oceanMesh.position.y = beachHeightAt(tideZ) - 0.05;
    shallowMesh.position.z = tideZ - 0.8 + waveBounce;
    shallowMesh.position.y = beachHeightAt(tideZ) + 0.01;
    foamMesh.position.z = tideZ + waveBounce;
    foamMesh.position.y = beachHeightAt(foamMesh.position.z) + 0.04;

    // Seagulls gliding
    gulls.forEach((b, idx) => {
      b.g.position.x += 0.032 * b.dir;
      b.wl.rotation.z = 0.25 + Math.sin(timeSec * 8 + idx) * 0.25;
      b.wr.rotation.z = -0.25 - Math.sin(timeSec * 8 + idx) * 0.25;
      if (b.g.position.x > 8) b.g.position.x = -8;
      if (b.g.position.x < -8) b.g.position.x = 8;
    });

    // Anchors & trash gentle glint (anchors visibly dim during eco freeze!)
    anchors.forEach((a) => {
      if (!a.dug) {
        a.ring.scale.setScalar(1 + Math.sin(timeSec * 3.5 + a.id) * 0.08);
        a.ring.material.opacity = ecoActive ? 0.16 : 0.85;
      }
    });
    trashItems.forEach((it) => {
      if (!it.picked) it.beacon.scale.setScalar(1 + Math.sin(timeSec * 4.5 + it.id) * 0.12);
    });

    // Temporary 3D FX (sand particles, angry clock, crab)
    for (let i = tempFX.length - 1; i >= 0; i--) {
      const fx = tempFX[i];
      fx.life -= dt;
      if (fx.kind === "particle") {
        fx.mesh.position.x += fx.vx;
        fx.mesh.position.y += fx.vy;
        fx.mesh.position.z += fx.vz;
        fx.vy -= 0.004;
        fx.mesh.scale.setScalar(Math.max(0.01, fx.life));
      } else if (fx.kind === "angryClock") {
        fx.mesh.rotation.z = Math.sin(timeSec * 36) * 0.18;
        fx.mesh.position.y += Math.sin(timeSec * 12) * 0.004;
        if (timeSec > fx.nextSmoke) {
          fx.nextSmoke = timeSec + 0.18;
          emitSand3D(fx.mesh.position.x, fx.mesh.position.y + 0.25, fx.mesh.position.z, "#4e5863", 2);
        }
      } else if (fx.kind === "crab") {
        fx.mesh.position.x += fx.vx;
        fx.mesh.position.z += fx.vz;
      }
      if (fx.life <= 0) {
        propsGroup.remove(fx.mesh);
        tempFX.splice(i, 1);
      }
    }

    // Popups
    for (let i = activePopups.length - 1; i >= 0; i--) {
      const pop = activePopups[i];
      pop.sprite.position.y += 0.016;
      pop.life -= 0.02;
      pop.sprite.material.opacity = Math.max(0, pop.life);
      if (pop.life <= 0) {
        popupGroup.remove(pop.sprite);
        pop.dispose();
        activePopups.splice(i, 1);
      }
    }

    // Player walking & interaction
    let moving = false;
    if (active && now >= player.stunUntil) {
      let kx = 0;
      let kz = 0;
      if (keysDown.has("ArrowLeft") || keysDown.has("KeyA")) kx -= 1;
      if (keysDown.has("ArrowRight") || keysDown.has("KeyD")) kx += 1;
      if (keysDown.has("ArrowUp") || keysDown.has("KeyW")) kz -= 1;
      if (keysDown.has("ArrowDown") || keysDown.has("KeyS")) kz += 1;
      if (kx || kz) {
        const len = Math.hypot(kx, kz) || 1;
        player.tx = THREE.MathUtils.clamp(player.x + (kx / len) * 0.45, -5.6, 5.6);
        player.tz = THREE.MathUtils.clamp(player.z + (kz / len) * 0.45, -3.8, 3.8);
        player.targetAnchorId = null;
        player.targetTrashId = null;
      }

      const dx = player.tx - player.x;
      const dz = player.tz - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.08) {
        moving = true;
        const step = Math.min(dist, 5.4 * dt);
        player.x += (dx / dist) * step;
        player.z += (dz / dist) * step;
        tinker.root.rotation.y = Math.atan2(dx, dz);
        moveRing.visible = true;
        moveRing.position.set(player.tx, beachHeightAt(player.tz) + 0.04, player.tz);
      } else {
        moveRing.visible = false;
        if (player.targetTrashId !== null) {
          const it = trashItems.find((q) => q.id === player.targetTrashId);
          player.targetTrashId = null;
          if (it && !it.picked) pickTrash(it);
        } else if (player.targetAnchorId !== null) {
          const anc = anchors.find((q) => q.id === player.targetAnchorId);
          player.targetAnchorId = null;
          if (anc && !anc.dug) digAnchor(anc);
        }
      }

      for (const it of trashItems) {
        if (!it.picked && Math.hypot(player.x - it.x, player.z - it.z) < 0.78) pickTrash(it);
      }
      if (!ecoActive) {
        for (const a of anchors) {
          if (!a.dug && Math.hypot(player.x - a.x, player.z - a.z) < 0.76) digAnchor(a);
        }
      }
    }

    tinker.root.position.set(player.x, beachHeightAt(player.z), player.z);
    tinker.animate(timeSec, {
      moving,
      action: player.digUntil > now ? "dig" : null,
      stunned: player.stunUntil > now
    });

    controls?.update();
    renderer?.render(scene, camera);
  }

  // Expose pure read-only screen projection helper for E2E targeting
  wrap._coastApi = {
    getTargetPoints() {
      if (!canvasEl) return [];
      const rect = canvasEl.getBoundingClientRect();
      const project = (wx, wy, wz) => {
        const v = new THREE.Vector3(wx, wy, wz).project(camera);
        return {
          x: rect.left + ((v.x + 1) / 2) * rect.width,
          y: rect.top + ((-v.y + 1) / 2) * rect.height
        };
      };
      return [
        ...anchors.filter((a) => !a.dug).map((a) => ({ kind: a.kind, id: String(a.id), ...project(a.x, beachHeightAt(a.z) + 0.25, a.z) })),
        ...trashItems.filter((it) => !it.picked).map((it) => ({ kind: "trash", id: String(it.id), ...project(it.x, beachHeightAt(it.z) + 0.25, it.z) }))
      ];
    }
  };

  function startHunt() {
    active = true;
    elapsedTideMs = 0;
    overlaySlot.innerHTML = "";
    bottomHud.hidden = false;
    refreshDomHud();
  }

  function showIntroOverlay({ statusText, onStart, onBack }) {
    bottomHud.hidden = true;
    overlaySlot.innerHTML =
      '<div class="prep3d-backdrop">' +
        '<div class="prep3d-sheet">' +
          '<div class="forest-season-badge">🌊 ' + t("海岸 · 区域探索") + "</div>" +
          "<h3>" + t("海岸潮汐寻宝") + "</h3>" +
          "<p>" + t("消耗 1 体力趁退潮翻找导线与漂流零件，务必在涨潮淹没前携带战利品撤离。") + "</p>" +
          '<p>' + t("每圈首次落点仍额外获得 1 个区域材料。") + "</p>" +
          '<p id="region-status" style="color:#ffd19c">' + (statusText || "") + "</p>" +
          '<div class="prep3d-actions">' +
            '<button id="start-region" class="primary-button">' + t("开始探索 · ⚡1") + "</button>" +
            '<button id="coast-back-intro" class="hud3d-ghost-btn">' + t("返回浮岛") + "</button>" +
          "</div>" +
        "</div>" +
      "</div>";
    overlaySlot.querySelector("#start-region").onclick = onStart;
    overlaySlot.querySelector("#coast-back-intro").onclick = onBack;
  }

  function dispose() {
    if (closed) return;
    closed = true;
    activePopups.forEach((p) => p.dispose());
    activePopups.length = 0;
    disposeScene3D({
      renderer,
      scene,
      controls,
      rafId,
      resizeObserver,
      cleanups: [
        () => canvasEl?.removeEventListener("pointerdown", onPointerDown),
        () => canvasEl?.removeEventListener("pointerup", onPointerUp),
        () => window.removeEventListener("keydown", onKeyDown),
        () => window.removeEventListener("keyup", onKeyUp)
      ]
    });
  }

  if (startPaused) {
    bottomHud.hidden = true;
  } else {
    startHunt();
  }
  rafId = requestAnimationFrame(animate);

  return {
    dispose,
    startHunt,
    showIntroOverlay,
    refreshLang() {
      refreshDomHud();
    }
  };
}

window.COAST_EXPLORATION = { mount };
