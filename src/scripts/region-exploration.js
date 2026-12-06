/**
 * Region Exploration Modules:
 * - mountCoast: fallback grid coast collector (kept for compatibility; active coast uses 3D coast-exploration.js)
 * - mountRuins: Fullscreen Three.js 3D Ancient Temple Vault with 5 meshed bronze gears,
 *   3 glowing energy conduit circuits, visible Energy HUD, and sliding stone treasure vault doors.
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
} from "./scene3d-shared.js?v=cg-v13";

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);

function mountCoast({ container, partsPool, onResult }) {
  const DURATION_MS = 24000;
  const startAt = Date.now();
  let pausedAccum = 0;
  let pauseBegin = 0;
  let closed = false;
  let wires = 0;
  const foundParts = [];
  let spots = [];
  let statusState = { key: "趁着退潮快翻找沙滩！在涨潮淹没前点击撤离。" };
  let timer = 0;
  let unsubLang = null;
  let unsubPause = null;

  function refillSpots() {
    const icons = ["🐚", "🪨", "🪵", "🏝️", "🦀", "⚓", "🪙", "🫧", "✨"];
    spots = Array.from({ length: 9 }, (_, idx) => ({
      id: idx,
      icon: icons[(idx + Math.floor(Math.random() * icons.length)) % icons.length],
      opened: false,
      kind: Math.random() < 0.72 ? "wire" : (Math.random() < 0.55 ? "part" : "empty")
    }));
    if (!spots.some((s) => s.kind === "wire")) spots[0].kind = "wire";
  }
  refillSpots();

  function elapsedMs() {
    const now = pauseBegin || Date.now();
    return Math.max(0, now - startAt - pausedAccum);
  }

  function cleanup() {
    closed = true;
    clearInterval(timer);
    unsubLang?.();
    unsubPause?.();
  }

  function finishCoast(success, timeout = false) {
    if (closed) return;
    cleanup();
    if (timeout) {
      const keptWires = Math.floor(wires / 2);
      sfx("error");
      onResult({
        success: false,
        timeout: true,
        wires: keptWires,
        parts: [],
        reasonKey: "涨潮太快！你被海浪拍上岸，只保住了 {kept} 根导线，漂流零件被海浪卷走了。",
        reasonParams: { kept: keptWires }
      });
      return;
    }
    sfx(wires > 0 || foundParts.length > 0 ? "victory" : "click");
    if (wires > 0 || foundParts.length > 0) window.SDK_MANAGER?.happytime?.();
    onResult({
      success: true,
      timeout: false,
      wires,
      parts: foundParts,
      reasonKey: "成功在涨潮前撤离！带回导线 ×{wires} 与漂流零件 ×{parts}。",
      reasonParams: { wires, parts: foundParts.length }
    });
  }

  function render() {
    if (closed) return;
    const pct = Math.min(100, Math.round((elapsedMs() / DURATION_MS) * 100));
    const secLeft = Math.max(0, Math.ceil((DURATION_MS - elapsedMs()) / 1000));
    container.innerHTML =
      '<div class="coast-scene" style="--tide:' + pct + '%">' +
        '<div class="coast-water" aria-hidden="true"><span>🌊🌊🌊</span></div>' +
        '<div class="coast-hud">' +
          '<b>🌊 ' + t("退潮寻宝倒计时：{sec}秒", { sec: secLeft }) + '</b>' +
          '<span>' + t("潮位 {pct}%", { pct }) + '</span>' +
        '</div>' +
        '<div class="tide-meter"><i style="width:' + pct + '%"></i></div>' +
        '<div class="coast-grid">' +
          spots.map((s) =>
            '<button class="coast-spot ' + (s.opened ? "is-opened" : "") + '" data-spot="' + s.id + '" ' + (s.opened ? "disabled" : "") + '>' +
            (s.opened ? (s.kind === "wire" ? "⚡" : s.kind === "part" ? "🧩" : "💧") : s.icon) +
            '</button>'
          ).join("") +
        '</div>' +
      '</div>' +
      '<div class="goal-card"><b>' + t("已搜集：导线 ×{wires} · 漂流零件 ×{parts}", { wires, parts: foundParts.length }) + '</b>' +
      '<p id="coast-status">' + t(statusState.key, statusState.params) + '</p></div>' +
      '<div class="forest-actions">' +
        '<button id="coast-refresh" class="item-choice">' + t("换片沙滩搜寻") + '</button>' +
        '<button id="coast-evac" class="primary-button">' + t("携带战利品撤离") + '</button>' +
      '</div>';

    container.querySelectorAll("[data-spot]").forEach((btn) => {
      btn.onclick = () => {
        if (closed || window.SDK_MANAGER?.isPaused?.()) return;
        const spot = spots.find((s) => s.id === Number(btn.dataset.spot));
        if (!spot || spot.opened) return;
        spot.opened = true;
        if (spot.kind === "wire") {
          wires++;
          sfx("assemble");
          statusState = { key: "在贝壳下发现 1 根导线！" };
        } else if (spot.kind === "part" && partsPool?.length) {
          const p = partsPool[Math.floor(Math.random() * partsPool.length)];
          foundParts.push(p);
          sfx("assemble");
          statusState = { key: "捡到漂流零件：{emoji} {partName}！", params: { emoji: p.emoji, partName: t(p.name) } };
        } else {
          sfx("click");
          statusState = { key: "只有湿漉漉的海沙，继续翻找！" };
        }
        if (spots.every((s) => s.opened)) {
          refillSpots();
        }
        render();
      };
    });

    container.querySelector("#coast-refresh").onclick = () => {
      if (closed || window.SDK_MANAGER?.isPaused?.()) return;
      sfx("click");
      refillSpots();
      statusState = { key: "跑到下一段退潮沙滩继续搜寻！" };
      render();
    };

    container.querySelector("#coast-evac").onclick = () => {
      if (closed || window.SDK_MANAGER?.isPaused?.()) return;
      finishCoast(true, false);
    };
  }

  unsubPause = window.SDK_MANAGER?.onPauseChange?.((paused) => {
    if (paused) {
      pauseBegin = Date.now();
    } else if (pauseBegin) {
      pausedAccum += Date.now() - pauseBegin;
      pauseBegin = 0;
    }
  });
  unsubLang = window.I18N?.onLangChange?.(() => render());

  render();
  timer = setInterval(() => {
    if (closed || window.SDK_MANAGER?.isPaused?.()) return;
    if (elapsedMs() >= DURATION_MS) {
      finishCoast(false, true);
      return;
    }
    render();
  }, 500);

  return { dispose: cleanup };
}

const RUINS_COUPLED = [
  [0, 1],
  [0, 1, 2],
  [0, 2, 4],
  [2, 3, 4],
  [3, 4]
];

function createRuinsGearMesh(idx, gearColor) {
  const group = new THREE.Group();
  const baseMat = makeMat(gearColor, { roughness: 0.36, metalness: 0.62 });
  const innerMat = makeMat("#223244", { roughness: 0.55, metalness: 0.45 });

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.14, 18), baseMat);
  disc.rotation.x = Math.PI * 0.5;
  disc.castShadow = true;
  disc.receiveShadow = true;
  group.add(disc);

  // 10 crisp mechanical cog teeth around circumference
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.12), baseMat);
    tooth.position.set(Math.cos(angle) * 0.45, Math.sin(angle) * 0.45, 0);
    tooth.rotation.z = angle;
    tooth.castShadow = true;
    group.add(tooth);
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.17, 12), innerMat);
  hub.rotation.x = Math.PI * 0.5;
  group.add(hub);

  // Rotating pointer dial inside the gear (points UP at dial === 0)
  const rotor = new THREE.Group();
  const arrowMat = makeMat("#fde047", { emissive: "#f59e0b", emissiveIntensity: 0.5, roughness: 0.25 });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.08), arrowMat);
  shaft.position.set(0, 0.08, 0.08);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.18, 4), arrowMat);
  head.position.set(0, 0.27, 0.08);
  head.rotation.y = Math.PI * 0.25;
  rotor.add(shaft, head);
  group.add(rotor);

  // Outer alignment notch above each gear at 12 o'clock
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.28, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.rotation.x = Math.PI * 0.5;
  hitMesh.userData = { gearIndex: idx };
  group.add(hitMesh);

  return { group, rotor, arrowMat, hitMesh, curRot: 0, targetRot: 0 };
}

function mountRuins({ container, energy = 29, energyCap = 30, energyCost = 1, onResult, onExit }) {
  window.ISLAND_MAP?.setPaused?.(true);

  let dials = [0, 0, 0, 0, 0];
  let initialDials = [0, 0, 0, 0, 0];
  let moves = 0;
  let unlocked = false;
  let doorOpen = 0;
  let closed = false;
  let statusState = {
    key: "点击古代齿轮顺时针转动 90°（会联动相邻齿轮），全部朝上即可开启遗迹宝库！",
    params: null
  };

  function rotateAt(arr, index) {
    for (const idx of RUINS_COUPLED[index] || [index]) {
      arr[idx] = (arr[idx] + 1) % 4;
    }
  }

  function generatePuzzle() {
    do {
      dials = [0, 0, 0, 0, 0];
      const steps = 4 + Math.floor(Math.random() * 2);
      for (let s = 0; s < steps; s++) {
        rotateAt(dials, Math.floor(Math.random() * 5));
      }
    } while (dials.every((d) => d === 0));
    initialDials = [...dials];
    moves = 0;
  }
  generatePuzzle();

  container.innerHTML =
    '<div class="scene3d-shell">' +
      '<div class="hud3d-top">' +
        '<div class="hud3d-pill">' +
          '<b>🏛️ <span id="ruins-title"></span></b>' +
          '<span id="ruins-energy-badge" style="color:#fde047;font-weight:800"></span>' +
        '</div>' +
        '<div class="hud3d-pill">' +
          '<span id="ruins-conduits"></span>' +
          '<b id="ruins-moves" style="color:#7dd3fc"></b>' +
        '</div>' +
      '</div>' +
      '<div class="hud3d-bottom">' +
        '<div id="ruins-hint" class="hud3d-hint-chip"></div>' +
        '<div class="hud3d-bar" style="justify-content:space-between">' +
          '<button id="ruins-reset" class="hud3d-ghost-btn" type="button"></button>' +
          '<span id="ruins-tip-short" style="font-size:11px;color:#bfd7ee"></span>' +
          '<button id="ruins-exit" class="hud3d-ghost-btn" type="button"></button>' +
        '</div>' +
      '</div>' +
    '</div>';

  const shell = container.querySelector(".scene3d-shell");
  const titleEl = shell.querySelector("#ruins-title");
  const energyEl = shell.querySelector("#ruins-energy-badge");
  const conduitsEl = shell.querySelector("#ruins-conduits");
  const movesEl = shell.querySelector("#ruins-moves");
  const hintEl = shell.querySelector("#ruins-hint");
  const resetBtn = shell.querySelector("#ruins-reset");
  const shortTipEl = shell.querySelector("#ruins-tip-short");
  const exitBtn = shell.querySelector("#ruins-exit");

  let renderer, scene, camera, controls = null, rafId = 0, ro = null;
  let unsubLang = null;
  const popups = [];

  try {
    renderer = createRenderer(shell, "scene3d-canvas");
    renderer.domElement.style.touchAction = "none";
  } catch {
    renderer = null;
  }

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#111b28");
  scene.fog = new THREE.FogExp2("#111b28", 0.045);
  if (renderer) applyDioramaEnv(renderer, scene, { intensity: 0.68, bg: "#142235" });

  camera = new THREE.PerspectiveCamera(44, 1, 0.1, 50);
  camera.position.set(0, 1.35, 6.4);
  camera.lookAt(0, 0.65, 0);

  if (renderer) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.65, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.minDistance = 4.6;
    controls.maxDistance = 10.5;
    controls.minAzimuthAngle = -0.68;
    controls.maxAzimuthAngle = 0.68;
    controls.minPolarAngle = 0.85;
    controls.maxPolarAngle = 1.45;
    controls.update();
  }

  scene.add(new THREE.HemisphereLight("#9cc3e6", "#2a2b34", 1.1));
  const moonKey = new THREE.DirectionalLight("#c9e4ff", 2.0);
  moonKey.position.set(4, 7, 6);
  moonKey.castShadow = true;
  scene.add(moonKey);

  // Warm flickering temple braziers on left and right
  const brazierLights = [];
  [-2.75, 2.75].forEach((bx) => {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 2.8, 7),
      makeMat("#4a5565", { roughness: 0.92 })
    );
    pillar.position.set(bx, 0.4, 0.55);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    scene.add(pillar);

    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.18, 0.2, 8),
      makeMat("#855b3c", { roughness: 0.5, metalness: 0.4 })
    );
    bowl.position.set(bx, 1.85, 0.55);
    scene.add(bowl);

    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      makeMat("#ff9f43", { emissive: "#ff6b1a", emissiveIntensity: 1.5 })
    );
    flame.position.set(bx, 2.08, 0.55);
    scene.add(flame);

    const glow = createGlowSprite("#ffaa4c", 1.5, 0.68);
    glow.position.set(bx, 2.1, 0.55);
    scene.add(glow);

    const pt = new THREE.PointLight("#ff9b42", 2.8, 7, 1.4);
    pt.position.set(bx, 2.25, 0.75);
    scene.add(pt);
    brazierLights.push({ pt, flame, glow, phase: bx });
  });

  // Stone temple floor & mossy archway frame
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 0.4, 6),
    makeMat("#374252", { roughness: 0.95 })
  );
  floor.position.set(0, -1.1, 0.5);
  floor.receiveShadow = true;
  scene.add(floor);

  const archFrame = new THREE.Mesh(
    new THREE.BoxGeometry(4.9, 3.65, 0.7),
    makeMat("#485569", { roughness: 0.9 })
  );
  archFrame.position.set(0, 0.85, -0.45);
  archFrame.receiveShadow = true;
  scene.add(archFrame);

  // Recessed glowing inner treasure vault revealed when stone doors slide open
  const treasureChamber = new THREE.Group();
  treasureChamber.position.set(0, 0.25, -0.2);
  scene.add(treasureChamber);

  const chamberGlow = new THREE.PointLight("#ffd65c", 0, 5.5, 1.5);
  chamberGlow.position.set(0, 0.8, 0.5);
  treasureChamber.add(chamberGlow);

  const chestBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.62, 0.72),
    makeMat("#b4763c", { roughness: 0.45, metalness: 0.3 })
  );
  chestBody.position.y = -0.3;
  const chestGold = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.16, 0.76),
    makeMat("#ffd54f", { emissive: "#b45309", emissiveIntensity: 0.5, metalness: 0.65, roughness: 0.25 })
  );
  chestGold.position.y = 0.05;
  const relicOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 1),
    makeMat("#38bdf8", { emissive: "#22d3ee", emissiveIntensity: 1.1, roughness: 0.15, metalness: 0.4 })
  );
  relicOrb.position.set(0, 0.45, 0.1);
  treasureChamber.add(chestBody, chestGold, relicOrb);

  // Twin sliding heavy stone vault doors
  const leftDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.9, 0.34),
    makeMat("#566375", { roughness: 0.86 })
  );
  leftDoor.position.set(-1.05, 0.55, 0.15);
  leftDoor.receiveShadow = true;
  const rightDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.9, 0.34),
    makeMat("#566375", { roughness: 0.86 })
  );
  rightDoor.position.set(1.05, 0.55, 0.15);
  rightDoor.receiveShadow = true;
  scene.add(leftDoor, rightDoor);

  // 3 Ancient Energy Conduits & Keystone crystal on vault
  const conduitMats = [0, 1, 2].map(() =>
    makeMat("#264459", { emissive: "#0f2e3f", emissiveIntensity: 0.2, roughness: 0.25, metalness: 0.3 })
  );
  const conduitSpecs = [
    { pos: [-1.45, 1.35, 0.36], rotZ: 0.42, len: 1.45 },
    { pos: [0, 1.72, 0.36], rotZ: 0, len: 0.85 },
    { pos: [1.45, 1.35, 0.36], rotZ: -0.42, len: 1.45 }
  ];
  conduitSpecs.forEach((cs, i) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, cs.len, 8), conduitMats[i]);
    bar.position.set(...cs.pos);
    bar.rotation.z = cs.rotZ;
    scene.add(bar);
  });

  const keystoneMat = makeMat("#38bdf8", { emissive: "#0284c7", emissiveIntensity: 0.3, roughness: 0.2 });
  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), keystoneMat);
  keystone.position.set(0, 2.22, 0.42);
  scene.add(keystone);

  // 5 Meshed Bronze/Jade Gears arranged in an arched pentad
  const gearCoords = [
    [-1.72, 0.05, 0.42, "#c28d48"],
    [-0.9, 0.72, 0.42, "#5ba88f"],
    [0, 1.05, 0.44, "#e0b354"],
    [0.9, 0.72, 0.42, "#5ba88f"],
    [1.72, 0.05, 0.42, "#c28d48"]
  ];
  const gears = gearCoords.map(([gx, gy, gz, col], i) => {
    const g = createRuinsGearMesh(i, col);
    g.group.position.set(gx, gy, gz);
    g.targetRot = -(dials[i] * Math.PI) / 2;
    g.curRot = g.targetRot;
    g.rotor.rotation.z = g.curRot;

    // 12 o'clock alignment crown stone marker
    const notch = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.14, 4),
      makeMat("#7dd3fc", { emissive: "#0ea5e9", emissiveIntensity: 0.65 })
    );
    notch.position.set(gx, gy + 0.62, gz + 0.04);
    notch.rotation.z = Math.PI;
    scene.add(g.group, notch);
    return g;
  });

  // Drifting golden temple dust motes
  const moteArr = new Float32Array(120 * 3);
  for (let i = 0; i < moteArr.length; i += 3) {
    moteArr[i] = (Math.random() - 0.5) * 7.5;
    moteArr[i + 1] = -0.5 + Math.random() * 4.2;
    moteArr[i + 2] = Math.random() * 2.5;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(moteArr, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: "#fde68a", size: 0.06, transparent: true, opacity: 0.6 }));
  scene.add(motes);

  function getLitConduits() {
    return [
      dials[0] === 0 && dials[1] === 0,
      dials[2] === 0,
      dials[3] === 0 && dials[4] === 0
    ];
  }

  function syncGearVisuals() {
    const lit = getLitConduits();
    gears.forEach((g, i) => {
      g.targetRot = -(dials[i] * Math.PI) / 2;
      const aligned = dials[i] === 0;
      g.arrowMat.color.set(aligned ? "#67e8f9" : "#fde047");
      g.arrowMat.emissive.set(aligned ? "#06b6d4" : "#f59e0b");
      g.arrowMat.emissiveIntensity = aligned ? 1.15 : 0.45;
    });
    conduitMats.forEach((m, i) => {
      m.color.set(lit[i] ? "#67e8f9" : "#264459");
      m.emissive.set(lit[i] ? "#22d3ee" : "#0f2e3f");
      m.emissiveIntensity = lit[i] ? 1.3 : 0.2;
    });
    const litCount = lit.filter(Boolean).length;
    keystoneMat.emissiveIntensity = 0.3 + litCount * 0.45;
    return litCount;
  }

  function spawnPopup(worldPos, text, color) {
    const pop = createPopupSprite(text, color);
    pop.sprite.position.copy(worldPos).add(new THREE.Vector3(0, 0.55, 0.2));
    scene.add(pop.sprite);
    popups.push({ pop, life: 0.9 });
  }

  function refreshHud() {
    if (closed) return;
    const litCount = syncGearVisuals();
    titleEl.textContent = t(unlocked ? "遗迹石门已开启！" : "古代齿轮封印门");
    energyEl.textContent = t("⚡ 体力 {cur}/{cap}（已消耗 ⚡{cost}）", {
      cur: energy,
      cap: energyCap,
      cost: energyCost
    });
    conduitsEl.textContent = t("能量回路 {lit}/3", { lit: litCount });
    movesEl.textContent = t("已调整 {moves} 步", { moves });
    hintEl.textContent = t(statusState.key, statusState.params || {});
    shortTipEl.textContent = t("对齐全部 5 座古代齿轮（⬆️）开启宝库");
    resetBtn.textContent = "↺ " + t("重置机关");
    resetBtn.disabled = unlocked;
    exitBtn.textContent = "← " + t("返回浮岛");
  }

  function clickGear(idx) {
    if (closed || unlocked || window.SDK_MANAGER?.isPaused?.()) return;
    rotateAt(dials, idx);
    moves++;
    const worldPos = gears[idx].group.position;
    if (dials.every((d) => d === 0)) {
      unlocked = true;
      sfx("hydraulic");
      setTimeout(() => { if (!closed) sfx("victory"); }, 220);
      window.SDK_MANAGER?.happytime?.();
      spawnPopup(worldPos, t("🏛️ 封印解除！"), "#86efac");
      statusState = { key: "咔哒！齿轮全部对齐，遗迹石门轰然开启！", params: null };
      refreshHud();
      setTimeout(() => {
        if (!closed) {
          cleanup();
          onResult?.({ success: true, moves });
        }
      }, 1150);
    } else {
      sfx("unlatch");
      spawnPopup(worldPos, t("⚙ 齿轮联动"), "#fde68a");
      statusState = { key: "齿轮啮合转动，继续对齐剩余箭头。", params: null };
      refreshHud();
    }
  }

  resetBtn.onclick = () => {
    if (closed || unlocked) return;
    sfx("click");
    dials = [...initialDials];
    moves = 0;
    statusState = { key: "机关已复原，重新尝试对齐 5 个齿轮。", params: null };
    refreshHud();
  };

  exitBtn.onclick = () => {
    if (closed) return;
    cleanup();
    onExit?.();
  };

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hitMeshes = gears.map((g) => g.hitMesh);
  let downPos = null;
  const onPointerDown = (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (!downPos || closed || unlocked || !renderer) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 8) return; // Dragging orbited temple camera
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    if (hits.length) {
      clickGear(hits[0].object.userData.gearIndex);
    }
  };
  renderer?.domElement.addEventListener("pointerdown", onPointerDown);
  renderer?.domElement.addEventListener("pointerup", onPointerUp);

  let initialMobile = null;
  function resize() {
    if (!renderer || closed) return;
    const w = Math.max(1, shell.clientWidth);
    const h = Math.max(1, shell.clientHeight);
    const isMobile = w < 600;
    camera.aspect = w / h;
    if (initialMobile !== isMobile) {
      initialMobile = isMobile;
      camera.position.set(0, 1.35, isMobile ? 7.9 : 6.4);
      controls?.update();
    }
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  ro = new ResizeObserver(resize);
  ro.observe(shell);
  resize();

  let prev = performance.now();
  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const sec = now * 0.001;

    gears.forEach((g) => {
      let diff = g.targetRot - g.curRot;
      // Always step smoothly clockwise visually when target increments
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      g.curRot += diff * Math.min(1, dt * 14);
      g.rotor.rotation.z = g.curRot;
    });

    keystone.rotation.y += dt * 1.1;
    relicOrb.rotation.y += dt * 1.8;
    relicOrb.position.y = 0.45 + Math.sin(sec * 2.4) * 0.06;

    brazierLights.forEach((b) => {
      const flicker = 2.5 + Math.sin(sec * 9 + b.phase) * 0.45;
      b.pt.intensity = flicker;
      b.flame.scale.setScalar(0.9 + Math.sin(sec * 12 + b.phase) * 0.14);
    });

    if (unlocked && doorOpen < 1) {
      doorOpen = Math.min(1, doorOpen + dt * 1.3);
      leftDoor.position.x = -1.05 - doorOpen * 1.45;
      rightDoor.position.x = 1.05 + doorOpen * 1.45;
      chamberGlow.intensity = doorOpen * 4.5;
      controls?.target.set(Math.sin(sec * 42) * (1 - doorOpen) * 0.05, 0.65, 0);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.life -= dt;
      p.pop.sprite.position.y += dt * 0.5;
      p.pop.sprite.material.opacity = Math.max(0, p.life);
      if (p.life <= 0) {
        scene.remove(p.pop.sprite);
        p.pop.dispose();
        popups.splice(i, 1);
      }
    }

    controls?.update();
    renderer?.render(scene, camera);
  }
  rafId = requestAnimationFrame(animate);

  unsubLang = window.I18N?.onLangChange?.(refreshHud);
  refreshHud();

  function cleanup() {
    if (closed) return;
    closed = true;
    unsubLang?.();
    renderer?.domElement.removeEventListener("pointerdown", onPointerDown);
    renderer?.domElement.removeEventListener("pointerup", onPointerUp);
    popups.forEach((p) => { scene.remove(p.pop.sprite); p.pop.dispose(); });
    popups.length = 0;
    delete container._ruinsApi;
    disposeScene3D({ renderer, scene, controls, rafId, resizeObserver: ro });
  }

  container._ruinsApi = {
    getState: () => ({
      dials: [...dials],
      coupled: RUINS_COUPLED,
      unlocked,
      moves,
      litCount: getLitConduits().filter(Boolean).length
    }),
    getGearScreenPos: (i) => {
      if (!renderer || !gears[i]) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      const v = gears[i].group.position.clone().project(camera);
      return {
        x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-v.y * 0.5 + 0.5) * rect.height
      };
    },
    clickGear
  };

  return {
    refreshLang: refreshHud,
    dispose: cleanup
  };
}

window.REGION_EXPLORATION = { mountCoast, mountRuins };
