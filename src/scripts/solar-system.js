import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { t, onLangChange } from './i18n.js?v=cg-v7';
import { applyDioramaEnv, createGlowSprite } from './scene3d-shared.js?v=cg-v7';

// Orbital periods are NASA mean periods in Earth days; distances & sizes are illustrative diorama ratios.
const planets = [
  { name: '水星', days: 88, radius: 2.35, size: 0.17, color: 0xaca9a1, tilt: 0.03, fact: '离太阳最近的行星，表面布满撞击坑。' },
  { name: '金星', days: 224.7, radius: 3.25, size: 0.27, color: 0xe9c58b, tilt: 0.05, fact: '浓厚的大气使它成为太阳系最热的行星。' },
  { name: '地球', days: 365.2, radius: 4.35, size: 0.30, color: 0x398bcc, tilt: 0.41, fact: '我们的家园，表面有大量液态水。' },
  { name: '火星', days: 687, radius: 5.5, size: 0.23, color: 0xd36d4c, tilt: 0.44, fact: '被称为红色星球，拥有太阳系最高的火山。' },
  { name: '木星', days: 4331, radius: 7.4, size: 0.64, color: 0xd7a778, tilt: 0.05, fact: '太阳系最大的行星，是一颗气态巨行星。' },
  { name: '土星', days: 10747, radius: 9.4, size: 0.54, color: 0xe4d1a0, tilt: 0.46, fact: '明亮的行星环主要由冰粒和岩石碎片组成。' },
  { name: '天王星', days: 30589, radius: 11.2, size: 0.36, color: 0x9dd8df, tilt: 1.45, fact: '自转轴大幅倾斜，像侧躺着旋转。' },
  { name: '海王星', days: 59800, radius: 12.8, size: 0.35, color: 0x5d84db, tilt: 0.49, fact: '最远的八大行星，有强劲的高空风暴。' }
];

const period = (days) => (days < 1000
  ? t('{days} 地球日', { days })
  : t('约 {years} 地球年', { years: (days / 365.2).toFixed(1) }));

function makeCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function makeBumpTexture(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function buildFurTextures() {
  const furTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#eda35c');
    grad.addColorStop(0.5, '#f4b572');
    grad.addColorStop(1, '#e8954d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Warm tabby stripes
    ctx.fillStyle = 'rgba(176, 92, 34, 0.42)';
    for (let y = 16; y < h; y += 34) {
      ctx.beginPath();
      ctx.ellipse(w * 0.5, y, w * 0.46, 9, 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine plush hair strokes
    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.strokeStyle = i % 2 ? 'rgba(255, 232, 198, 0.24)' : 'rgba(166, 86, 30, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 6, y + 6 + Math.random() * 5);
      ctx.stroke();
    }
  });
  const bumpTex = makeBumpTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.strokeStyle = i % 2 ? '#c4c4c4' : '#4a4a4a';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2, y + 7);
      ctx.stroke();
    }
  });
  return { furTex, bumpTex };
}

function buildCushionTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7b99b8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(232, 242, 252, 0.22)';
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 18) {
      for (let x = 0; x < w; x += 22) {
        ctx.beginPath();
        ctx.arc(x + ((y / 18) % 2) * 11, y, 8, 0, Math.PI);
        ctx.stroke();
      }
    }
  });
}

