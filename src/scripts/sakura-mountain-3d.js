/* Dedicated sculpted stylized floating mountain diorama for Planet 1 (Sakura Cloud Homeworld). */
import * as THREE from "three";

export function getSakuraMountainFloorPos(floor = 1, maxFloors = 15) {
  const cap = Math.max(5, Math.floor(Number(maxFloors) || 15));
  const f = Math.max(1, Math.min(cap, Math.floor(Number(floor) || 1)));
  if (f === cap) {
    return { x: 0, y: 8.95, z: 0.45, angle: Math.PI / 2, radius: 0.45, isSummit: true };
  }
  const progress = (f - 1) / Math.max(1, cap - 1);
  const radius = 4.95 - progress * 3.05;
  const angle = 0.92 + (f - 1) * 0.6;
  return {
    x: Math.cos(angle) * radius,
    y: 1.88 + progress * 6.55,
    z: Math.sin(angle) * (radius * 0.92),
    angle,
    radius,
    isSummit: false
  };
}

export function drawPainterlySakuraSky(canvas, theme) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#1495ea");
  grad.addColorStop(0.34, "#2db8f7");
  grad.addColorStop(0.48, "#7ad8ff");
  grad.addColorStop(0.57, "#f9bfd9");
  grad.addColorStop(0.66, "#ffe2bd");
  grad.addColorStop(0.78, "#cde1f7");
  grad.addColorStop(1.0, "#b8d4f2");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Diagonal sunlit god-ray streaks across upper-right sky
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const rx = w * (0.58 + i * 0.065);
    const ray = ctx.createLinearGradient(rx, 0, rx - w * 0.24, h * 0.72);
    ray.addColorStop(0, "rgba(255, 246, 210, 0.22)");
    ray.addColorStop(0.6, "rgba(255, 224, 185, 0.09)");
    ray.addColorStop(1, "rgba(255, 224, 185, 0)");
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(rx - 22, 0);
    ctx.lineTo(rx + 28, 0);
    ctx.lineTo(rx - w * 0.22 + 54, h * 0.74);
    ctx.lineTo(rx - w * 0.22 - 46, h * 0.74);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Warm upper-right sun aura
  const sun = ctx.createRadialGradient(w * 0.78, h * 0.22, 12, w * 0.78, h * 0.22, w * 0.26);
  sun.addColorStop(0, "rgba(255, 250, 224, 0.78)");
  sun.addColorStop(0.45, "rgba(255, 228, 188, 0.3)");
  sun.addColorStop(1, "rgba(255, 224, 180, 0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Soft layered horizon cumulus clouds wrapping 360 degrees
  const cloudPuffs = [
    [0.08, 0.56, 78, 34, 0.48], [0.16, 0.54, 96, 40, 0.55], [0.28, 0.58, 110, 42, 0.5],
    [0.42, 0.53, 86, 36, 0.58], [0.56, 0.57, 118, 44, 0.52], [0.68, 0.54, 92, 38, 0.6],
    [0.82, 0.57, 108, 42, 0.56], [0.94, 0.55, 84, 34, 0.48],
    [0.14, 0.71, 160, 56, 0.58], [0.46, 0.72, 190, 60, 0.62], [0.79, 0.70, 175, 58, 0.6]
  ];
  for (const [cx, cy, rx, ry, alpha] of cloudPuffs) {
    const cg = ctx.createRadialGradient(w * cx, h * cy - ry * 0.2, rx * 0.15, w * cx, h * cy, rx);
    cg.addColorStop(0, `rgba(255, 248, 240, ${alpha})`);
    cg.addColorStop(0.65, `rgba(255, 214, 198, ${alpha * 0.68})`);
    cg.addColorStop(1, "rgba(255, 210, 200, 0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(w * cx, h * cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function createFacetedCragGeo(rBot, rTop, height, radSegs, hSegs, seed, paletteColors, jitter = 0.28) {
  const safeTop = Math.max(0.02, rTop);
  const baseGeo = new THREE.CylinderGeometry(safeTop, rBot, height, radSegs, hSegs, false);
  const pos = baseGeo.attributes.position;
  const halfH = height * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const rad = Math.hypot(vx, vz);
    if (rad < 0.001) continue;
    const ang = Math.atan2(vz, vx);
    const hNorm = (vy + halfH) / Math.max(0.01, height);
    const pinch = 1 - Math.abs(hNorm - 0.5) * 0.35;
    const ridgeA = Math.sin(ang * 3 + vy * 0.9 + seed);
    const ridgeB = Math.cos(ang * 5 - vy * 1.2 + seed * 2.1);
    const ridgeC = Math.sin(ang * 2 + seed * 0.7);
    const disp = 1 + (ridgeA * 0.55 + ridgeB * 0.32 + ridgeC * 0.25) * jitter * pinch;
    pos.setX(i, vx * disp);
    pos.setZ(i, vz * disp);
    if (hNorm > 0.08 && hNorm < 0.94) {
      pos.setY(i, vy + (ridgeB * 0.16 * jitter * height));
    }
  }
  const geo = baseGeo.toNonIndexed();
  baseGeo.dispose();
  geo.computeVertexNormals();

  const pAttr = geo.attributes.position;
  const nAttr = geo.attributes.normal;
  const count = pAttr.count;
  const colors = new Float32Array(count * 3);
  const ridgeCol = new THREE.Color(paletteColors[0] || "#42df80");
  const brightCol = new THREE.Color(paletteColors[1] || "#28c46b");
  const midCol = new THREE.Color(paletteColors[2] || "#169f61");
  const deepCol = new THREE.Color(paletteColors[3] || "#0d624c");
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i += 3) {
    const ny = (nAttr.getY(i) + nAttr.getY(i + 1) + nAttr.getY(i + 2)) / 3;
    const avgY = (pAttr.getY(i) + pAttr.getY(i + 1) + pAttr.getY(i + 2)) / 3;
    const hFrac = Math.max(0, Math.min(1, (avgY + halfH) / Math.max(0.01, height)));
    const facetTone = Math.sin(i * 0.37 + seed) * 0.5 + 0.5;
    if (ny > 0.42 || (hFrac > 0.8 && ny > 0.1)) {
      tmp.copy(ny > 0.65 ? ridgeCol : brightCol);
    } else if (ny < -0.25) {
      tmp.copy(deepCol);
    } else {
      tmp.copy(facetTone > 0.46 ? midCol : brightCol).lerp(deepCol, facetTone < 0.22 ? 0.45 : 0.1);
    }
    for (let k = 0; k < 3; k++) {
      colors[(i + k) * 3] = tmp.r;
      colors[(i + k) * 3 + 1] = tmp.g;
      colors[(i + k) * 3 + 2] = tmp.b;
    }
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

function createWaterfallTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, canvas.width, 0);
  bg.addColorStop(0, "rgba(42, 212, 245, 0.35)");
  bg.addColorStop(0.2, "#38e3ff");
  bg.addColorStop(0.5, "#9cf8ff");
  bg.addColorStop(0.8, "#38e3ff");
  bg.addColorStop(1, "rgba(42, 212, 245, 0.35)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 24; i++) {
    const sx = ((i * 19) % 52) + 6;
    const sy = (i * 29) % 128;
    const len = 18 + (i % 4) * 10;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.82)" : "rgba(206,253,255,0.58)";
    ctx.fillRect(sx, sy, 3 + (i % 2), len);
    if (sy + len > 128) ctx.fillRect(sx, sy - 128, 3 + (i % 2), len);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1.4);
  return tex;
}

