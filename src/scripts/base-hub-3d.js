/* Fullscreen interactive 3D Star Base & Command Console: upgrade facilities, browse Planet Codex, and launch into workshops. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  makeMat,
  createRenderer,
  applyDioramaEnv,
  createPopupSprite,
  disposeScene3D
} from "./scene3d-shared.js?v=cg-v19";

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);

function buildCoreTower(level, style) {
  const g = new THREE.Group();
  const roofHex = ({ teal: "#38bdf8", rose: "#fb7185", violet: "#a78bfa" })[style] || "#38bdf8";
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.95, 0.24, 12),
    makeMat("#334155", { metalness: 0.45, roughness: 0.4 })
  );
  ring.position.y = 0.12;
  ring.receiveShadow = true;
  g.add(ring);

  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.55, 0.14, 12),
    makeMat("#e2e8f0", { roughness: 0.65 })
  );
  deck.position.y = 0.26;
  g.add(deck);

  if (level <= 0) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 1.1), makeMat("#94a3b8"));
    pad.position.y = 0.42;
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 1.1, 8),
      makeMat("#f59e0b", { emissive: "#f59e0b", emissiveIntensity: 0.6 })
    );
    beacon.position.y = 0.9;
    g.add(pad, beacon);
    return g;
  }

  const h = 0.95 + level * 0.24;
  const bodyColor = ["", "#cbd5e1", "#bae6fd", "#ddd6fe", "#fde68a", "#fef08a"][level] || "#bae6fd";
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.98, h, 8),
    makeMat(bodyColor, { roughness: 0.45, metalness: 0.25 })
  );
  tower.position.y = 0.33 + h * 0.5;
  tower.castShadow = true;
  g.add(tower);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    makeMat(roofHex, { emissive: roofHex, emissiveIntensity: 0.22, roughness: 0.35 })
  );
  dome.position.y = 0.32 + h;
  g.add(dome);

  const spire = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24 + level * 0.03, 0),
    new THREE.MeshStandardMaterial({ color: "#fde047", emissive: "#f59e0b", emissiveIntensity: 1.0, roughness: 0.2 })
  );
  spire.position.y = 0.85 + h + level * 0.05;
  spire.userData.spinSpire = true;
  g.add(spire);

  if (level >= 3) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.045, 8, 28),
      new THREE.MeshStandardMaterial({ color: "#7dd3fc", emissive: "#0ea5e9", emissiveIntensity: 0.9, roughness: 0.2 })
    );
    halo.rotation.x = Math.PI / 2 - 0.2;
    halo.position.y = 0.55 + h * 0.72;
    halo.userData.halo = true;
    g.add(halo);
  }
  return g;
}

function makeFacilityLabel(icon, labelKey) {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 56;
  const c2 = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const redraw = () => {
    c2.clearRect(0, 0, 240, 56);
    c2.fillStyle = "rgba(15, 29, 50, 0.88)";
    c2.strokeStyle = "#7dd3fc";
    c2.lineWidth = 3;
    c2.beginPath();
    c2.roundRect(4, 4, 232, 48, 18);
    c2.fill();
    c2.stroke();
    c2.fillStyle = "#f8fafc";
    c2.font = "700 20px system-ui, sans-serif";
    c2.textAlign = "center";
    c2.textBaseline = "middle";
    c2.fillText(`${icon} ${t(labelKey)}`, 120, 29, 214);
    tex.needsUpdate = true;
  };
  redraw();
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(1.85, 0.44, 1);
  sprite.position.y = 1.65;
  return { sprite, redraw };
}

function buildFacilityPad(id, pos, accent, icon, labelKey, facLevel = 0) {
  const g = new THREE.Group();
  g.position.set(pos[0], 0, pos[1]);
  g.userData.facility = id;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.15, 0.24, 10),
    makeMat("#1e293b", { roughness: 0.65, metalness: 0.35 })
  );
  base.position.y = 0.12;
  g.add(base);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.055, 8, 24),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.55 + facLevel * 0.2, roughness: 0.25 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.25;
  g.add(ring);

  const scale = 0.88 + facLevel * 0.12;
  const prop = new THREE.Group();
  prop.scale.setScalar(scale);

  if (id === "forge") {
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.48), makeMat("#f59e0b", { metalness: 0.45 }));
    anvil.position.y = 0.42;
    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 6, 12), makeMat("#fde047", { emissive: "#d97706", emissiveIntensity: 0.6 }));
    gear.position.y = 0.92;
    gear.userData.spinProp = true;
    prop.add(anvil, gear);
  } else if (id === "hangar") {
    const hull = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 8), makeMat("#e2e8f0", { metalness: 0.45 }));
    hull.rotation.x = Math.PI / 2;
    hull.position.y = 0.62;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.36), makeMat("#38bdf8", { emissive: "#0284c7", emissiveIntensity: 0.45 }));
    wing.position.y = 0.58;
    prop.add(hull, wing);
  } else if (id === "greenhouse") {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: "#86efac", transparent: true, opacity: 0.45, roughness: 0.18 })
    );
    dome.position.y = 0.24;
    const tree = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 7), makeMat("#22c55e"));
    tree.position.y = 0.55;
    prop.add(dome, tree);
  } else if (id === "arcade") {
    const die = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), makeMat("#fffbeb", { roughness: 0.3 }));
    die.position.y = 0.72;
    die.userData.spinDie = true;
    prop.add(die);
  } else {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.24, 8), makeMat("#f9a8d4"));
    plinth.position.y = 0.36;
    const tree = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), makeMat("#ec4899", { emissive: "#be185d", emissiveIntensity: 0.35 }));
    tree.position.y = 0.78;
    prop.add(plinth, tree);
  }

  g.add(prop);
  const { sprite, redraw } = makeFacilityLabel(icon, labelKey);
  g.add(sprite);
  return { group: g, redraw };
}

export function mount({ container, ctx, initialTab = null, onClose }) {
  const { t: tr, sfx: sound, getJourney, getIslandCurHp, getIslandMaxHp, C } = ctx;
  const tFn = tr || t;

  container.innerHTML =
    '<div class="base3d-wrap">' +
      '<div class="base3d-canvas-host" id="base3d-host"></div>' +
      '<div class="base3d-top">' +
        '<div class="base3d-title"><b id="base3d-title-txt"></b><small id="base3d-sub-txt"></small></div>' +
        '<button type="button" id="base3d-exit-btn" class="primary-button">🚀 ' + tFn("返回拓荒星") + '</button>' +
      '</div>' +
      '<div class="base3d-drawer" id="base3d-drawer" hidden></div>' +
      '<div class="base3d-dock" id="base3d-dock"></div>' +
    '</div>';

  const host = container.querySelector("#base3d-host");
  const drawerEl = container.querySelector("#base3d-drawer");
  const dockEl = container.querySelector("#base3d-dock");
  const titleTxt = container.querySelector("#base3d-title-txt");
  const subTxt = container.querySelector("#base3d-sub-txt");
  const exitBtn = container.querySelector("#base3d-exit-btn");

  let renderer;
  try {
    renderer = createRenderer(host, "base3d-canvas");
  } catch {
    renderer = null;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b172c");
  scene.fog = new THREE.FogExp2("#0b172c", 0.025);
  if (renderer) applyDioramaEnv(renderer, scene, { intensity: 0.78, bg: "#0d1b34" });

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.set(0, 8.2, 11.2);
  let controls = null;
  if (renderer) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.7, 0);
    controls.minDistance = 6.5;
    controls.maxDistance = 17.5;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.25;
  }

  const hemi = new THREE.HemisphereLight("#dbeafe", "#1e293b", 1.45);
  const key = new THREE.DirectionalLight("#fff1d6", 2.6);
  key.position.set(-6, 12, 8);
  const rim = new THREE.DirectionalLight("#38bdf8", 1.1);
  rim.position.set(8, 5, -8);
  scene.add(hemi, key, rim);

  // Starry cosmic platform disc
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(6.2, 5.4, 0.45, 24),
    makeMat("#1b2b48", { roughness: 0.75, metalness: 0.25 })
  );
  platform.position.y = -0.25;
  scene.add(platform);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(6.15, 0.08, 8, 48),
    new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: "#0284c7", emissiveIntensity: 0.75, roughness: 0.3 })
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = -0.02;
  scene.add(outerRing);

  const starPositions = [];
  for (let i = 0; i < 160; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 10 + Math.random() * 16;
    starPositions.push(Math.cos(a) * r, -2 + Math.random() * 14, Math.sin(a) * r);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#bae6fd", size: 0.14 })));

  const dynamicGroup = new THREE.Group();
  scene.add(dynamicGroup);

  const facilitySpecs = [
    { id: "forge", pos: [-3.9, -1.5], color: "#f59e0b", icon: "🛠️", label: "武器制造工坊" },
    { id: "hangar", pos: [3.9, -1.5], color: "#38bdf8", icon: "🚀", label: "飞船停机坪" },
    { id: "greenhouse", pos: [-3.6, 2.7], color: "#22c55e", icon: "🌱", label: "生态温室舱" },
    { id: "arcade", pos: [3.6, 2.7], color: "#a855f7", icon: "🎲", label: "幸运骰子角" },
    { id: "plaza", pos: [0, 4.3], color: "#ec4899", icon: "✨", label: "装扮广场" }
  ];

  let labelRedraws = [];
  let planetOrbs = [];
  let activeTab = initialTab;
  let coreGroup = null;
  let coreLabel = null;

  function disposeNode(obj) {
    obj?.traverse?.((ch) => {
      if (ch.geometry?.dispose) ch.geometry.dispose();
      const mats = Array.isArray(ch.material) ? ch.material : ch.material ? [ch.material] : [];
      mats.forEach((m) => {
        if (m.map?.dispose) m.map.dispose();
        m.dispose?.();
      });
    });
  }

  function rebuildBase3D() {
    while (dynamicGroup.children.length) {
      const ch = dynamicGroup.children.pop();
      disposeNode(ch);
    }
    labelRedraws = [];
    planetOrbs = [];

    const j = getJourney();
    coreGroup = buildCoreTower(j.homeLevel || 0, j.homeStyle || "teal");
    coreGroup.userData.facility = "command";
    coreLabel = makeFacilityLabel("🏛️", "星核总控台");
    coreLabel.sprite.position.y = 2.45 + (j.homeLevel || 0) * 0.2;
    coreGroup.add(coreLabel.sprite);
    labelRedraws.push(coreLabel.redraw);
    dynamicGroup.add(coreGroup);

    const conqueredIds = Object.keys(j.conqueredPlanets || {}).map(Number).filter((x) => x > 0);
    conqueredIds.forEach((pid, idx) => {
      const pSpec = C?.getPlanetSpec?.(pid) || { color: "#7dd3fc" };
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 8),
        new THREE.MeshStandardMaterial({ color: pSpec.color, emissive: pSpec.color, emissiveIntensity: 0.7, roughness: 0.3 })
      );
      orb.userData.orbitIdx = idx;
      orb.userData.orbitTotal = conqueredIds.length;
      dynamicGroup.add(orb);
      planetOrbs.push(orb);
    });

    facilitySpecs.forEach((fs) => {
      const facLv = j.baseBuildings?.[fs.id] || 0;
      const pad = buildFacilityPad(fs.id, fs.pos, fs.color, fs.icon, fs.label, facLv);
      labelRedraws.push(pad.redraw);
      dynamicGroup.add(pad.group);
    });
  }

  function updateChrome() {
    const j = getJourney();
    const curHp = getIslandCurHp();
    const maxHp = getIslandMaxHp();
    const conqueredCount = Object.keys(j.conqueredPlanets || {}).length;
    titleTxt.textContent = "🏛️ " + tFn("星际基地 · Lv.{level}/{maxLv}", { level: j.homeLevel || 0, maxLv: (C?.HOMES?.length || 6) - 1 });
    subTxt.textContent = tFn("🌌 已解放 {conquered} 颗星 · 基地完好 {cur}/{max}", { conquered: conqueredCount, cur: curHp, max: maxHp });
    exitBtn.textContent = "🚀 " + tFn("返回拓荒星");

    const pills = [
      { id: "command", icon: "🏛️", label: "总控升级" },
      { id: "codex", icon: "🌌", label: "星球图鉴" },
      { id: "forge", icon: "🛠️", label: "制造工坊" },
      { id: "hangar", icon: "🚀", label: "停机坪" },
      { id: "greenhouse", icon: "🌱", label: "温室舱" },
      { id: "arcade", icon: "🎲", label: "幸运骰" },
      { id: "plaza", icon: "✨", label: "装扮广场" }
    ];
    dockEl.innerHTML = pills.map((p) =>
      '<button type="button" class="base3d-pill ' + (activeTab === p.id ? "is-active" : "") + '" data-base-tab="' + p.id + '">' + p.icon + ' ' + tFn(p.label) + '</button>'
    ).join("");
    dockEl.querySelectorAll("[data-base-tab]").forEach((btn) => {
      btn.onclick = () => openFacility(btn.dataset.baseTab);
    });

    if (activeTab === "command" || activeTab === "codex" || activeTab === "greenhouse") {
      drawerEl.hidden = false;
      window.HOME_SYSTEM?.renderBaseDrawer?.(drawerEl, activeTab, ctx, () => {
        rebuildBase3D();
        updateChrome();
      }, () => {
        activeTab = null;
        updateChrome();
      });
    } else {
      drawerEl.hidden = true;
      drawerEl.innerHTML = "";
    }
  }

  function openFacility(facId) {
    sound("click");
    if (facId === "forge") {
      onClose?.({ nextAction: () => ctx.openWorkshopForModule?.(null) });
      return;
    }
    if (facId === "hangar") {
      onClose?.({ nextAction: () => ctx.open?.("飞船工坊", 0) });
      return;
    }
    if (facId === "arcade") {
      onClose?.({ nextAction: () => ctx.openHomeDiceArcade?.() });
      return;
    }
    if (facId === "plaza") {
      onClose?.({ nextAction: () => ctx.openHomeDecor3D?.(true) });
      return;
    }
    activeTab = activeTab === facId ? null : facId;
    updateChrome();
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pressed = null;
  if (renderer) {
    renderer.domElement.addEventListener("pointerdown", (e) => {
      pressed = { x: e.clientX, y: e.clientY };
    });
    renderer.domElement.addEventListener("pointerup", (e) => {
      if (!pressed || Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 8) { pressed = null; return; }
      pressed = null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(dynamicGroup.children, true);
      if (!hits.length) return;
      let node = hits[0].object;
      while (node && !node.userData.facility) node = node.parent;
      if (node?.userData?.facility) openFacility(node.userData.facility);
    });
  }

  exitBtn.onclick = () => {
    sound("click");
    onClose?.({ nextAction: null });
  };

  let rafId = 0;
  let disposed = false;
  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const now = performance.now() * 0.001;
    controls?.update();
    dynamicGroup.traverse((obj) => {
      if (obj.userData.spinSpire) obj.rotation.y = now * 1.4;
      if (obj.userData.halo) obj.rotation.z = now * 0.9;
      if (obj.userData.spinProp) obj.rotation.y = now * 1.2;
      if (obj.userData.spinDie) {
        obj.rotation.x = now * 0.9;
        obj.rotation.y = now * 1.1;
      }
    });
    planetOrbs.forEach((orb) => {
      const a = now * 0.55 + (orb.userData.orbitIdx * Math.PI * 2) / Math.max(1, orb.userData.orbitTotal);
      orb.position.set(Math.cos(a) * 1.65, 2.55 + Math.sin(now * 2 + a) * 0.14, Math.sin(a) * 1.65);
    });
    if (renderer) renderer.render(scene, camera);
  }

  function resize() {
    if (!host || !renderer) return;
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  rebuildBase3D();
  updateChrome();
  resize();
  animate();

  return {
    refresh() {
      rebuildBase3D();
      updateChrome();
    },
    refreshLang() {
      labelRedraws.forEach((fn) => fn());
      updateChrome();
    },
    dispose() {
      disposed = true;
      disposeScene3D({ renderer, scene, controls, rafId, resizeObserver: ro });
      container.innerHTML = "";
    }
  };
}

window.BASE_HUB_3D = Object.freeze({ mount });
