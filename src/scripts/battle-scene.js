/* 独立飞船战斗场景：轻量化 Three.js 3D 双飞船太空对决 + 元素克制、能量技能、逐回合交互。 */
import * as THREE from "three";
import {
  makeMat,
  createRenderer,
  applyDioramaEnv,
  createGlowSprite,
  disposeScene3D
} from "./scene3d-shared.js?v=cg-v8";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);

const elements = {
  bio: { name: "生物能", icon: "🌱", style: "#68a978" },
  thermal: { name: "热能", icon: "🔥", style: "#e47f54" },
  gravity: { name: "引力", icon: "🪨", style: "#9276bd" },
  magnetic: { name: "磁能", icon: "🧲", style: "#5a90c4" },
  cryo: { name: "冷凝", icon: "❄️", style: "#58b8ce" }
};

const counters = {
  bio: "gravity",
  gravity: "cryo",
  cryo: "thermal",
  thermal: "magnetic",
  magnetic: "bio"
};

const energySkills = [
  { id: "bio", cost: 35, damage: 8, heal: 6, label: "孢子修复", detail: "伤害敌人并修复船体", icon: "🌱" },
  { id: "thermal", cost: 40, damage: 15, label: "热能爆发", detail: "高伤害；若敌人被冻结则追加伤害", icon: "🔥" },
  { id: "gravity", cost: 30, damage: 6, shield: 8, label: "引力护盾", detail: "造成伤害并生成护盾", icon: "🪨" },
  { id: "magnetic", cost: 30, damage: 9, breakShield: 12, label: "磁暴破盾", detail: "优先削减敌方护盾", icon: "🧲" },
  { id: "cryo", cost: 40, damage: 8, freeze: true, label: "冷凝冻结", detail: "造成伤害并冻结敌方一回合", icon: "❄️" }
];