function createWaterfallAlphaMap() {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0.0, "#ffffff");
  g.addColorStop(0.72, "#ffffff");
  g.addColorStop(1.0, "#000000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function createGodRayTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(64, 128, 8, 64, 128, 124);
  g.addColorStop(0.0, "rgba(255, 246, 205, 0.24)");
  g.addColorStop(0.55, "rgba(255, 240, 195, 0.10)");
  g.addColorStop(1.0, "rgba(255, 236, 185, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTwoToneCloudMesh(radius, seed) {
  const raw = new THREE.SphereGeometry(radius, 14, 10);
  const pos = raw.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const wobble = 1 + Math.sin(x * 2.1 + y * 1.7 + seed) * 0.06;
    pos.setXYZ(i, x * wobble * 1.28, y * 0.68, z * wobble * 0.96);
  }
  const geo = raw.toNonIndexed();
  raw.dispose();
  geo.computeVertexNormals();
  const nAttr = geo.attributes.normal;
  const pAttr = geo.attributes.position;
  const cols = new Float32Array(pAttr.count * 3);
  const topCol = new THREE.Color("#ffffff");
  const sideCol = new THREE.Color("#ffece0");
  const botCol = new THREE.Color("#ffd2b8");
  const c = new THREE.Color();
  for (let i = 0; i < pAttr.count; i += 3) {
    const ny = (nAttr.getY(i) + nAttr.getY(i + 1) + nAttr.getY(i + 2)) / 3;
    c.copy(ny > 0.22 ? topCol : ny > -0.18 ? sideCol : botCol);
    for (let k = 0; k < 3; k++) {
      cols[(i + k) * 3] = c.r;
      cols[(i + k) * 3 + 1] = c.g;
      cols[(i + k) * 3 + 2] = c.b;
    }
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: false })
  );
}

