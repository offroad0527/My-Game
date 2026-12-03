/**
 * Fullscreen Low-Poly Three.js Four-Season Forest exploration scene.
 * Reuses vendor/three and the Low-Poly art style + Tinker 3D explorer from island-scene-3d.js.
 */
import * as THREE from "three";
import {
  makeMat,
  createRenderer,
  createTinker3D,
  createWarmthBarSprite,
  createPopupSprite,
  disposeScene3D
} from "./scene3d-shared.js?v=cg-v5";

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);

const seasons = [
  {
    id: 0,
    icon: "🌸",
    short: "春",
    title: "春季",
    background: "spring",
    item: "树苗",
    intro: "春季不可砍树，但可以采集 3D 嫩树苗，带回浮岛家园种植！",
    sky: "#b6e2f7",
    fog: "#ccebfa",
    ground: "#83c987",
    rim: "#589968"
  },
  {
    id: 1,
    icon: "☀️",
    short: "夏",
    title: "夏季",
    background: "summer",
    item: "花卉",
    intro: "夏季可采集 3D 花卉，但会有虫群巡逻追击；防虫喷雾可展开绿色防护罩。",
    sky: "#90d2f5",
    fog: "#c5ecdb",
    ground: "#75b968",
    rim: "#538a4b"
  },
  {
    id: 2,
    icon: "🍁",
    short: "秋",
    title: "秋季",
    background: "autumn",
    item: "果实",
    intro: "秋季靠近金色果树摇一摇，3D 果实会从枝头跌落林地，跑过去拾取吧！",
    sky: "#ecc697",
    fog: "#f2d6af",
    ground: "#be8f58",
    rim: "#8b633c"
  },
  {
    id: 3,
    icon: "❄️",
    short: "冬",
    title: "冬季",
    background: "winter",
    item: "木料",
    intro: "冬季可挥斧砍伐白雪松树获取木料；小修头顶会实时消耗体温，归零会冻成冰块！",
    sky: "#9fc4e2",
    fog: "#d8eaf7",
    ground: "#e8f3fa",
    rim: "#98bad3"
  }
];

function seasonStripMarkup(activeIdx) {
  return (
    '<div class="season-strip" aria-label="' + t("四季轮换顺序") + '">' +
      seasons.map((s, idx) =>
        '<span class="season-step ' + (idx === activeIdx ? "is-active" : "") + '" data-season-step="' + idx + '">' +
          s.icon + " " + t(s.short) +
        "</span>"
      ).join('<span class="season-arrow">→</span>') +
    "</div>"
  );
}

