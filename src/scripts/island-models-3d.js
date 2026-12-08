/* Reusable 3D seasonal themes, Home plaza builder, and sky-floor platform props for island-scene-3d.js. */
import * as THREE from "three";
import {
  getSakuraMountainFloorPos,
  drawPainterlySakuraSky,
  buildSakuraMountainGroup,
  buildSakuraStaircaseSpan,
  buildSakuraSummitShrine
} from "./sakura-mountain-3d.js?v=cg-v26";

export const TILE_COLORS = {
  "森林关": "#4d9b6f",
  "物品关": "#58a677",
  "奇遇格": "#e5ad55",
  "工坊关": "#6b8dc3",
  "挑战关": "#b17fc0",
  "解答关": "#6fa8b0",
  "故障格": "#df7b62",
  "悠闲格": "#9d88c1",
  "回退格": "#b57492",
  "建筑格": "#639fad",
  "探险格": "#2ea3b8",
  "终点": "#e9c766",
  "补给岛": "#facc15",
  "炮台岛": "#38bdf8",
  "星门机关": "#a855f7",
  "星舰首领": "#f43f5e"
};

export const SEASON_THEMES = [
  {
    style: "sakura",
    sky: "#89d6fb", skyTop: "#38bdf8", skyMid: "#a6e4ff", skyHorizon: "#ffd7df",
    fog: "#cde9f9", hemiSky: "#eef7ff", hemiGround: "#3b6b57",
    sunColor: "#fff1d0", sunIntensity: 3.1, rimColor: "#ffcae1",
    grass: "#79d15c", topEdge: "#9ae374", mountain: "#2e9660",
    mountainPalette: ["#278757", "#36a66b", "#4fc27c"],
    undersideRock: "#6e5144", crystalColor: "#3af5e7",
    snowCap: "#f7fff9", stairColor: "#ebe2cc", lanternColor: "#fde047",
    treeColors: ["#ff9cc6", "#4eb56b", "#ffb9db", "#3c9e5f", "#ff8ebb", "#62c47c"],
    water: "#38e8f5", waterEmissive: "#0ea5c6",
    particleColor: "#ffc2df", particleSpeedY: -0.48,
    cloudColor: "#fff8f3", sailA: "#fde68a", sailB: "#d1fae5", sailC: "#fbcfe8"
  },
  {
    style: "ocean",
    sky: "#52ccf5", skyTop: "#1da3e6", skyMid: "#6be0f7", skyHorizon: "#fff0c7",
    fog: "#b9eaf7", hemiSky: "#ecfeff", hemiGround: "#2e6b6b",
    sunColor: "#fff5d4", sunIntensity: 3.25, rimColor: "#7dd3fc",
    grass: "#e6d4a5", topEdge: "#f3e5bc", mountain: "#2e9c9a",
    mountainPalette: ["#248a8c", "#39b0ab", "#58ccc1"],
    undersideRock: "#615956", crystalColor: "#42f5ff",
    snowCap: "#f0fdff", stairColor: "#efe4ca", lanternColor: "#7dd3fc",
    treeColors: ["#38b263", "#fb7185", "#fb923c", "#2ca65e", "#f472b6", "#22c55e"],
    water: "#3ceeff", waterEmissive: "#0ea5e9",
    particleColor: "#fef08a", particleSpeedY: 0.22,
    cloudColor: "#fffdf6", sailA: "#fef08a", sailB: "#a5f3fc", sailC: "#fed7aa"
  },
  {
    style: "mech",
    sky: "#f0a978", skyTop: "#3d5a99", skyMid: "#ef9a68", skyHorizon: "#fde49b",
    fog: "#f2c8a2", hemiSky: "#ffedd5", hemiGround: "#5e3c2c",
    sunColor: "#ffd89b", sunIntensity: 3.15, rimColor: "#fdba74",
    grass: "#d69c49", topEdge: "#ebb45e", mountain: "#965739",
    mountainPalette: ["#874a30", "#ab663d", "#c98249"],
    undersideRock: "#5c3b2e", crystalColor: "#fbbf24",
    snowCap: "#fef3c7", stairColor: "#dbc2a0", lanternColor: "#fb923c",
    treeColors: ["#ea580c", "#f59e0b", "#dc2626", "#fbbf24", "#d97706", "#ef4444"],
    water: "#fb923c", waterEmissive: "#ea580c",
    particleColor: "#fdba74", particleSpeedY: -0.58,
    cloudColor: "#ffeedd", sailA: "#fde68a", sailB: "#fed7aa", sailC: "#fca5a5"
  },
  {
    style: "frost",
    sky: "#62b5f7", skyTop: "#1d4ed8", skyMid: "#38bdf8", skyHorizon: "#c4b5fd",
    fog: "#aed9fc", hemiSky: "#eff6ff", hemiGround: "#314e78",
    sunColor: "#e6f2ff", sunIntensity: 2.95, rimColor: "#a5b4fc",
    grass: "#e6f3ff", topEdge: "#ffffff", mountain: "#5d9be6",
    mountainPalette: ["#4884cf", "#6eb2f2", "#a8d5fc"],
    undersideRock: "#3b5278", crystalColor: "#67e8f9",
    snowCap: "#ffffff", stairColor: "#dbeafe", lanternColor: "#67e8f9",
    treeColors: ["#e0f2fe", "#7dd3fc", "#ffffff", "#93c5fd", "#bae6fd", "#c4b5fd"],
    water: "#67e8f9", waterEmissive: "#06b6d4",
    particleColor: "#e0f2fe", particleSpeedY: -0.72,
    cloudColor: "#f0f9ff", sailA: "#e0f2fe", sailB: "#c4b5fd", sailC: "#bae6fd"
  }
];