export function buildSakuraMountainGroup(maxFloors = 15, createGlowSpriteFn = null) {
  const group = new THREE.Group();
  const waterfalls = [];
  const mistSprites = [];
  const clouds = [];
  const floatingRocks = [];

  const emeraldPalette = ["#42df80", "#28c46b", "#169f61", "#0d624c"];
  const cragMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.72, metalness: 0.04, flatShading: true
  });
  const rockMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.86, metalness: 0.03, flatShading: true
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    vertexColors: true, emissive: "#47291c", emissiveIntensity: 0.32, roughness: 0.84, metalness: 0.02, flatShading: true
  });
  const pastelRockMat = new THREE.MeshStandardMaterial({
    vertexColors: true, emissive: "#382f36", emissiveIntensity: 0.24, roughness: 0.82, metalness: 0.02, flatShading: true
  });
  const grassMat = new THREE.MeshStandardMaterial({ color: "#7be039", roughness: 0.78, flatShading: true });
  const grassSideMat = new THREE.MeshStandardMaterial({ color: "#5ab82b", roughness: 0.84, flatShading: true });
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#7a4e37", roughness: 0.9, flatShading: true });

  const addMesh = (geo, mat, pos, rot = null, scale = null) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // 1. Broad irregular meadow base & stepped grass overhang
  const meadowTop = createFacetedCragGeo(5.75, 5.85, 0.34, 18, 2, 1.3, ["#88ea42", "#7be039", "#64c932", "#4aa629"], 0.14);
  addMesh(meadowTop, rockMat, [0, 1.56, 0], null, [1, 1, 0.92]);
  const meadowRim = createFacetedCragGeo(5.55, 5.75, 0.34, 16, 2, 2.7, ["#63c432", "#54ae2c", "#408f26", "#2f7021"], 0.15);
  addMesh(meadowRim, rockMat, [0, 1.24, 0], null, [1, 1, 0.92]);

  // 2. Sculpted warm brown underside cone + bounce fill light + slope magma cracks + bright turquoise crystals
  const bellyGeo = createFacetedCragGeo(0.32, 5.45, 5.45, 14, 5, 4.1, ["#b88464", "#9a6b4f", "#7e543f", "#644132"], 0.24);
  addMesh(bellyGeo, bellyMat, [0, -1.55, 0], null, [1, 1, 0.92]);
  // Secondary rocky outcrops beneath island flanks
  [[-2.9, -0.7, 2.3, 1.5], [3.1, -0.9, 1.8, 1.4], [0.2, -1.3, -2.8, 1.6]].forEach(([rx, ry, rz, r], idx) => {
    const subBelly = createFacetedCragGeo(0.18, r, 2.8, 7, 3, 7.2 + idx, ["#b07d5e", "#95664b", "#774f3b", "#5c3b2d"], 0.28);
    addMesh(subBelly, bellyMat, [rx, ry, rz]);
  });
  const undersideFill = new THREE.PointLight("#ffb67c", 2.0, 15, 1.3);
  undersideFill.position.set(0, -4.4, 2.2);
  group.add(undersideFill);

  const magmaMat = new THREE.MeshStandardMaterial({
    color: "#ffb44d", emissive: "#ff8c24", emissiveIntensity: 1.5, roughness: 0.24, flatShading: true
  });
  for (let v = 0; v < 8; v++) {
    const a = v * 0.78 + 0.35;
    const rad = 2.15 + (v % 2) * 0.55;
    const vy = -1.25 - (v % 2) * 0.45;
    const vein = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25 + (v % 3) * 0.3, 0.14), magmaMat);
    vein.position.set(Math.cos(a) * rad, vy, Math.sin(a) * rad * 0.9);
    vein.lookAt(0, vy - 1.3, 0);
    vein.rotateX(Math.PI / 2 - 0.52);
    group.add(vein);
  }

  const crystalMat = new THREE.MeshStandardMaterial({
    color: "#45ffea", emissive: "#14ead9", emissiveIntensity: 1.15, roughness: 0.16, flatShading: true
  });
  for (let c = 0; c < 16; c++) {
    const a = (c * Math.PI * 2) / 16 + 0.15;
    const tier = c % 3;
    const r = 4.35 - tier * 1.1;
    const cy = 0.25 - tier * 1.12;
    const len = 1.05 + (c % 4) * 0.38;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28 + (c % 2) * 0.1, len, 6), crystalMat);
    spike.position.set(Math.cos(a) * r, cy, Math.sin(a) * r * 0.9);
    spike.rotation.set(Math.PI + Math.sin(a) * 0.34, a, Math.cos(a) * -0.34);
    spike.castShadow = true;
    group.add(spike);
  }

  // 3. Sculpted multi-peak emerald mountain core (wide heroic cone, NEVER a skinny cylinder!)
  const mainCrag = createFacetedCragGeo(4.15, 1.35, 7.3, 14, 7, 0.8, emeraldPalette, 0.26);
  addMesh(mainCrag, cragMat, [0, 5.2, -0.25], null, [1.04, 1, 0.94]);

  // Asymmetric flanking rocky cliff buttresses for dramatic jagged silhouette
  [
    [2.55, 0.85, 3.8, -2.55, 3.55, 0.4, 1.7],
    [2.35, 0.72, 4.1, 2.45, 3.7, -0.35, 2.9],
    [2.1, 0.65, 3.6, 0.15, 3.45, -2.2, 4.4],
    [1.85, 0.6, 3.5, -1.65, 5.45, -1.35, 5.8],
    [1.8, 0.55, 3.4, 1.75, 5.3, 0.95, 7.1]
  ].forEach(([rb, rt, h, px, py, pz, sd]) => {
    addMesh(createFacetedCragGeo(rb, rt, h, 9, 4, sd, emeraldPalette, 0.3), cragMat, [px, py, pz]);
  });

  // Twin jagged emerald peaks soaring behind the summit shrine
  addMesh(createFacetedCragGeo(1.45, 0.14, 3.7, 7, 4, 9.2, emeraldPalette, 0.34), cragMat, [-0.38, 10.05, -1.32], [-0.08, 0.2, 0.1]);
  addMesh(createFacetedCragGeo(1.12, 0.12, 2.95, 7, 3, 11.4, emeraldPalette, 0.32), cragMat, [0.72, 9.65, -1.18], [-0.05, -0.3, -0.14]);
  addMesh(createFacetedCragGeo(0.95, 0.1, 2.35, 6, 3, 13.1, emeraldPalette, 0.3), cragMat, [-1.15, 9.1, -0.9], [0.06, 0.4, 0.18]);

  // 4. Four sculpted grassy cliff meadow terraces supporting trees & landmarks
  [
    [-2.05, 4.78, 1.35, 1.95, 0.32, 1.35],
    [2.35, 5.35, 0.75, 1.48, 0.28, 1.2],
    [-1.45, 6.82, 0.92, 1.32, 0.26, 1.05],
    [1.35, 7.52, 0.55, 1.2, 0.24, 0.95]
  ].forEach(([lx, ly, lz, rx, h, rz], idx) => {
    const cap = createFacetedCragGeo(rx * 0.94, rx, h, 9, 1, 20 + idx, ["#8be844", "#7be039", "#63c432", "#4ba128"], 0.18);
    addMesh(cap, rockMat, [lx, ly, lz], null, [1, 1, rz / rx]);
    const subRock = createFacetedCragGeo(rx * 0.45, rx * 0.88, 1.35, 7, 2, 25 + idx, emeraldPalette, 0.28);
    addMesh(subRock, cragMat, [lx, ly - 0.76, lz], null, [1, 1, rz / rx]);
  });

  // 5. Lush multi-puff trees (sakura, round sunlit foliage, and layered pines)
  const addSakuraTree = (tx, ty, tz, sc = 1) => {
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    tg.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.72, 6), trunkMat);
    trunk.position.y = 0.36;
    trunk.rotation.z = 0.08;
    tg.add(trunk);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.45, 5), trunkMat);
    limb.position.set(-0.14, 0.62, 0.04);
    limb.rotation.z = 0.62;
    tg.add(limb);
    const pinkShades = ["#ff7bb5", "#ffa4d0", "#ffd1e8"];
    [
      [0, 0.88, 0, 0.48, 0],
      [-0.32, 0.78, 0.14, 0.36, 1],
      [0.34, 0.8, -0.08, 0.34, 1],
      [0.08, 1.05, 0.1, 0.34, 2],
      [-0.12, 0.95, -0.24, 0.3, 0],
      [0.18, 0.74, 0.24, 0.28, 2]
    ].forEach(([px, py, pz, r, ci]) => {
      const puff = new THREE.Mesh(
        new THREE.IcosahedronGeometry(r, 1),
        new THREE.MeshStandardMaterial({ color: pinkShades[ci], roughness: 0.82, flatShading: true })
      );
      puff.position.set(px, py, pz);
      puff.scale.set(1.12, 0.82, 1.05);
      puff.castShadow = true;
      tg.add(puff);
    });
    group.add(tg);
  };

  const addRoundTree = (tx, ty, tz, sc = 1) => {
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    tg.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.56, 6), trunkMat);
    trunk.position.y = 0.28;
    tg.add(trunk);
    const greens = ["#79dc3c", "#52b834", "#3a9632"];
    [
      [0, 0.7, 0, 0.38, 0],
      [-0.22, 0.6, 0.12, 0.28, 1],
      [0.22, 0.62, -0.08, 0.27, 2],
      [0.04, 0.88, 0.05, 0.26, 0],
      [-0.08, 0.58, -0.2, 0.24, 1]
    ].forEach(([px, py, pz, r, ci]) => {
      const puff = new THREE.Mesh(
        new THREE.IcosahedronGeometry(r, 1),
        new THREE.MeshStandardMaterial({ color: greens[ci], roughness: 0.82, flatShading: true })
      );
      puff.position.set(px, py, pz);
      puff.castShadow = true;
      tg.add(puff);
    });
    group.add(tg);
  };

  const addPineTree = (tx, ty, tz, sc = 1) => {
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    tg.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.42, 6), trunkMat);
    trunk.position.y = 0.21;
    tg.add(trunk);
    [
      [0.44, 0.48, 0.42, "#22733f"],
      [0.34, 0.44, 0.68, "#2f914e"],
      [0.24, 0.38, 0.94, "#43b35c"]
    ].forEach(([r, h, y, col]) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(r, h, 7),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.82, flatShading: true })
      );
      cone.position.y = y;
      cone.castShadow = true;
      tg.add(cone);
    });
    group.add(tg);
  };

  // Prominent sakura trees on mid-upper shelves & front-right meadow
  addSakuraTree(-1.55, 6.94, 1.05, 1.05);
  addSakuraTree(1.42, 7.62, 0.62, 0.96);
  addSakuraTree(-2.75, 4.92, 0.72, 0.85);
  addSakuraTree(4.35, 1.72, 1.2, 0.98);
  addSakuraTree(-4.2, 1.72, -1.65, 0.92);
  addSakuraTree(1.1, 6.2, -2.15, 0.92);

  // Dense round forest grove on mid-left forest shelf + lower meadow
  addRoundTree(-2.35, 4.92, 1.65, 0.95);
  addRoundTree(-1.82, 4.92, 1.82, 0.85);
  addRoundTree(-2.75, 4.92, 1.25, 0.82);
  addRoundTree(-1.45, 4.92, 1.48, 0.9);
  addRoundTree(-4.35, 1.72, 0.95, 1.02);
  addRoundTree(3.65, 1.72, -1.85, 0.96);
  addRoundTree(0.45, 1.72, 2.75, 0.84);

  // Layered pines framing village cottages and rocky crags
  [
    [-4.65, 1.72, 2.25, 1.05], [-3.85, 1.72, 2.95, 0.9], [-0.45, 1.72, 3.15, 0.95],
    [0.25, 1.72, 3.45, 0.82], [3.85, 1.72, 1.95, 0.94], [2.45, 1.72, -3.45, 1.05],
    [-2.55, 1.72, -3.55, 1.0], [-0.95, 5.05, 0.75, 0.86], [2.75, 5.48, 0.32, 0.8],
    [1.82, 7.58, 0.15, 0.78], [-2.15, 6.88, 0.45, 0.76], [0.25, 4.45, -2.95, 0.95]
  ].forEach(([px, py, pz, sc]) => addPineTree(px, py, pz, sc));

  // 6. Village cottages, fence, and glowing sci-fi landing pad + mini starfighter on front meadow
  const addCottage = (cx, cy, cz, rotY, roofHex) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.rotation.y = rotY;
    const plasterMat = new THREE.MeshStandardMaterial({ color: "#f6ebd4", roughness: 0.85, flatShading: true });
    const woodMat = new THREE.MeshStandardMaterial({ color: "#8c5b3b", roughness: 0.88, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.76, flatShading: true });
    const glowWin = new THREE.MeshStandardMaterial({
      color: "#ffe484", emissive: "#ffae34", emissiveIntensity: 1.35, roughness: 0.25
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.78), plasterMat);
    body.position.y = 0.34;
    body.castShadow = true;
    body.receiveShadow = true;
    cg.add(body);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.56, 4), roofMat);
    roof.position.y = 0.92;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    cg.add(roof);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.16), woodMat);
    chimney.position.set(0.26, 0.98, -0.18);
    cg.add(chimney);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.04), woodMat);
    door.position.set(0, 0.2, 0.4);
    cg.add(door);

    [-0.27, 0.27].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.05), glowWin);
      win.position.set(wx, 0.42, 0.4);
      cg.add(win);
    });
    group.add(cg);
  };

  addCottage(-3.65, 1.72, 2.55, 0.48, "#f4c855");
  addCottage(1.35, 1.72, 3.85, -0.34, "#6e8599");

  // Village wooden fence posts & rails along front path
  [[-1.1, 1.72, 4.25, 0.15], [0.25, 1.72, 4.35, -0.12]].forEach(([fx, fy, fz, ry]) => {
    const fg = new THREE.Group();
    fg.position.set(fx, fy, fz);
    fg.rotation.y = ry;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.06), trunkMat);
    rail.position.y = 0.2;
    fg.add(rail);
    [-0.42, 0, 0.42].forEach((px) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.08), trunkMat);
      p.position.set(px, 0.14, 0);
      fg.add(p);
    });
    group.add(fg);
  });

  // Hexagonal sci-fi landing pad + sleek mini white-and-orange starfighter on right harbor
  const pad = new THREE.Group();
  pad.position.set(2.55, 1.74, 3.35);
  const padBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.84, 0.14, 6),
    new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.45, metalness: 0.35, flatShading: true })
  );
  padBase.position.y = 0.07;
  padBase.receiveShadow = true;
  pad.add(padBase);
  const padGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.56, 6),
    new THREE.MeshBasicMaterial({ color: "#38f2ff", side: THREE.DoubleSide })
  );
  padGlow.rotation.x = -Math.PI / 2;
  padGlow.position.y = 0.15;
  pad.add(padGlow);
  const shipBody = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.64, 5),
    new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.3, flatShading: true })
  );
  shipBody.rotation.x = Math.PI / 2;
  shipBody.position.set(0, 0.26, 0.04);
  pad.add(shipBody);
  const shipWing = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.04, 0.22),
    new THREE.MeshStandardMaterial({ color: "#fb923c", roughness: 0.35, flatShading: true })
  );
  shipWing.position.set(0, 0.24, -0.05);
  pad.add(shipWing);
  group.add(pad);

  // 7. Forest terrace mana crystal cluster, chests & mid-right cliff golden pavilion
  const manaCluster = new THREE.Group();
  manaCluster.position.set(-1.32, 4.94, 1.18);
  [[0, 0.42, 0, 0.2, 0.85, 0], [-0.18, 0.26, 0.12, 0.12, 0.52, 0.35], [0.16, 0.28, -0.1, 0.13, 0.56, -0.3]].forEach(([x, y, z, r, h, rz]) => {
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), crystalMat);
    cr.scale.set(1, h / (r * 2), 1);
    cr.position.set(x, y, z);
    cr.rotation.z = rz;
    manaCluster.add(cr);
  });
  group.add(manaCluster);

  const goldMat = new THREE.MeshStandardMaterial({
    color: "#fbbf24", emissive: "#d97706", emissiveIntensity: 0.38, metalness: 0.55, roughness: 0.28, flatShading: true
  });
  [[-2.55, 4.98, 1.85], [-1.92, 4.98, 2.02]].forEach(([cx, cy, cz]) => {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.16), goldMat);
    chest.position.set(cx, cy, cz);
    chest.rotation.y = 0.45;
    group.add(chest);
  });

  // Ornate golden cliff pavilion on mid-right ledge
  const gazebo = new THREE.Group();
  gazebo.position.set(2.58, 5.48, 0.78);
  const gBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.12, 8), goldMat);
  gBase.position.y = 0.06;
  gazebo.add(gBase);
  for (let p = 0; p < 6; p++) {
    const pa = (p * Math.PI) / 3;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.52, 5), goldMat);
    col.position.set(Math.cos(pa) * 0.34, 0.34, Math.sin(pa) * 0.34);
    gazebo.add(col);
  }
  const gDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ color: "#b68cf0", roughness: 0.35, flatShading: true })
  );
  gDome.position.y = 0.58;
  gazebo.add(gDome);
  const gHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.03, 6, 18),
    new THREE.MeshBasicMaterial({ color: "#fef08a" })
  );
  gHalo.rotation.x = Math.PI / 2;
  gHalo.position.y = 1.06;
  gazebo.add(gHalo);
  group.add(gazebo);

  // 8. Animated scrolling waterfalls (2 upper ravines + 2 iconic front base-rim cascades with mist fade)
  const wfAlpha = createWaterfallAlphaMap();
  const makeCascade = (x, y, z, w, h, lookX, lookZ, speed, mistScale = 1.15, fadeBottom = false) => {
    const tex = createWaterfallTexture();
    const wMat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaMap: fadeBottom ? wfAlpha : null,
      color: "#72f5ff",
      emissive: "#16c8e8",
      emissiveIntensity: 0.65,
      roughness: 0.18,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wMat);
    mesh.position.set(x, y, z);
    mesh.lookAt(lookX, y, lookZ);
    group.add(mesh);
    waterfalls.push({ mesh, tex, baseY: y, phase: waterfalls.length * 1.1, speed });
    if (createGlowSpriteFn) {
      const mist = createGlowSpriteFn("#b8fbff", mistScale, 0.62);
      mist.position.set(x, y - h * 0.45, z);
      group.add(mist);
      mistSprites.push({ sprite: mist, phase: mistSprites.length * 1.2 });
    }
  };

  makeCascade(-2.95, 3.25, 2.05, 0.55, 3.1, -5.2, 3.8, 0.02, 1.3, false);
  makeCascade(2.25, 4.15, 1.92, 0.46, 2.5, 4.5, 3.6, 0.018, 1.15, false);
  makeCascade(-3.7, -0.45, 3.7, 0.72, 4.2, -5.6, 5.8, 0.022, 1.65, true);
  makeCascade(3.85, -0.45, 3.55, 0.68, 4.1, 5.8, 5.4, 0.022, 1.6, true);

  // 9. Silky two-tone sunlit cumulus clouds (underside sea + mid flank + hero summit UFO clouds)
  [
    [-4.8, -4.1, 2.8, 1.65], [0.2, -4.4, 4.2, 1.8], [5.1, -3.9, 2.3, 1.6],
    [-5.8, -3.7, -2.5, 1.7], [5.4, -4.0, -2.9, 1.65], [0.0, -4.5, -4.5, 1.75],
    [-6.6, 4.2, 1.4, 1.25], [6.5, 5.3, 0.9, 1.22], [-4.8, 7.6, -2.2, 1.15],
    [-2.4, 10.9, -0.8, 1.35], [2.45, 11.15, -0.5, 1.4]
  ].forEach(([cx, cy, cz, sc], idx) => {
    const cl = new THREE.Group();
    cl.position.set(cx, cy, cz);
    [[0, 0.06, 0, 0.85], [0.76, -0.08, 0.14, 0.66], [-0.74, -0.1, -0.14, 0.64], [0.22, -0.06, 0.42, 0.56]].forEach(([px, py, pz, r], j) => {
      const puff = createTwoToneCloudMesh(r * sc, idx * 3.1 + j);
      puff.position.set(px * sc, py * sc, pz * sc);
      cl.add(puff);
    });
    group.add(cl);
    clouds.push({ mesh: cl, baseX: cx, phase: idx * 0.85 });
  });

  // 10. Soft pastel floating satellite stones around perimeter for 360° parallax
  [
    [-7.6, 3.8, -1.2, 0.68], [7.8, 4.5, 1.6, 0.62], [-6.8, 6.2, 2.8, 0.48],
    [7.2, 2.5, -2.6, 0.64], [-2.5, 2.9, -7.4, 0.58], [3.6, 6.8, -6.2, 0.52]
  ].forEach(([rx, ry, rz, sz], idx) => {
    const shard = createFacetedCragGeo(sz * 0.48, sz * 0.88, sz * 1.45, 7, 2, 40 + idx, ["#c6b8b0", "#aba09b", "#908585", "#766c70"], 0.24);
    const m = addMesh(shard, pastelRockMat, [rx, ry, rz], [0.15 * idx, idx, 0.12]);
    floatingRocks.push({ mesh: m, baseY: ry, phase: idx * 1.3 });
  });

  // Soft feathered sunlit god-ray glow ribbons behind the summit
  const rayMat = new THREE.MeshBasicMaterial({
    map: createGodRayTexture(), transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
  });
  [[4.5, 9.6, -5.5], [6.4, 8.8, -4.8], [2.4, 10.2, -6.2]].forEach(([bx, by, bz], idx) => {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(2.6 + idx * 0.45, 14), rayMat);
    ray.position.set(bx, by, bz);
    ray.rotation.set(0, -0.25, -0.48);
    group.add(ray);
  });

  // Ensure crisp grass palette material is referenced cleanly for future reuse
  grassMat.needsUpdate = true;
  grassSideMat.needsUpdate = true;

  return { group, animatedRefs: { spinGears: [], waterfalls, mistSprites, auroraHalo: null, clouds, floatingRocks } };
}

