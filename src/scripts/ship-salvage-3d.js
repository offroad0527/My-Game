/**
 * Screw-Jam inspired Three.js 3D Spaceship Disassembly mini-game.
 * Unscrew colored 3D bolts into active color boxes (plus 5 buffer holes) to pop outer armor plates
 * and harvest glowing 3D spaceship components into the player's backpack!
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  makeMat,
  createRenderer,
  createPopupSprite,
  disposeScene3D
} from "./scene3d-shared.js?v=cg-v5";

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);

const COLORS = [
  { id: "red", hex: "#ef5350", name: "红" },
  { id: "blue", hex: "#42a5f5", name: "蓝" },
  { id: "gold", hex: "#ffca28", name: "金" },
  { id: "green", hex: "#66bb6a", name: "绿" }
];

const CORE_SPECS = [
  { key: "plasmaCore", name: "离子炮芯", emoji: "🔫", color: "#ff7256" },
  { key: "titaniumPlate", name: "钛合金板", emoji: "🛡️", color: "#80d4ff" },
  { key: "warpCoil", name: "曲速能量环", emoji: "⚡", color: "#ffe066" },
  { key: "alloyBeam", name: "星际合金梁", emoji: "🪵", color: "#88e69a" }
];

const SHIP_TYPES = [
  { id: "star-scout", name: "星际侦察艇", hullColor: "#5e7ea8", accentColor: "#d9e7f5" },
  { id: "cargo-hauler", name: "陨石货运舰", hullColor: "#7e689c", accentColor: "#f0dfb6" },
  { id: "saucer-cruiser", name: "外星幽浮碟", hullColor: "#46897f", accentColor: "#bdf2df" }
];

function createBoltMesh(colorHex) {
  const g = new THREE.Group();
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.16, 0.14, 12),
    makeMat(colorHex, { roughness: 0.35, metalness: 0.2 })
  );
  cap.position.y = 0.09;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.18, 8),
    makeMat("#d4dde6", { metalness: 0.55 })
  );
  shaft.position.y = -0.02;
  // Cross + screw slot
  const slotMat = makeMat("#2a2024", { roughness: 0.9 });
  const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.045), slotMat);
  bar1.position.y = 0.16;
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.03, 0.2), slotMat);
  bar2.position.y = 0.16;
  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 8, 6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitSphere.position.y = 0.08;
  g.add(cap, shaft, bar1, bar2, hitSphere);
  return { group: g, hitMesh: hitSphere };
}

function createCoreMesh(spec) {
  const g = new THREE.Group();
  let mainMesh;
  if (spec.key === "plasmaCore") {
    mainMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), makeMat(spec.color, { emissive: spec.color, emissiveIntensity: 0.55, metalness: 0.3 }));
  } else if (spec.key === "titaniumPlate") {
    mainMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.36), makeMat(spec.color, { emissive: "#226688", emissiveIntensity: 0.45, metalness: 0.5 }));
  } else if (spec.key === "warpCoil") {
    mainMesh = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 16), makeMat(spec.color, { emissive: "#b38000", emissiveIntensity: 0.55, metalness: 0.4 }));
    mainMesh.rotation.x = Math.PI / 2;
  } else {
    mainMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.48, 8), makeMat(spec.color, { emissive: "#267a3a", emissiveIntensity: 0.45, metalness: 0.4 }));
    mainMesh.rotation.z = Math.PI / 2;
  }
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.4, 16),
    makeMat("#fff4a8", { emissive: "#ffd54f", emissiveIntensity: 0.6, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.14;
  ring.visible = false;

  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 8, 6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  g.add(mainMesh, ring, hitSphere);
  return { group: g, mainMesh, ring, hitMesh: hitSphere };
}

function mount({ container, shipIndex = 0, starsCount = 0, onResult, onSkip }) {
  window.ISLAND_MAP?.setPaused?.(true);

  const shipType = SHIP_TYPES[((shipIndex % SHIP_TYPES.length) + SHIP_TYPES.length) % SHIP_TYPES.length];

  container.innerHTML =
    '<div class="scene3d-shell salvage-3d-wrap" data-collected="0" data-combo="0">' +
      '<div class="salvage-top-hud">' +
        '<div class="hud3d-pill" style="justify-content:space-between;width:100%;max-width:760px">' +
          '<b id="salvage-ship-title">🚀 ' + t(shipType.name) + "</b>" +
          '<span id="salvage-combo" class="salvage-combo-badge"></span>' +
          '<span id="salvage-backpack">🎒 0/4</span>' +
        "</div>" +
        '<div id="salvage-boxes" class="salvage-boxes"></div>' +
        '<div id="salvage-buffer" class="salvage-buffer"></div>' +
      "</div>" +
      '<div class="hud3d-bottom">' +
        '<div class="hud3d-hint-chip" id="salvage-hint">' + t("拖动旋转 3D 飞船！拧下彩色螺栓拆掉护板，露出并点击发光飞船配件放入背包。") + "</div>" +
        '<div class="hud3d-bar">' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            '<button id="salvage-magnet" class="hud3d-ghost-btn"></button>' +
            '<button id="salvage-clear-buf" class="hud3d-ghost-btn"></button>' +
            '<button id="item-skip" class="hud3d-ghost-btn"></button>' +
          "</div>" +
          '<button id="salvage-leave" class="primary-button"></button>' +
        "</div>" +
      "</div>" +
    "</div>";

  const wrap = container.querySelector(".salvage-3d-wrap");
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#182942");
  scene.fog = new THREE.Fog("#182942", 10, 26);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
  camera.position.set(3.8, 3.3, 4.6);

  let renderer = null;
  try {
    renderer = createRenderer(wrap, "scene3d-canvas salvage-3d-canvas");
    wrap.prepend(renderer.domElement);
  } catch (err) {
    console.error("Salvage 3D WebGL unavailable:", err);
  }

  const controls = renderer ? new OrbitControls(camera, renderer.domElement) : null;
  if (controls) {
    controls.target.set(0, 0.45, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = 1.65;
    controls.update();
  }

  scene.add(new THREE.HemisphereLight("#e8f4ff", "#25344a", 1.8));
  const key = new THREE.DirectionalLight("#fff1d0", 2.8);
  key.position.set(4, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);

  // Studio pedestal beneath derelict ship
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.55, 0.22, 24),
    makeMat("#21344f", { metalness: 0.25, roughness: 0.65 })
  );
  pad.position.y = -0.82;
  pad.receiveShadow = true;
  scene.add(pad);

  const shipGroup = new THREE.Group();
  shipGroup.position.y = 0.45;
  scene.add(shipGroup);

  // Ship inner chassis according to variant
  const hullMat = makeMat(shipType.hullColor, { metalness: 0.25, roughness: 0.55 });
  const accentMat = makeMat(shipType.accentColor, { metalness: 0.2, roughness: 0.45 });
  if (shipType.id === "star-scout") {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.78, 2.8, 8), hullMat);
    body.rotation.x = Math.PI / 2;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.95, 8), accentMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 1.85;
    shipGroup.add(body, nose);
  } else if (shipType.id === "cargo-hauler") {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.0, 2.7), hullMat);
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.85), accentMat);
    cockpit.position.set(0, 0.62, 0.95);
    shipGroup.add(body, cockpit);
  } else {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 0.58, 16), hullMat);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), makeMat("#7ee0ff", { transparent: true, opacity: 0.72 }));
    dome.position.y = 0.26;
    shipGroup.add(disc, dome);
  }

  // 4 Armor Plates + 4 Core Parts underneath + 12 Colored Bolts (3 per plate, balanced 3 of each color total!)
  const plateConfigs = [
    { id: 0, pos: [0, 0.78, 0], size: [1.35, 0.14, 1.35], normal: [0, 1, 0], boltOffsets: [[-0.48, 0.12, -0.42], [0.48, 0.12, -0.42], [0, 0.12, 0.48]], colors: ["red", "blue", "gold"] },
    { id: 1, pos: [-1.18, 0.08, 0], size: [0.16, 0.95, 1.55], normal: [-1, 0, 0], boltOffsets: [[-0.12, 0.3, -0.5], [-0.12, 0.3, 0.5], [-0.12, -0.32, 0]], colors: ["red", "green", "blue"] },
    { id: 2, pos: [1.18, 0.08, 0], size: [0.16, 0.95, 1.55], normal: [1, 0, 0], boltOffsets: [[0.12, 0.3, -0.5], [0.12, 0.3, 0.5], [0.12, -0.32, 0]], colors: ["gold", "green", "red"] },
    { id: 3, pos: [0, 0.08, 1.38], size: [1.22, 0.88, 0.16], normal: [0, 0, 1], boltOffsets: [[-0.42, 0.25, 0.12], [0.42, 0.25, 0.12], [0, -0.26, 0.12]], colors: ["blue", "gold", "green"] }
  ];

  const fxGroup = new THREE.Group();
  scene.add(fxGroup);
  const popupGroup = new THREE.Group();
  scene.add(popupGroup);

  const flyingFX = [];
  const activePopups = [];
  const bolts = [];
  const cores = [];
  const plates = [];

  plateConfigs.forEach((cfg, idx) => {
    // Hidden Core Component nestled inside bay beneath plate
    const spec = CORE_SPECS[idx];
    const coreModel = createCoreMesh(spec);
    const corePos = new THREE.Vector3(cfg.pos[0] * 0.72, cfg.pos[1] * 0.72, cfg.pos[2] * 0.72);
    coreModel.group.position.copy(corePos);
    coreModel.hitMesh.userData = { targetKind: "core", id: idx };
    shipGroup.add(coreModel.group);
    cores.push({ id: idx, spec, plateId: idx, unlocked: false, collected: false, basePos: corePos.clone(), ...coreModel });

    // Protective outer Armor Plate blocking the core
    const plateMesh = new THREE.Mesh(
      new THREE.BoxGeometry(...cfg.size),
      makeMat(idx % 2 === 0 ? "#8da5be" : "#c79a6b", { roughness: 0.55, metalness: 0.28 })
    );
    plateMesh.position.set(...cfg.pos);
    plateMesh.castShadow = true;
    shipGroup.add(plateMesh);
    const plateObj = { id: idx, mesh: plateMesh, normal: new THREE.Vector3(...cfg.normal), detached: false, flyLife: 0 };
    plates.push(plateObj);

    // 3 colored bolts pinning this plate
    const rotQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), plateObj.normal);
    cfg.boltOffsets.forEach((off, bIdx) => {
      const colId = cfg.colors[bIdx];
      const colSpec = COLORS.find((c) => c.id === colId);
      const bm = createBoltMesh(colSpec.hex);
      bm.group.position.set(cfg.pos[0] + off[0], cfg.pos[1] + off[1], cfg.pos[2] + off[2]);
      bm.group.quaternion.copy(rotQ);
      bm.hitMesh.userData = { targetKind: "bolt", id: bolts.length };
      shipGroup.add(bm.group);
      bolts.push({
        id: bolts.length,
        color: colId,
        colorHex: colSpec.hex,
        plateId: idx,
        normal: plateObj.normal.clone(),
        removed: false,
        ...bm
      });
    });
  });

  // Screw-Jam Box Queue + 5 Buffer Holes + Boosters
  const boxQueue = ["red", "blue", "gold", "green"];
  let boxes = [
    { color: boxQueue.shift(), filled: 0 },
    { color: boxQueue.shift(), filled: 0 }
  ];
  let buffer = []; // max 5 bolt colors
  let magnetCharges = 1;
  let clearCharges = 1;
  let combo = 0;
  let bonusStars = 0;
  const collectedParts = [];
  let closed = false;
  let rafId = 0;
  let hintState = { key: "拖动旋转 3D 飞船！拧下彩色螺栓拆掉护板，露出并点击发光飞船配件放入背包。" };

  function addPopup3D(pos, text, color = "#fff9d6") {
    const p = createPopupSprite(text, color);
    p.sprite.position.copy(pos).add(new THREE.Vector3(0, 0.85, 0));
    popupGroup.add(p.sprite);
    activePopups.push({ ...p, life: 1.0 });
  }

  function setHint(key, params) {
    hintState = { key, params };
    const el = wrap.querySelector("#salvage-hint");
    if (el) el.textContent = t(key, params);
  }

  function refreshHud() {
    if (closed) return;
    const boxesEl = wrap.querySelector("#salvage-boxes");
    const bufEl = wrap.querySelector("#salvage-buffer");
    const bagEl = wrap.querySelector("#salvage-backpack");
    const comboEl = wrap.querySelector("#salvage-combo");
    const magBtn = wrap.querySelector("#salvage-magnet");
    const clrBtn = wrap.querySelector("#salvage-clear-buf");
    const leaveBtn = wrap.querySelector("#salvage-leave");
    const skipBtn = wrap.querySelector("#item-skip");

    if (boxesEl) {
      boxesEl.innerHTML = boxes.map((box) => {
        if (!box) return '<div class="salvage-box is-empty">✓</div>';
        const c = COLORS.find((x) => x.id === box.color);
        return '<div class="salvage-box" style="--box-color:' + c.hex + '">' +
          '<small>' + t(c.name) + "</small>" +
          '<div class="salvage-dots">' +
            [0, 1, 2].map((d) => '<span class="salvage-dot ' + (d < box.filled ? "is-filled" : "") + '"></span>').join("") +
          "</div>" +
        "</div>";
      }).join("");
    }
    if (bufEl) {
      bufEl.innerHTML = Array.from({ length: 5 }, (_, i) => {
        const col = buffer[i];
        const c = col ? COLORS.find((x) => x.id === col) : null;
        return '<span class="salvage-hole ' + (c ? "has-bolt" : "") + '" style="' + (c ? "--bolt-color:" + c.hex : "") + '">' + (c ? "✚" : "") + "</span>";
      }).join("");
    }
    if (bagEl) {
      const icons = collectedParts.map((k) => CORE_SPECS.find((s) => s.key === k)?.emoji || "").join(" ");
      bagEl.textContent = "🎒 " + collectedParts.length + "/4 " + icons;
    }
    if (comboEl) {
      comboEl.textContent = combo > 1 ? t("连击 ×{combo}", { combo }) : "";
    }
    if (magBtn) {
      magBtn.disabled = magnetCharges <= 0 || bolts.every((b) => b.removed);
      magBtn.textContent = "🧲 " + t("磁吸螺栓 (×{n})", { n: magnetCharges });
    }
    if (clrBtn) {
      clrBtn.disabled = clearCharges <= 0 || buffer.length === 0;
      clrBtn.textContent = "🧹 " + t("清空暂存 (×{n})", { n: clearCharges });
    }
    if (leaveBtn) {
      leaveBtn.textContent = collectedParts.length >= 4
        ? "✨ " + t("全部拆完，带着配件返回！")
        : t("带走已拆配件返回 ({n}/4)", { n: collectedParts.length });
    }
    if (skipBtn) {
      skipBtn.textContent = t("用 3 颗星跳过本关");
      skipBtn.disabled = starsCount < 3 || collectedParts.length >= 4;
    }
    wrap.dataset.collected = String(collectedParts.length);
    wrap.dataset.combo = String(combo);
  }

  function flushBufferMatches() {
    let moved = true;
    while (moved) {
      moved = false;
      for (let i = 0; i < buffer.length; i++) {
        const idx = boxes.findIndex((b) => b && b.color === buffer[i] && b.filled < 3);
        if (idx >= 0) {
          boxes[idx].filled++;
          buffer.splice(i, 1);
          combo++;
          moved = true;
          if (boxes[idx].filled >= 3) {
            bonusStars++;
            sfx("victory");
            boxes[idx] = boxQueue.length ? { color: boxQueue.shift(), filled: 0 } : null;
          }
          break;
        }
      }
    }
  }

  function checkArmorDetachment(plateId) {
    const plate = plates[plateId];
    if (!plate || plate.detached) return;
    const remain = bolts.some((b) => b.plateId === plateId && !b.removed);
    if (!remain) {
      plate.detached = true;
      plate.flyLife = 1.0;
      sfx("assemble");
      const core = cores.find((c) => c.plateId === plateId);
      if (core) {
        core.unlocked = true;
        core.ring.visible = true;
        addPopup3D(core.basePos, "🔓 " + core.spec.emoji, "#a8ffcb");
        setHint("护板已卸下！点击暴露的发光「{name}」装入背包。", { name: t(core.spec.name) });
      }
    }
  }

  function unscrewBolt(bolt) {
    if (bolt.removed || closed) return;
    const matchBoxIdx = boxes.findIndex((b) => b && b.color === bolt.color && b.filled < 3);
    if (matchBoxIdx < 0 && buffer.length >= 5) {
      sfx("error");
      setHint("暂存孔已满 (5/5)！请拧下与顶部盒子同色的螺栓，或使用磁吸/清空道具。");
      return;
    }
    bolt.removed = true;
    // Animate bolt spinning out along its normal
    const startPos = bolt.group.position.clone();
    flyingFX.push({ kind: "bolt", mesh: bolt.group, normal: bolt.normal.clone(), startPos, life: 1.0 });
    sfx("dismantle");

    if (matchBoxIdx >= 0) {
      boxes[matchBoxIdx].filled++;
      combo++;
      if (boxes[matchBoxIdx].filled >= 3) {
        bonusStars++;
        sfx("victory");
        addPopup3D(startPos, "📦 +1 ★", "#ffe875");
        boxes[matchBoxIdx] = boxQueue.length ? { color: boxQueue.shift(), filled: 0 } : null;
        flushBufferMatches();
      } else {
        setHint("漂亮！同色螺栓已装入收集盒（连击 ×{combo}）。", { combo });
      }
    } else {
      combo = 0;
      buffer.push(bolt.color);
      setHint("螺栓暂存至空孔（{used}/5），凑齐同色盒自动收回。", { used: buffer.length });
    }
    checkArmorDetachment(bolt.plateId);
    refreshHud();
  }

  function collectCore(core) {
    if (core.collected || closed) return;
    if (!core.unlocked) {
      sfx("error");
      addPopup3D(core.basePos, "🔒", "#ffb499");
      setHint("该「{name}」被外层护板挡住了！先拧下护板上的彩色螺栓。", { name: t(core.spec.name) });
      return;
    }
    core.collected = true;
    core.ring.visible = false;
    collectedParts.push(core.spec.key);
    flyingFX.push({ kind: "core", mesh: core.group, life: 1.0 });
    sfx("victory");
    addPopup3D(core.basePos, "+1 " + core.spec.emoji, "#a8ffcb");
    setHint("成功拆解「{name}」并放入背包！可用于打造飞船武器、家园家具和修复浮岛。", { name: t(core.spec.name) });
    refreshHud();
  }

  function finishSalvage(skipped = false) {
    if (closed) return;
    dispose();
    onResult({ parts: collectedParts, bonusStars, skipped });
  }

  // Boosters & Actions
  wrap.querySelector("#salvage-magnet").onclick = () => {
    if (magnetCharges <= 0 || closed) return;
    const activeCols = boxes.filter(Boolean).map((b) => b.color);
    const target = bolts.find((b) => !b.removed && activeCols.includes(b.color)) || bolts.find((b) => !b.removed);
    if (!target) return;
    magnetCharges--;
    sfx("assemble");
    unscrewBolt(target);
  };
  wrap.querySelector("#salvage-clear-buf").onclick = () => {
    if (clearCharges <= 0 || !buffer.length || closed) return;
    clearCharges--;
    buffer = [];
    sfx("click");
    setHint("暂存孔已清空！继续拆解飞船螺栓。");
    refreshHud();
  };
  wrap.querySelector("#salvage-leave").onclick = () => {
    sfx("click");
    finishSalvage(false);
  };
  wrap.querySelector("#item-skip").onclick = () => {
    if (starsCount < 3 || closed) return;
    dispose();
    onSkip?.();
  };

  // Drag vs Tap Raycasting
  const canvasEl = renderer?.domElement;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;

  const onPointerDown = (e) => { downPos = { x: e.clientX, y: e.clientY }; };
  const onPointerUp = (e) => {
    if (closed || !downPos || !canvasEl) return;
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) {
      downPos = null;
      return;
    }
    downPos = null;
    const rect = canvasEl.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);

    const targets = [
      ...bolts.filter((b) => !b.removed).map((b) => b.hitMesh),
      ...cores.filter((c) => !c.collected).map((c) => c.hitMesh)
    ];
    const hits = raycaster.intersectObjects(targets, false);
    if (!hits.length) return;
    const meta = hits[0].object.userData;
    if (meta.targetKind === "bolt") {
      const bolt = bolts.find((b) => b.id === meta.id);
      if (bolt) unscrewBolt(bolt);
    } else if (meta.targetKind === "core") {
      const core = cores.find((c) => c.id === meta.id);
      if (core) collectCore(core);
    }
  };
  canvasEl?.addEventListener("pointerdown", onPointerDown);
  canvasEl?.addEventListener("pointerup", onPointerUp);

  function resize() {
    if (!renderer || !wrap) return;
    const w = Math.max(1, wrap.clientWidth);
    const h = Math.max(1, wrap.clientHeight);
    camera.aspect = w / h;
    camera.fov = w < 620 ? 48 : 38;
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
    controls?.update();

    // Pulse unlocked core parts
    cores.forEach((c) => {
      if (!c.collected && c.unlocked) {
        c.mainMesh.rotation.y += 0.03;
        c.ring.scale.setScalar(1 + Math.sin(timeSec * 5 + c.id) * 0.12);
      }
    });

    // Detached armor plates fly off
    plates.forEach((p) => {
      if (p.detached && p.flyLife > 0) {
        p.flyLife = Math.max(0, p.flyLife - dt * 1.4);
        p.mesh.position.addScaledVector(p.normal, 0.14);
        p.mesh.position.y += 0.05;
        p.mesh.rotation.x += 0.08;
        p.mesh.rotation.z += 0.06;
        p.mesh.scale.setScalar(Math.max(0.01, p.flyLife));
        if (p.flyLife <= 0) p.mesh.visible = false;
      }
    });

    // Unscrewed bolts & collected cores fly up
    for (let i = flyingFX.length - 1; i >= 0; i--) {
      const fx = flyingFX[i];
      fx.life -= dt * 2.2;
      if (fx.kind === "bolt") {
        fx.mesh.position.addScaledVector(fx.normal, 0.12);
        fx.mesh.rotateY(0.35);
      } else {
        fx.mesh.position.y += 0.14;
      }
      fx.mesh.scale.setScalar(Math.max(0.01, fx.life));
      if (fx.life <= 0) {
        fx.mesh.visible = false;
        flyingFX.splice(i, 1);
      }
    }

    // Popups
    for (let i = activePopups.length - 1; i >= 0; i--) {
      const pop = activePopups[i];
      pop.sprite.position.y += 0.015;
      pop.life -= 0.022;
      pop.sprite.material.opacity = Math.max(0, pop.life);
      if (pop.life <= 0) {
        popupGroup.remove(pop.sprite);
        pop.dispose();
        activePopups.splice(i, 1);
      }
    }

    renderer?.render(scene, camera);
  }

  // Pure read-only screen projection helper for E2E & accessibility
  wrap._salvageApi = {
    getTargetPoints() {
      if (!canvasEl) return [];
      const rect = canvasEl.getBoundingClientRect();
      const project = (obj) => {
        const wPos = new THREE.Vector3();
        obj.getWorldPosition(wPos);
        const v = wPos.project(camera);
        return {
          x: rect.left + ((v.x + 1) / 2) * rect.width,
          y: rect.top + ((-v.y + 1) / 2) * rect.height
        };
      };
      return [
        ...bolts.filter((b) => !b.removed).map((b) => ({ kind: "bolt", id: String(b.id), color: b.color, plateId: b.plateId, ...project(b.group) })),
        ...cores.filter((c) => !c.collected).map((c) => ({ kind: "core", id: String(c.id), key: c.spec.key, unlocked: c.unlocked, ...project(c.group) }))
      ];
    },
    getActiveBoxColors() {
      return boxes.filter(Boolean).map((b) => b.color);
    }
  };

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
        () => canvasEl?.removeEventListener("pointerup", onPointerUp)
      ]
    });
  }

  refreshHud();
  rafId = requestAnimationFrame(animate);

  return {
    dispose,
    refreshLang() {
      const title = wrap.querySelector("#salvage-ship-title");
      if (title) title.textContent = "🚀 " + t(shipType.name);
      setHint(hintState.key, hintState.params);
      refreshHud();
    }
  };
}

window.SHIP_SALVAGE_3D = { mount };
