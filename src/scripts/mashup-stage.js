/**
 * Fullscreen/Top-Stage Three.js 360° Rotatable Spotlight Workbench for Workshop Mashup.
 * Supports 3-phase 3D collision assembly, continuous angry smoking alarm / flamethrower fan / ICBM toast / spring clock FX, and tap-to-poke.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  makeMat,
  createRenderer,
  createPopupSprite,
  disposeScene3D
} from "./scene3d-shared.js?v=cg-v22";

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play(name);

function buildBaseItem3D(id) {
  const g = new THREE.Group();
  const refs = { id };

  if (id === "fan") {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.14, 12), makeMat("#5478a3"));
    base.position.y = 0.07;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.65, 8), makeMat("#7ea2cc"));
    neck.position.y = 0.44;
    const cage = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 8, 20), makeMat("#a9c6e8", { metalness: 0.35 }));
    cage.position.set(0, 0.96, 0.08);
    const blades = new THREE.Group();
    blades.position.set(0, 0.96, 0.1);
    const bladeMat = makeMat("#88e0ff", { roughness: 0.4 });
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.03), bladeMat);
      b.position.y = 0.22;
      const pivot = new THREE.Group();
      pivot.rotation.z = (i * Math.PI) / 2;
      pivot.add(b);
      blades.add(pivot);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), makeMat("#fff3c9"));
    blades.add(hub);
    g.add(base, neck, cage, blades);
    refs.blades = blades;
  } else if (id === "toaster") {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.72, 0.66), makeMat("#f2e6cf", { roughness: 0.5 }));
    body.position.y = 0.42;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 0.7), makeMat("#9bb0c4", { metalness: 0.45 }));
    trim.position.y = 0.1;
    const slotMat = makeMat("#2a2625");
    [-0.14, 0.14].forEach((sz) => {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.11), slotMat);
      slot.position.set(0, 0.79, sz);
      g.add(slot);
    });
    const toasts = new THREE.Group();
    [-0.14, 0.14].forEach((sz) => {
      const slice = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.08), makeMat("#d99a54"));
      slice.position.set(0, 0.96, sz);
      toasts.add(slice);
    });
    g.add(body, trim, toasts);
    refs.toasts = toasts;
  } else if (id === "alarm") {
    const bodyMat = makeMat("#e35344", { roughness: 0.45 });
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.38, 16), bodyMat);
    drum.rotation.x = Math.PI / 2;
    drum.position.y = 0.66;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), makeMat("#fff6db"));
    face.position.set(0, 0.66, 0.2);

    // Hands (default expression)
    const hands = new THREE.Group();
    hands.position.set(0, 0.66, 0.22);
    const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.02), makeMat("#2c3844"));
    h1.position.y = 0.09;
    const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.02), makeMat("#e06844"));
    h2.position.x = 0.08;
    hands.add(h1, h2);

    // Angry brows & fierce eyes (activated when grumpy/chili/hot)
    const angryFace = new THREE.Group();
    angryFace.position.set(0, 0.66, 0.23);
    angryFace.visible = false;
    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.03), makeMat("#1f1e24"));
    browL.position.set(-0.14, 0.14, 0);
    browL.rotation.z = -0.48;
    const browR = browL.clone();
    browR.position.set(0.14, 0.14, 0);
    browR.rotation.z = 0.48;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), makeMat("#c92a2a", { emissive: "#ff4433", emissiveIntensity: 0.6 }));
    eyeL.position.set(-0.13, 0.04, 0);
    const eyeR = eyeL.clone();
    eyeR.position.set(0.13, 0.04, 0);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.03), makeMat("#262228"));
    mouth.position.set(0, -0.14, 0);
    angryFace.add(browL, browR, eyeL, eyeR, mouth);

    // Twin bells
    const bells = new THREE.Group();
    [-0.36, 0.36].forEach((bx) => {
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), makeMat("#f2c85b", { metalness: 0.5 }));
      bell.position.set(bx, 1.15, 0);
      bell.rotation.z = bx < 0 ? 0.5 : -0.5;
      bells.add(bell);
    });
    const hammer = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 6), makeMat("#d8dce0", { metalness: 0.6 }));
    hammer.position.set(0, 1.24, 0);
    bells.add(hammer);

    [-0.24, 0.24].forEach((fx) => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), makeMat("#d4a448"));
      foot.position.set(fx, 0.12, 0.06);
      g.add(foot);
    });

    g.add(drum, face, hands, angryFace, bells);
    refs.bodyMat = bodyMat;
    refs.hands = hands;
    refs.angryFace = angryFace;
    refs.bells = bells;
  } else if (id === "radio") {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.68, 0.52), makeMat("#b87c4b"));
    box.position.y = 0.42;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.06), makeMat("#efe4c4"));
    grille.position.set(-0.18, 0.44, 0.26);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10), makeMat("#74d4e6", { emissive: "#38a3b8", emissiveIntensity: 0.45 }));
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.32, 0.44, 0.27);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.85, 6), makeMat("#d4e1ed", { metalness: 0.6 }));
    ant.position.set(0.38, 1.12, -0.08);
    ant.rotation.z = -0.25;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), makeMat("#ffe066", { emissive: "#ffaa00", emissiveIntensity: 0.5 }));
    tip.position.set(0.49, 1.52, -0.08);
    g.add(box, grille, dial, ant, tip);
    refs.tip = tip;
  } else {
    // Desk lamp
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.12, 12), makeMat("#667a8a", { metalness: 0.35 }));
    base.position.y = 0.06;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.78, 8), makeMat("#a8b9c7", { metalness: 0.4 }));
    arm.position.set(-0.08, 0.48, 0);
    arm.rotation.z = -0.22;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.46, 12, 1, true), makeMat("#f5cd6c", { side: THREE.DoubleSide, emissive: "#ffba42", emissiveIntensity: 0.25 }));
    shade.position.set(0.08, 0.96, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), makeMat("#fff9cc", { emissive: "#ffe47a", emissiveIntensity: 0.9 }));
    bulb.position.set(0.08, 0.8, 0);
    g.add(base, arm, shade, bulb);
    refs.bulb = bulb;
  }

  g.traverse((obj) => {
    if (obj.isMesh) obj.castShadow = true;
  });
  return { group: g, refs };
}

function buildPart3D(id) {
  const g = new THREE.Group();
  if (id === "chili") {
    const pod = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 8), makeMat("#eb4234", { emissive: "#9c1d11", emissiveIntensity: 0.3 }));
    pod.rotation.z = 2.4;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.12, 6), makeMat("#4ca853"));
    cap.position.set(-0.18, 0.18, 0);
    cap.rotation.z = 0.7;
    g.add(pod, cap);
  } else if (id === "rocket") {
    [-0.18, 0.18].forEach((rx) => {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.52, 8), makeMat("#e3ebf2", { metalness: 0.4 }));
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 8), makeMat("#eb5244"));
      nose.position.y = 0.36;
      const noz = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 8), makeMat("#56c7ff", { emissive: "#38b2ff", emissiveIntensity: 0.7 }));
      noz.position.y = -0.32;
      noz.rotation.x = Math.PI;
      const wrap = new THREE.Group();
      wrap.position.x = rx;
      wrap.add(tube, nose, noz);
      g.add(wrap);
    });
  } else if (id === "spring") {
    for (let i = 0; i < 4; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 6, 12), makeMat("#cedbe8", { metalness: 0.55 }));
      coil.rotation.x = Math.PI / 2;
      coil.position.y = -0.15 + i * 0.12;
      g.add(coil);
    }
  } else if (id === "magnet") {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.08, 8, 16, Math.PI), makeMat("#e64c42"));
    const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.14), makeMat("#d8e4ee", { metalness: 0.5 }));
    tipL.position.set(-0.24, -0.06, 0);
    const tipR = tipL.clone();
    tipR.position.set(0.24, -0.06, 0);
    g.add(arc, tipL, tipR);
  } else if (id === "ice") {
    const icMat = makeMat("#84e0ff", { transparent: true, opacity: 0.78, emissive: "#47b5eb", emissiveIntensity: 0.35 });
    for (let i = 0; i < 3; i++) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 - i * 0.03, 0), icMat);
      shard.scale.set(0.7, 1.5, 0.7);
      shard.position.set((i - 1) * 0.18, 0.08 * (i % 2), 0);
      shard.rotation.z = (i - 1) * 0.35;
      g.add(shard);
    }
  } else {
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), makeMat("#f2b6ff", { metalness: 0.7, roughness: 0.2, emissive: "#c65cff", emissiveIntensity: 0.45 }));
    g.add(ball);
  }
  return g;
}

function mount({ container }) {
  window.ISLAND_MAP?.setPaused?.(true);

  container.innerHTML =
    '<div class="mashup-stage-wrap scene3d-shell" data-phase="preview">' +
      '<div class="mashup-stage-hint">' + t("拖动 360° 旋转 · 点击互动") + "</div>" +
    "</div>";

  const wrap = container.querySelector(".mashup-stage-wrap");
  const hintEl = container.querySelector(".mashup-stage-hint");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#111d2e");
  scene.fog = new THREE.Fog("#111d2e", 9, 22);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 45);
  camera.position.set(2.4, 2.25, 3.6);

  let renderer = null;
  try {
    renderer = createRenderer(wrap, "scene3d-canvas mashup-canvas mashup-3d-canvas");
    wrap.prepend(renderer.domElement);
  } catch (err) {
    console.error("Workshop 3D WebGL unavailable:", err);
  }

  const controls = renderer ? new OrbitControls(camera, renderer.domElement) : null;
  if (controls) {
    controls.target.set(0, 0.72, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 6.8;
    controls.minPolarAngle = 0.32;
    controls.maxPolarAngle = 1.46;
    controls.autoRotate = false;
    controls.update();
  }

  // Spotlight Studio Lighting
  scene.add(new THREE.HemisphereLight("#d8ebff", "#1e2e47", 1.25));
  const keySpot = new THREE.SpotLight("#fff2d4", 35, 16, Math.PI / 4.2, 0.45, 1.5);
  keySpot.position.set(1.8, 5.4, 3.2);
  keySpot.castShadow = true;
  keySpot.shadow.mapSize.set(1024, 1024);
  scene.add(keySpot);

  const rimLight = new THREE.DirectionalLight("#54c7e8", 1.6);
  rimLight.position.set(-4, 3, -3);
  scene.add(rimLight);

  const flashLight = new THREE.PointLight("#ffe49e", 0, 8);
  flashLight.position.set(0, 1.2, 0.6);
  scene.add(flashLight);

  // Turntable pedestal
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 0.25, 24), makeMat("#16263b", { roughness: 0.9 }));
  floor.position.y = -0.3;
  floor.receiveShadow = true;
  scene.add(floor);

  const turntable = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.56, 0.24, 24), makeMat("#233752", { metalness: 0.25, roughness: 0.6 }));
  turntable.position.y = -0.06;
  turntable.receiveShadow = true;
  scene.add(turntable);

  const neonRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.44, 0.035, 8, 32),
    makeMat("#63e6c8", { emissive: "#2cd6b2", emissiveIntensity: 0.75 })
  );
  neonRing.rotation.x = Math.PI / 2;
  neonRing.position.y = 0.06;
  scene.add(neonRing);

  const gizmoGroup = new THREE.Group();
  gizmoGroup.position.y = 0.08;
  scene.add(gizmoGroup);

  const fxGroup = new THREE.Group();
  scene.add(fxGroup);

  const popupGroup = new THREE.Group();
  scene.add(popupGroup);

  // Studio dust motes
  const motes = [];
  const moteMat = makeMat("#8cc7f2", { emissive: "#5ba8e6", emissiveIntensity: 0.45 });
  const moteGeo = new THREE.OctahedronGeometry(0.025, 0);
  for (let i = 0; i < 20; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    m.position.set((Math.random() - 0.5) * 4.5, 0.3 + Math.random() * 2.8, (Math.random() - 0.5) * 4.5);
    scene.add(m);
    motes.push({ mesh: m, spd: 0.003 + Math.random() * 0.005, ph: Math.random() * Math.PI * 2 });
  }

  let currentBaseId = "fan";
  let currentPartId = "chili";
  let currentRes = null;
  let itemRig = null;
  let partObj = null;
  let phase = "preview"; // preview | synth | live
  let synthStart = 0;
  let synthPopped = false;
  let pokeT = 0;
  let nextStream = 0;
  let closed = false;
  let rafId = 0;

  const particles3D = [];
  const activePopups = [];

  function addPopup3D(text, color = "#fff9d6") {
    const p = createPopupSprite(text, color);
    p.sprite.position.set(0, 1.8, 0);
    popupGroup.add(p.sprite);
    activePopups.push({ ...p, life: 1.0 });
  }

  function spawnSpark3D(x, y, z, color, count = 12, smoke = false) {
    const geo = smoke ? new THREE.SphereGeometry(0.11, 7, 6) : new THREE.OctahedronGeometry(0.065, 0);
    const mat = makeMat(color, {
      transparent: smoke,
      opacity: smoke ? 0.72 : 1,
      emissive: smoke ? "#000000" : color,
      emissiveIntensity: smoke ? 0 : 0.4
    });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x + (Math.random() - 0.5) * 0.18, y, z + (Math.random() - 0.5) * 0.18);
      const a = Math.random() * Math.PI * 2;
      const spd = smoke ? 0.006 : 0.03 + Math.random() * 0.07;
      fxGroup.add(m);
      particles3D.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: smoke ? 0.022 + Math.random() * 0.015 : 0.02 + Math.random() * 0.07,
        vz: Math.sin(a) * spd,
        smoke,
        life: 1.0
      });
    }
  }

  function rebuildMeshes() {
    while (gizmoGroup.children.length) gizmoGroup.children.pop();
    itemRig = buildBaseItem3D(currentBaseId);
    partObj = buildPart3D(currentPartId);

    if (phase === "preview") {
      itemRig.group.position.set(-0.62, 0, 0);
      partObj.position.set(0.68, 0.55, 0);
      gizmoGroup.add(itemRig.group, partObj);
    } else {
      itemRig.group.position.set(0, 0, 0);
      partObj.position.set(0.45, 0.85, 0.2);
      if (currentPartId === "spring") partObj.position.set(0, 0.05, 0);
      if (currentPartId === "rocket") partObj.position.set(0, 0.45, -0.35);
      gizmoGroup.add(itemRig.group, partObj);
    }

    const isAngry = currentRes?.isAngryAlarm || (currentBaseId === "alarm" && currentPartId === "chili");
    if (itemRig.refs.angryFace && phase === "live" && isAngry) {
      itemRig.refs.angryFace.visible = true;
      itemRig.refs.hands.visible = false;
      itemRig.refs.bodyMat?.color.set("#d92929");
    }
  }

  function setPreview(itemId, partId) {
    currentBaseId = itemId || "fan";
    currentPartId = partId || "chili";
    currentRes = null;
    phase = "preview";
    wrap.dataset.phase = phase;
    rebuildMeshes();
  }

  function playMashup(res) {
    currentRes = res;
    currentBaseId = res?.item?.id || currentBaseId;
    currentPartId = res?.part?.id || currentPartId;
    phase = "synth";
    synthStart = performance.now();
    synthPopped = false;
    wrap.dataset.phase = phase;
    rebuildMeshes();
    sfx("dismantle");
  }

  // Poke vs Drag detection
  const canvasEl = renderer?.domElement;
  let downPos = null;
  const onPointerDown = (e) => { downPos = { x: e.clientX, y: e.clientY }; };
  const onPointerUp = (e) => {
    if (!downPos || Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) {
      downPos = null;
      return;
    }
    downPos = null;
    pokeT = 1.0;
    sfx("click");
    const isAngry = currentRes?.isAngryAlarm || (currentBaseId === "alarm" && currentPartId === "chili");
    spawnSpark3D(0, 0.9, 0, isAngry ? "#ff5c38" : "#ffe066", 12, false);
    addPopup3D(isAngry ? "💢😡" : "✨", isAngry ? "#ff9885" : "#ffe89e");
  };
  canvasEl?.addEventListener("pointerdown", onPointerDown);
  canvasEl?.addEventListener("pointerup", onPointerUp);

  function resize() {
    if (!renderer || !wrap) return;
    const w = Math.max(1, wrap.clientWidth);
    const h = Math.max(1, wrap.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(wrap);
  resize();

  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const timeSec = now * 0.001;
    controls?.update();

    motes.forEach((m) => {
      m.mesh.position.y += m.spd;
      m.mesh.position.x += Math.sin(timeSec + m.ph) * 0.002;
      if (m.mesh.position.y > 3.1) m.mesh.position.y = 0.2;
    });

    // Update 3D particles & smoke
    for (let i = particles3D.length - 1; i >= 0; i--) {
      const p = particles3D[i];
      p.mesh.position.x += p.vx;
      p.mesh.position.y += p.vy;
      p.mesh.position.z += p.vz;
      if (!p.smoke) p.vy -= 0.0025;
      p.life -= p.smoke ? 0.016 : 0.028;
      p.mesh.scale.setScalar(Math.max(0.02, p.smoke ? 1 + (1 - p.life) * 0.8 : p.life));
      if (p.smoke && p.mesh.material) p.mesh.material.opacity = Math.max(0, p.life * 0.65);
      if (p.life <= 0) {
        fxGroup.remove(p.mesh);
        particles3D.splice(i, 1);
      }
    }

    for (let i = activePopups.length - 1; i >= 0; i--) {
      const pop = activePopups[i];
      pop.sprite.position.y += 0.014;
      pop.life -= 0.022;
      pop.sprite.material.opacity = Math.max(0, pop.life);
      if (pop.life <= 0) {
        popupGroup.remove(pop.sprite);
        pop.dispose();
        activePopups.splice(i, 1);
      }
    }

    // 3-phase choreography
    if (phase === "synth") {
      const el = (now - synthStart) / 1000;
      if (el < 0.42) {
        const k = el / 0.42;
        const rad = 0.72 * (1 - k);
        const ang = k * Math.PI * 5;
        itemRig.group.position.set(-Math.cos(ang) * rad, 0.25 * Math.sin(k * Math.PI), -Math.sin(ang) * rad);
        partObj.position.set(Math.cos(ang) * rad, 0.55 + 0.25 * Math.sin(k * Math.PI), Math.sin(ang) * rad);
        flashLight.intensity = k * 8;
      } else {
        if (!synthPopped) {
          synthPopped = true;
          phase = "live";
          wrap.dataset.phase = phase;
          rebuildMeshes();
          flashLight.intensity = 16;
          spawnSpark3D(0, 0.85, 0, "#ffd452", 18, false);
        }
      }
    } else if (phase === "preview" && partObj) {
      partObj.position.y = 0.55 + Math.sin(timeSec * 3.2) * 0.09;
      partObj.rotation.y = timeSec * 1.4;
      if (itemRig?.refs?.blades) itemRig.refs.blades.rotation.z += 0.04;
    } else if (phase === "live") {
      flashLight.intensity *= 0.88;
      gizmoGroup.rotation.y += 0.008;

      const eggId = currentRes?.egg?.id;
      const isAngry = currentRes?.isAngryAlarm || (currentBaseId === "alarm" && currentPartId === "chili");

      if (itemRig?.refs?.blades) {
        itemRig.refs.blades.rotation.z += eggId === "flamethrower-fan" ? 0.34 : 0.14;
      }

      if (isAngry) {
        // Shaking red grumpy face + rising dense gray smoke + embers
        itemRig.group.rotation.z = Math.sin(timeSec * 38) * 0.09;
        itemRig.refs.bells.rotation.z = Math.sin(timeSec * 44) * 0.16;
        if (timeSec > nextStream) {
          nextStream = timeSec + 0.14;
          spawnSpark3D(0, 1.32, 0, "#505963", 2, true);
          spawnSpark3D(0, 1.24, 0.08, "#ff6838", 1, false);
        }
      } else if (eggId === "flamethrower-fan" || currentPartId === "chili") {
        if (timeSec > nextStream) {
          nextStream = timeSec + 0.1;
          spawnSpark3D(0, 0.96, 0.55, "#ff7233", 2, false);
        }
      } else if (eggId === "icbm-toast" || currentPartId === "rocket") {
        gizmoGroup.position.y = 0.16 + Math.abs(Math.sin(timeSec * 6)) * 0.32;
        if (itemRig?.refs?.toasts) itemRig.refs.toasts.position.y = Math.abs(Math.sin(timeSec * 4)) * 0.42;
        if (timeSec > nextStream) {
          nextStream = timeSec + 0.09;
          spawnSpark3D(0, 0.12, -0.2, "#4dc4ff", 2, false);
        }
      } else if (eggId === "runaway-alarm" || currentPartId === "spring") {
        gizmoGroup.position.y = 0.08 + Math.abs(Math.sin(timeSec * 7.5)) * 0.38;
        if (timeSec > nextStream) {
          nextStream = timeSec + 0.25;
          spawnSpark3D(0, 0.9, 0, "#75e3ff", 2, false);
        }
      } else if (currentPartId === "ice") {
        if (timeSec > nextStream) {
          nextStream = timeSec + 0.24;
          spawnSpark3D(0, 0.9, 0, "#9beeff", 2, false);
        }
      } else if (currentPartId === "disco") {
        neonRing.material.emissive.setHSL((timeSec * 0.4) % 1, 0.85, 0.55);
        if (timeSec > nextStream) {
          nextStream = timeSec + 0.22;
          spawnSpark3D(0, 1.1, 0, "#ff99f5", 2, false);
        }
      }
    }

    if (pokeT > 0.01) {
      pokeT *= 0.84;
      const bounce = 1 + Math.sin(pokeT * Math.PI * 3) * 0.14 * pokeT;
      gizmoGroup.scale.set(1 / Math.sqrt(bounce), bounce, 1 / Math.sqrt(bounce));
    } else {
      gizmoGroup.scale.set(1, 1, 1);
    }

    renderer?.render(scene, camera);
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
        () => canvasEl?.removeEventListener("pointerup", onPointerUp)
      ]
    });
  }

  setPreview("fan", "chili");
  rafId = requestAnimationFrame(animate);

  return {
    setPreview,
    playMashup,
    refreshLang() {
      if (hintEl) hintEl.textContent = t("拖动 360° 旋转 · 点击互动");
    },
    dispose
  };
}

window.MASHUP_STAGE = { mount };