export function buildSakuraStaircaseSpan(pA, pB) {
  const g = new THREE.Group();
  const stepMat = new THREE.MeshStandardMaterial({ color: "#f2e8d2", roughness: 0.78, flatShading: true });
  const woodMat = new THREE.MeshStandardMaterial({ color: "#8f5d38", roughness: 0.85, flatShading: true });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: "#ffe47a", emissive: "#ffb703", emissiveIntensity: 1.35, roughness: 0.18
  });

  const endRadius = pB.isSummit ? 0.95 : pB.radius;
  const endAngle = pB.isSummit ? pA.angle + 0.55 : pB.angle;
  const steps = 10;
  for (let i = 1; i <= steps; i++) {
    const k = i / (steps + 1);
    const r = pA.radius + (endRadius - pA.radius) * k;
    const ang = pA.angle + (endAngle - pA.angle) * k;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * (r * 0.92);
    const y = pA.y + (pB.y - pA.y) * k;

    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.44), stepMat);
    tread.position.set(x, y - 0.04, z);
    tread.rotation.y = -ang + Math.PI / 2;
    tread.castShadow = true;
    tread.receiveShadow = true;
    g.add(tread);

    // Timber side rail post
    const outX = x + Math.cos(ang) * 0.29;
    const outZ = z + Math.sin(ang) * 0.27;
    if (i % 2 === 1) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.34, 5), woodMat);
      post.position.set(outX, y + 0.14, outZ);
      g.add(post);
    }
    if (i === 3 || i === 7) {
      const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.44, 5), woodMat);
      lPost.position.set(outX, y + 0.19, outZ);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), lanternMat);
      bulb.position.set(outX, y + 0.44, outZ);
      g.add(lPost, bulb);
    }
  }
  return g;
}

