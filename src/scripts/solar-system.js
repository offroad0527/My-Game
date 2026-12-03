import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { t, onLangChange } from './i18n.js?v=cg-v5';

// Orbital periods are NASA mean periods in Earth days; distances & sizes are illustrative.
const planets = [
  { name: '水星', days: 88, radius: 2.1, size: 0.14, color: 0xaca9a1, tilt: 0.03, fact: '离太阳最近的行星，表面布满撞击坑。' },
  { name: '金星', days: 224.7, radius: 2.9, size: 0.22, color: 0xe9c58b, tilt: 0.05, fact: '浓厚的大气使它成为太阳系最热的行星。' },
  { name: '地球', days: 365.2, radius: 3.85, size: 0.23, color: 0x398bcc, tilt: 0.41, fact: '我们的家园，表面有大量液态水。' },
  { name: '火星', days: 687, radius: 4.85, size: 0.18, color: 0xd36d4c, tilt: 0.44, fact: '被称为红色星球，拥有太阳系最高的火山。' },
  { name: '木星', days: 4331, radius: 6.4, size: 0.52, color: 0xd7a778, tilt: 0.05, fact: '太阳系最大的行星，是一颗气态巨行星。' },
  { name: '土星', days: 10747, radius: 8.1, size: 0.44, color: 0xe4d1a0, tilt: 0.46, fact: '明亮的行星环主要由冰粒和岩石碎片组成。' },
  { name: '天王星', days: 30589, radius: 9.7, size: 0.31, color: 0x9dd8df, tilt: 1.45, fact: '自转轴大幅倾斜，像侧躺着旋转。' },
  { name: '海王星', days: 59800, radius: 11.2, size: 0.30, color: 0x5d84db, tilt: 0.49, fact: '最远的八大行星，有强劲的高空风暴。' }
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
  scene.background = new THREE.Color(0x1b2b47);
  scene.fog = new THREE.Fog(0x1b2b47, 8, 22);
  scene.add(new THREE.HemisphereLight(0xd9e8ff, 0x3b4863, 1.7));

  const warmLamp = new THREE.PointLight(0xffcb8c, 16, 14);
  warmLamp.position.set(2.4, 2.3, 2.2);
  scene.add(warmLamp);

  const moonRim = new THREE.DirectionalLight(0x9ac6ff, 1.5);
  moonRim.position.set(-4, 5, -3);
  scene.add(moonRim);

  const { furTex, bumpTex } = buildFurTextures();
  const cushionTex = buildCushionTexture();

  const furMat = new THREE.MeshStandardMaterial({
    map: furTex,
    bumpMap: bumpTex,
    bumpScale: 0.025,
    roughness: 0.92
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xffe9ca,
    bumpMap: bumpTex,
    bumpScale: 0.02,
    roughness: 0.9
  });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf4a8a4, roughness: 0.85 });

  // Plush quilted round cat bed
  const bedGroup = new THREE.Group();
  bedGroup.position.set(0, -0.78, 0);
  const bedBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.95, 2.15, 0.42, 32),
    new THREE.MeshStandardMaterial({ map: cushionTex, roughness: 0.95 })
  );
  const bedRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.24, 14, 36),
    new THREE.MeshStandardMaterial({ color: 0x9ab8d4, roughness: 0.92 })
  );
  bedRim.rotation.x = Math.PI / 2;
  bedRim.position.y = 0.14;
  bedGroup.add(bedBase, bedRim);
  scene.add(bedGroup);

  // Cozy sleeping tabby kitten (anatomically natural upright curled posture)
  const cat = new THREE.Group();
  cat.position.set(0, -0.15, 0);
  scene.add(cat);

  const torsoPivot = new THREE.Group();
  cat.add(torsoPivot);

  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), furMat);
  body.scale.set(1.18, 0.64, 0.82);
  body.position.set(0.14, 0, -0.05);
  torsoPivot.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), creamMat);
  belly.scale.set(0.84, 0.42, 0.72);
  belly.position.set(-0.08, -0.18, 0.25);
  torsoPivot.add(belly);

  const bib = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), creamMat);
  bib.scale.set(0.46, 0.42, 0.36);
  bib.position.set(-0.62, 0.02, 0.38);
  torsoPivot.add(bib);

  // Tucked front paws resting naturally forward ON the bed + little pink pads
  const paws = [];
  for (const [px, pz, side] of [[-0.86, 0.62, -1], [-0.46, 0.78, 1]]) {
    const pawGroup = new THREE.Group();
    pawGroup.position.set(px, -0.36, pz);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), creamMat);
    paw.scale.set(0.95, 0.58, 1.25);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), pinkMat);
    pad.scale.set(1, 0.4, 1);
    pad.position.set(0, -0.04, 0.16);
    pawGroup.add(paw, pad);
    pawGroup.rotation.y = side * 0.2;
    torsoPivot.add(pawGroup);
    paws.push({ group: pawGroup, baseX: px, baseY: -0.36, baseZ: pz });
  }

  // Sculpted cute kitten head
  const head = new THREE.Group();
  head.position.set(-0.68, 0.44, 0.42);
  head.rotation.y = 0.32;
  torsoPivot.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.62, 26, 20), furMat);
  cranium.scale.set(1.06, 0.92, 0.96);
  head.add(cranium);

  // Cute round cheeks + creamy muzzle
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), creamMat);
    cheek.scale.set(1.05, 0.85, 0.85);
    cheek.position.set(side * 0.15, -0.15, 0.5);
    head.add(cheek);

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), pinkMat);
    blush.scale.set(1.2, 0.65, 0.3);
    blush.position.set(side * 0.4, -0.1, 0.45);
    head.add(blush);

    // Tapered triangular cat ears pointing up cleanly
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.44, 4), furMat);
    ear.position.set(side * 0.38, 0.56, 0.02);
    ear.rotation.z = -side * 0.28;
    ear.rotation.y = Math.PI / 4;
    head.add(ear);

    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.27, 4), pinkMat);
    innerEar.position.set(side * 0.38, 0.55, 0.14);
    innerEar.rotation.z = -side * 0.28;
    innerEar.rotation.y = Math.PI / 4;
    head.add(innerEar);

    // Happy curved closed sleeping eyes
    const eyePts = [];
    for (let i = 0; i <= 12; i++) {
      const k = i / 12;
      eyePts.push(new THREE.Vector3(side * 0.24 + (k - 0.5) * 0.2, 0.04 - Math.sin(k * Math.PI) * 0.06, 0.575));
    }
    const eyeLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(eyePts),
      new THREE.LineBasicMaterial({ color: 0x4b2f24 })
    );
    head.add(eyeLine);

    // Delicate curved whiskers
    for (let w = 0; w < 3; w++) {
      const wPts = [
        new THREE.Vector3(side * 0.28, -0.14 - w * 0.04, 0.54),
        new THREE.Vector3(side * 0.62, -0.10 - w * 0.075, 0.46)
      ];
      head.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wPts), new THREE.LineBasicMaterial({ color: 0xfff5e6 })));
    }
  }

  // Cute tiny pink nose + ":3" cat smile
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

  // Curled fluffy striped tail hugging the cushion
  const tailPivot = new THREE.Group();
  tailPivot.position.set(1.05, -0.14, 0.05);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.5, -0.12, 0.35),
    new THREE.Vector3(0.55, -0.16, 0.92),
    new THREE.Vector3(0.05, -0.14, 1.15)
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 28, 0.145, 10, false), furMat);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), creamMat);
  tailTip.position.set(0.05, -0.14, 1.15);
  tailPivot.add(tailMesh, tailTip);
  torsoPivot.add(tailPivot);

  // Soft crescent moon & drifting fireflies
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff0be })
  );
  moon.position.set(-2.9, 2.25, -4.5);
  scene.add(moon);

  const fireflies = Array.from({ length: 28 }, (_, i) => {
    const f = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 6, 4),
      new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffeeb5 : 0xbad9ff })
    );
    f.position.set(Math.sin(i * 19.7) * 4.5, 0.4 + (i % 6) * 0.52, -3.5 + (i % 4) * 1.4);
    scene.add(f);
    return { f, baseY: f.position.y, ph: i * 0.7 };
  });

  return {
    animate(time) {
      const cycle = time % 18;
      // Smooth cozy side-cuddle (max ~52 deg exposing tummy, never flipping upside down!)
      let cuddleAngle = 0;
      if (cycle >= 6 && cycle < 8) cuddleAngle = Math.sin(((cycle - 6) / 2) * Math.PI * 0.5) * 0.9;
      else if (cycle >= 8 && cycle < 11) cuddleAngle = 0.9;
      else if (cycle >= 11 && cycle < 13) cuddleAngle = Math.cos(((cycle - 11) / 2) * Math.PI * 0.5) * 0.9;

      // Big cat stretch between 14s and 17s
      const stretch = cycle >= 14 && cycle < 17 ? Math.sin(((cycle - 14) / 3) * Math.PI) : 0;

      torsoPivot.rotation.z = cuddleAngle;
      torsoPivot.position.y = Math.sin(time * 1.8) * 0.025 + stretch * 0.08;
      body.scale.set(1.18 + stretch * 0.14, 0.64 + Math.sin(time * 1.8) * 0.035 + stretch * 0.08, 0.82);

      // Head nods lightly & purrs
      head.rotation.z = Math.sin(time * 0.9) * 0.045 - cuddleAngle * 0.25;
      head.position.y = 0.44 - stretch * 0.16;

      // Paws knead gently during side cuddle, stretch forward during cat-stretch
      paws.forEach((p, idx) => {
        const knead = cuddleAngle > 0.3 ? Math.sin(time * 4.2 + idx * Math.PI) * 0.06 : 0;
        p.group.position.set(p.baseX - stretch * 0.34, p.baseY + knead, p.baseZ + stretch * 0.22);
      });

      tailPivot.rotation.y = Math.sin(time * 1.2) * 0.12;
      tailPivot.rotation.z = stretch * 0.35;

      fireflies.forEach((m) => {
        m.f.position.y = m.baseY + Math.sin(time * 1.5 + m.ph) * 0.18;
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

function makeSolar(scene, onSelect) {
  scene.background = new THREE.Color(0x091326);
  scene.fog = null;

  // Subtle cosmic Milky Way nebula dome
  const skyTex = makeCanvasTexture(512, 256, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#070f20');
    bg.addColorStop(0.5, '#0d1c38');
    bg.addColorStop(1, '#070e1d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // Diagonal Milky Way glow
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.35);
    const mw = ctx.createLinearGradient(0, -60, 0, 60);
    mw.addColorStop(0, 'rgba(60, 100, 175, 0)');
    mw.addColorStop(0.5, 'rgba(110, 155, 225, 0.2)');
    mw.addColorStop(1, 'rgba(60, 100, 175, 0)');
    ctx.fillStyle = mw;
    ctx.fillRect(-w, -60, w * 2, 120);
    ctx.restore();
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(52, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
  );
  scene.add(skyDome);

  scene.add(new THREE.AmbientLight(0x4b6a94, 0.72));
  const sunLight = new THREE.PointLight(0xfff1d4, 280, 90);
  scene.add(sunLight);

  // Textured Sun + multi-layer volumetric corona
  const sunTex = buildPlanetTextures('太阳').map;
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 36, 24),
    new THREE.MeshBasicMaterial({ map: sunTex })
  );
  sun.userData.select = () => onSelect('太阳');
  scene.add(sun);

  const glow1 = new THREE.Mesh(new THREE.SphereGeometry(0.92, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffaa38, transparent: true, opacity: 0.22 }));
  const glow2 = new THREE.Mesh(new THREE.SphereGeometry(1.16, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff7b1c, transparent: true, opacity: 0.09 }));
  scene.add(glow1, glow2);

  const line = (points, color) => {
    const g = new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p)));
    scene.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 })));
  };

  let earthMoon = null;
  let earthClouds = null;

  const bodies = planets.map((p, index) => {
    const orbitPoints = [];
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      orbitPoints.push([Math.cos(a) * p.radius, 0, Math.sin(a) * p.radius]);
    }
    line(orbitPoints, 0x4b6e94);

    const texBundle = buildPlanetTextures(p.name);
    const planetPivot = new THREE.Group();
    planetPivot.rotation.z = p.tilt || 0;
    scene.add(planetPivot);

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.size, 32, 24),
      new THREE.MeshStandardMaterial({ map: texBundle.map, roughness: 0.78, metalness: 0.04 })
    );
    mesh.userData.select = () => onSelect(p.name);
    planetPivot.add(mesh);

    if (p.name === '地球') {
      earthClouds = new THREE.Mesh(
        new THREE.SphereGeometry(p.size * 1.045, 28, 20),
        new THREE.MeshStandardMaterial({ map: texBundle.clouds, transparent: true, opacity: 0.88, depthWrite: false })
      );
      planetPivot.add(earthClouds);

      const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(p.size * 1.11, 24, 16),
        new THREE.MeshBasicMaterial({ color: 0x6ec3ff, transparent: true, opacity: 0.16, side: THREE.BackSide })
      );
      planetPivot.add(atmo);

      earthMoon = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 14, 10),
        new THREE.MeshStandardMaterial({ color: 0xd6d4cc, roughness: 0.9 })
      );
      planetPivot.add(earthMoon);
    }

    if (p.name === '土星') {
      const ringGeo = new THREE.RingGeometry(p.size * 1.32, p.size * 2.25, 64);
      // Map radial UVs cleanly across the ring texture
      const pos = ringGeo.attributes.position;
      const uv = ringGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const d = Math.hypot(vx, vy);
        const tU = (d - p.size * 1.32) / (p.size * (2.25 - 1.32));
        uv.setXY(i, tU, 0.5);
      }
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshStandardMaterial({ map: texBundle.ringMap, side: THREE.DoubleSide, transparent: true, roughness: 0.7 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.userData.select = mesh.userData.select;
      planetPivot.add(ring);
    }

    if (p.name === '天王星') {
      const uRing = new THREE.Mesh(
        new THREE.RingGeometry(p.size * 1.3, p.size * 1.6, 40),
        new THREE.MeshBasicMaterial({ color: 0xb7eef5, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
      );
      uRing.rotation.x = Math.PI / 2;
      planetPivot.add(uRing);
    }

    return { p, index, pivot: planetPivot, mesh };
  });

  // 3D Asteroid Belt InstancedMesh between Mars & Jupiter
  const beltCount = 180;
  const rockGeo = new THREE.DodecahedronGeometry(0.045, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8d877f, roughness: 0.92, flatShading: true });
  const belt = new THREE.InstancedMesh(rockGeo, rockMat, beltCount);
  const dummy = new THREE.Object3D();
  const beltMeta = [];
  for (let i = 0; i < beltCount; i++) {
    const a = (i / beltCount) * Math.PI * 2 + Math.random() * 0.2;
    const r = 5.38 + (Math.random() - 0.5) * 0.58;
    const y = (Math.random() - 0.5) * 0.24;
    const sc = 0.6 + Math.random() * 1.25;
    beltMeta.push({ a, r, y, sc, spd: 0.03 + Math.random() * 0.025 });
    dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    dummy.scale.setScalar(sc);
    dummy.rotation.set(i, i * 0.5, 0);
    dummy.updateMatrix();
    belt.setMatrixAt(i, dummy.matrix);
  }
  scene.add(belt);

  // 1400 Starfield points
  const starPos = [];
  for (let i = 0; i < 1400; i++) {
    const a = i * 2.39996;
    const z = 1 - (2 * (i + 0.5)) / 1400;
    const r = Math.sqrt(1 - z * z);
    const d = 28 + (i % 17);
    starPos.push(Math.cos(a) * r * d, z * d, Math.sin(a) * r * d);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe3efff, size: 0.1 })));

  return {
    sun,
    bodies,
    animate(time) {
      sunTex.offset.x = (time * 0.015) % 1;
      const days = (time / 60) * 365.2;
      for (const { p, index, pivot, mesh } of bodies) {
        const angle = index * 1.91 + (days / p.days) * Math.PI * 2;
        pivot.position.set(Math.cos(angle) * p.radius, 0, -Math.sin(angle) * p.radius);
        mesh.rotation.y = time * 0.24;
      }
      if (earthClouds) earthClouds.rotation.y = time * 0.3;
      if (earthMoon) earthMoon.position.set(Math.cos(time * 1.4) * 0.44, 0.05, Math.sin(time * 1.4) * 0.44);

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
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  stage.append(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 2.8;
  controls.maxDistance = 36;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.93;
  controls.minPolarAngle = 0.12;

  const catScene = new THREE.Scene();
  const solarScene = new THREE.Scene();
  const cat = makeCat(catScene);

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
  const solar = makeSolar(solarScene, select);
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
    if (!name) return;
    if (name === '太阳') solar.sun.userData.select();
    else solar.bodies.find((x) => x.p.name === name)?.mesh.userData.select();
  });

  const raycaster = new THREE.Raycaster();
  const point = new THREE.Vector2();
  let press = null;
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

  const resize = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();

  const modeChange = (next) => {
    mode = next;
    controls.enabled = true;
    controls.target.set(0, mode === 'cat' ? 0.05 : 0, 0);
    if (mode === 'cat') {
      controls.minDistance = 2.8;
      controls.maxDistance = 8.2;
      camera.position.set(0.3, 2.2, 4.9);
    } else {
      controls.minDistance = 3.0;
      controls.maxDistance = 36;
      camera.position.set(0, 12.5, 16.5);
    }
    controls.update();
  };

  host.parentElement.querySelector('#solar-zoom-in').onclick = () => {
    if (mode === 'solar') { camera.position.multiplyScalar(0.78); controls.update(); }
  };
  host.parentElement.querySelector('#solar-zoom-out').onclick = () => {
    if (mode === 'solar') { camera.position.multiplyScalar(1.28); controls.update(); }
  };

  modeChange('cat');
  const start = performance.now();
  let raf = 0;

  function cleanup() {
    unsubscribeLang();
    observer.disconnect();
    controls.dispose();
    for (const s of [catScene, solarScene]) {
      s.traverse((object) => {
        object.geometry?.dispose?.();
        const mats = Array.isArray(object.material) ? object.material : object.material ? [object.material] : [];
        mats.forEach((m) => {
          m.map?.dispose?.();
          m.bumpMap?.dispose?.();
          m.dispose?.();
        });
      });
    }
    renderer.dispose();
    try { renderer.forceContextLoss?.(); } catch {}
    renderer.domElement.remove();
  }

  function animate(now) {
    if (!host.isConnected) { cleanup(); return; }
    raf = requestAnimationFrame(animate);
    const time = (now - start) / 1000;
    if (mode === 'cat') {
      cat.animate(time);
    } else {
      solar.animate(time);
      const selectedBody = solar.bodies.find((b) => b.p.name === selectedKey);
      if (selectedBody) targetFocus.copy(selectedBody.pivot.position);
      else targetFocus.set(0, 0, 0);
      controls.target.lerp(targetFocus, 0.08);
    }
    controls.update();
    renderer.render(mode === 'cat' ? catScene : solarScene, camera);
  }

  raf = requestAnimationFrame(animate);
  return {
    show: modeChange,
    dispose() { cancelAnimationFrame(raf); cleanup(); }
  };
}