function mount({ container, run, save, onResult, onEscape, onSeasonChange }) {
  let closed = false;
  let rafId = 0;
  let resizeObserver = null;
  let hintState = null;

  const slots = () => 5 - run.gear.length;
  const persist = () => save?.();
  const currentSeason = () => seasons[((run.season % 4) + 4) % 4];
  const nextSeason = () => seasons[(run.season + 1) % 4];

  window.ISLAND_MAP?.setPaused?.(true);

  container.innerHTML =
    '<div class="scene3d-shell forest-3d-wrap" data-season="' + run.season + '" data-warmth="' + Math.round(run.warmth ?? 100) + '" data-loot="' + (run.loot || 0) + '">' +
      '<div class="hud3d-top">' +
        '<div class="hud3d-pill" id="forest-season-hud"></div>' +
        '<div class="hud3d-pill"><b id="forest-bag"></b> · <small id="forest-status"></small></div>' +
      "</div>" +
      '<div class="hud3d-bottom" id="forest-bottom-hud" hidden>' +
        '<div class="hud3d-hint-chip" id="forest-hint"></div>' +
        '<div class="hud3d-bar">' +
          '<div id="forest-slot-icons" class="forest-slot-icons" aria-label="' + t("副本背包") + '"></div>' +
          '<button id="forest-leave" class="primary-button"></button>' +
        "</div>" +
      "</div>" +
      '<div id="forest-overlay-slot"></div>' +
    "</div>";

  const wrap = container.querySelector(".forest-3d-wrap");
  const overlaySlot = container.querySelector("#forest-overlay-slot");
  const bottomHud = container.querySelector("#forest-bottom-hud");

  // Three.js scene setup
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.2, 80);
  camera.position.set(0, 10.5, 11.4);
  camera.lookAt(0, 0.3, 0.2);

  let renderer = null;
  try {
    renderer = createRenderer(wrap, "scene3d-canvas forest-canvas forest-3d-canvas");
    wrap.prepend(renderer.domElement);
  } catch (err) {
    console.error("Forest 3D WebGL unavailable:", err);
  }

  const hemiLight = new THREE.HemisphereLight("#f7fbff", "#52705a", 2.0);
  scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight("#fff2cf", 2.9);
  sunLight.position.set(-7, 13, 8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 36;
  sunLight.shadow.camera.left = -9;
  sunLight.shadow.camera.right = 9;
  sunLight.shadow.camera.top = 9;
  sunLight.shadow.camera.bottom = -9;
  scene.add(sunLight);

  // Forest ground clearing slab (Low-Poly style matching main island)
  const groundMat = makeMat("#83c987", { roughness: 0.9 });
  const rimMat = makeMat("#589968", { roughness: 0.94 });
  const topSlab = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.6, 0.65, 16), groundMat);
  topSlab.position.y = -0.325;
  topSlab.receiveShadow = true;
  scene.add(topSlab);

  const rockSlab = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 6.2, 1.35, 12), rimMat);
  rockSlab.position.y = -1.32;
  scene.add(rockSlab);

  const rayPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  rayPlane.rotation.x = -Math.PI / 2;
  scene.add(rayPlane);

  // Ground target indicator ring
  const moveRing = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.36, 18),
    makeMat("#fff4a3", { emissive: "#ffd54f", emissiveIntensity: 0.65, side: THREE.DoubleSide })
  );
  moveRing.rotation.x = -Math.PI / 2;
  moveRing.position.y = 0.03;
  moveRing.visible = false;
  scene.add(moveRing);

  // Tinker 3D explorer + Winter overhead warmth bar
  const tinker = createTinker3D({ scale: 0.92 });
  tinker.root.position.set(0, 0, 2.8);
  scene.add(tinker.root);
  const warmthBar = createWarmthBarSprite();
  warmthBar.sprite.visible = false;
  tinker.root.add(warmthBar.sprite);

  // Dynamic season props group
  const seasonGroup = new THREE.Group();
  scene.add(seasonGroup);
  const popupGroup = new THREE.Group();
  scene.add(popupGroup);

  const bigTreeDefs = [
    { id: "t1", x: -4.2, z: -2.2 },
    { id: "t2", x: 0.2, z: -3.2 },
    { id: "t3", x: 4.3, z: -2.0 },
    { id: "t4", x: -3.4, z: 2.1 },
    { id: "t5", x: 3.6, z: 2.2 }
  ];
  const nodeSpots = [
    [-2.4, -0.5], [1.9, -1.0], [-4.8, 0.3], [4.7, 0.5], [-1.3, 3.2], [2.1, 3.3]
  ];

  let bigTrees = [];
  let nodes = [];
  let drops = [];
  let swarms = [];
  let particles = [];
  let ambientMotes = [];
  const activePopups = [];

  const player = {
    x: 0, z: 2.8, tx: 0, tz: 2.8,
    action: null, actionUntil: 0, stunUntil: 0,
    targetTreeId: null, targetNodeId: null, targetDropId: null
  };
  let freezeTimer = 0;

  function addPopup3D(x, y, z, text, color = "#fff9d6") {
    const p = createPopupSprite(text, color);
    p.sprite.position.set(x, y, z);
    popupGroup.add(p.sprite);
    activePopups.push({ ...p, life: 1.0 });
  }

  function clearGroup(group) {
    while (group.children.length) {
      const child = group.children.pop();
      child.traverse?.((obj) => {
        if (obj.geometry?.dispose) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        mats.forEach((m) => m.dispose?.());
      });
    }
  }

  function emitBurst3D(x, y, z, color, count = 10) {
    const geo = new THREE.DodecahedronGeometry(0.08, 0);
    const mat = makeMat(color, { emissive: color, emissiveIntensity: 0.25 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.04 + Math.random() * 0.08;
      seasonGroup.add(mesh);
      particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 0.05 + Math.random() * 0.08,
        vz: Math.sin(a) * spd,
        life: 1
      });
    }
  }

  function buildBigTreeMesh(def, seasonId) {
    const g = new THREE.Group();
    g.position.set(def.x, 0, def.z);
    const trunkColor = seasonId === 3 ? "#6b4b35" : "#875a3c";
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.35, 7), makeMat(trunkColor));
    trunk.position.y = 0.66;
    trunk.castShadow = true;
    g.add(trunk);

    const canopyGroup = new THREE.Group();
    canopyGroup.position.y = 1.3;
    g.add(canopyGroup);

    if (seasonId === 3) {
      // Snowy pine
      [[0.95, 1.1, 0.2], [0.74, 0.95, 0.85]].forEach(([r, h, y]) => {
        const pine = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), makeMat("#3a6e5c"));
        pine.position.y = y;
        pine.castShadow = true;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.68, h * 0.45, 7), makeMat("#eef7fc"));
        cap.position.y = y + h * 0.34;
        canopyGroup.add(pine, cap);
      });
    } else {
      const foliageColors = [
        ["#57b878", "#7bd697", "#ffb8d8"],
        ["#48a156", "#80be56", "#ffe066"],
        ["#d97a34", "#eaac48", "#e84a3c"]
      ][seasonId];
      [[0, 0.38, 0, 0.92, foliageColors[0]], [-0.42, 0.16, 0.24, 0.62, foliageColors[1]], [0.42, 0.2, -0.2, 0.6, foliageColors[1]]].forEach(([cx, cy, cz, r, col]) => {
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), makeMat(col));
        crown.position.set(cx, cy, cz);
        crown.castShadow = true;
        canopyGroup.add(crown);
      });
      if (seasonId === 0 || seasonId === 2) {
        const dotMat = makeMat(foliageColors[2], { emissive: seasonId === 2 ? "#7a1414" : "#000", emissiveIntensity: 0.15 });
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + 0.4;
          const dot = new THREE.Mesh(new THREE.SphereGeometry(seasonId === 2 ? 0.11 : 0.09, 6, 5), dotMat);
          dot.position.set(Math.cos(a) * 0.65, 0.18 + (k % 2) * 0.25, Math.sin(a) * 0.65);
          canopyGroup.add(dot);
        }
      }
    }

    // Invisible generous hit cylinder for easy click/tap selection
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, 2.5, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 1.25;
    hitMesh.userData = { targetKind: "tree", id: def.id };
    g.add(hitMesh);

    seasonGroup.add(g);
    return { id: def.id, x: def.x, z: def.z, group: g, canopyGroup, hitMesh, shakeUntil: 0, hits: 0 };
  }

  function spawnGatherNodes() {
    nodes.forEach((n) => seasonGroup.remove(n.group));
    nodes = [];
    if (run.season !== 0 && run.season !== 1) return;
    nodes = nodeSpots.map(([nx, nz], idx) => {
      const g = new THREE.Group();
      g.position.set(nx, 0, nz);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.46, 16),
        makeMat(run.season === 0 ? "#a4f590" : "#ffe066", { emissive: run.season === 0 ? "#6fe067" : "#ffcc33", emissiveIntensity: 0.6, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      g.add(ring);

      if (run.season === 0) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.42, 6), makeMat("#5ea358"));
        stem.position.y = 0.22;
        const leafL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), makeMat("#7ee682", { emissive: "#38a349", emissiveIntensity: 0.2 }));
        leafL.scale.set(1.2, 0.65, 0.7);
        leafL.position.set(-0.14, 0.42, 0);
        const leafR = leafL.clone();
        leafR.position.set(0.14, 0.48, 0);
        g.add(stem, leafL, leafR);
      } else {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.35, 5), makeMat("#4a9146"));
        stem.position.y = 0.17;
        const center = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 5), makeMat("#ffd34d", { emissive: "#ffaa00", emissiveIntensity: 0.25 }));
        center.position.y = 0.42;
        const petalCol = ["#ff7ea8", "#ffd454", "#b18cff"][idx % 3];
        const petalMat = makeMat(petalCol, { emissive: petalCol, emissiveIntensity: 0.15 });
        for (let p = 0; p < 5; p++) {
          const a = (p * Math.PI * 2) / 5;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 4), petalMat);
          petal.position.set(Math.cos(a) * 0.19, 0.4, Math.sin(a) * 0.19);
          g.add(petal);
        }
        g.add(stem, center);
      }

      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 1.0, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.5;
      hitMesh.userData = { targetKind: "node", id: idx };
      g.add(hitMesh);

      seasonGroup.add(g);
      return { id: idx, x: nx, z: nz, collected: false, group: g, ring, hitMesh };
    });
  }

  function buildSeasonScene() {
    clearGroup(seasonGroup);
    particles = [];
    drops = [];
    swarms = [];
    ambientMotes = [];
    const s = currentSeason();

    scene.background = new THREE.Color(s.sky);
    scene.fog = new THREE.Fog(s.fog, 14, 34);
    groundMat.color.set(s.ground);
    rimMat.color.set(s.rim);
    wrap.dataset.season = String(run.season);

    // Perimeter low-poly rocks & shrubs for depth
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10 + 0.22;
      const dist = 6.7 + (i % 2) * 0.55;
      const rx = Math.cos(a) * dist;
      const rz = Math.sin(a) * dist;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.38 + (i % 3) * 0.12, 0),
        makeMat(run.season === 3 ? "#b9d3e6" : "#7a8594")
      );
      rock.position.set(rx, 0.16, rz);
      rock.rotation.set(i, i * 0.7, 0);
      rock.castShadow = true;
      seasonGroup.add(rock);
    }

    bigTrees = bigTreeDefs.map((def) => buildBigTreeMesh(def, run.season));
    spawnGatherNodes();

    // Summer bug swarms
    if (run.season === 1) {
      const starts = [[-3.5, -1.2], [3.6, 1.4]];
      swarms = starts.map(([sx, sz], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0.9, sz);
        const bodyMat = makeMat("#292929");
        const wingMat = makeMat("#f5fbff", { transparent: true, opacity: 0.75 });
        for (let b = 0; b < 4; b++) {
          const bug = new THREE.Group();
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), bodyMat);
          const wing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.09), wingMat);
          wing.position.y = 0.07;
          bug.add(orb, wing);
          bug.position.set(Math.cos(b * 1.6) * 0.28, Math.sin(b * 2.1) * 0.16, Math.sin(b * 1.6) * 0.28);
          g.add(bug);
        }
        seasonGroup.add(g);
        return { group: g, x: sx, z: sz, vx: idx === 0 ? 0.035 : -0.035, vz: idx === 0 ? 0.028 : -0.028, cooldownUntil: 0 };
      });
    }

    // 3D Ambient weather/season particles (Spring pink petals, Summer sparkles, Autumn leaves, Winter snow)
    const moteColor = ["#ffb5d6", "#fff294", "#f09038", "#ffffff"][run.season];
    const moteGeo = run.season === 3
      ? new THREE.OctahedronGeometry(0.065, 0)
      : new THREE.BoxGeometry(0.11, 0.025, 0.09);
    const moteMat = makeMat(moteColor, { emissive: moteColor, emissiveIntensity: run.season === 1 ? 0.55 : 0.2 });
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      m.position.set((Math.random() - 0.5) * 14, 0.4 + Math.random() * 5.2, (Math.random() - 0.5) * 14);
      seasonGroup.add(m);
      ambientMotes.push({
        mesh: m,
        vy: run.season === 1 ? 0.005 : -(0.015 + Math.random() * 0.022),
        drift: (Math.random() - 0.5) * 0.02,
        phase: Math.random() * Math.PI * 2
      });
    }

    // Update Tinker 3D gear visuals
    const hasBlanket = run.gear.includes("blanket");
    const hasSpray = run.gear.includes("spray");
    tinker.setTool(run.season === 3 ? "axe" : "none");
    tinker.setScarf(run.season === 3 && hasBlanket);
    tinker.setShield(run.season === 1 && hasSpray);
    tinker.setFrozen(!!run.frozen);
    warmthBar.sprite.visible = run.season === 3 && run.phase === "active";
  }

  function setHint(key, params) {
    hintState = key ? { key, params } : null;
    const hint = wrap.querySelector("#forest-hint");
    if (hint) hint.textContent = hintState ? t(hintState.key, hintState.params) : "";
  }

  function updateHudDom() {
    if (closed) return;
    const s = currentSeason();
    const seasonHud = wrap.querySelector("#forest-season-hud");
    const bagEl = wrap.querySelector("#forest-bag");
    const statusEl = wrap.querySelector("#forest-status");
    const iconsEl = wrap.querySelector("#forest-slot-icons");
    const leaveBtn = wrap.querySelector("#forest-leave");

    if (seasonHud) {
      seasonHud.innerHTML =
        seasonStripMarkup(run.season) +
        ' <small>' + t("下一季：{next}", { next: nextSeason().icon + " " + t(nextSeason().title) }) + "</small>";
    }
    if (bagEl) {
      bagEl.textContent = t("背包 {used}/5 · {item} ×{loot}", {
        used: run.gear.length + run.loot,
        item: t(s.item),
        loot: run.loot
      });
    }
    if (statusEl) {
      statusEl.textContent = run.season === 3
        ? t("已砍木料 {loot}/{max} · 体温 {warmth}%", { loot: run.loot, max: slots(), warmth: Math.max(0, Math.ceil(run.warmth)) })
        : t("已收集 {item} {loot}/{max}", { item: t(s.item), loot: run.loot, max: slots() });
    }
    if (iconsEl) {
      const itemIcon = ["🌱", "🌼", "🍎", "🪵"][run.season];
      const items = run.gear.map((g) => (g === "blanket" ? "🧣" : "🧴")).concat(Array(run.loot).fill(itemIcon));
      iconsEl.innerHTML = Array.from({ length: 5 }, (_, idx) => "<span>" + (items[idx] || "·") + "</span>").join("");
    }
    if (leaveBtn) {
      leaveBtn.textContent = t(run.season === 3 ? "安全撤离" : "返回浮岛");
    }
    wrap.dataset.season = String(run.season);
    wrap.dataset.warmth = String(Math.max(0, Math.round(run.warmth ?? 100)));
    wrap.dataset.loot = String(run.loot);
  }

  function complete(success, reasonKey, timeout = false) {
    if (closed) return;
    dispose();
    onResult({ success, reason: reasonKey, season: run.season, loot: success ? run.loot : 0, timeout });
  }

  function renderPrepareOverlay() {
    bottomHud.hidden = true;
    warmthBar.sprite.visible = false;
    const s = currentSeason();
    const nxt = nextSeason();
    overlaySlot.innerHTML =
      '<div class="prep3d-backdrop">' +
        '<div class="prep3d-sheet">' +
          seasonStripMarkup(run.season) +
          "<h3>" + s.icon + " " + t(s.title) + " · " + t("四季森林") + "</h3>" +
          "<p>" + t(s.intro) + "</p>" +
          '<div class="prep3d-note">🔄 ' + t("本次探索结束后将自动进入下一季（下一季：{next}）。", { next: nxt.icon + " " + t(nxt.title) }) + "</div>" +
          '<p>' + t("副本背包共5格，每件携带物品和每份材料各占1格。保温毯与喷雾为本次借用，不消耗原有背包物品。") + "</p>" +
          '<div class="forest-gear">' +
            '<label><input type="checkbox" value="blanket" ' + (run.gear.includes("blanket") ? "checked" : "") + '> 🧣 ' + t("保温毯（冬季体温下降减缓 60%）") + "</label>" +
            '<label><input type="checkbox" value="spray" ' + (run.gear.includes("spray") ? "checked" : "") + '> 🧴 ' + t("防虫喷雾（夏季免疫虫群）") + "</label>" +
          "</div>" +
          '<p id="forest-slots"></p>' +
          '<div class="prep3d-actions">' +
            '<button id="forest-start" class="primary-button">' + t("带上物品，进入森林") + "</button>" +
            '<button id="forest-cycle-season" class="hud3d-ghost-btn">🔄 ' + t("切换下一季：{next}", { next: nxt.icon + " " + t(nxt.title) }) + "</button>" +
            '<button id="forest-cancel" class="hud3d-ghost-btn">' + t("暂不探索") + "</button>" +
          "</div>" +
        "</div>" +
      "</div>";

    const updateGear = () => {
      run.gear = [...overlaySlot.querySelectorAll(".forest-gear input:checked")].map((i) => i.value);
      const slotsEl = overlaySlot.querySelector("#forest-slots");
      if (slotsEl) {
        slotsEl.textContent = t("携带 {used}/5 格；剩余 {free} 格可装材料。", { used: run.gear.length, free: slots() });
      }
      tinker.setScarf(run.season === 3 && run.gear.includes("blanket"));
      tinker.setShield(run.season === 1 && run.gear.includes("spray"));
      persist();
    };
    overlaySlot.querySelectorAll(".forest-gear input").forEach((inp) => { inp.onchange = updateGear; });
    updateGear();

    overlaySlot.querySelector("#forest-cycle-season").onclick = () => {
      sfx("click");
      run.season = (run.season + 1) % 4;
      onSeasonChange?.(run.season);
      buildSeasonScene();
      updateHudDom();
      renderPrepareOverlay();
    };
    overlaySlot.querySelector("#forest-cancel").onclick = () => {
      sfx("click");
      dispose();
      onEscape?.();
    };
    overlaySlot.querySelector("#forest-start").onclick = () => {
      sfx("click");
      run.phase = "active";
      run.warmth = 100;
      run.frozen = false;
      persist();
      enterActivePlay();
    };
  }

  function enterActivePlay() {
    overlaySlot.innerHTML = "";
    bottomHud.hidden = false;
    buildSeasonScene();
    warmthBar.sprite.visible = run.season === 3;
    warmthBar.update(run.warmth, t("体温"));
    setHint("点击林地移动 3D 小修，靠近或点击发光资源点采集；也可以用方向键移动。");
    updateHudDom();
    wrap.querySelector("#forest-leave").onclick = () => {
      sfx("click");
      complete(true, run.season === 3 ? "成功砍伐木料并安全撤离！" : "收获已妥善装进背包，安全返回浮岛！");
    };
  }

  function interactNode(node) {
    if (node.collected || closed || run.frozen) return;
    if (run.loot >= slots()) {
      sfx("error");
      setHint("背包已满，请点击返回浮岛带走收获！");
      addPopup3D(node.x, 1.25, node.z, t("背包已满"), "#ffb499");
      return;
    }
    node.collected = true;
    node.group.visible = false;
    run.loot++;
    player.action = "dig";
    player.actionUntil = performance.now() + 260;
    sfx("assemble");
    emitBurst3D(node.x, 0.35, node.z, run.season === 0 ? "#78e08f" : "#ffe066", 12);
    addPopup3D(node.x, 1.2, node.z, "+1 " + currentSeason().icon, "#d4ffbe");
    setHint(run.season === 0 ? "成功采集嫩树苗！可带回家园种植。" : "采到一朵漂亮花卉！小心躲避虫群。");
    if (nodes.every((n) => n.collected) && run.loot < slots()) {
      setTimeout(() => {
        if (!closed && run.phase === "active") spawnGatherNodes();
      }, 650);
    }
    persist();
    updateHudDom();
  }

  function interactTree(tree, now) {
    if (closed || run.frozen) return;
    if (run.season === 0) {
      tree.shakeUntil = now + 320;
      sfx("error");
      setHint("春季护林不可砍伐大树！请采集旁边的发光嫩芽。");
      addPopup3D(tree.x, 2.35, tree.z, "🚫🌲", "#ffb499");
      return;
    }
    if (run.season === 2) {
      tree.shakeUntil = now + 360;
      player.action = "dig";
      player.actionUntil = now + 240;
      sfx("click");
      emitBurst3D(tree.x, 1.5, tree.z, "#f5a642", 10);
      if (drops.filter((d) => !d.picked).length < 4) {
        const dx = Math.max(-5.8, Math.min(5.8, tree.x + (Math.random() - 0.5) * 2.2));
        const dz = Math.max(-4.8, Math.min(4.8, tree.z + 1.15 + (Math.random() - 0.5) * 0.8));
        const g = new THREE.Group();
        g.position.set(dx, 0.2, dz);
        const apple = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), makeMat("#e8463a", { emissive: "#5c120d", emissiveIntensity: 0.25 }));
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.24, 0.34, 14),
          makeMat("#ffd566", { emissive: "#ffbe3b", emissiveIntensity: 0.55, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = -0.17;
        g.add(apple, ring);
        seasonGroup.add(g);
        drops.push({ id: Date.now() + Math.random(), x: dx, z: dz, picked: false, group: g, bounce: 1 });
      }
      setHint("树枝一晃！快去拾取掉落的金秋 3D 果实。");
      return;
    }
    if (run.season === 3) {
      if (run.loot >= slots()) {
        sfx("error");
        setHint("背包已满，请立刻点击「安全撤离」带回木料！");
        return;
      }
      tree.shakeUntil = now + 280;
      player.action = "chop";
      player.actionUntil = now + 260;
      tree.hits++;
      sfx("dismantle");
      emitBurst3D(tree.x, 0.85, tree.z, "#e3b878", 10);
      if (tree.hits >= 3) {
        tree.hits = 0;
        run.loot++;
        sfx("assemble");
        addPopup3D(tree.x, 2.25, tree.z, "+1 🪵", "#ffe8a8");
        setHint(run.loot >= slots() ? "背包已满，快点击「安全撤离」！" : "砍下 1 份木料！注意头顶 3D 体温条，可随时安全撤离。");
      } else {
        setHint("挥斧砍伐中（{hits}/3）…", { hits: tree.hits });
      }
      persist();
      updateHudDom();
    }
  }

  // Raycasting click/tap movement & interactions
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const canvasEl = renderer?.domElement;

  const onPointerDown = (e) => {
    if (closed || run.phase !== "active" || run.frozen || !canvasEl) return;
    if (performance.now() < player.stunUntil) return;
    const rect = canvasEl.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);

    const interactables = [
      ...nodes.filter((n) => !n.collected).map((n) => n.hitMesh),
      ...bigTrees.map((tr) => tr.hitMesh)
    ];
    const hits = raycaster.intersectObjects(interactables, false);
    if (hits.length) {
      const meta = hits[0].object.userData;
      if (meta.targetKind === "node") {
        const node = nodes.find((n) => n.id === meta.id);
        if (node) {
          if (Math.hypot(player.x - node.x, player.z - node.z) < 1.15) {
            interactNode(node);
          } else {
            player.tx = node.x; player.tz = node.z;
            player.targetNodeId = node.id; player.targetTreeId = null;
          }
          return;
        }
      } else if (meta.targetKind === "tree") {
        const tr = bigTrees.find((item) => item.id === meta.id);
        if (tr) {
          if (Math.hypot(player.x - tr.x, player.z - tr.z) < 1.55) {
            interactTree(tr, performance.now());
          } else {
            const ang = Math.atan2(player.z - tr.z, player.x - tr.x);
            player.tx = tr.x + Math.cos(ang) * 1.18;
            player.tz = tr.z + Math.sin(ang) * 1.18;
            player.targetTreeId = tr.id; player.targetNodeId = null;
          }
          return;
        }
      }
    }

    const groundHit = raycaster.intersectObject(rayPlane, false);
    if (groundHit.length) {
      const pt = groundHit[0].point;
      const clampedR = Math.hypot(pt.x, pt.z);
      const scale = clampedR > 6.1 ? 6.1 / clampedR : 1;
      player.tx = pt.x * scale;
      player.tz = pt.z * scale;
      player.targetTreeId = null;
      player.targetNodeId = null;
    }
  };
  canvasEl?.addEventListener("pointerdown", onPointerDown);

  const keysDown = new Set();
  const onKeyDown = (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) keysDown.add(e.code);
  };
  const onKeyUp = (e) => { keysDown.delete(e.code); };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  function resize() {
    if (!renderer || !wrap) return;
    const w = Math.max(1, wrap.clientWidth);
    const h = Math.max(1, wrap.clientHeight);
    camera.aspect = w / h;
    camera.fov = w < 620 ? 52 : 40;
    camera.position.set(0, w < 620 ? 11.8 : 10.2, w < 620 ? 12.6 : 11.0);
    camera.lookAt(0, 0.25, 0.2);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(wrap);
  resize();

  let lastMs = performance.now();
  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
    lastMs = now;
    const timeSec = now * 0.001;

    // 3D Ambient weather/season particles
    ambientMotes.forEach((m) => {
      m.mesh.position.y += m.vy;
      m.mesh.position.x += Math.sin(timeSec * 1.4 + m.phase) * 0.01 + m.drift;
      m.mesh.rotation.x += 0.02;
      m.mesh.rotation.y += 0.03;
      if (m.mesh.position.y < 0.05) m.mesh.position.y = 5.4;
      if (m.mesh.position.y > 5.6) m.mesh.position.y = 0.2;
    });

    // Burst particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.mesh.position.x += p.vx;
      p.mesh.position.y += p.vy;
      p.mesh.position.z += p.vz;
      p.vy -= 0.003;
      p.life -= 0.032;
      p.mesh.scale.setScalar(Math.max(0.01, p.life));
      if (p.life <= 0) {
        seasonGroup.remove(p.mesh);
        particles.splice(i, 1);
      }
    }

    // Popups float
    for (let i = activePopups.length - 1; i >= 0; i--) {
      const pop = activePopups[i];
      pop.sprite.position.y += 0.018;
      pop.life -= 0.02;
      pop.sprite.material.opacity = Math.max(0, pop.life);
      if (pop.life <= 0) {
        popupGroup.remove(pop.sprite);
        pop.dispose();
        activePopups.splice(i, 1);
      }
    }

    // Active play logic
    let moving = false;
    if (run.phase === "active" && !run.frozen) {
      // Winter warmth drain & freeze check
      if (run.season === 3) {
        const hasBlanket = run.gear.includes("blanket");
        const drainPerSec = hasBlanket ? 1.9 : 4.6;
        run.warmth = Math.max(0, run.warmth - drainPerSec * dt);
        warmthBar.update(run.warmth, t("体温"));
        if (Math.random() < 0.12) updateHudDom();
        if (run.warmth <= 0 && !run.frozen) {
          run.frozen = true;
          tinker.setFrozen(true);
          sfx("error");
          addPopup3D(player.x, 1.9, player.z, "🥶", "#9be7ff");
          setHint("小修冻僵了，正在送回浮岛…");
          updateHudDom();
          freezeTimer = setTimeout(() => {
            complete(false, "寒风刺骨，小修被冻僵强制送回浮岛！", true);
          }, 950);
        }
      }

      if (now >= player.stunUntil) {
        let kx = 0;
        let kz = 0;
        if (keysDown.has("ArrowLeft") || keysDown.has("KeyA")) kx -= 1;
        if (keysDown.has("ArrowRight") || keysDown.has("KeyD")) kx += 1;
        if (keysDown.has("ArrowUp") || keysDown.has("KeyW")) kz -= 1;
        if (keysDown.has("ArrowDown") || keysDown.has("KeyS")) kz += 1;
        if (kx || kz) {
          const len = Math.hypot(kx, kz) || 1;
          player.tx = Math.max(-5.8, Math.min(5.8, player.x + (kx / len) * 0.45));
          player.tz = Math.max(-5.4, Math.min(5.4, player.z + (kz / len) * 0.45));
          player.targetNodeId = null;
          player.targetTreeId = null;
        }
        const dx = player.tx - player.x;
        const dz = player.tz - player.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.08) {
          moving = true;
          const step = Math.min(dist, 5.2 * dt);
          player.x += (dx / dist) * step;
          player.z += (dz / dist) * step;
          tinker.root.rotation.y = Math.atan2(dx, dz);
          moveRing.visible = true;
          moveRing.position.set(player.tx, 0.03, player.tz);
        } else {
          moveRing.visible = false;
          if (player.targetNodeId !== null) {
            const node = nodes.find((n) => n.id === player.targetNodeId);
            player.targetNodeId = null;
            if (node && !node.collected) interactNode(node);
          } else if (player.targetTreeId !== null) {
            const tr = bigTrees.find((item) => item.id === player.targetTreeId);
            player.targetTreeId = null;
            if (tr) interactTree(tr, now);
          }
        }
      }

      // Auto pickup glowing ground nodes on close walk
      for (const node of nodes) {
        if (!node.collected) {
          node.ring.scale.setScalar(1 + Math.sin(timeSec * 4 + node.id) * 0.12);
          if (Math.hypot(player.x - node.x, player.z - node.z) < 0.85) {
            interactNode(node);
          }
        }
      }

      // Autumn apple drops pickup & bounce
      for (const drop of drops) {
        if (!drop.picked) {
          if (drop.bounce > 0) drop.bounce = Math.max(0, drop.bounce - 0.04);
          drop.group.position.y = 0.2 + Math.abs(Math.sin(drop.bounce * Math.PI * 2)) * 0.42;
          if (Math.hypot(player.x - drop.x, player.z - drop.z) < 0.85) {
            if (run.loot >= slots()) {
              if (player.actionUntil < now) {
                player.actionUntil = now + 500;
                sfx("error");
                setHint("背包已满，请点击返回浮岛带走收获！");
              }
            } else {
              drop.picked = true;
              drop.group.visible = false;
              run.loot++;
              sfx("assemble");
              emitBurst3D(drop.x, 0.35, drop.z, "#ff7854", 10);
              addPopup3D(drop.x, 1.2, drop.z, "+1 🍎", "#ffe4b5");
              setHint("拾取香甜果实！可带回家园丰富花园。");
              persist();
              updateHudDom();
            }
          }
        }
      }

      // Summer 3D buzzing swarms
      const hasSpray = run.gear.includes("spray");
      for (const sw of swarms) {
        const dx = player.x - sw.x;
        const dz = player.z - sw.z;
        const d = Math.hypot(dx, dz) || 1;
        sw.x += (dx / d) * (hasSpray ? 0.018 : 0.032) + sw.vx;
        sw.z += (dz / d) * (hasSpray ? 0.018 : 0.032) + sw.vz;
        if (Math.abs(sw.x) > 5.6) sw.vx *= -1;
        if (Math.abs(sw.z) > 5.0) sw.vz *= -1;
        sw.group.position.set(sw.x, 0.88 + Math.sin(timeSec * 6 + sw.x) * 0.14, sw.z);
        sw.group.rotation.y += 0.12;
        if (d < 0.95 && now > sw.cooldownUntil) {
          sw.cooldownUntil = now + 2600;
          if (hasSpray) {
            sfx("click");
            addPopup3D(player.x, 1.5, player.z, "🛡️", "#a8ffba");
            setHint("3D 防虫绿色护盾弹开了虫群！");
            sw.vx = -dx / d * 0.12;
            sw.vz = -dz / d * 0.12;
          } else {
            player.stunUntil = now + 1000;
            sfx("error");
            emitBurst3D(player.x, 0.9, player.z, "#ffe066", 10);
            if (run.loot > 0) {
              run.loot--;
              addPopup3D(player.x, 1.5, player.z, "🐝 -1 🌼", "#ffb499");
              setHint("被夏季虫群惊扰跌落了 1 朵花！若带防虫喷雾可免疫。");
              persist();
              updateHudDom();
            } else {
              addPopup3D(player.x, 1.5, player.z, "🐝", "#ffb499");
              setHint("小心！虫群在嗡嗡追击，快躲开！", {});
            }
          }
        }
      }
    }

    // Tree shake animation
    for (const tr of bigTrees) {
      if (tr.shakeUntil > now) {
        tr.canopyGroup.rotation.z = Math.sin(now * 0.045) * 0.12;
      } else {
        tr.canopyGroup.rotation.z *= 0.8;
      }
    }

    tinker.root.position.set(player.x, 0, player.z);
    tinker.animate(timeSec, {
      moving,
      action: player.actionUntil > now ? player.action : null,
      stunned: player.stunUntil > now
    });

    renderer?.render(scene, camera);
  }

  // Expose pure read-only screen coordinates for test/accessibility helpers
  wrap._forestApi = {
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
        ...bigTrees.map((tr) => ({ kind: "tree", id: tr.id, ...project(tr.x, 1.1, tr.z) })),
        ...nodes.filter((n) => !n.collected).map((n) => ({ kind: "node", id: String(n.id), ...project(n.x, 0.25, n.z) }))
      ];
    }
  };

  function dispose() {
    if (closed) return;
    closed = true;
    clearTimeout(freezeTimer);
    activePopups.forEach((p) => p.dispose());
    activePopups.length = 0;
    warmthBar.dispose();
    disposeScene3D({
      renderer,
      scene,
      rafId,
      resizeObserver,
      cleanups: [
        () => canvasEl?.removeEventListener("pointerdown", onPointerDown),
        () => window.removeEventListener("keydown", onKeyDown),
        () => window.removeEventListener("keyup", onKeyUp)
      ]
    });
  }

  buildSeasonScene();
  if (run.phase === "active") enterActivePlay();
  else renderPrepareOverlay();

  rafId = requestAnimationFrame(animate);

  return {
    dispose,
    refreshLang() {
      if (run.phase === "prepare") renderPrepareOverlay();
      else {
        updateHudDom();
        setHint(hintState?.key, hintState?.params);
        if (run.season === 3) warmthBar.update(run.warmth, t("体温"));
      }
    }
  };
}

window.FOREST_EXPLORATION = { seasons, mount };