export function getMountainFloorPos(floor = 1, maxFloors = 15, seasonIdx = 0) {
  if (((Number(seasonIdx) || 0) % 4 + 4) % 4 === 0) {
    return getSakuraMountainFloorPos(floor, maxFloors);
  }
  const cap = Math.max(5, Math.floor(Number(maxFloors) || 15));
  const f = Math.max(1, Math.min(cap, Math.floor(Number(floor) || 1)));
  const totalHeight = 8.2 + cap * 0.44;
  if (f === cap) {
    return { x: 0, y: 2.25 + totalHeight + 0.35, z: 0, angle: 0, radius: 0, isSummit: true };
  }
  const progress = (f - 1) / Math.max(1, cap - 1);
  const radius = 4.45 - progress * 2.25;
  const angle = 0.72 + (f - 1) * 0.64;
  return {
    x: Math.cos(angle) * radius,
    y: 2.05 + progress * totalHeight,
    z: Math.sin(angle) * (radius * 0.9),
    angle,
    radius,
    isSummit: false
  };
}

function drawSkyGradient(canvas, theme) {
  if (theme?.style === "sakura") {
    drawPainterlySakuraSky(canvas, theme);
    return;
  }
  const ctx = canvas.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, theme.skyTop || "#38bdf8");
  g.addColorStop(0.52, theme.skyMid || "#a6e4ff");
  g.addColorStop(1, theme.skyHorizon || "#ffd7df");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const sun = ctx.createRadialGradient(canvas.width * 0.76, canvas.height * 0.24, 6, canvas.width * 0.76, canvas.height * 0.24, 95);
  sun.addColorStop(0, "rgba(255,252,225,0.68)");
  sun.addColorStop(1, "rgba(255,252,225,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

export function createSkyDome(theme) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  drawSkyGradient(canvas, theme);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(62, 24, 16), mat);
  mesh.userData.skyCanvas = canvas;
  mesh.userData.skyTex = tex;
  return mesh;
}

export function updateSkyDome(skyDome, theme) {
  if (!skyDome?.userData?.skyCanvas || !skyDome.userData.skyTex) return;
  drawSkyGradient(skyDome.userData.skyCanvas, theme);
  skyDome.userData.skyTex.needsUpdate = true;
}

function flatMat(color, roughness = 0.88) {
  return new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
}