function makeCat(scene) {
  scene.background = new THREE.Color(0x131d33);
  scene.fog = new THREE.FogExp2(0x131d33, 0.055);
  scene.add(new THREE.HemisphereLight(0xd9e8ff, 0x2b364d, 1.15));

  const warmLamp = new THREE.PointLight(0xffb86c, 18, 12, 1.5);
  warmLamp.position.set(2.35, 1.75, 1.65);
  warmLamp.castShadow = true;
  warmLamp.shadow.mapSize.set(512, 512);
  scene.add(warmLamp);

  const moonRim = new THREE.DirectionalLight(0x8ec2ff, 1.65);
  moonRim.position.set(-4.2, 4.8, -3.2);
  moonRim.castShadow = true;
  moonRim.shadow.mapSize.set(512, 512);
  scene.add(moonRim);

  const { furTex, bumpTex } = buildFurTextures();
  const cushionTex = buildCushionTexture();

  const furMat = new THREE.MeshStandardMaterial({
    map: furTex,
    bumpMap: bumpTex,
    bumpScale: 0.032,
    roughness: 0.88
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xffe8c7,
    bumpMap: bumpTex,
    bumpScale: 0.02,
    roughness: 0.88
  });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf4a8a4, roughness: 0.82 });

  // Warm wooden floor disc + glowing bedside night-lamp diorama prop
  const floorDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(4.8, 4.8, 0.14, 36),
    new THREE.MeshStandardMaterial({ color: 0x3b2f35, roughness: 0.78 })
  );
  floorDisc.position.set(0, -1.06, 0);
  floorDisc.receiveShadow = true;
  scene.add(floorDisc);

  const lampGroup = new THREE.Group();
  lampGroup.position.set(2.45, -0.98, 0.95);
  const lampStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 0.75, 12),
    new THREE.MeshStandardMaterial({ color: 0x7c5b46, roughness: 0.5 })
  );
  lampStand.position.y = 0.37;
  lampStand.castShadow = true;
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xffe29a, emissive: 0xffad42, emissiveIntensity: 1.5, roughness: 0.2 })
  );
  lampBulb.position.y = 0.86;
  const lampGlow = createGlowSprite('#ffbe63', 1.9, 0.65);
  lampGlow.position.y = 0.86;
  lampGroup.add(lampStand, lampBulb, lampGlow);
  scene.add(lampGroup);

  // Plush quilted round cat bed with soft recessed center
  const bedGroup = new THREE.Group();
  bedGroup.position.set(0, -0.78, 0);
  const bedBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.98, 2.2, 0.42, 36),
    new THREE.MeshStandardMaterial({ map: cushionTex, roughness: 0.94 })
  );
  bedBase.receiveShadow = true;
  const bedInner = new THREE.Mesh(
    new THREE.CylinderGeometry(1.56, 1.56, 0.08, 32),
    new THREE.MeshStandardMaterial({ color: 0xa4bfd9, roughness: 0.96 })
  );
  bedInner.position.y = 0.2;
  bedInner.receiveShadow = true;
  const bedRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.27, 16, 40),
    new THREE.MeshStandardMaterial({ color: 0x89a9c7, roughness: 0.92 })
  );
  bedRim.rotation.x = Math.PI / 2;
  bedRim.position.y = 0.16;
  bedRim.castShadow = true;
  bedRim.receiveShadow = true;
  bedGroup.add(bedBase, bedInner, bedRim);
  scene.add(bedGroup);

  // Cozy curled sleeping tabby kitten snugly grounded INSIDE the plush bed
  const cat = new THREE.Group();
  cat.position.set(0, -0.32, 0.05);
  scene.add(cat);

  const torsoPivot = new THREE.Group();
  cat.add(torsoPivot);

  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), furMat);
  body.scale.set(1.16, 0.62, 0.86);
  body.position.set(0.14, 0.18, -0.08);
  body.castShadow = true;
  body.receiveShadow = true;
  torsoPivot.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), creamMat);
  belly.scale.set(0.86, 0.44, 0.72);
  belly.position.set(-0.08, 0.0, 0.22);
  belly.receiveShadow = true;
  torsoPivot.add(belly);

  const bib = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), creamMat);
  bib.scale.set(0.46, 0.42, 0.36);
  bib.position.set(-0.62, 0.2, 0.34);
  bib.castShadow = true;
  torsoPivot.add(bib);

  // Tucked front paws resting firmly ON the cushion under the kitten's chin
  const paws = [];
  for (const [px, pz, side] of [[-0.84, 0.56, -1], [-0.42, 0.72, 1]]) {
    const pawGroup = new THREE.Group();
    pawGroup.position.set(px, -0.14, pz);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), creamMat);
    paw.scale.set(0.95, 0.55, 1.25);
    paw.castShadow = true;
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), pinkMat);
    pad.scale.set(1, 0.4, 1);
    pad.position.set(0, -0.04, 0.16);
    pawGroup.add(paw, pad);
    pawGroup.rotation.y = side * 0.2;
    torsoPivot.add(pawGroup);
    paws.push({ group: pawGroup, baseX: px, baseY: -0.14, baseZ: pz });
  }

  // Cozy sleeping head nestled softly onto front paws
  const head = new THREE.Group();
  head.position.set(-0.66, 0.42, 0.38);
  head.rotation.y = 0.3;
  torsoPivot.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 22), furMat);
  cranium.scale.set(1.06, 0.91, 0.96);
  cranium.castShadow = true;
  head.add(cranium);

  const ears = [];
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), creamMat);
    cheek.scale.set(1.05, 0.85, 0.85);
    cheek.position.set(side * 0.15, -0.15, 0.5);
    head.add(cheek);

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), pinkMat);
    blush.scale.set(1.2, 0.65, 0.3);
    blush.position.set(side * 0.4, -0.1, 0.45);
    head.add(blush);

    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.36, 0.48, 0.04);
    earPivot.rotation.z = -side * 0.28;
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.44, 4), furMat);
    ear.position.y = 0.1;
    ear.rotation.y = Math.PI / 4;
    ear.castShadow = true;
    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.27, 4), pinkMat);
    innerEar.position.set(0, 0.09, 0.12);
    innerEar.rotation.y = Math.PI / 4;
    earPivot.add(ear, innerEar);
    head.add(earPivot);
    ears.push({ pivot: earPivot, baseZ: -side * 0.28, side });

    // Happy curved closed sleeping eyes
    const eyePts = [];
    for (let i = 0; i <= 12; i++) {
      const k = i / 12;
      eyePts.push(new THREE.Vector3(side * 0.24 + (k - 0.5) * 0.2, 0.04 - Math.sin(k * Math.PI) * 0.06, 0.575));
    }
    head.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(eyePts), new THREE.LineBasicMaterial({ color: 0x4b2f24 })));

    for (let w = 0; w < 3; w++) {
      const wPts = [
        new THREE.Vector3(side * 0.28, -0.14 - w * 0.04, 0.54),
        new THREE.Vector3(side * 0.62, -0.10 - w * 0.075, 0.46)
      ];
      head.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wPts), new THREE.LineBasicMaterial({ color: 0xfff5e6 })));
    }
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), pinkMat);
  nose.scale.set(1.25, 0.85, 0.7);
  nose.position.set(0, -0.07, 0.62);
  head.add(nose);

  const smilePts = [
    new THREE.Vector3(-0.1, -0.18, 0.58),
    new THREE.Vector3(-0.04, -0.22, 0.595),
    new THREE.Vector3(0, -0.16, 0.6),
    new THREE.Vector3(0.04, -0.22, 0.595),
    new THREE.Vector3(0.1, -0.18, 0.58)
  ];
  head.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(smilePts), new THREE.LineBasicMaterial({ color: 0x5c3a2e })));

  // Curled fluffy striped tail hugging the cushion floor
  const tailPivot = new THREE.Group();
  tailPivot.position.set(1.02, -0.02, 0.05);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.45, -0.1, 0.35),
    new THREE.Vector3(0.48, -0.14, 0.88),
    new THREE.Vector3(0.02, -0.12, 1.1)
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 28, 0.145, 10, false), furMat);
  tailMesh.castShadow = true;
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), creamMat);
  tailTip.position.set(0.02, -0.12, 1.1);
  tailPivot.add(tailMesh, tailTip);
  torsoPivot.add(tailPivot);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff0be })
  );
  moon.position.set(-3.1, 2.35, -4.6);
  const moonHalo = createGlowSprite('#ffe8a3', 2.4, 0.45);
  moonHalo.position.copy(moon.position);
  scene.add(moon, moonHalo);

  const fireflies = Array.from({ length: 30 }, (_, i) => {
    const f = createGlowSprite(i % 3 ? '#ffeeb5' : '#9ed2ff', 0.18, 0.72);
    f.position.set(Math.sin(i * 19.7) * 4.5, 0.35 + (i % 6) * 0.48, -3.5 + (i % 4) * 1.4);
    scene.add(f);
    return { f, baseY: f.position.y, ph: i * 0.7 };
  });

  return {
    animate(time) {
      const cycle = time % 16;
      // Subtle grounded cozy side-nuzzle (max ~0.22 rad so the kitten stays snugly seated inside the cushion!)
      let nuzzleRoll = 0;
      if (cycle >= 6 && cycle < 8) nuzzleRoll = Math.sin(((cycle - 6) / 2) * Math.PI * 0.5) * 0.2;
      else if (cycle >= 8 && cycle < 10.5) nuzzleRoll = 0.2;
      else if (cycle >= 10.5 && cycle < 12.5) nuzzleRoll = Math.cos(((cycle - 10.5) / 2) * Math.PI * 0.5) * 0.2;

      const stretch = cycle >= 13 && cycle < 15.6 ? Math.sin(((cycle - 13) / 2.6) * Math.PI) : 0;

      torsoPivot.rotation.z = nuzzleRoll;
      body.scale.set(1.16 + stretch * 0.12, 0.62 + Math.sin(time * 1.8) * 0.032, 0.86 + stretch * 0.04);

      head.rotation.z = Math.sin(time * 0.9) * 0.04 - nuzzleRoll * 0.35;
      head.position.y = 0.42 - stretch * 0.08;

      const twitch = Math.sin(time * 3.1) > 0.93 ? Math.sin(time * 28) * 0.14 : 0;
      ears.forEach((e) => {
        e.pivot.rotation.z = e.baseZ + (e.side === 1 ? twitch : 0);
      });

      paws.forEach((p, idx) => {
        const knead = nuzzleRoll > 0.08 ? Math.sin(time * 3.8 + idx * Math.PI) * 0.035 : 0;
        p.group.position.set(p.baseX - stretch * 0.24, p.baseY + knead, p.baseZ + stretch * 0.14);
      });

      tailPivot.rotation.y = Math.sin(time * 1.25) * 0.15;
      fireflies.forEach((m) => {
        m.f.position.y = m.baseY + Math.sin(time * 1.5 + m.ph) * 0.16;
      });
    }
  };
}

