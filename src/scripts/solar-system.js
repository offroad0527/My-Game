import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { t, onLangChange } from './i18n.js?v=cg-v23';
import { applyDioramaEnv, createGlowSprite } from './scene3d-shared.js?v=cg-v23';

// Orbital periods are NASA mean periods in Earth days; distances & sizes are illustrative diorama ratios.
const planets = [
  { name: '水星', days: 88, radius: 2.35, size: 0.18, color: 0xc2beb6, trailHex: '#cbd5e1', tilt: 0.03, fact: '离太阳最近的行星，表面布满撞击坑。' },
  { name: '金星', days: 224.7, radius: 3.25, size: 0.28, color: 0xf0cc8f, trailHex: '#fcd34d', tilt: 0.05, fact: '浓厚的大气使它成为太阳系最热的行星。' },
  { name: '地球', days: 365.2, radius: 4.35, size: 0.31, color: 0x3b96dd, trailHex: '#38bdf8', tilt: 0.41, fact: '我们的家园，表面有大量液态水。' },
  { name: '火星', days: 687, radius: 5.5, size: 0.24, color: 0xdf7652, trailHex: '#fb7185', tilt: 0.44, fact: '被称为红色星球，拥有太阳系最高的火山。' },
  { name: '木星', days: 4331, radius: 7.4, size: 0.65, color: 0xdfb182, trailHex: '#fbbf24', tilt: 0.05, fact: '太阳系最大的行星，是一颗气态巨行星。' },
  { name: '土星', days: 10747, radius: 9.4, size: 0.55, color: 0xebd8a8, trailHex: '#fde68a', tilt: 0.46, fact: '明亮的行星环主要由冰粒和岩石碎片组成。' },
  { name: '天王星', days: 30589, radius: 11.2, size: 0.38, color: 0x9de4ec, trailHex: '#5eead4', tilt: 1.45, fact: '自转轴大幅倾斜，像侧躺着旋转。' },
  { name: '海王星', days: 59800, radius: 12.8, size: 0.37, color: 0x6791f0, trailHex: '#818cf8', tilt: 0.49, fact: '最远的八大行星，有强劲的高空风暴。' }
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

function buildPlanetTextures(name) {
  if (name === '太阳') {
    const tex = makeCanvasTexture(256, 128, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#ffae38');
      g.addColorStop(0.5, '#ffe074');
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
      ctx.fillStyle = '#1d69b8';
      ctx.fillRect(0, 0, w, h);
      const landColors = ['#3ea162', '#5cb868', '#c8b26f'];
      [
        [45, 50, 26, 20], [65, 82, 16, 22], [125, 42, 34, 24],
        [145, 76, 20, 24], [198, 52, 28, 22], [210, 92, 15, 12]
      ].forEach(([cx, cy, rx, ry], idx) => {
        ctx.fillStyle = landColors[idx % landColors.length];
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, idx * 0.4, 0, Math.PI * 2);
        ctx.fill();
      });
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
      const bands = ['#cf9f72', '#f0dab8', '#bd764c', '#e8c79e', '#cd935f', '#f4e3c9', '#b2704b'];
      const bh = h / bands.length;
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * bh, w, bh + 1);
      });
      ctx.fillStyle = '#d95d3e';
      ctx.beginPath();
      ctx.ellipse(w * 0.62, h * 0.64, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    return { map };
  }

  if (name === '土星') {
    const map = makeCanvasTexture(256, 128, (ctx, w, h) => {
      const bands = ['#e4d2a1', '#f1e3be', '#d0ba84', '#f7eac7', '#d8c390'];
      const bh = h / bands.length;
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * bh, w, bh + 1);
      });
    });
    const ringMap = makeCanvasTexture(256, 32, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0.0, 'rgba(218,198,150,0)');
      grad.addColorStop(0.18, 'rgba(224,206,162,0.82)');
      grad.addColorStop(0.48, 'rgba(244,230,192,0.95)');
      grad.addColorStop(0.56, 'rgba(30,26,20,0.12)');
      grad.addColorStop(0.64, 'rgba(220,202,160,0.88)');
      grad.addColorStop(0.95, 'rgba(196,178,138,0.48)');
      grad.addColorStop(1.0, 'rgba(196,178,138,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });
    return { map, ringMap };
  }

  if (name === '火星') {
    const map = makeCanvasTexture(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#d16240';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(120, 48, 28, 0.48)';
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

  const baseHex = { 水星: '#aba89f', 金星: '#ecd093', 天王星: '#9ee0e8', 海王星: '#5886e8' }[name] || '#aaaaaa';
  const map = makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(20,30,50,0.16)';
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
    grad.addColorStop(0.28, 'rgba(148, 208, 255, 0.24)');
    grad.addColorStop(0.5, 'rgba(220, 242, 255, 0.5)');
    grad.addColorStop(0.72, 'rgba(148, 208, 255, 0.24)');
    grad.addColorStop(1.0, 'rgba(130, 195, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

function mountCatLayer(host) {
  const layer = document.createElement('div');
  layer.className = 'cat-2d-layer';
  layer.innerHTML =
    '<img class="cat-2d-img" src="assets/rest-cat.webp" alt="">' +
    '<canvas class="cat-2d-fx" width="640" height="360"></canvas>';
  host.append(layer);

  const img = layer.querySelector('.cat-2d-img');
  const canvas = layer.querySelector('.cat-2d-fx');
  const ctx = canvas.getContext('2d');
  const motes = Array.from({ length: 22 }, (_, i) => ({
    x: ((i * 89) % 620) + 10,
    y: ((i * 53) % 340) + 10,
    r: 1.2 + (i % 3) * 0.9,
    vy: 0.16 + (i % 4) * 0.06,
    ph: i * 0.65
  }));
  const floaters = [];

  const spawnFloater = (text, x, y, size = 18) => {
    floaters.push({
      text,
      x: x + (Math.random() - 0.5) * 32,
      y: y + (Math.random() - 0.5) * 14,
      vy: -0.55 - Math.random() * 0.35,
      vx: (Math.random() - 0.5) * 0.35,
      size,
      life: 1
    });
  };

  let lastZ = 0;
  const triggerPetEffect = () => {
    ['💗', '✨', '💛', '🐾'].forEach((em, idx) => {
      spawnFloater(em, 260 + idx * 28, 165, 22);
    });
  };

  img.addEventListener('pointerdown', () => {
    triggerPetEffect();
    window.AUDIO_MANAGER?.play('click');
  });

  const animateCat = (timeSec) => {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Warm golden dust motes drifting softly near the bedside lamp
    motes.forEach((m) => {
      m.y -= m.vy;
      if (m.y < -10) m.y = h + 10;
      const alpha = 0.25 + 0.25 * Math.sin(timeSec * 1.6 + m.ph);
      ctx.fillStyle = `rgba(255, 225, 160, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(m.x + Math.sin(timeSec * 0.8 + m.ph) * 6, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    });

    if (timeSec - lastZ > 1.7) {
      lastZ = timeSec;
      spawnFloater('Zzz', 350, 118, 16);
    }

    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.x += f.vx;
      f.y += f.vy;
      f.life -= 0.012;
      if (f.life <= 0) { floaters.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.4);
      ctx.font = `700 ${f.size}px system-ui, sans-serif`;
      ctx.fillStyle = '#fff5d6';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  };

  return {
    layer,
    animate: animateCat,
    triggerPetEffect,
    dispose() {
      layer.remove();
    }
  };
}

function makeSolar(scene, onSelect) {
  scene.background = new THREE.Color(0x040814);
  scene.fog = null;

  // Deep Milky Way cosmic backdrop
  const skyTex = makeCanvasTexture(512, 256, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#03060f');
    bg.addColorStop(0.5, '#0b1936');
    bg.addColorStop(1, '#03060f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.32);
    const mw = ctx.createLinearGradient(0, -76, 0, 76);
    mw.addColorStop(0, 'rgba(70, 110, 185, 0)');
    mw.addColorStop(0.5, 'rgba(135, 175, 245, 0.28)');
    mw.addColorStop(1, 'rgba(70, 110, 185, 0)');
    ctx.fillStyle = mw;
    ctx.fillRect(-w, -76, w * 2, 152);
    ctx.restore();
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(72, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
  );
  scene.add(skyDome);

  // Balanced cosmic fill so outer planets stay richly visible on both lit & shadowed sides
  scene.add(new THREE.HemisphereLight(0xa3cbff, 0x263b5e, 1.0));
  scene.add(new THREE.AmbientLight(0x6382b8, 0.55));
  const sunLight = new THREE.PointLight(0xfff1d4, 520, 180, 1.25);
  scene.add(sunLight);

  // Fiery Sun + multi-layer corona + solar prominence flare arcs
  const sunTex = buildPlanetTextures('太阳').map;
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.06, 40, 28),
    new THREE.MeshBasicMaterial({ map: sunTex })
  );
  sun.userData.select = () => onSelect('太阳');
  scene.add(sun);

  const sunCorona = createGlowSprite('#ff9f38', 4.8, 0.82);
  const sunCoreGlow = createGlowSprite('#ffe48f', 3.0, 0.72);
  scene.add(sunCorona, sunCoreGlow);

  // Warm solar forward wake line in Helical mode
  const SUN_TRAIL_PTS = 96;
  const sunTrailPos = new Float32Array(SUN_TRAIL_PTS * 3);
  const sunTrailCol = new Float32Array(SUN_TRAIL_PTS * 3);
  for (let s = 0; s < SUN_TRAIL_PTS; s++) {
    const fade = 1 - s / (SUN_TRAIL_PTS - 1);
    sunTrailPos[s * 3 + 2] = -s * 0.28;
    sunTrailCol[s * 3] = 1.0 * fade;
    sunTrailCol[s * 3 + 1] = 0.65 * fade;
    sunTrailCol[s * 3 + 2] = 0.22 * fade;
  }
  const sunTrailGeo = new THREE.BufferGeometry();
  sunTrailGeo.setAttribute('position', new THREE.BufferAttribute(sunTrailPos, 3));
  sunTrailGeo.setAttribute('color', new THREE.BufferAttribute(sunTrailCol, 3));
  const sunTrailLine = new THREE.Line(
    sunTrailGeo,
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scene.add(sunTrailLine);

  const flareMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.72 });
  const flares = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const elev = i % 2 ? 0.35 : -0.25;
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
  const TRAIL_SAMPLES = 120;

  const bodies = planets.map((p, index) => {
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
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    ribbon.rotation.x = Math.PI / 2;
    scene.add(ribbon);
    orbitRibbons.push(ribbon);

    // Pre-allocated helical ribbon buffer for zero-GC silky corkscrew wakes
    const trailPos = new Float32Array(TRAIL_SAMPLES * 3);
    const trailCol = new Float32Array(TRAIL_SAMPLES * 3);
    const baseCol = new THREE.Color(p.trailHex);
    for (let s = 0; s < TRAIL_SAMPLES; s++) {
      const fade = Math.pow(1 - s / (TRAIL_SAMPLES - 1), 1.35);
      trailCol[s * 3] = baseCol.r * fade;
      trailCol[s * 3 + 1] = baseCol.g * fade;
      trailCol[s * 3 + 2] = baseCol.b * fade;
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
    const trailLine = new THREE.Line(
      trailGeo,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    scene.add(trailLine);

    const texBundle = buildPlanetTextures(p.name);
    const planetPivot = new THREE.Group();
    planetPivot.rotation.z = p.tilt || 0;
    scene.add(planetPivot);

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.size, 36, 26),
      new THREE.MeshStandardMaterial({ map: texBundle.map, roughness: 0.65, metalness: 0.08 })
    );
    mesh.userData.select = () => onSelect(p.name);
    planetPivot.add(mesh);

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
        new THREE.SphereGeometry(p.size * 1.13, 24, 18),
        new THREE.MeshBasicMaterial({ color: rimColor, transparent: true, opacity: 0.2, side: THREE.BackSide })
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
        new THREE.SphereGeometry(0.08, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0xe2e0d8, roughness: 0.85 })
      );
      planetPivot.add(earthMoon);
    }

    if (p.name === '土星') {
      const ringGeo = new THREE.RingGeometry(p.size * 1.32, p.size * 2.38, 72);
      const pos = ringGeo.attributes.position;
      const uv = ringGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const d = Math.hypot(pos.getX(i), pos.getY(i));
        uv.setXY(i, (d - p.size * 1.32) / (p.size * 1.06), 0.5);
      }
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshStandardMaterial({ map: texBundle.ringMap, side: THREE.DoubleSide, transparent: true, roughness: 0.6 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.userData.select = mesh.userData.select;
      planetPivot.add(ring);
    }

    if (p.name === '天王星') {
      const uRing = new THREE.Mesh(
        new THREE.RingGeometry(p.size * 1.32, p.size * 1.68, 44),
        new THREE.MeshBasicMaterial({ color: 0xb7eef5, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
      );
      uRing.rotation.x = Math.PI / 2;
      planetPivot.add(uRing);
    }

    return { p, index, pivot: planetPivot, mesh, trailLine, trailGeo, trailPos };
  });

  // Asteroid Belt (shown in Orbital Overview mode)
  const beltCount = 240;
  const rockGeo = new THREE.DodecahedronGeometry(0.05, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xa49c91, roughness: 0.85, flatShading: true });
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

  // Streaming Cosmic Starfield Points
  const STAR_COUNT = 1600;
  const starArr = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    starArr[i * 3] = (Math.random() - 0.5) * 76;
    starArr[i * 3 + 1] = (Math.random() - 0.5) * 56;
    starArr[i * 3 + 2] = (Math.random() - 0.5) * 86;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starArr, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe6f2ff, size: 0.13, transparent: true, opacity: 0.88 }));
  scene.add(stars);

  let viewMode = 'helical'; // 'helical' | 'orbital'
  const setViewMode = (m) => {
    viewMode = m === 'orbital' ? 'orbital' : 'helical';
    const isHelix = viewMode === 'helical';
    sunTrailLine.visible = isHelix;
    belt.visible = !isHelix;
    orbitRibbons.forEach((r) => { r.visible = !isHelix; });
    bodies.forEach((b) => { b.trailLine.visible = isHelix; });
  };
  setViewMode('helical');

  return {
    sun,
    bodies,
    setViewMode,
    getViewMode: () => viewMode,
    animate(time, dt = 0.016) {
      sunTex.offset.x = (time * 0.02) % 1;
      sun.rotation.y = time * 0.06;
      flares.forEach((fl, i) => { fl.rotation.y = time * 0.06 + i * 0.2; });
      const pulse = 4.8 + Math.sin(time * 2.4) * 0.28;
      sunCorona.scale.set(pulse, pulse, 1);

      const isHelix = viewMode === 'helical';
      // Stream cosmic stars past the solar system in Helical Vortex mode
      if (isHelix) {
        const sPos = starGeo.attributes.position;
        const arr = sPos.array;
        const stream = dt * 6.5;
        for (let i = 0; i < STAR_COUNT; i++) {
          arr[i * 3 + 2] -= stream;
          if (arr[i * 3 + 2] < -43) arr[i * 3 + 2] += 86;
        }
        sPos.needsUpdate = true;
      }

      if (isHelix) {
        // Silky Milky-Way Vortex: Sun leads at +Z, ecliptic stands vertical in X-Y plane,
        // and each planet trails a glowing 3D corkscrew helix behind along -Z!
        const visualSpeedScale = 1.65; // silky visible swirling for outer giants too
        const wakeSpeed = 1.75;
        const dtStep = 0.11;
        for (const b of bodies) {
          const { p, index, pivot, mesh, trailGeo, trailPos } = b;
          const omega = (Math.PI * 2) / Math.min(28, Math.max(2.4, Math.sqrt(p.days / 88) * 3.1));
          const curAng = index * 1.45 + time * omega * visualSpeedScale;
          const cx = Math.cos(curAng) * p.radius;
          const cy = Math.sin(curAng) * p.radius;
          pivot.position.set(cx, cy, 0);
          mesh.rotation.y = time * 0.35;

          for (let s = 0; s < TRAIL_SAMPLES; s++) {
            const age = s * dtStep;
            const ang = index * 1.45 + (time - age) * omega * visualSpeedScale;
            const zBack = -age * wakeSpeed;
            // Subtle ecliptic drift tilt matching galactic pitch
            const xOff = Math.cos(ang) * p.radius;
            const yOff = Math.sin(ang) * p.radius + zBack * 0.08;
            trailPos[s * 3] = xOff;
            trailPos[s * 3 + 1] = yOff;
            trailPos[s * 3 + 2] = zBack;
          }
          trailGeo.attributes.position.needsUpdate = true;
        }
      } else {
        const days = (time / 60) * 365.2;
        for (const { p, index, pivot, mesh } of bodies) {
          const angle = index * 1.91 + (days / p.days) * Math.PI * 2;
          pivot.position.set(Math.cos(angle) * p.radius, 0, -Math.sin(angle) * p.radius);
          mesh.rotation.y = time * 0.28;
        }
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

      if (earthClouds) earthClouds.rotation.y = time * 0.34;
      if (earthMoon) earthMoon.position.set(Math.cos(time * 1.4) * 0.54, 0.06, Math.sin(time * 1.4) * 0.54);
    }
  };
}

export function mount(host) {
  const stage = host.querySelector('.rest-3d');
  const root = host.parentElement;
  const info = root.querySelector('.solar-info');
  const catLayer = mountCatLayer(host);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  stage.append(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 160);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3.0;
  controls.maxDistance = 46;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.94;
  controls.minPolarAngle = 0.1;

  const solarScene = new THREE.Scene();
  applyDioramaEnv(renderer, solarScene, { intensity: 0.72, bg: '#040814' });

  let selectedKey = 'overview';
  let viewMode = 'helical';
  const renderInfo = () => {
    if (selectedKey === 'overview') {
      info.innerHTML = viewMode === 'helical'
        ? `<b>${t('银河螺旋太阳系')}</b><span>${t('拖动视角 · 点击星球聚焦')}</span><p>${t('太阳正带领八大行星以约每秒 220 公里的速度围绕银河系中心飞驰，形成壮丽的宇宙螺旋轨迹。')}</p>`
        : `<b>${t('全景太阳系')}</b><span>${t('拖动旋转 · 双指缩放 · 点击行星')}</span><p>${t('从太阳北极上方俯瞰，八大行星逆时针围绕太阳公转；轨道距离与星球大小为示意比例。')}</p>`;
    } else if (selectedKey === '太阳') {
      info.innerHTML = `<b>${t('太阳')}</b><span>${t('恒星')}</span><p>${t('太阳系的中心恒星；牵引八大行星一同穿行银河。')}</p>`;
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
    if (key === '太阳' || key === 'overview') targetFocus.set(0, 0, viewMode === 'helical' ? -4.5 : 0);
    renderInfo();
  };
  const solar = makeSolar(solarScene, select);

  // Inject smooth 2-mode toggle inside .solar-controls
  const solarCtrl = root.querySelector('.solar-controls');
  let modeBar = solarCtrl?.querySelector('.solar-mode-bar');
  if (solarCtrl && !modeBar) {
    modeBar = document.createElement('div');
    modeBar.className = 'solar-mode-bar';
    solarCtrl.prepend(modeBar);
  }
  const applyCameraForMode = (m) => {
    viewMode = m;
    solar.setViewMode(m);
    selectedKey = 'overview';
    if (m === 'helical') {
      targetFocus.set(0, 0, -4.5);
      controls.target.copy(targetFocus);
      camera.position.set(14.5, 6.2, 13.5);
    } else {
      targetFocus.set(0, 0, 0);
      controls.target.copy(targetFocus);
      camera.position.set(0, 11.5, 18.5);
    }
    controls.update();
    renderInfo();
    renderModeBar();
  };
  const renderModeBar = () => {
    if (!modeBar) return;
    modeBar.innerHTML =
      `<button type="button" class="solar-mode-btn ${viewMode === 'helical' ? 'is-active' : ''}" data-solar-mode="helical">🌀 ${t('银河螺旋轨迹')}</button>` +
      `<button type="button" class="solar-mode-btn ${viewMode === 'orbital' ? 'is-active' : ''}" data-solar-mode="orbital">🪐 ${t('全景公转')}</button>`;
    modeBar.querySelectorAll('[data-solar-mode]').forEach((btn) => {
      btn.onclick = () => {
        window.AUDIO_MANAGER?.play('click');
        applyCameraForMode(btn.dataset.solarMode);
      };
    });
  };
  renderModeBar();

  const buttons = root.querySelector('.solar-planets');
  const renderPlanetButtons = () => {
    buttons.innerHTML = ['太阳', ...planets.map((p) => p.name)]
      .map((name) => `<button type="button" data-planet="${name}">${t(name)}</button>`)
      .join('');
  };
  renderPlanetButtons();
  const unsubscribeLang = onLangChange(() => {
    renderModeBar();
    renderPlanetButtons();
    renderInfo();
  });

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

  let mode = 'cat';
  const modeChange = (next) => {
    mode = next;
    stage.style.display = next === 'solar' ? '' : 'none';
    if (next === 'solar') {
      resize();
      applyCameraForMode(viewMode);
    }
  };

  root.querySelector('#solar-zoom-in').onclick = () => {
    if (mode === 'solar') { camera.position.lerp(controls.target, 0.22); controls.update(); }
  };
  root.querySelector('#solar-zoom-out').onclick = () => {
    if (mode === 'solar') {
      const dir = camera.position.clone().sub(controls.target).multiplyScalar(1.26);
      camera.position.copy(controls.target).add(dir);
      controls.update();
    }
  };

  modeChange('cat');
  const start = performance.now();
  let prevTime = start;
  let raf = 0;

  function cleanup() {
    unsubscribeLang();
    observer.disconnect();
    catLayer.dispose();
    controls.dispose();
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
    renderer.dispose();
    try { renderer.forceContextLoss?.(); } catch {}
    renderer.domElement.remove();
  }

  function animate(now) {
    if (!host.isConnected) { cleanup(); return; }
    raf = requestAnimationFrame(animate);
    const time = (now - start) / 1000;
    const dt = Math.min(0.05, Math.max(0.004, (now - prevTime) / 1000));
    prevTime = now;

    if (mode === 'cat') {
      catLayer.animate(time);
    } else {
      solar.animate(time, dt);
      const selectedBody = solar.bodies.find((b) => b.p.name === selectedKey);
      if (selectedBody) targetFocus.copy(selectedBody.pivot.position);
      else targetFocus.set(0, 0, viewMode === 'helical' ? -4.5 : 0);
      controls.target.lerp(targetFocus, 0.09);
      controls.update();
      renderer.render(solarScene, camera);
    }
  }

  raf = requestAnimationFrame(animate);
  return {
    show: modeChange,
    triggerPetEffect: catLayer.triggerPetEffect,
    dispose() { cancelAnimationFrame(raf); cleanup(); }
  };
}