export function buildHomePlazaGroup({
  level, style, furniture, gardenTrees, islandIntegrity, matureTrees, yardDecors, yardPlacements, drawFittedText, t, season = 0
}) {
  const homeGroup = new THREE.Group();
  if (((Number(season) || 0) % 4 + 4) % 4 === 0) {
    homeGroup.position.set(-2.35, 1.72, 3.65);
    homeGroup.scale.setScalar(0.85);
  } else {
    homeGroup.position.set(-2.45, 1.66, 3.25);
    homeGroup.scale.setScalar(0.8);
  }
  const homeDamageSmoke = [];
  const part = (geometry, color, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, flatMat(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    homeGroup.add(mesh);
    return mesh;
  };
  part(new THREE.CylinderGeometry(1.18, 1.24, 0.1, 10), "#d3d5a5", 0, 0, 0);
  if (level === 0) {
    part(new THREE.BoxGeometry(0.95, 0.1, 0.78), "#ccb892", 0, 0.08, 0);
    part(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), "#9d7858", -0.38, 0.42, -0.25);
    part(new THREE.BoxGeometry(0.36, 0.22, 0.03), "#f2aa63", -0.2, 0.66, -0.25);
  }
  for (let index = 0; index < Math.min(gardenTrees, 6); index++) {
    const angle = (index * Math.PI * 2) / 6 + 0.35;
    const x = Math.cos(angle) * 1.15;
    const z = Math.sin(angle) * 0.96;
    part(new THREE.CylinderGeometry(0.04, 0.055, 0.28, 6), "#8e694a", x, 0.16, z);
    part(new THREE.ConeGeometry(0.20, 0.44, 7), "#67aa72", x, 0.50, z);
    if (index < matureTrees) {
      part(new THREE.SphereGeometry(0.055, 6, 5), "#e84a3c", x + 0.1, 0.46, z + 0.1);
      part(new THREE.SphereGeometry(0.055, 6, 5), "#e84a3c", x - 0.1, 0.56, z - 0.08);
    }
  }
  if (level > 0) {
    part(new THREE.BoxGeometry(1.16, 0.98, 0.94), ["", "#f4dfb7", "#d6e4bc", "#d5c9eb", "#bfd8f2", "#f7e5b7"][level] || "#d5c9eb", 0, 0.52, 0);
    part(new THREE.ConeGeometry(0.98, 0.56, 4), { teal: "#619aa1", rose: "#d68e81", violet: "#796b9d" }[style] || "#619aa1", 0, 1.24, 0).rotation.y = Math.PI / 4;
    part(new THREE.BoxGeometry(0.24, 0.5, 0.04), "#9d7858", 0, 0.3, 0.49);
    const winMat = new THREE.MeshStandardMaterial({ color: "#ffdf88", emissive: "#ffae38", emissiveIntensity: 1.5, roughness: 0.25 });
    [-0.35, 0.35].forEach((x) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.05), winMat);
      w.position.set(x, 0.65, 0.49);
      homeGroup.add(w);
    });
    const homeGlow = new THREE.PointLight("#ffbe66", 1.4, 4.2, 1.5);
    homeGlow.position.set(0, 0.72, 0.85);
    homeGroup.add(homeGlow);
    if (level >= 2) [-0.78, 0.78].forEach((x) => {
      part(new THREE.BoxGeometry(0.24, 0.2, 0.84), "#9f7653", x, 0.12, 0.22);
      [0, 0.32, 0.62].forEach((z) => part(new THREE.SphereGeometry(0.14, 6, 5), "#84b885", x, 0.34, z));
    });
    if (level >= 3) {
      const telescope = part(new THREE.CylinderGeometry(0.13, 0.095, 0.75, 8), "#e6c97f", 0, 1.72, 0);
      telescope.rotation.z = -0.9;
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshStandardMaterial({ color: "#89e4ff", emissive: "#38bdf8", emissiveIntensity: 0.7, roughness: 0.2, metalness: 0.3 }));
      lens.position.set(0.32, 1.96, 0);
      homeGroup.add(lens);
    }
    if (level >= 4) {
      [[-0.95, -0.78], [0.95, -0.78], [-0.95, 0.78], [0.95, 0.78]].forEach(([bx, bz]) => {
        part(new THREE.CylinderGeometry(0.11, 0.14, 0.72, 6), "#64748b", bx, 0.38, bz);
        const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: "#38bdf8", emissiveIntensity: 1.2, roughness: 0.2 }));
        beacon.position.set(bx, 0.84, bz);
        homeGroup.add(beacon);
      });
    }
    if (level >= 5) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.045, 8, 28), new THREE.MeshStandardMaterial({ color: "#fde68a", emissive: "#f59e0b", emissiveIntensity: 1.1, roughness: 0.25 }));
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 1.78, 0);
      homeGroup.add(halo);
      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshStandardMaterial({ color: "#fff4b8", emissive: "#fbbf24", emissiveIntensity: 1.3, roughness: 0.15 }));
      spire.position.set(0, 2.08, 0);
      homeGroup.add(spire);
    }
    if (furniture.includes("cat-bed")) {
      part(new THREE.CylinderGeometry(0.24, 0.26, 0.09, 12), "#e5b894", -0.78, 0.12, 0.68);
      part(new THREE.SphereGeometry(0.13, 8, 6), "#f7d8a6", -0.78, 0.22, 0.68);
    }
    if (furniture.includes("reading-chair")) {
      part(new THREE.BoxGeometry(0.26, 0.08, 0.26), "#b88e67", 0.78, 0.2, 0.68);
      part(new THREE.BoxGeometry(0.26, 0.26, 0.07), "#b88e67", 0.78, 0.36, 0.79);
    }
    if (furniture.includes("ship-lamp")) {
      part(new THREE.CylinderGeometry(0.06, 0.1, 0.42, 7), "#7ca2c9", -0.68, 0.24, -0.52);
      part(new THREE.SphereGeometry(0.13, 8, 6), "#7be3ff", -0.68, 0.52, -0.52);
    }
    if (furniture.includes("hull-sofa")) {
      part(new THREE.BoxGeometry(0.44, 0.16, 0.24), "#879cb0", 0.72, 0.14, -0.48);
    }
  }
  const yardSpots = [[-1.08, 0.25], [1.08, 0.25], [-0.92, -0.82], [0.92, -0.82], [-0.45, 0.92], [0.45, 0.92], [-1.18, -0.25], [1.18, -0.25]];
  const mirrorItems = Array.isArray(yardPlacements) && yardPlacements.length
    ? yardPlacements.slice(0, 12).map((p) => {
        let sx = (p.x / 3.6) * 1.18;
        let sz = (p.z / 2.7) * 0.95;
        if (Math.hypot(sx, sz) < 0.72) {
          const ang = Math.atan2(sz || 0.5, sx || 0.5);
          sx = Math.cos(ang) * 0.88;
          sz = Math.sin(ang) * 0.88;
        }
        return { id: p.id, x: sx, z: sz };
      })
    : (yardDecors || []).filter(Boolean).slice(0, 8).map((id, i) => ({ id, x: yardSpots[i][0], z: yardSpots[i][1] }));

  mirrorItems.forEach(({ id, x: yx, z: yz }) => {
    if (id === "sakura") {
      part(new THREE.CylinderGeometry(0.035, 0.045, 0.24, 6), "#7c563a", yx, 0.14, yz);
      part(new THREE.SphereGeometry(0.18, 8, 6), "#f9a8d4", yx, 0.34, yz);
    } else if (id === "lantern") {
      part(new THREE.CylinderGeometry(0.025, 0.035, 0.32, 6), "#475569", yx, 0.18, yz);
      part(new THREE.SphereGeometry(0.09, 8, 6), "#fde047", yx, 0.38, yz);
    } else if (id === "fountain") {
      part(new THREE.CylinderGeometry(0.2, 0.22, 0.09, 10), "#cbd5e1", yx, 0.08, yz);
      part(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 10), "#38bdf8", yx, 0.13, yz);
    } else if (id === "stargazer") {
      part(new THREE.CylinderGeometry(0.04, 0.08, 0.24, 6), "#eab308", yx, 0.15, yz);
      part(new THREE.OctahedronGeometry(0.11, 0), "#7dd3fc", yx, 0.33, yz);
    } else if (id === "swing") {
      part(new THREE.BoxGeometry(0.24, 0.26, 0.08), "#92400e", yx, 0.16, yz);
      part(new THREE.BoxGeometry(0.16, 0.05, 0.1), "#fbbf24", yx, 0.1, yz);
    } else if (id === "catnest") {
      part(new THREE.CylinderGeometry(0.12, 0.14, 0.24, 8), "#d6b084", yx, 0.14, yz);
      part(new THREE.SphereGeometry(0.07, 6, 5), "#f59e0b", yx, 0.28, yz);
    } else if (id === "bench") {
      part(new THREE.BoxGeometry(0.26, 0.08, 0.14), "#c08956", yx, 0.1, yz);
    } else {
      part(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 8), id === "flowerbed" ? "#fb7185" : "#eab308", yx, 0.08, yz);
    }
  });
  if (islandIntegrity < 100) {
    part(new THREE.BoxGeometry(0.55, 0.05, 0.14), "#3d373f", 0.3, 0.06, 0.72);
    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), new THREE.MeshStandardMaterial({ color: "#5c636e", transparent: true, opacity: 0.78, roughness: 0.9 }));
      puff.position.set(0.25 + (s - 1) * 0.18, 1.3 + s * 0.25, 0.25);
      homeGroup.add(puff);
      homeDamageSmoke.push({ mesh: puff, baseY: 1.2 + s * 0.2, phase: s * 1.4 });
    }
  }

  const hitCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.9, 10), new THREE.MeshBasicMaterial({ visible: false }));
  hitCyl.position.y = 0.95;
  hitCyl.userData.isHome = true;
  homeGroup.add(hitCyl);

  const hCanvas = document.createElement("canvas");
  hCanvas.width = 240; hCanvas.height = 56;
  const hCtx = hCanvas.getContext("2d");
  const hTex = new THREE.CanvasTexture(hCanvas);
  hTex.colorSpace = THREE.SRGBColorSpace;
  const redrawHomeTag = () => {
    hCtx.clearRect(0, 0, hCanvas.width, hCanvas.height);
    hCtx.fillStyle = islandIntegrity < 100 ? "#fff0ec" : "#fffbea";
    hCtx.strokeStyle = islandIntegrity < 100 ? "#d96b59" : "#85a889";
    hCtx.lineWidth = 4;
    hCtx.beginPath(); hCtx.roundRect(4, 4, 232, 48, 20); hCtx.fill(); hCtx.stroke();
    hCtx.fillStyle = islandIntegrity < 100 ? "#9e382b" : "#2d5745";
    hCtx.textAlign = "center"; hCtx.textBaseline = "middle";
    drawFittedText(hCtx, (islandIntegrity < 100 ? "🔧 " : "🏛️ ") + t("星际基地"), 120, 29, 208, 24, 14, false);
    hTex.needsUpdate = true;
  };
  redrawHomeTag();
  const hTag = new THREE.Sprite(new THREE.SpriteMaterial({ map: hTex, transparent: true, depthTest: true, depthWrite: false }));
  hTag.scale.set(1.22, 0.29, 1);
  hTag.position.y = level >= 4 ? 2.48 : level === 3 ? 2.15 : level > 0 ? 1.85 : 1.08;
  homeGroup.add(hTag);

  return { homeGroup, homeDamageSmoke, redrawHomeTag };
}