function buildPlanetTextures(name) {
  if (name === '太阳') {
    const tex = makeCanvasTexture(256, 128, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#ffae38');
      g.addColorStop(0.5, '#ffdc6b');
      g.addColorStop(1, '#ffae38');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#fff6bd' : i % 2 === 0 ? '#ff8224' : '#ffd257';
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 9, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    return { map: tex };
  }

  if (name === '地球') {
    const map = makeCanvasTexture(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#1b5fa8';
      ctx.fillRect(0, 0, w, h);
      // Continents
      const landColors = ['#3c965c', '#58ad62', '#bfa867'];
      [
        [45, 50, 26, 20], [65, 82, 16, 22], [125, 42, 34, 24],
        [145, 76, 20, 24], [198, 52, 28, 22], [210, 92, 15, 12]
      ].forEach(([cx, cy, rx, ry], idx) => {
        ctx.fillStyle = landColors[idx % landColors.length];
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, idx * 0.4, 0, Math.PI * 2);
        ctx.fill();
      });
      // Polar ice caps
      ctx.fillStyle = '#edf7ff';
      ctx.fillRect(0, 0, w, 12);
      ctx.fillRect(0, h - 12, w, 12);
    });
    const clouds = makeCanvasTexture(256, 128, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      for (let i = 0; i < 70; i++) {
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 24, 3 + Math.random() * 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    return { map, clouds };
  }

  if (name === '木星') {
    const map = makeCanvasTexture(256, 128, (ctx, w, h) => {
      const bands = ['#c8986b', '#ebd3b0', '#b56e45', '#e4c298', '#c68c58', '#f0dec2', '#a86742'];
      const bh = h / bands.length;
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * bh, w, bh + 1);
      });
      // Great Red Spot
      ctx.fillStyle = '#cf573a';
      ctx.beginPath();
      ctx.ellipse(w * 0.62, h * 0.64, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    return { map };
  }

  if (name === '土星') {
    const map = makeCanvasTexture(256, 128, (ctx, w, h) => {
      const bands = ['#decb98', '#ebdcb5', '#c8b17b', '#f2e4bf', '#d2bc88'];
      const bh = h / bands.length;
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * bh, w, bh + 1);
      });
    });
    const ringMap = makeCanvasTexture(256, 32, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0.0, 'rgba(218,198,150,0)');
      grad.addColorStop(0.18, 'rgba(224,206,162,0.78)');
      grad.addColorStop(0.48, 'rgba(238,224,186,0.92)');
      grad.addColorStop(0.56, 'rgba(30,26,20,0.08)'); // Cassini Division
      grad.addColorStop(0.64, 'rgba(214,196,154,0.85)');
      grad.addColorStop(0.95, 'rgba(186,168,128,0.45)');
      grad.addColorStop(1.0, 'rgba(186,168,128,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });
    return { map, ringMap };
  }

  if (name === '火星') {
    const map = makeCanvasTexture(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#c85a38';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(116, 46, 26, 0.52)';
      for (let i = 0; i < 40; i++) {
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, 16 + Math.random() * (h - 32), 8 + Math.random() * 20, 5 + Math.random() * 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f5f8fc';
      ctx.fillRect(0, 0, w, 8);
      ctx.fillRect(0, h - 8, w, 8);
    });
    return { map };
  }

  const baseHex = { 水星: '#9e9b93', 金星: '#e8c488', 天王星: '#9adbe3', 海王星: '#4b78db' }[name] || '#aaaaaa';
  const map = makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.14)' : 'rgba(20,30,50,0.16)';
      ctx.beginPath();
      if (name === '水星') ctx.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 7, 0, Math.PI * 2);
      else ctx.ellipse(Math.random() * w, Math.random() * h, 24 + Math.random() * 50, 4 + Math.random() * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  return { map };
}