export function buildSakuraSummitShrine() {
  const g = new THREE.Group();
  const marbleMat = new THREE.MeshStandardMaterial({ color: "#f6ecd2", roughness: 0.72, flatShading: true });
  const goldMat = new THREE.MeshStandardMaterial({
    color: "#fbbf24", emissive: "#d97706", emissiveIntensity: 0.48, metalness: 0.55, roughness: 0.25, flatShading: true
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: "#67f7ff", emissive: "#14e8ff", emissiveIntensity: 1.25, roughness: 0.14, flatShading: true
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.22, 8), marbleMat);
  plinth.position.y = 0.16;
  plinth.receiveShadow = true;
  g.add(plinth);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 0.16, 8), goldMat);
  ring.position.y = 0.3;
  g.add(ring);

  // Twin mirror-symmetric sweeping curved golden wing arches framing the hovering crystal
  const makeWing = (mirrorX) => {
    const wingGrp = new THREE.Group();
    const wing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.085, 6, 12, Math.PI * 0.68), goldMat);
    wing.position.set(0.2, 0.85, -0.08);
    wing.rotation.set(0, 0.16, -0.34);
    wing.castShadow = true;
    wingGrp.add(wing);

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 5), goldMat);
    horn.position.set(0.72, 1.36, -0.08);
    horn.rotation.z = -0.26;
    wingGrp.add(horn);

    if (mirrorX < 0) wingGrp.scale.x = -1;
    return wingGrp;
  };
  g.add(makeWing(1), makeWing(-1));

  [[-0.78, 0.42], [0.78, 0.42], [-0.72, -0.46], [0.72, -0.46]].forEach(([bx, bz]) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.52, 6), goldMat);
    ped.position.set(bx, 0.44, bz);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: "#ffe066" }));
    flame.position.set(bx, 0.76, bz);
    g.add(ped, flame);
  });

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), gemMat);
  gem.scale.set(0.82, 1.38, 0.82);
  gem.position.set(0, 1.25, 0);
  gem.userData.floatingGem = true;
  g.add(gem);

  return g;
}