export function buildFloorUpgradeDecor(level = 1, accent = "#38bdf8") {
  const g = new THREE.Group();
  if (level <= 1) return g;

  const isGold = level >= 3;
  const collarMat = new THREE.MeshStandardMaterial({
    color: isGold ? "#fbbf24" : "#94a3b8",
    emissive: isGold ? "#b45309" : "#0284c7",
    emissiveIntensity: isGold ? 0.45 : 0.25,
    metalness: 0.55,
    roughness: 0.3
  });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.88, 0.14, 8), collarMat);
  collar.position.y = 0.08;
  g.add(collar);

  if (level === 2) {
    const pylonMat = new THREE.MeshStandardMaterial({ color: "#e0f2fe", emissive: "#38bdf8", emissiveIntensity: 0.9, roughness: 0.25 });
    [[-0.58, 0.24], [0.58, -0.24]].forEach(([px, pz]) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.52, 6), flatMat("#475569", 0.5));
      base.position.set(px, 0.32, pz);
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), pylonMat);
      tip.position.set(px, 0.64, pz);
      g.add(base, tip);
    });
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 8, 1, true), flatMat("#bae6fd", 0.35));
    dish.position.set(0, 0.56, -0.52);
    dish.rotation.x = 0.7;
    g.add(dish);
    return g;
  }

  const crystalMat = new THREE.MeshStandardMaterial({
    color: "#fef08a",
    emissive: "#f59e0b",
    emissiveIntensity: 1.05,
    roughness: 0.18
  });
  [[-0.56, -0.34], [0.56, -0.34], [-0.56, 0.34], [0.56, 0.34]].forEach(([bx, bz]) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.68, 6), collarMat);
    pillar.position.set(bx, 0.4, bz);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), crystalMat);
    orb.position.set(bx, 0.82, bz);
    g.add(pillar, orb);
  });

  const orbitHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.036, 8, 28),
    new THREE.MeshStandardMaterial({ color: "#fde047", emissive: accent || "#f59e0b", emissiveIntensity: 0.95, roughness: 0.2 })
  );
  orbitHalo.rotation.x = Math.PI / 2 - 0.22;
  orbitHalo.position.y = 0.56;
  g.userData.orbitHalo = orbitHalo;
  g.add(orbitHalo);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.34, 1.5, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.y = 0.92;
  g.add(beam);
  return g;
}