function buildOrbitRibbonTexture() {
  return makeCanvasTexture(256, 32, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0.0, 'rgba(130, 195, 255, 0)');
    grad.addColorStop(0.28, 'rgba(148, 208, 255, 0.22)');
    grad.addColorStop(0.5, 'rgba(215, 240, 255, 0.45)');
    grad.addColorStop(0.72, 'rgba(148, 208, 255, 0.22)');
    grad.addColorStop(1.0, 'rgba(130, 195, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

function makeSolar(scene, onSelect) {
  scene.background = new THREE.Color(0x040814);
  scene.fog = null;

  // Deep Milky Way cosmic backdrop
  const skyTex = makeCanvasTexture(512, 256, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#03060f');
    bg.addColorStop(0.5, '#091429');
    bg.addColorStop(1, '#03060f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.32);
    const mw = ctx.createLinearGradient(0, -70, 0, 70);
    mw.addColorStop(0, 'rgba(70, 110, 185, 0)');
    mw.addColorStop(0.5, 'rgba(135, 175, 245, 0.25)');
    mw.addColorStop(1, 'rgba(70, 110, 185, 0)');
    ctx.fillStyle = mw;
    ctx.fillRect(-w, -70, w * 2, 140);
    ctx.restore();
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(62, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
  );
  scene.add(skyDome);

  // High-contrast space terminator lighting
  scene.add(new THREE.AmbientLight(0x28406b, 0.22));
  const sunLight = new THREE.PointLight(0xfff1d4, 420, 130, 1.45);
  scene.add(sunLight);

  // Boiling Fiery Sun + multi-layer corona + 3D erupting solar prominence flare arcs
  const sunTex = buildPlanetTextures('太阳').map;
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.04, 40, 28),
    new THREE.MeshBasicMaterial({ map: sunTex })
  );
  sun.userData.select = () => onSelect('太阳');
  scene.add(sun);

  const sunCorona = createGlowSprite('#ff9f38', 4.6, 0.78);
  const sunCoreGlow = createGlowSprite('#ffe48f', 2.9, 0.68);
  scene.add(sunCorona, sunCoreGlow);

  const flareMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.72 });
  const flares = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const elev = (i % 2 ? 0.35 : -0.25);
    const pts = [
      new THREE.Vector3(Math.cos(a) * 0.98, elev, Math.sin(a) * 0.98),
      new THREE.Vector3(Math.cos(a + 0.22) * 1.48, elev + 0.32, Math.sin(a + 0.22) * 1.48),
      new THREE.Vector3(Math.cos(a + 0.44) * 0.98, elev - 0.12, Math.sin(a + 0.44) * 0.98)
    ];
    const flare = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.032, 8, false),
      flareMat
    );
    scene.add(flare);
    flares.push(flare);
  }

  const ribbonTex = buildOrbitRibbonTexture();
  let earthMoon = null;
  let earthClouds = null;
  const orbitRibbons = [];

  const bodies = planets.map((p, index) => {
    // Luminous translucent concentric orbital dust ribbon (instead of flat 1px lines!)
    const ribbonGeo = new THREE.RingGeometry(p.radius - 0.32, p.radius + 0.32, 96);
    const rPos = ribbonGeo.attributes.position;
    const rUv = ribbonGeo.attributes.uv;
    for (let i = 0; i < rPos.count; i++) {
      const d = Math.hypot(rPos.getX(i), rPos.getY(i));
      rUv.setXY(i, (d - (p.radius - 0.32)) / 0.64, 0.5);
    }
    const ribbon = new THREE.Mesh(
      ribbonGeo,
      new THREE.MeshBasicMaterial({
        map: ribbonTex,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    ribbon.rotation.x = Math.PI / 2;
    scene.add(ribbon);
    orbitRibbons.push(ribbon);

    const texBundle = buildPlanetTextures(p.name);
    const planetPivot = new THREE.Group();
    planetPivot.rotation.z = p.tilt || 0;
    scene.add(planetPivot);

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.size, 36, 26),
      new THREE.MeshStandardMaterial({ map: texBundle.map, roughness: 0.72, metalness: 0.06 })
    );
    mesh.userData.select = () => onSelect(p.name);
    planetPivot.add(mesh);

    // Subtle atmospheric Fresnel glow halo around all major planets
    const rimColor = {
      地球: 0x5cc4ff,
      金星: 0xffd28a,
      火星: 0xff8a5c,
      木星: 0xffe0b2,
      土星: 0xffebb8,
      天王星: 0x8ef2ff,
      海王星: 0x5b96ff
    }[p.name];
    if (rimColor) {
      const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(p.size * 1.12, 24, 18),
        new THREE.MeshBasicMaterial({ color: rimColor, transparent: true, opacity: 0.18, side: THREE.BackSide })
      );
      planetPivot.add(atmo);
    }

    if (p.name === '地球') {
      earthClouds = new THREE.Mesh(
        new THREE.SphereGeometry(p.size * 1.045, 28, 20),
        new THREE.MeshStandardMaterial({ map: texBundle.clouds, transparent: true, opacity: 0.9, depthWrite: false })
      );
      planetPivot.add(earthClouds);

      earthMoon = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0xd9d7cf, roughness: 0.9 })
      );
      planetPivot.add(earthMoon);
    }

    if (p.name === '土星') {
      const ringGeo = new THREE.RingGeometry(p.size * 1.32, p.size * 2.35, 72);
      const pos = ringGeo.attributes.position;
      const uv = ringGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const d = Math.hypot(pos.getX(i), pos.getY(i));
        uv.setXY(i, (d - p.size * 1.32) / (p.size * 1.03), 0.5);
      }
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshStandardMaterial({ map: texBundle.ringMap, side: THREE.DoubleSide, transparent: true, roughness: 0.65 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.userData.select = mesh.userData.select;
      planetPivot.add(ring);
    }

    if (p.name === '天王星') {
      const uRing = new THREE.Mesh(
        new THREE.RingGeometry(p.size * 1.32, p.size * 1.65, 44),
        new THREE.MeshBasicMaterial({ color: 0xb7eef5, side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
      );
      uRing.rotation.x = Math.PI / 2;
      planetPivot.add(uRing);
    }

    return { p, index, pivot: planetPivot, mesh };
  });

  // 3D Asteroid Belt InstancedMesh between Mars & Jupiter
  const beltCount = 260;
  const rockGeo = new THREE.DodecahedronGeometry(0.05, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x999187, roughness: 0.9, flatShading: true });
  const belt = new THREE.InstancedMesh(rockGeo, rockMat, beltCount);
  const dummy = new THREE.Object3D();
  const beltMeta = [];
  for (let i = 0; i < beltCount; i++) {
    const a = (i / beltCount) * Math.PI * 2 + Math.random() * 0.2;
    const r = 6.42 + (Math.random() - 0.5) * 0.65;
    const y = (Math.random() - 0.5) * 0.28;
    const sc = 0.6 + Math.random() * 1.35;
    beltMeta.push({ a, r, y, sc, spd: 0.03 + Math.random() * 0.025 });
    dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    dummy.scale.setScalar(sc);
    dummy.rotation.set(i, i * 0.5, 0);
    dummy.updateMatrix();
    belt.setMatrixAt(i, dummy.matrix);
  }
  scene.add(belt);

  // 1800 Starfield points
  const starPos = [];
  for (let i = 0; i < 1800; i++) {
    const a = i * 2.39996;
    const z = 1 - (2 * (i + 0.5)) / 1800;
    const r = Math.sqrt(1 - z * z);
    const d = 32 + (i % 20);
    starPos.push(Math.cos(a) * r * d, z * d, Math.sin(a) * r * d);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe6f0ff, size: 0.11 })));

  return {
    sun,
    bodies,
    animate(time) {
      sunTex.offset.x = (time * 0.02) % 1;
      sun.rotation.y = time * 0.06;
      flares.forEach((fl, i) => {
        fl.rotation.y = time * 0.06 + i * 0.2;
      });
      const pulse = 4.6 + Math.sin(time * 2.4) * 0.25;
      sunCorona.scale.set(pulse, pulse, 1);

      const days = (time / 60) * 365.2;
      for (const { p, index, pivot, mesh } of bodies) {
        const angle = index * 1.91 + (days / p.days) * Math.PI * 2;
        pivot.position.set(Math.cos(angle) * p.radius, 0, -Math.sin(angle) * p.radius);
        mesh.rotation.y = time * 0.28;
      }
      if (earthClouds) earthClouds.rotation.y = time * 0.34;
      if (earthMoon) earthMoon.position.set(Math.cos(time * 1.4) * 0.54, 0.06, Math.sin(time * 1.4) * 0.54);

      for (let i = 0; i < beltCount; i++) {
        const m = beltMeta[i];
        const ang = m.a + time * m.spd;
        dummy.position.set(Math.cos(ang) * m.r, m.y, Math.sin(ang) * m.r);
        dummy.scale.setScalar(m.sc);
        dummy.rotation.set(time * 0.4 + i, time * 0.5, 0);
        dummy.updateMatrix();
        belt.setMatrixAt(i, dummy.matrix);
      }
      belt.instanceMatrix.needsUpdate = true;
    }
  };
}

