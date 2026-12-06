/* Reusable 3D seasonal themes, Home plaza builder, and sky-floor platform props for island-scene-3d.js. */
import * as THREE from "three";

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
    sky: "#1b2e4c", hemiSky: "#d7e8ff", hemiGround: "#3b565c", sunColor: "#ffe1c4", sunIntensity: 2.9,
    rimColor: "#8ec5ff", grass: "#6da972", topEdge: "#92c882", mountain: "#69857d", snowCap: "#f2f6ee",
    treeColors: ["#f29ec0", "#61a874", "#ffbed6", "#4f9768", "#f4a8c5", "#6db57d"],
    water: "#33d6e8", waterEmissive: "#0ea5c6", particleColor: "#ffb8d9", particleSpeedY: -0.55,
    cloudColor: "#eef2ff", sailA: "#f7dfb6", sailB: "#d6ebd9", sailC: "#f6c9a8"
  },
  {
    sky: "#163554", hemiSky: "#e6f5ff", hemiGround: "#365c52", sunColor: "#fff0bf", sunIntensity: 3.3,
    rimColor: "#6fe0ff", grass: "#59a363", topEdge: "#7ec474", mountain: "#5a8274", snowCap: "#eaf4e8",
    treeColors: ["#3c915d", "#51aa6e", "#2f7f50", "#62b978", "#449c64", "#54ae72"],
    water: "#29dfed", waterEmissive: "#0fb7d4", particleColor: "#ffe680", particleSpeedY: 0.22,
    cloudColor: "#f5f8ff", sailA: "#f7e5b4", sailB: "#ccebdc", sailC: "#f6d28e"
  },
  {
    sky: "#251e37", hemiSky: "#ffd9b5", hemiGround: "#4b384c", sunColor: "#ffbe78", sunIntensity: 3.1,
    rimColor: "#a28cff", grass: "#b58d4a", topEdge: "#d2ab5c", mountain: "#7d6864", snowCap: "#f3e3cf",
    treeColors: ["#df6738", "#ebb044", "#c9483b", "#e68536", "#d95738", "#f0ba4d"],
    water: "#31c9db", waterEmissive: "#0d91a8", particleColor: "#ff9e4a", particleSpeedY: -0.68,
    cloudColor: "#f7e4d4", sailA: "#f7d49c", sailB: "#e6c5a8", sailC: "#f0a969"
  },
  {
    sky: "#13233b", hemiSky: "#cde4ff", hemiGround: "#2e466b", sunColor: "#e2f0ff", sunIntensity: 2.75,
    rimColor: "#7dd3fc", grass: "#d6e9f8", topEdge: "#eef7ff", mountain: "#5b7391", snowCap: "#ffffff",
    treeColors: ["#e6f4ff", "#8eb7d9", "#ffffff", "#7ba6cc", "#dbeeff", "#9bc4e2"],
    water: "#38e8ff", waterEmissive: "#14b8d4", particleColor: "#e8f6ff", particleSpeedY: -0.82,
    cloudColor: "#e5effc", sailA: "#d9ecff", sailB: "#c8e0f5", sailC: "#b4d5f2"
  }
];

function flatMat(color, roughness = 0.88) {
  return new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
}

export function buildHomePlazaGroup({
  level, style, furniture, gardenTrees, islandIntegrity, matureTrees, yardDecors, yardPlacements, drawFittedText, t
}) {
  const homeGroup = new THREE.Group();
  homeGroup.position.set(0.05, 2.66, 0.15);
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