function createBattleStage3D(host, { hull, engine, initialWeapon }) {
  let renderer, scene, camera, rafId = 0, ro = null;
  let disposed = false;

  try {
    renderer = createRenderer(host, "combat-3d-canvas");
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block;";
  } catch {
    return null;
  }

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#071022");
  scene.fog = new THREE.FogExp2("#071022", 0.025);
  applyDioramaEnv(renderer, scene, { intensity: 0.72, bg: "#0d1a33" });

  camera = new THREE.PerspectiveCamera(40, 2, 0.1, 80);
  camera.position.set(0, 1.35, 8.2);
  camera.lookAt(0, 0.15, 0);

  scene.add(new THREE.HemisphereLight("#b8dcff", "#1c2842", 1.1));
  const key = new THREE.DirectionalLight("#fff1d6", 2.3);
  key.position.set(-4, 6, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight("#38bdf8", 1.25);
  rim.position.set(5, -2, -4);
  scene.add(rim);

  // Distant ringed alien planet diorama backdrop
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 28, 20),
    makeMat("#425c91", { roughness: 0.85, metalness: 0.05 })
  );
  planet.position.set(2.2, 2.0, -14);
  const pRing = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 4.3, 48),
    makeMat("#7bb2e6", { transparent: true, opacity: 0.32, side: THREE.DoubleSide })
  );
  pRing.position.copy(planet.position);
  pRing.rotation.set(1.25, 0.35, 0.2);
  scene.add(planet, pRing);

  // Scrolling starfield
  const starCount = 260;
  const starArr = new Float32Array(starCount * 3);
  for (let i = 0; i < starArr.length; i += 3) {
    starArr[i] = (Math.random() - 0.5) * 32;
    starArr[i + 1] = (Math.random() - 0.5) * 14;
    starArr[i + 2] = -2 - Math.random() * 20;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starArr, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#dbeafe", size: 0.09, transparent: true, opacity: 0.85 }));
  scene.add(stars);

  // Build Player 3D Spacecraft dynamically reflecting equipped Hull, Engine & Weapon
  const playerGroup = new THREE.Group();
  playerGroup.position.set(-2.55, 0.05, 0);
  scene.add(playerGroup);

  const hullColor = hull.id === "hull-titanium" ? "#7cd4f5" : hull.id === "hull-reinforced" ? "#6b93b8" : "#c79e6b";
  const hullBody = new THREE.Mesh(
    new THREE.ConeGeometry(0.48, 1.65, 8),
    makeMat(hullColor, { roughness: 0.35, metalness: hull.id === "hull-basic" ? 0.18 : 0.62 })
  );
  hullBody.rotation.z = -Math.PI * 0.5;
  playerGroup.add(hullBody);

  const wingSpan = hull.id === "hull-titanium" ? 1.55 : 1.15;
  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.09, wingSpan),
    makeMat(hull.id === "hull-titanium" ? "#38bdf8" : "#94a3b8", { roughness: 0.3, metalness: 0.55 })
  );
  wing.position.set(-0.22, 0, 0);
  playerGroup.add(wing);

  const cockpit = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 14, 10),
    makeMat("#7dd3fc", { emissive: "#0284c7", emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.25 })
  );
  cockpit.scale.set(1.4, 0.72, 0.85);
  cockpit.position.set(0.18, 0.2, 0);
  playerGroup.add(cockpit);

  // Engine nacelles & plume
  const engColor = engine.id === "engine-warp" ? "#c084fc" : engine.id === "engine-turbo" ? "#38bdf8" : "#fb923c";
  const engineGlow = createGlowSprite(engColor, engine.id === "engine-warp" ? 1.45 : 0.95, 0.88);
  engineGlow.position.set(-1.05, 0, 0);
  playerGroup.add(engineGlow);
  if (engine.id === "engine-warp") {
    const warpRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.05, 8, 24),
      makeMat("#a855f7", { emissive: "#9333ea", emissiveIntensity: 0.8 })
    );
    warpRing.rotation.y = Math.PI * 0.5;
    warpRing.position.set(-0.62, 0, 0);
    playerGroup.add(warpRing);
  }

  // Dynamic weapon turret (updates when player switches weapons!)
  const weaponTurretMat = makeMat("#f97316", { emissive: "#ea580c", emissiveIntensity: 0.65, metalness: 0.5 });
  const weaponTurret = new THREE.Group();
  [-0.36, 0.36].forEach((zOff) => {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.62, 8), weaponTurretMat);
    barrel.rotation.z = Math.PI * 0.5;
    barrel.position.set(0.32, -0.06, zOff);
    weaponTurret.add(barrel);
  });
  playerGroup.add(weaponTurret);

  function syncWeaponLook(w) {
    const col = w.id === "weapon-plasma" ? "#ff5733" : w.id === "weapon-arc" ? "#38bdf8" : "#fde047";
    weaponTurretMat.color.set(col);
    weaponTurretMat.emissive.set(col);
  }
  syncWeaponLook(initialWeapon);

  // Player Shield Dome
  const shieldDome = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.12, 1),
    makeMat("#38bdf8", { emissive: "#0ea5e9", emissiveIntensity: 0.8, transparent: true, opacity: 0.0, wireframe: true })
  );
  playerGroup.add(shieldDome);

  // Alien Raider UFO Boss
  const enemyGroup = new THREE.Group();
  enemyGroup.position.set(2.55, 0.12, 0);
  scene.add(enemyGroup);

  const saucer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.18, 0.36, 18),
    makeMat("#566b85", { roughness: 0.32, metalness: 0.68 })
  );
  enemyGroup.add(saucer);

  const alienDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    makeMat("#a855f7", { emissive: "#7e22ce", emissiveIntensity: 0.55, roughness: 0.18, transparent: true, opacity: 0.86 })
  );
  alienDome.position.y = 0.12;
  enemyGroup.add(alienDome);

  const rimNodes = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 6),
      makeMat("#f43f5e", { emissive: "#f43f5e", emissiveIntensity: 1.0 })
    );
    bulb.position.set(Math.cos(a) * 0.98, 0, Math.sin(a) * 0.98);
    enemyGroup.add(bulb);
    rimNodes.push(bulb);
  }

  // Ice Freeze Crystal Cluster around UFO when frozen
  const iceCage = new THREE.Group();
  iceCage.visible = false;
  const iceMat = makeMat("#7dd3fc", { emissive: "#0284c7", emissiveIntensity: 0.55, transparent: true, opacity: 0.55, roughness: 0.15 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), iceMat);
    shard.scale.set(0.6, 1.8, 0.6);
    shard.position.set(Math.cos(a) * 0.82, 0.15, Math.sin(a) * 0.82);
    shard.rotation.z = Math.cos(a) * 0.3;
    iceCage.add(shard);
  }
  enemyGroup.add(iceCage);

  const bolts = [];
  const sparks = [];
  let shieldFlash = 0;
  let playerRecoil = 0;
  let enemyRecoil = 0;
  let enemyDefeated = false;

  function fireBolt(fromVec, toVec, colorHex) {
    const mat = makeMat(colorHex, { emissive: colorHex, emissiveIntensity: 1.5 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 6), mat);
    mesh.rotation.z = Math.PI * 0.5;
    mesh.position.copy(fromVec);
    scene.add(mesh);
    bolts.push({ mesh, from: fromVec.clone(), to: toVec.clone(), t: 0, colorHex });
  }

  function burstSparks(pos, colorHex, count = 14) {
    for (let i = 0; i < count; i++) {
      const sp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.075, 0),
        makeMat(colorHex, { emissive: colorHex, emissiveIntensity: 1.4 })
      );
      sp.position.copy(pos);
      const vel = new THREE.Vector3((Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 3.0);
      scene.add(sp);
      sparks.push({ mesh: sp, vel, life: 0.55 });
    }
  }

  function resize() {
    if (disposed || !renderer) return;
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    camera.position.z = w < 480 ? 9.6 : 8.2;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  let prev = performance.now();
  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const sec = now * 0.001;

    // Drift starfield left for subtle speed sensation
    const sPos = stars.geometry.attributes.position.array;
    for (let i = 0; i < sPos.length; i += 3) {
      sPos[i] -= dt * 1.4;
      if (sPos[i] < -16) sPos[i] = 16;
    }
    stars.geometry.attributes.position.needsUpdate = true;

    playerRecoil = Math.max(0, playerRecoil - dt * 2.5);
    enemyRecoil = Math.max(0, enemyRecoil - dt * 2.5);

    playerGroup.position.x = -2.55 - playerRecoil * 0.35;
    playerGroup.position.y = 0.05 + Math.sin(sec * 2.4) * 0.1;
    playerGroup.rotation.z = Math.sin(sec * 1.8) * 0.05;

    if (!enemyDefeated) {
      enemyGroup.position.x = 2.55 + enemyRecoil * 0.4;
      enemyGroup.position.y = 0.12 + Math.cos(sec * 2.1) * 0.11;
      enemyGroup.rotation.y = sec * 0.9;
    } else {
      enemyGroup.scale.multiplyScalar(0.92);
      enemyGroup.rotation.z += dt * 4;
      if (enemyGroup.scale.x < 0.05) enemyGroup.visible = false;
    }

    if (shieldFlash > 0) {
      shieldFlash = Math.max(0, shieldFlash - dt * 1.4);
      shieldDome.material.opacity = shieldFlash * 0.55;
      shieldDome.rotation.y += dt * 1.8;
    } else {
      shieldDome.material.opacity = 0;
    }

    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.t += dt * 3.8;
      b.mesh.position.lerpVectors(b.from, b.to, Math.min(1, b.t));
      if (b.t >= 1) {
        burstSparks(b.to, b.colorHex, 10);
        if (b.to.x > 0) enemyRecoil = 0.85;
        else playerRecoil = 0.85;
        scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mesh.material.dispose();
        bolts.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life -= dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      sp.mesh.scale.setScalar(Math.max(0.01, sp.life * 1.6));
      if (sp.life <= 0) {
        scene.remove(sp.mesh);
        sp.mesh.geometry.dispose();
        sp.mesh.material.dispose();
        sparks.splice(i, 1);
      }
    }

    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(animate);

  return {
    setWeapon: syncWeaponLook,
    setFrozen(flag) {
      iceCage.visible = !!flag;
    },
    playVfx(type, color = "#5deaff") {
      if (disposed) return;
      if (type === "player-attack") {
        fireBolt(playerGroup.position.clone().add(new THREE.Vector3(0.85, 0, 0)), enemyGroup.position, color);
      } else if (type === "player-shield") {
        shieldFlash = 1.0;
      } else if (type === "enemy-attack") {
        fireBolt(enemyGroup.position.clone().add(new THREE.Vector3(-0.9, 0, 0)), playerGroup.position, "#f43f5e");
      } else if (type === "victory") {
        enemyDefeated = true;
        burstSparks(enemyGroup.position, "#ffd54f", 26);
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeScene3D({ renderer, scene, rafId, resizeObserver: ro });
    }
  };
}

function mount({ container, modules, loadout, unlocked, battleNumber, buffs = null, onExit, onResult }) {
  window.ISLAND_MAP?.setPaused?.(true);

  const enemy = { name: "引力侦察机", type: "gravity", hp: 30, shield: 12, attack: 9 };
  const hull = modules.find((module) => module.id === loadout.船体);
  const engine = modules.find((module) => module.id === loadout.引擎);
  let weapon = modules.find((module) => module.id === loadout.武器);
  let playerHp = hull.hp;
  let playerShield = buffs?.frostArmor ? 10 : 0;
  let energy = 30;
  let enemyHp = enemy.hp;
  let enemyShield = enemy.shield;
  let enemyFrozen = !!buffs?.frostArmor;
  let hasFlameBuff = !!buffs?.flameShield;
  if (buffs?.frostArmor) buffs.frostArmor = false;
  let round = 1;
  let locked = false;
  let ended = false;
  let active = true;
  let lastResult = null;
  let unsubscribeLang = null;

  const sceneHost = document.createElement("div");
  sceneHost.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:0;";
  const stage3d = createBattleStage3D(sceneHost, { hull, engine, initialWeapon: weapon });
  stage3d?.setFrozen(enemyFrozen);

  const exit = () => {
    active = false;
    unsubscribeLang?.();
    unsubscribeLang = null;
    stage3d?.dispose();
    window.ISLAND_MAP?.setPaused?.(false);
    onExit();
  };

  const log = [{ key: "侦察机进入射程，正在锁定你的飞船。" }];
  if (enemyFrozen) log.push({ key: "暴风雪空调启动！开局获得 10 点护盾并冻结敌方！" });
  if (hasFlameBuff) log.push({ key: "喷火扇预热就绪！下次攻击追加 +6 火焰伤害。" });
  const pushLog = (key, params) => { log.push({ key, params }); };

  function formatLog(entry) {
    if (typeof entry === "string") return t(entry);
    const params = entry.params ? { ...entry.params } : undefined;
    if (params) {
      if (params.weaponName) params.weaponName = t(params.weaponName);
      if (params.actionName) params.actionName = t(params.actionName);
      if (params.elementName) params.elementName = t(params.elementName);
    }
    return t(entry.key, params);
  }

  function multiplierFor(type) {
    if (counters[type] === enemy.type) return 1.25;
    if (counters[enemy.type] === type) return 0.8;
    return 1;
  }

  function bar(label, value, max, color) {
    const percent = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
    return '<div class="combat-meter"><div><b>' + label + '</b><span>' + value + '/' + max + '</span></div><i><span style="width:' + percent + '%;background:' + color + '"></span></i></div>';
  }

  function render(result) {
    if (result !== undefined) lastResult = result;
    stage3d?.setFrozen(enemyFrozen);
    const weaponButtons = modules
      .filter((module) => module.slot === "武器" && unlocked.includes(module.id))
      .map((module) => {
        const weaponTypeLabel = t(module.type === "magnetic" ? "磁能" : module.type === "thermal" ? "热能" : "脉冲");
        return '<button type="button" aria-pressed="' + (module.id === weapon.id) + '" class="combat-weapon ' + (module.id === weapon.id ? "is-selected" : "") + '" data-weapon="' + module.id + '"><b>' + module.emoji + ' ' + t(module.name) + '</b><small>' + t("火力 {damage} · {kind}", { damage: module.damage, kind: weaponTypeLabel }) + '</small><em>' + t(module.id === weapon.id ? "已选中 · 用下方攻击按钮开火" : "点击切换为本回合武器") + '</em></button>';
      })
      .join("");

    const skillButtons = energySkills.map((skill) => {
      const countered = counters[skill.id] === enemy.type;
      const resisted = counters[enemy.type] === skill.id;
      const relation = t(countered ? "克制 +25%" : resisted ? "受克 -20%" : "普通伤害");
      return '<button class="combat-action energy-skill ' + skill.id + '" data-action="' + skill.id + '" ' + (energy < skill.cost ? "disabled" : "") + '><b>' + skill.icon + ' ' + t(skill.label) + '</b><small>' + t(skill.detail) + '</small><em>' + t("{cost} 能量 · {relation}", { cost: skill.cost, relation }) + '</em></button>';
    }).join("");

    container.innerHTML = '<div class="combat-screen">' +
      '<header class="combat-header"><div><span class="step-label">' + t("战术战斗 · 第 {n} 次出击", { n: battleNumber }) + '</span><h2>' + t(lastResult ? (lastResult.won ? "侦察机已击退" : "飞船撤出战场") : "敌方锁定中") + '</h2></div><button class="item-choice" id="combat-exit">' + t("返回飞船工坊") + '</button></header>' +
      '<div class="combat-scene">' +
        '<div class="combat-warning" style="z-index:2">' + t(lastResult ? (lastResult.won ? "目标解除" : "战术撤离") : "⚠ 敌方正在充能") + '</div>' +
      '</div>' +
      '<div class="combat-hud"><section><b>' + t("我方状态") + '</b>' + bar(t("船体"), playerHp, hull.hp, "#56bfda") + bar(t("护盾"), playerShield, Math.max(1, 8 + engine.speed), "#8e9cf0") + bar(t("能量"), energy, 100, "#e7a64d") + '</section><section><b>' + t("敌方状态") + '</b>' + bar(t("侦察机"), enemyHp, enemy.hp, "#e38a78") + bar(t("护盾"), enemyShield, enemy.shield, "#8e9cf0") + '<div class="enemy-element">' + elements[enemy.type].icon + ' ' + t("引力型 · 弱点：生物能") + '</div></section></div>' +
      (lastResult ? '<div class="goal-card combat-result"><b>' + t(lastResult.won ? "🏆 战斗胜利 · 获得 +2 星和齿轮 ×1" : "飞船受损 · 本次没有战利品") + '</b><p>' + t(lastResult.won ? "击退侦察机，战利品已带回工坊。" : "可以调整武器或战术，再次出击。") + '</p></div>' :
      '<div class="combat-controls"><div class="combat-turn"><b>' + t("第 {round} 回合", { round }) + '</b><small>' + t(enemyFrozen ? "侦察机被冻结，趁机行动！" : "侦察机准备发射电磁弹。") + '　' + t("引擎机动 {speed}", { speed: engine.speed }) + '</small></div><div class="counter-wheel">' + t("五行相克：生物 ＞ 引力 ＞ 冷凝 ＞ 热能 ＞ 磁能 ＞ 生物") + '</div><div class="combat-weapon-list"><div class="weapon-selection-note">' + t("先选武器，再点下方攻击按钮开火") + '</div>' + weaponButtons + '</div><div class="combat-actions"><button class="combat-action basic-attack" data-action="basic"><b>' + weapon.emoji + ' ' + t("{name}攻击", { name: t(weapon.name) }) + '</b><small>' + t("造成 {damage} 点伤害；攻击后回复 25 能量", { damage: weapon.damage }) + '</small><em>' + t("已装备武器 · 无需能量") + '</em></button><button class="combat-action evade-action" data-action="evade"><b>🌀 ' + t("机动规避") + '</b><small>' + t("不造成伤害，生成护盾并回复能量") + '</small><em>' + t("回复 18 能量") + '</em></button>' + skillButtons + '</div></div>') +
      '<div class="combat-log"><b>' + t("交战记录") + '</b>' + log.slice(-4).map((line) => '<p>' + formatLog(line) + '</p>').join("") + '</div>' +
      (lastResult ? '<button class="primary-button" id="combat-finish">' + t("返回飞船配置") + '</button>' : '') +
      '</div>';

    // Re-attach the persistent 3D dogfight canvas seamlessly without recreating WebGL context
    const sceneWrap = container.querySelector(".combat-scene");
    if (sceneWrap && stage3d) sceneWrap.prepend(sceneHost);

    container.querySelector("#combat-exit").onclick = exit;
    if (lastResult) {
      container.querySelector("#combat-finish").onclick = exit;
      return;
    }
    container.querySelectorAll("[data-weapon]").forEach((button) => {
      button.onclick = () => {
        sfx("click");
        weapon = modules.find((module) => module.id === button.dataset.weapon);
        loadout.武器 = weapon.id;
        stage3d?.setWeapon(weapon);
        pushLog("已选中{weaponName}；点击下方“{weaponName}攻击”按钮开火。", { weaponName: weapon.name });
        render();
      };
    });
    container.querySelectorAll("[data-action]").forEach((button) => {
      button.onclick = () => takeTurn(button.dataset.action);
    });
  }

  async function takeTurn(action) {
    if (!active || locked || ended) return;
    const skill = energySkills.find((item) => item.id === action);
    if (skill && energy < skill.cost) return;
    locked = true;
    container.querySelectorAll("[data-action], [data-weapon]").forEach((button) => { button.disabled = true; });

    if (action === "evade") {
      sfx("shield");
      stage3d?.playVfx("player-shield");
    } else {
      sfx(action === "gravity" ? "shield" : "laser");
      if (action === "gravity") stage3d?.playVfx("player-shield");
      const boltColor = skill ? elements[skill.id].style : (weapon.type === "thermal" ? "#ff7043" : weapon.type === "magnetic" ? "#38bdf8" : "#fde047");
      stage3d?.playVfx("player-attack", boltColor);
    }
    await wait(360);
    if (!active) return;

    const frozenBeforeAction = enemyFrozen;
    let damage = 0;
    let attackType = weapon.type === "magnetic" ? "magnetic" : null;
    let energyGain = 0;
    let skipEnemyAttack = false;
    let ignoreShield = false;
    let extraShieldBreak = 0;
    let heal = 0;
    let shieldGain = 0;

    if (action === "basic") {
      damage = weapon.damage;
      attackType = weapon.type === "magnetic" ? "magnetic" : null;
      energyGain = 25;
    } else if (action === "evade") {
      const gain = 6 + engine.speed;
      playerShield = Math.min(8 + engine.speed, playerShield + gain);
      energyGain = 18;
      pushLog("选择机动规避，生成 {shield} 点护盾。", { shield: gain });
    } else {
      energy -= skill.cost;
      damage = skill.damage;
      attackType = skill.id;
      heal = skill.heal || 0;
      shieldGain = skill.shield || 0;
      skipEnemyAttack = !!skill.freeze;
      ignoreShield = false;
      extraShieldBreak = skill.breakShield || 0;
      if (skill.id === "thermal" && enemyFrozen) {
        damage += 5;
        enemyFrozen = false;
        pushLog("热能引爆冻结层，追加 5 点伤害。");
      }
      if (skill.freeze) enemyFrozen = true;
      if (skill.id === "magnetic") {
        const broken = Math.min(enemyShield, extraShieldBreak);
        enemyShield -= broken;
        pushLog("磁能脉冲削减敌方护盾 {broken} 点。", { broken });
      }
    }

    if (damage > 0 && attackType) {
      const multiplier = multiplierFor(attackType);
      damage = Math.round(damage * multiplier);
      if (multiplier > 1) pushLog("{elementName}克制引力型目标，伤害提升。", { elementName: elements[attackType].name });
      if (multiplier < 1) pushLog("引力型目标抵抗{elementName}，伤害降低。", { elementName: elements[attackType].name });
    }

    let absorbed = 0;
    if (damage > 0) {
      if (hasFlameBuff) {
        hasFlameBuff = false;
        if (buffs) buffs.flameShield = false;
        damage += 6;
        pushLog("喷火扇烈焰助威，追加 6 点火焰伤害！");
      }
      if (!ignoreShield) {
        absorbed = Math.min(enemyShield, damage);
        enemyShield -= absorbed;
      }
      enemyHp = Math.max(0, enemyHp - (damage - absorbed));
      pushLog("第 {round} 回合：用{actionName}造成 {damage} 点伤害，敌方护盾吸收 {absorbed}。", {
        round,
        actionName: skill ? skill.label : weapon.name,
        damage,
        absorbed
      });
    }
    playerHp = Math.min(hull.hp, playerHp + heal);
    playerShield = Math.min(8 + engine.speed, playerShield + shieldGain);
    energy = Math.min(100, energy + energyGain);

    if (enemyHp <= 0) {
      ended = true;
      sfx("victory");
      stage3d?.playVfx("victory");
      pushLog("侦察机失去动力，战斗结束。");
      onResult({ won: true });
      render({ won: true });
      return;
    }

    if (skipEnemyAttack) {
      enemyFrozen = true;
      stage3d?.setFrozen(true);
      pushLog("侦察机被冻结，本回合无法反击；冻结状态持续到下一次行动。");
    } else if (frozenBeforeAction && skill?.id !== "thermal") {
      enemyFrozen = false;
      stage3d?.setFrozen(false);
      pushLog("侦察机仍处于冻结状态，无法反击；冻结效果解除。");
    } else {
      enemyFrozen = false;
      stage3d?.setFrozen(false);
      stage3d?.playVfx("enemy-attack");
      await wait(320);
      if (!active) return;
      const rawAttack = Math.max(2, enemy.attack - hull.armor);
      const blocked = Math.min(playerShield, rawAttack);
      playerShield -= blocked;
      playerHp = Math.max(0, playerHp - (rawAttack - blocked));
      pushLog("侦察机反击 {rawAttack} 点，护盾挡下 {blocked} 点。", { rawAttack, blocked });
    }

    if (playerHp <= 0) {
      ended = true;
      sfx("error");
      pushLog("飞船耐久耗尽，自动撤离。");
      onResult({ won: false });
      render({ won: false });
      return;
    }
    round += 1;
    locked = false;
    render();
  }

  unsubscribeLang = window.I18N?.onLangChange(() => {
    if (active) render();
  });

  render(null);
}

window.BATTLE_SCENE = { mount };