export function buildSkyMountainGroup(seasonIdx = 0, maxFloors = 15, createGlowSpriteFn = null) {
  const s = ((Number(seasonIdx) || 0) % 4 + 4) % 4;
  const cap = Math.max(5, Math.floor(Number(maxFloors) || 15));
  if (s === 0) {
    return buildSakuraMountainGroup(cap, createGlowSpriteFn);
  }
  const theme = SEASON_THEMES[s];
  const totalHeight = 8.2 + cap * 0.44;
  const group = new THREE.Group();
  const spinGears = [];
  const waterfalls = [];
  const mistSprites = [];
  const clouds = [];
  let auroraHalo = null;

  const addPart = (geo, matOrCol, pos, opts = {}) => {
    const mat = typeof matOrCol === "string" ? flatMat(matOrCol, opts.roughness ?? 0.88) : matOrCol;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    if (opts.rotation) mesh.rotation.set(...opts.rotation);
    if (opts.scale) mesh.scale.set(...opts.scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Base floating island & faceted crystal underside
  addPart(new THREE.CylinderGeometry(4.95, 4.65, 0.46, 14), theme.grass, [0, 1.42, 0], { scale: [1, 1, 0.9] });
  addPart(new THREE.CylinderGeometry(4.62, 3.85, 0.92, 12), theme.undersideRock, [0, 0.78, 0], { scale: [1, 1, 0.9] });
  addPart(new THREE.ConeGeometry(3.75, 4.1, 10), theme.undersideRock, [0, -1.65, 0], { rotation: [Math.PI, 0.2, 0], scale: [1, 1, 0.9] });

  const crystalMat = new THREE.MeshStandardMaterial({
    color: theme.crystalColor,
    emissive: theme.crystalColor,
    emissiveIntensity: 0.7,
    roughness: 0.22,
    flatShading: true
  });
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10 + 0.2;
    const r = 2.1 + (i % 3) * 0.65;
    addPart(new THREE.ConeGeometry(0.32 + (i % 2) * 0.14, 1.45 + (i % 3) * 0.35, 5), crystalMat, [
      Math.cos(a) * r, -0.8 - (i % 3) * 0.48, Math.sin(a) * r * 0.88
    ], { rotation: [Math.PI + 0.14 * (i % 2 ? 1 : -1), a, 0.18] });
  }

  // Central layered faceted mountain spine rising behind/inside the staircase spiral
  const strata = 8;
  const pal = theme.mountainPalette || [theme.mountain];
  for (let k = 0; k < strata; k++) {
    const t0 = k / strata;
    const rBot = 3.85 - t0 * 2.25;
    const rTop = Math.max(0.95, rBot - 0.36);
    const segH = (totalHeight + 0.6) / strata;
    const yPos = 1.68 + k * segH + segH * 0.5;
    const col = pal[k % pal.length];
    addPart(new THREE.CylinderGeometry(rTop, rBot, segH + 0.32, 7 + (k % 3)), col, [0, yPos, 0], {
      rotation: [0, k * 0.42, 0],
      scale: [1, 1, 0.9]
    });
    if (k < strata - 1) {
      const shelfA = k * 1.15 + 0.4;
      const shelfR = rBot * 0.72;
      addPart(new THREE.CylinderGeometry(rTop * 0.45, rTop * 0.52, 0.26, 7), theme.topEdge, [
        Math.cos(shelfA) * shelfR * 0.35, yPos + segH * 0.38, Math.sin(shelfA) * shelfR * 0.32
      ]);
    }
  }
  addPart(new THREE.ConeGeometry(1.42, 1.9, 7), theme.snowCap || pal[2], [0, 2.2 + totalHeight - 0.25, 0], { rotation: [0, 0.4, 0] });

  // Water / Energy cascades flowing down mountain cliffs & tumbling off base rim
  const waterMat = new THREE.MeshStandardMaterial({
    color: theme.water,
    emissive: theme.waterEmissive,
    emissiveIntensity: 0.68,
    roughness: 0.18,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide
  });
  for (let w = 0; w < 3; w++) {
    const baseY = 2.8 + w * (totalHeight * 0.26);
    const ang = -0.7 + w * 2.15;
    const rad = 3.2 - w * 0.45;
    const fallH = 2.4 + (w === 0 ? 0.8 : 0);
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.48, fallH), waterMat);
    fall.position.set(Math.cos(ang) * rad, baseY, Math.sin(ang) * rad * 0.9);
    fall.lookAt(Math.cos(ang) * (rad + 2), baseY, Math.sin(ang) * (rad + 2) * 0.9);
    group.add(fall);
    waterfalls.push({ mesh: fall, baseY, phase: w * 1.3 });
    if (createGlowSpriteFn) {
      const mist = createGlowSpriteFn(theme.water, 1.1, 0.52);
      mist.position.set(fall.position.x, baseY - fallH * 0.46, fall.position.z);
      group.add(mist);
      mistSprites.push({ sprite: mist, phase: w * 1.1 });
    }
  }
  // Base rim overflow waterfalls into clouds
  [[-3.85, 1.75], [3.65, 1.9]].forEach(([fx, fz], idx) => {
    const rimFall = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 3.1), waterMat);
    rimFall.position.set(fx, -0.05, fz);
    rimFall.lookAt(fx * 1.4, -0.05, fz * 1.4);
    group.add(rimFall);
    waterfalls.push({ mesh: rimFall, baseY: -0.05, phase: 4 + idx });
  });

  // Theme-specific cliff landmarks across all 4 planets
  const treePalette = theme.treeColors || ["#4eb56b"];
  for (let i = 0; i < 14; i++) {
    const tProg = (i % 7) / 7;
    const a = i * 1.48 + 0.5;
    const r = (4.15 - tProg * 2.0) * 0.96;
    const ty = 1.72 + tProg * (totalHeight * 0.82);
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r * 0.9;
    const col = treePalette[i % treePalette.length];
    if (theme.style === "frost" && i % 3 === 0) {
      addPart(new THREE.ConeGeometry(0.24, 1.15, 5), crystalMat, [tx, ty + 0.52, tz], { rotation: [0.15, a, -0.15] });
    } else if (theme.style === "ocean" && i % 3 === 0) {
      addPart(new THREE.DodecahedronGeometry(0.24, 0), col, [tx, ty + 0.18, tz]);
      addPart(new THREE.CylinderGeometry(0.05, 0.08, 0.55, 5), "#a16207", [tx + 0.14, ty + 0.25, tz]);
      addPart(new THREE.ConeGeometry(0.32, 0.24, 6), "#22c55e", [tx + 0.14, ty + 0.56, tz]);
    } else {
      addPart(new THREE.CylinderGeometry(0.05, 0.08, 0.34, 5), "#7c553b", [tx, ty + 0.16, tz]);
      addPart(theme.style === "sakura" && i % 2 === 0 ? new THREE.DodecahedronGeometry(0.3, 0) : new THREE.ConeGeometry(0.3, 0.72, 6), col, [tx, ty + 0.52, tz]);
    }
  }

  if (theme.style === "mech") {
    [[-2.9, 4.4, 1.2], [2.7, 6.8, -1.0], [-1.8, 10.1, -1.4]].forEach(([gx, gy, gz], idx) => {
      const gearGrp = new THREE.Group();
      gearGrp.position.set(gx, gy, gz);
      gearGrp.lookAt(gx * 2, gy, gz * 2);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.75 - idx * 0.1, 0.16, 6, 12), flatMat("#f59e0b", 0.35));
      gearGrp.add(wheel);
      for (let t = 0; t < 8; t++) {
        const ta = (t * Math.PI) / 4;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.2), flatMat("#fbbf24", 0.3));
        tooth.position.set(Math.cos(ta) * (0.85 - idx * 0.1), Math.sin(ta) * (0.85 - idx * 0.1), 0);
        gearGrp.add(tooth);
      }
      group.add(gearGrp);
      spinGears.push({ mesh: gearGrp, speed: idx % 2 ? -0.7 : 0.7 });
    });
  }

  if (theme.style === "frost") {
    auroraHalo = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.11, 8, 36),
      new THREE.MeshBasicMaterial({ color: "#a5b4fc", transparent: true, opacity: 0.42 })
    );
    auroraHalo.rotation.x = Math.PI / 2 - 0.18;
    auroraHalo.position.set(0, totalHeight + 1.2, 0);
    group.add(auroraHalo);
  }

  // Fluffy sunlit clouds floating around bottom & mid levels
  const cloudMat = new THREE.MeshStandardMaterial({ color: theme.cloudColor, roughness: 0.95, transparent: true, opacity: 0.9 });
  [
    [-6.8, 0.2, -2.1, 1.2], [-5.9, -0.1, -1.4, 0.95], [6.6, 0.5, -1.8, 1.15],
    [7.5, 0.1, -0.9, 0.9], [-5.8, 5.2, 2.5, 1.05], [5.8, 7.6, 2.2, 1.0], [0.2, -3.5, 3.2, 1.35]
  ].forEach(([cx, cy, cz, sc], idx) => {
    const cl = new THREE.Group();
    cl.position.set(cx, cy, cz);
    [[0, 0, 0, 1.0], [0.85, -0.1, 0.2, 0.75], [-0.8, -0.12, -0.15, 0.72]].forEach(([px, py, pz, r]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r * 0.75 * sc, 9, 7), cloudMat);
      puff.scale.set(1.25, 0.68, 0.95);
      puff.position.set(px * sc, py * sc, pz * sc);
      cl.add(puff);
    });
    group.add(cl);
    clouds.push({ mesh: cl, baseX: cx, phase: idx * 0.9 });
  });

  return { group, animatedRefs: { spinGears, waterfalls, mistSprites, auroraHalo, clouds } };
}

