/**
 * Shared Low-Poly Three.js helpers, Tinker 3D character rig, billboard HUD sprites,
 * and resource disposal utilities for fullscreen 3D exploration & workshop scenes.
 */
import * as THREE from "three";

const t = (...args) => (window.t ? window.t(...args) : args[0]);

export function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.85,
    metalness: opts.metalness ?? 0.04,
    flatShading: opts.flatShading ?? true,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    emissive: opts.emissive ?? "#000000",
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide
  });
}

export function createRenderer(container, className) {
  const renderer = new THREE.WebGLRenderer({
    alpha: false,
    antialias: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.domElement.className = className;
  container.appendChild(renderer.domElement);
  return renderer;
}

function fitSpriteText(ctx, text, x, y, maxW, baseSize, minSize) {
  let size = baseSize;
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  while (size > minSize && ctx.measureText(text).width > maxW) {
    size -= 1;
    ctx.font = `800 ${size}px system-ui, sans-serif`;
  }
  let out = text;
  if (ctx.measureText(out).width > maxW) {
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxW) out = out.slice(0, -1);
    out = `${out}…`;
  }
  ctx.fillText(out, x, y);
}

/**
 * Low-Poly 3D Tinker Explorer matching island-scene-3d.js proportions and palette,
 * extended with articulated limbs, equippable tools, scarf, shield aura, and freeze cube.
 */
export function createTinker3D({ scale = 1 } = {}) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const actor = new THREE.Group();
  root.add(actor);

  const legMat = makeMat("#2c5444");
  const bootMat = makeMat("#6c4b34");
  const makeLeg = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.24, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.11), legMat);
    leg.position.y = -0.09;
    leg.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.16), bootMat);
    boot.position.set(0, -0.2, 0.02);
    boot.castShadow = true;
    pivot.add(leg, boot);
    actor.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-0.095);
  const rightLeg = makeLeg(0.095);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.34, 4, 8), makeMat("#4c997b"));
  torso.position.y = 0.5;
  torso.castShadow = true;
  torso.receiveShadow = true;
  actor.add(torso);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.16), makeMat("#8b7054"));
  pack.position.set(0, 0.5, -0.23);
  pack.castShadow = true;
  actor.add(pack);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.9, 0.02);
  actor.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), makeMat("#e7b18c"));
  head.castShadow = true;
  headGroup.add(head);

  const eyeMat = makeMat("#1f2b38", { roughness: 0.35 });
  const cheekMat = makeMat("#e8847b", { roughness: 0.9 });
  [-0.072, 0.072].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 5), eyeMat);
    eye.position.set(ex, 0.02, 0.175);
    headGroup.add(eye);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 4), cheekMat);
    cheek.scale.set(1.2, 0.65, 0.4);
    cheek.position.set(ex * 1.45, -0.03, 0.165);
    headGroup.add(cheek);
  });

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.58),
    makeMat("#e6cc73")
  );
  helmet.position.set(0, 0.09, -0.01);
  helmet.castShadow = true;
  headGroup.add(helmet);

  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.245, 0.045, 10, 1, false, -0.7, 1.4), makeMat("#d8b954"));
  visor.position.set(0, 0.06, 0.04);
  headGroup.add(visor);

  // Arms
  const makeArm = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.63, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.18, 3, 6), makeMat("#4c997b"));
    sleeve.position.y = -0.11;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 6, 5), makeMat("#e7b18c"));
    hand.position.y = -0.23;
    hand.castShadow = true;
    pivot.add(sleeve, hand);
    actor.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-0.27);
  const rightArm = makeArm(0.27);

  // Equippable tools in right hand
  const toolsGroup = new THREE.Group();
  toolsGroup.position.set(0, -0.24, 0.06);
  rightArm.add(toolsGroup);

  const axeGroup = new THREE.Group();
  const axeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.46, 6), makeMat("#8a5d3b"));
  axeHandle.rotation.x = Math.PI / 2;
  axeHandle.position.z = 0.16;
  const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.16), makeMat("#cbd9e6", { metalness: 0.45, roughness: 0.35 }));
  axeHead.position.set(0, 0.05, 0.34);
  axeGroup.add(axeHandle, axeHead);
  axeGroup.visible = false;
  toolsGroup.add(axeGroup);

  const shovelGroup = new THREE.Group();
  const shovelStick = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.5, 6), makeMat("#8f623d"));
  shovelStick.rotation.x = Math.PI / 2;
  shovelStick.position.z = 0.18;
  const shovelBlade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.16), makeMat("#a9c0d1", { metalness: 0.38, roughness: 0.4 }));
  shovelBlade.position.set(0, -0.01, 0.44);
  shovelGroup.add(shovelStick, shovelBlade);
  shovelGroup.visible = false;
  toolsGroup.add(shovelGroup);

  const grabberGroup = new THREE.Group();
  const grabRod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 6), makeMat("#3e898e"));
  grabRod.rotation.x = Math.PI / 2;
  grabRod.position.z = 0.2;
  const clawL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.13), makeMat("#dfe8ee", { metalness: 0.45 }));
  clawL.position.set(-0.045, 0, 0.5);
  clawL.rotation.y = 0.25;
  const clawR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.13), makeMat("#dfe8ee", { metalness: 0.45 }));
  clawR.position.set(0.045, 0, 0.5);
  clawR.rotation.y = -0.25;
  grabberGroup.add(grabRod, clawL, clawR);
  grabberGroup.visible = false;
  toolsGroup.add(grabberGroup);

  // Winter scarf
  const scarfGroup = new THREE.Group();
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 6, 12), makeMat("#d94f44"));
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 0.72, 0.01);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.045), makeMat("#c83f35"));
  scarfTail.position.set(0.14, 0.59, 0.16);
  scarfTail.rotation.z = -0.18;
  scarfGroup.add(scarfRing, scarfTail);
  scarfGroup.visible = false;
  actor.add(scarfGroup);

  // Summer bug-spray green aura
  const shieldGroup = new THREE.Group();
  const shieldSphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.68, 1),
    makeMat("#67e599", { transparent: true, opacity: 0.22, emissive: "#35bd6c", emissiveIntensity: 0.35 })
  );
  shieldSphere.position.y = 0.58;
  const shieldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.66, 0.025, 6, 20),
    makeMat("#94ffbe", { emissive: "#48e688", emissiveIntensity: 0.65 })
  );
  shieldRing.rotation.x = Math.PI / 2;
  shieldRing.position.y = 0.28;
  shieldGroup.add(shieldSphere, shieldRing);
  shieldGroup.visible = false;
  root.add(shieldGroup);

  // Winter freeze ice block
  const iceBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.32, 0.95),
    makeMat("#a4e6ff", { transparent: true, opacity: 0.64, roughness: 0.18, metalness: 0.12, emissive: "#57b7eb", emissiveIntensity: 0.25 })
  );
  iceBlock.position.y = 0.66;
  iceBlock.visible = false;
  root.add(iceBlock);

  return {
    root,
    setTool(kind) {
      axeGroup.visible = kind === "axe";
      shovelGroup.visible = kind === "shovel";
      grabberGroup.visible = kind === "grabber";
    },
    setScarf(on) {
      scarfGroup.visible = !!on;
    },
    setShield(on) {
      shieldGroup.visible = !!on;
    },
    setFrozen(on) {
      iceBlock.visible = !!on;
    },
    animate(timeSec, { moving = false, action = null, stunned = false } = {}) {
      if (iceBlock.visible) {
        actor.rotation.z = Math.sin(timeSec * 28) * 0.04;
        return;
      }
      if (moving) {
        const stride = Math.sin(timeSec * 14);
        leftLeg.rotation.x = stride * 0.7;
        rightLeg.rotation.x = -stride * 0.7;
        leftArm.rotation.x = -stride * 0.55;
        rightArm.rotation.x = stride * 0.55;
        actor.position.y = Math.abs(Math.cos(timeSec * 14)) * 0.06;
      } else {
        leftLeg.rotation.x *= 0.8;
        rightLeg.rotation.x *= 0.8;
        leftArm.rotation.x = Math.sin(timeSec * 2.4) * 0.05;
        rightArm.rotation.x = -Math.sin(timeSec * 2.4) * 0.05;
        actor.position.y = Math.sin(timeSec * 2.4) * 0.025;
      }
      if (action === "chop" || action === "dig") {
        rightArm.rotation.x = -0.85 + Math.sin(timeSec * 26) * 0.75;
      }
      actor.rotation.z = stunned ? Math.sin(timeSec * 24) * 0.14 : 0;
      if (shieldGroup.visible) {
        shieldSphere.rotation.y = timeSec * 1.4;
        shieldRing.rotation.z = timeSec * 2.2;
        const pulse = 1 + Math.sin(timeSec * 4) * 0.04;
        shieldGroup.scale.set(pulse, 1, pulse);
      }
    }
  };
}