export function mount(host) {
  const stage = host.querySelector('.rest-3d');
  const info = host.parentElement.querySelector('.solar-info');

  // HD Miniature Diorama Canvas for Sleeping Cat + Interactive Purr Hearts & Breathing Glow
  const catCanvas = document.createElement('canvas');
  catCanvas.className = 'rest-cat-canvas';
  catCanvas.style.cssText = 'width:100%;height:100%;display:block;border-radius:inherit;cursor:pointer;';
  const catCtx = catCanvas.getContext('2d');
  const catImg = new Image();
  catImg.src = 'assets/diorama/rest-cat.webp';

  // WebGL Solar System Canvas (initialized lazily when switching to Solar System mode!)
  let renderer = null;
  let camera = null;
  let controls = null;
  let solarScene = null;
  let solar = null;

  stage.append(catCanvas);

  let selectedKey = 'overview';
  const renderInfo = () => {
    if (selectedKey === 'overview') {
      info.innerHTML = `<b>${t('太阳系')}</b><span>${t('拖动旋转 · 双指缩放 · 点击行星')}</span><p>${t('从太阳北极上方看，八大行星逆时针公转；大小和轨道间距为示意比例。')}</p>`;
    } else if (selectedKey === '太阳') {
      info.innerHTML = `<b>${t('太阳')}</b><span>${t('恒星')}</span><p>${t('太阳系的中心恒星；八大行星围绕它公转。')}</p>`;
    } else {
      const planet = planets.find((p) => p.name === selectedKey);
      if (planet) {
        info.innerHTML = `<b>${t(planet.name)}</b><span>${t('公转一周：{period}', { period: period(planet.days) })}</span><p>${t(planet.fact)}</p>`;
      }
    }
  };

  let targetFocus = new THREE.Vector3(0, 0, 0);
  const select = (key) => {
    selectedKey = key;
    if (key === '太阳' || key === 'overview') targetFocus.set(0, 0, 0);
    renderInfo();
  };

  let mode = 'cat';
  renderInfo();

  const buttons = host.parentElement.querySelector('.solar-planets');
  const renderPlanetButtons = () => {
    buttons.innerHTML = ['太阳', ...planets.map((p) => p.name)]
      .map((name) => `<button type="button" data-planet="${name}">${t(name)}</button>`)
      .join('');
  };
  renderPlanetButtons();
  const unsubscribeLang = onLangChange(() => { renderPlanetButtons(); renderInfo(); });

  buttons.addEventListener('click', (e) => {
    const name = e.target.dataset.planet;
    if (!name || !solar) return;
    if (name === '太阳') solar.sun.userData.select();
    else solar.bodies.find((x) => x.p.name === name)?.mesh.userData.select();
  });

  const catHearts = [];
  const catZzz = [
    { off: 0, x: 0.44, y: 0.36 },
    { off: 1.4, x: 0.47, y: 0.32 },
    { off: 2.8, x: 0.50, y: 0.28 }
  ];
  catCanvas.addEventListener('pointerup', (e) => {
    if (mode !== 'cat') return;
    const rect = catCanvas.getBoundingClientRect();
    catHearts.push({
      x: (e.clientX - rect.left) / Math.max(1, rect.width),
      y: (e.clientY - rect.top) / Math.max(1, rect.height),
      life: 1.1
    });
  });

  const raycaster = new THREE.Raycaster();
  const point = new THREE.Vector2();
  let press = null;

  function ensureSolar() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:none;border-radius:inherit;';
    stage.append(renderer.domElement);

    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 130);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 3.0;
    controls.maxDistance = 40;
    controls.enablePan = false;
    controls.maxPolarAngle = Math.PI * 0.93;
    controls.minPolarAngle = 0.12;
    camera.position.set(0, 12.5, 16.5);
    controls.target.set(0, 0, 0);
    controls.update();

    solarScene = new THREE.Scene();
    solar = makeSolar(solarScene, select);

    renderer.domElement.addEventListener('pointerdown', (e) => { press = { x: e.clientX, y: e.clientY }; });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (mode !== 'solar' || !press || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7) return;
      const rect = renderer.domElement.getBoundingClientRect();
      point.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(point, camera);
      const hit = raycaster.intersectObjects([solar.sun, ...solar.bodies.map((x) => x.pivot)], true)
        .find((o) => o.object.userData.select || o.object.parent?.userData.select);
      (hit?.object.userData.select || hit?.object.parent?.userData.select)?.();
      press = null;
    });
  }

  const resize = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio, 2);
    catCanvas.width = Math.round(w * dpr);
    catCanvas.height = Math.round(h * dpr);
    if (renderer && camera) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  };
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();

  const modeChange = (next) => {
    mode = next;
    if (mode === 'solar') {
      ensureSolar();
      resize();
      catCanvas.style.display = 'none';
      renderer.domElement.style.display = 'block';
      controls.target.set(0, 0, 0);
      camera.position.set(0, 12.5, 16.5);
      controls.update();
    } else {
      catCanvas.style.display = 'block';
      if (renderer) renderer.domElement.style.display = 'none';
    }
  };

  host.parentElement.querySelector('#solar-zoom-in').onclick = () => {
    if (mode === 'solar' && camera && controls) { camera.position.multiplyScalar(0.78); controls.update(); }
  };
  host.parentElement.querySelector('#solar-zoom-out').onclick = () => {
    if (mode === 'solar' && camera && controls) { camera.position.multiplyScalar(1.28); controls.update(); }
  };

  modeChange('cat');
  const start = performance.now();
  let lastFrame = start;
  let raf = 0;

  function drawCatFrame(time, dt) {
    const w = catCanvas.width;
    const h = catCanvas.height;
    if (!w || !h) return;
    catCtx.clearRect(0, 0, w, h);

    // Subtle warm sleeping-kitten canvas fill (covers even before image decode completes)
    const bg = catCtx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#131d33');
    bg.addColorStop(1, '#1d273b');
    catCtx.fillStyle = bg;
    catCtx.fillRect(0, 0, w, h);

    if (catImg.complete && catImg.naturalWidth > 0) {
      const imgAspect = catImg.naturalWidth / catImg.naturalHeight;
      const boxAspect = w / h;
      const breath = 1.0 + Math.sin(time * 1.7) * 0.012;
      let dw, dh;
      if (boxAspect > imgAspect) {
        dw = w * breath;
        dh = dw / imgAspect;
      } else {
        dh = h * breath;
        dw = dh * imgAspect;
      }
      catCtx.drawImage(catImg, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
    }

    // Subtle bedside warm lamp ambient pulse on right
    const lampAlpha = 0.08 + Math.sin(time * 2.2) * 0.04;
    const lg = catCtx.createRadialGradient(w * 0.88, h * 0.55, 4, w * 0.88, h * 0.55, w * 0.36);
    lg.addColorStop(0, `rgba(255, 200, 108, ${lampAlpha})`);
    lg.addColorStop(1, 'rgba(255, 200, 108, 0)');
    catCtx.fillStyle = lg;
    catCtx.fillRect(0, 0, w, h);

    // Floating cozy "Zzz"
    catCtx.save();
    catCtx.textAlign = 'center';
    catCtx.textBaseline = 'middle';
    for (const z of catZzz) {
      const p = ((time * 0.28 + z.off) % 1);
      catCtx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
      catCtx.fillStyle = '#fff1c2';
      catCtx.font = `800 ${Math.round(w * (0.025 + p * 0.014))}px system-ui, sans-serif`;
      catCtx.fillText('Z', w * (z.x + Math.sin(p * 4) * 0.015), h * (z.y - p * 0.14));
    }
    catCtx.restore();

    // Tap purr hearts
    for (let i = catHearts.length - 1; i >= 0; i--) {
      const ht = catHearts[i];
      ht.life -= dt;
      catCtx.save();
      catCtx.globalAlpha = Math.max(0, ht.life);
      catCtx.font = `${Math.round(w * 0.045)}px sans-serif`;
      catCtx.fillText('💛', ht.x * w, (ht.y - (1.1 - ht.life) * 0.14) * h);
      catCtx.restore();
      if (ht.life <= 0) catHearts.splice(i, 1);
    }
  }

  function cleanup() {
    unsubscribeLang();
    observer.disconnect();
    controls?.dispose();
    if (solarScene) {
      solarScene.userData?._envRt?.dispose?.();
      solarScene.traverse((object) => {
        object.geometry?.dispose?.();
        const mats = Array.isArray(object.material) ? object.material : object.material ? [object.material] : [];
        mats.forEach((m) => {
          if (m.map && !m.userData?.sharedGlow) m.map.dispose?.();
          m.bumpMap?.dispose?.();
          m.dispose?.();
        });
      });
    }
    if (renderer) {
      renderer.dispose();
      try { renderer.forceContextLoss?.(); } catch {}
      renderer.domElement.remove();
    }
    catCanvas.remove();
  }

  function animate(now) {
    if (!host.isConnected) { cleanup(); return; }
    raf = requestAnimationFrame(animate);
    const time = (now - start) / 1000;
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (mode === 'cat') {
      drawCatFrame(time, dt);
    } else if (solar && renderer) {
      solar.animate(time);
      const selectedBody = solar.bodies.find((b) => b.p.name === selectedKey);
      if (selectedBody) targetFocus.copy(selectedBody.pivot.position);
      else targetFocus.set(0, 0, 0);
      controls.target.lerp(targetFocus, 0.08);
      controls.update();
      renderer.render(solarScene, camera);
    }
  }

  raf = requestAnimationFrame(animate);
  return {
    show: modeChange,
    dispose() { cancelAnimationFrame(raf); cleanup(); }
  };
}