export function buildStaircaseSpan(pA, pB, theme) {
  if (theme?.style === "sakura") {
    return buildSakuraStaircaseSpan(pA, pB);
  }
  const g = new THREE.Group();
  const stepMat = flatMat(theme?.stairColor || "#ebe2cc", 0.82);
  const postMat = flatMat("#8c6244", 0.88);
  const lanternMat = new THREE.MeshStandardMaterial({
    color: theme?.lanternColor || "#fde047",
    emissive: theme?.lanternColor || "#fde047",
    emissiveIntensity: 1.05,
    roughness: 0.2
  });

  const endRadius = pB.isSummit ? 0.95 : pB.radius;
  const endAngle = pB.isSummit ? pA.angle + 0.55 : pB.angle;
  const steps = 8;
  for (let i = 1; i <= steps; i++) {
    const k = i / (steps + 1);
    const r = pA.radius + (endRadius - pA.radius) * k;
    const ang = pA.angle + (endAngle - pA.angle) * k;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * (r * 0.9);
    const y = pA.y + (pB.y - pA.y) * k;

    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.58), stepMat);
    tread.position.set(x, y - 0.04, z);
    tread.rotation.y = -ang + Math.PI / 2;
    tread.castShadow = true;
    tread.receiveShadow = true;
    g.add(tread);

    if (i === 2 || i === 6) {
      const outX = x + Math.cos(ang) * 0.24;
      const outZ = z + Math.sin(ang) * 0.22;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.36, 5), postMat);
      post.position.set(outX, y + 0.16, outZ);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), lanternMat);
      bulb.position.set(outX, y + 0.38, outZ);
      g.add(post, bulb);
    }
  }
  return g;
}

export function buildSummitShrine(theme) {
  if (theme?.style === "sakura") {
    return buildSakuraSummitShrine();
  }
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: "#fbbf24", emissive: "#d97706", emissiveIntensity: 0.45, metalness: 0.55, roughness: 0.28 });
  const gemMat = new THREE.MeshStandardMaterial({ color: theme?.crystalColor || "#38bdf8", emissive: theme?.crystalColor || "#38bdf8", emissiveIntensity: 1.15, roughness: 0.15 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.2, 8), goldMat);
  base.position.y = 0.22;
  g.add(base);
  [[-0.62, -0.42], [0.62, -0.42], [-0.62, 0.42], [0.62, 0.42]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.85, 6), goldMat);
    col.position.set(px, 0.7, pz);
    g.add(col);
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), gemMat);
  gem.position.y = 1.05;
  gem.userData.floatingGem = true;
  g.add(gem);
  return g;
}