/**
 * 3D billboard warmth progress sprite mounted directly above Tinker's head.
 */
export function createWarmthBarSprite() {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 56;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  let lastKey = "";

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
  );
  sprite.scale.set(1.55, 0.36, 1);
  sprite.position.set(0, 1.56, 0);
  sprite.renderOrder = 20;

  function update(pct, prefix = t("体温")) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    const key = `${clamped}|${prefix}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(13, 28, 46, 0.88)";
    ctx.strokeStyle = clamped < 30 ? "#ff7a6b" : "#9bd4f5";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(4, 4, 232, 48, 22);
    ctx.fill();
    ctx.stroke();

    const trackX = 16;
    const trackY = 29;
    const trackW = 208;
    const trackH = 14;
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.roundRect(trackX, trackY, trackW, trackH, 7);
    ctx.fill();

    const fillW = Math.max(8, (trackW * clamped) / 100);
    const grad = ctx.createLinearGradient(trackX, 0, trackX + trackW, 0);
    if (clamped < 30) {
      grad.addColorStop(0, "#ff5e52");
      grad.addColorStop(1, "#ff9f5a");
    } else {
      grad.addColorStop(0, "#66cfff");
      grad.addColorStop(1, "#ffae5c");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(trackX, trackY, fillW, trackH, 7);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitSpriteText(ctx, `🌡️ ${prefix} ${clamped}%`, 120, 17, 206, 15, 11);
    tex.needsUpdate = true;
  }

  update(100);
  return { sprite, update, dispose: () => { tex.dispose(); sprite.material.dispose(); } };
}

/**
 * Floating 3D feedback sprite (+1 🌱, 🚫🌲, +2 ★, etc.).
 */
export function createPopupSprite(text, color = "#fff9d6") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 68;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(12, 24, 38, 0.82)";
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 52, 24);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fitSpriteText(ctx, text, 128, 35, 218, 24, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.65, 0.44, 1);
  sprite.renderOrder = 25;
  return {
    sprite,
    dispose() {
      tex.dispose();
      mat.dispose();
    }
  };
}

const glowTexCache = new Map();

/**
 * Generates a procedural miniature-diorama studio environment via PMREMGenerator
 * so metallic, crystal, ice, and water surfaces reflect warm key + cool sky bounce.
 */
export function applyDioramaEnv(renderer, scene, opts = {}) {
  if (!renderer || !scene) return () => {};
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader?.();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(opts.bg ?? "#182844");

    const addPanel = (color, pos, scale, rot = [0, 0, 0]) => {
      const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
      const g = new THREE.PlaneGeometry(scale[0], scale[1]);
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(rot[0], rot[1], rot[2]);
      envScene.add(mesh);
      return [g, m];
    };

    const tempItems = [
      addPanel(opts.key ?? "#ffe3b5", [8, 7, 6], [10, 8], [0, -Math.PI * 0.35, 0]),
      addPanel(opts.fill ?? "#4976b8", [-8, 5, -6], [11, 8], [0, Math.PI * 0.65, 0]),
      addPanel(opts.rim ?? "#d9ecff", [0, 10, -4], [12, 12], [Math.PI * 0.5, 0, 0]),
      addPanel(opts.bounce ?? "#223656", [0, -8, 0], [14, 14], [-Math.PI * 0.5, 0, 0])
    ];

    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;
    if ("environmentIntensity" in scene) {
      scene.environmentIntensity = opts.intensity ?? 0.65;
    }
    scene.userData._envRt?.dispose?.();
    scene.userData._envRt = rt;

    tempItems.forEach(([g, m]) => {
      g.dispose();
      m.dispose();
    });
    pmrem.dispose();
    return () => {
      rt.dispose();
      if (scene.userData._envRt === rt) scene.userData._envRt = null;
    };
  } catch {
    return () => {};
  }
}

/**
 * Shared radial-gradient halo sprite for glowing windows, fireflies, sun corona, and runes.
 */
export function createGlowSprite(colorHex = "#fff2c6", size = 1, opacity = 0.85) {
  let tex = glowTexCache.get("radial");
  if (!tex) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.28, "rgba(255,255,255,0.72)");
    g.addColorStop(0.62, "rgba(255,255,255,0.22)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    glowTexCache.set("radial", tex);
  }
  const mat = new THREE.SpriteMaterial({
    map: tex,
    color: colorHex,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  mat.userData.sharedGlow = true;
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(size, size, 1);
  return sprite;
}

export function disposeScene3D({ renderer, scene, controls, rafId, resizeObserver, cleanups = [] }) {
  if (rafId) cancelAnimationFrame(rafId);
  resizeObserver?.disconnect?.();
  cleanups.forEach((fn) => {
    try { fn?.(); } catch {}
  });
  scene?.userData?._envRt?.dispose?.();
  if (scene?.userData) scene.userData._envRt = null;
  scene?.traverse((obj) => {
    if (obj.geometry?.dispose) obj.geometry.dispose();
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    mats.forEach((m) => {
      if (m.map && m.map !== glowTexCache.get("radial") && m.map.dispose) m.map.dispose();
      if (m.bumpMap?.dispose) m.bumpMap.dispose();
      if (m.emissiveMap && m.emissiveMap !== m.map && m.emissiveMap.dispose) m.emissiveMap.dispose();
      m.dispose?.();
    });
  });
  controls?.dispose?.();
  if (renderer) {
    renderer.dispose?.();
    try { renderer.forceContextLoss?.(); } catch {}
    renderer.domElement?.remove?.();
  }
  window.ISLAND_MAP?.setPaused?.(false);
}
