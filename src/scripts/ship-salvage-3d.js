/**
 * 2.5D Aerospace Cutaway Alien Ship Disassembly Puzzle (cg-v47).
 * Authentic mechanical engineering assemblies overlaid onto the symmetrical 3:4 spacecraft cutaway:
 * - Ordered High-Voltage Busbars (高压汇流排)
 * - Hydraulic Actuator Struts with Pressure Relief Valves (液压连杆泄压阀)
 * - Meshing Spur Gear Trains with Locking Pawls (传动齿轮棘爪解耦)
 * - Curved Metallic Hull Fairings (弧面蒙皮) + Circular Sealing Flanges with Diagonal Unbolt Rule (密封法兰盘对角松卸)
 * Overload timer or stability exhaustion detonates the core, destroying the salvaged wreck!
 */

const t = (...args) => (window.t ? window.t(...args) : args[0]);
const sfx = (name) => window.AUDIO_MANAGER?.play?.(name);

const CORE_META = {
  plasmaCore: { id: "plasmaCore", name: "离子炮芯", emoji: "🔫", x: 50, y: 32.5, color: "#fb7185" },
  titaniumPlate: { id: "titaniumPlate", name: "钛合金板", emoji: "🛡️", x: 28, y: 52, color: "#38bdf8" },
  warpCoil: { id: "warpCoil", name: "曲速能量环", emoji: "⚡", x: 72, y: 52, color: "#facc15" },
  alloyBeam: { id: "alloyBeam", name: "星际合金梁", emoji: "🪵", x: 50, y: 70.5, color: "#4ade80" }
};

const TIER_SPECS = [
  {
    tier: 1,
    name: "星际侦察艇",
    badge: "难度 I",
    hullColor: "#38bdf8",
    maxErrors: 3,
    timeLimit: 75,
    secretStars: 0,
    conduits: [
      { id: 1, label: "① 脊甲汇流排", sx: 18, sy: 22, ex: 38, ey: 44 }
    ],
    plates: [
      {
        id: "plateNose", name: "前舷鼻锥蒙皮", shape: "nose", z: 36, x: 33, y: 17, w: 34, h: 25,
        blockedBy: [], conduit: null, coversCores: ["plasmaCore"],
        bolts: [{ id: "b1N1", x: 22, y: 66, hp: 1 }, { id: "b1N2", x: 78, y: 66, hp: 1 }]
      },
      {
        id: "plateSpine", name: "翼桥弧面护甲", shape: "spineWide", z: 26, x: 20, y: 39, w: 60, h: 24,
        blockedBy: ["plateNose"], conduit: 1, coversCores: ["titaniumPlate", "warpCoil"],
        gearLock: { id: "g1S", label: "主轴齿轮锁", x: 50, y: 40 },
        bolts: [{ id: "b1S1", x: 14, y: 68, hp: 1 }, { id: "b1S2", x: 86, y: 68, hp: 1 }]
      },
      {
        id: "plateAft", name: "尾核密封法兰盘", shape: "flange", isFlange: true, z: 18, x: 34, y: 58, w: 32, h: 24,
        blockedBy: ["plateSpine"], conduit: null, coversCores: ["alloyBeam"],
        hydraulic: { id: "h1A", label: "尾法兰液压", x: 84, y: 71 },
        bolts: [
          { id: "b1F0", idx: 0, x: 22, y: 22, hp: 1 },
          { id: "b1F1", idx: 1, x: 78, y: 22, hp: 1 },
          { id: "b1F2", idx: 2, x: 78, y: 78, hp: 1 },
          { id: "b1F3", idx: 3, x: 22, y: 78, hp: 1 }
        ]
      }
    ]
  },
  {
    tier: 2,
    name: "磁暴突击舰",
    badge: "难度 II",
    hullColor: "#a855f7",
    maxErrors: 3,
    timeLimit: 65,
    secretStars: 2,
    conduits: [
      { id: 1, label: "① 左翼汇流排", sx: 18, sy: 22, ex: 26, ey: 46 },
      { id: 2, label: "② 尾法兰总线", sx: 82, sy: 80, ex: 58, ey: 72 }
    ],
    plates: [
      {
        id: "plateTop", name: "前舷流线整流罩", shape: "nose", z: 38, x: 33, y: 17, w: 34, h: 25,
        blockedBy: [], conduit: null, coversCores: ["plasmaCore"],
        bolts: [{ id: "b2T1", x: 22, y: 66, hp: 1 }, { id: "b2T2", x: 78, y: 66, hp: 1 }]
      },
      {
        id: "plateL", name: "左翼弧面蒙皮", shape: "wingL", z: 28, x: 13, y: 37, w: 33, h: 29,
        blockedBy: ["plateTop"], conduit: 1, coversCores: ["titaniumPlate", "secret"],
        hydraulic: { id: "h2L", label: "左翼液压缸", x: 14, y: 69 },
        bolts: [{ id: "b2L1", x: 32, y: 28, hp: 1 }, { id: "b2L2", x: 64, y: 76, hp: 1 }]
      },
      {
        id: "plateR", name: "右翼涡流蒙皮", shape: "wingR", z: 26, x: 54, y: 37, w: 33, h: 29,
        blockedBy: ["plateTop"], conduit: null, coversCores: ["warpCoil", "secret"],
        gearLock: { id: "g2R", label: "右翼传动齿轮", x: 86, y: 69 },
        bolts: [{ id: "b2R1", x: 68, y: 28, hp: 1 }, { id: "b2R2", x: 36, y: 76, hp: 1 }]
      },
      {
        id: "plateAft", name: "聚变密封法兰盘", shape: "flange", isFlange: true, z: 18, x: 34, y: 58, w: 32, h: 24,
        blockedBy: ["plateL", "plateR"], conduit: 2, coversCores: ["alloyBeam"],
        bolts: [
          { id: "b2F0", idx: 0, x: 22, y: 22, hp: 1 },
          { id: "b2F1", idx: 1, x: 78, y: 22, hp: 1 },
          { id: "b2F2", idx: 2, x: 78, y: 78, hp: 1 },
          { id: "b2F3", idx: 3, x: 22, y: 78, hp: 1 }
        ]
      }
    ]
  },
  {
    tier: 3,
    name: "烈焰重装母舰",
    badge: "难度 III",
    hullColor: "#f97316",
    maxErrors: 3,
    timeLimit: 58,
    secretStars: 2,
    conduits: [
      { id: 1, label: "① 左翼主闸", sx: 18, sy: 21, ex: 24, ey: 45 },
      { id: 2, label: "② 右翼副闸", sx: 82, sy: 21, ex: 76, ey: 45 },
      { id: 3, label: "③ 尾法兰保险", sx: 82, sy: 81, ex: 58, ey: 72 }
    ],
    plates: [
      {
        id: "plateNose", name: "重装鼻锥整流罩", shape: "nose", z: 44, x: 33, y: 17, w: 34, h: 25,
        blockedBy: [], conduit: null, coversCores: ["plasmaCore"],
        bolts: [{ id: "b3N1", x: 22, y: 66, hp: 2 }, { id: "b3N2", x: 78, y: 66, hp: 1 }]
      },
      {
        id: "plateMid", name: "中央互锁龙骨甲", shape: "spine", z: 36, x: 36, y: 39, w: 28, h: 25,
        blockedBy: ["plateNose"], conduit: null, coversCores: ["secret"],
        gearLock: { id: "g3M", label: "龙骨齿轮棘爪", x: 50, y: 38 },
        bolts: [{ id: "b3M1", x: 24, y: 24, hp: 2 }, { id: "b3M2", x: 76, y: 76, hp: 1 }]
      },
      {
        id: "plateL", name: "左舷热能翼板", shape: "wingL", z: 26, x: 13, y: 37, w: 32, h: 29,
        blockedBy: ["plateMid"], conduit: 1, coversCores: ["titaniumPlate"],
        hydraulic: { id: "h3L", label: "左舷液压缸", x: 14, y: 69 },
        bolts: [{ id: "b3L1", x: 30, y: 28, hp: 1 }, { id: "b3L2", x: 64, y: 76, hp: 2 }]
      },
      {
        id: "plateR", name: "右舷稳压翼板", shape: "wingR", z: 26, x: 55, y: 37, w: 32, h: 29,
        blockedBy: ["plateMid"], conduit: 2, coversCores: ["warpCoil"],
        hydraulic: { id: "h3R", label: "右舷液压缸", x: 86, y: 69 },
        bolts: [{ id: "b3R1", x: 70, y: 28, hp: 2 }, { id: "b3R2", x: 36, y: 76, hp: 1 }]
      },
      {
        id: "plateAft", name: "反应堆高压法兰", shape: "flange", isFlange: true, z: 18, x: 34, y: 58, w: 32, h: 24,
        blockedBy: ["plateL", "plateR"], conduit: 3, coversCores: ["alloyBeam"],
        bolts: [
          { id: "b3F0", idx: 0, x: 22, y: 22, hp: 2 },
          { id: "b3F1", idx: 1, x: 78, y: 22, hp: 1 },
          { id: "b3F2", idx: 2, x: 78, y: 78, hp: 2 },
          { id: "b3F3", idx: 3, x: 22, y: 78, hp: 1 }
        ]
      }
    ]
  },
  {
    tier: 4,
    name: "极地霜核旗舰",
    badge: "难度 IV",
    hullColor: "#67e8f9",
    maxErrors: 2,
    timeLimit: 50,
    secretStars: 3,
    conduits: [
      { id: 1, label: "① 极寒主线", sx: 18, sy: 21, ex: 24, ey: 45 },
      { id: 2, label: "② 霜盾副线", sx: 82, sy: 21, ex: 76, ey: 45 },
      { id: 3, label: "③ 核芯总闸", sx: 82, sy: 81, ex: 58, ey: 72 }
    ],
    plates: [
      {
        id: "plateNose", name: "破冰鼻锥整流罩", shape: "nose", z: 44, x: 33, y: 17, w: 34, h: 25,
        blockedBy: [], conduit: null, coversCores: ["plasmaCore"],
        gearLock: { id: "g4N", label: "鼻锥齿轮锁", x: 50, y: 17 },
        bolts: [{ id: "b4N1", x: 22, y: 66, hp: 2 }, { id: "b4N2", x: 78, y: 66, hp: 2 }]
      },
      {
        id: "plateMid", name: "星环中央连杆甲", shape: "spine", z: 36, x: 36, y: 39, w: 28, h: 25,
        blockedBy: ["plateNose"], conduit: null, coversCores: ["secret"],
        hydraulic: { id: "h4M", label: "中舱液压连杆", x: 50, y: 40 },
        bolts: [{ id: "b4M1", x: 24, y: 24, hp: 2 }, { id: "b4M2", x: 76, y: 76, hp: 2 }]
      },
      {
        id: "plateL", name: "左舷超导翼甲", shape: "wingL", z: 26, x: 13, y: 37, w: 32, h: 29,
        blockedBy: ["plateMid"], conduit: 1, coversCores: ["titaniumPlate"],
        gearLock: { id: "g4L", label: "左翼传动齿轮", x: 14, y: 69 },
        bolts: [{ id: "b4L1", x: 30, y: 28, hp: 2 }, { id: "b4L2", x: 64, y: 76, hp: 1 }]
      },
      {
        id: "plateR", name: "右舷冻能翼甲", shape: "wingR", z: 26, x: 55, y: 37, w: 32, h: 29,
        blockedBy: ["plateMid"], conduit: 2, coversCores: ["warpCoil"],
        hydraulic: { id: "h4R", label: "右翼液压缸", x: 86, y: 69 },
        bolts: [{ id: "b4R1", x: 70, y: 28, hp: 1 }, { id: "b4R2", x: 36, y: 76, hp: 2 }]
      },
      {
        id: "plateAft", name: "推进舱密封法兰", shape: "flange", isFlange: true, z: 18, x: 34, y: 58, w: 32, h: 24,
        blockedBy: ["plateL", "plateR"], conduit: 3, coversCores: ["alloyBeam"],
        hydraulic: { id: "h4A", label: "尾法兰顶升缸", x: 16, y: 81 },
        bolts: [
          { id: "b4F0", idx: 0, x: 22, y: 22, hp: 2 },
          { id: "b4F1", idx: 1, x: 78, y: 22, hp: 2 },
          { id: "b4F2", idx: 2, x: 78, y: 78, hp: 2 },
          { id: "b4F3", idx: 3, x: 22, y: 78, hp: 2 }
        ]
      }
    ]
  }
];

function buildFairingSvg(plate, accentColor, uid) {
  const gId = `fg-${uid}-${plate.id}`;
  const grad =
    `<defs><linearGradient id="${gId}" x1="15%" y1="0%" x2="85%" y2="100%">` +
      `<stop offset="0%" stop-color="#4e6480"/>` +
      `<stop offset="48%" stop-color="#2c3e58"/>` +
      `<stop offset="100%" stop-color="#142033"/>` +
    `</linearGradient></defs>`;

  if (plate.shape === "flange") {
    return (
      `<svg class="sal25d-fairing-svg" viewBox="0 0 120 120" preserveAspectRatio="none" aria-hidden="true">` +
        grad +
        `<circle cx="60" cy="60" r="54" fill="url(#${gId})" stroke="${accentColor}" stroke-width="2.6" stroke-opacity="0.88"/>` +
        `<circle cx="60" cy="60" r="44" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="6 4" stroke-opacity="0.72"/>` +
        `<circle cx="60" cy="60" r="32" fill="#18263c" stroke="#94a3b8" stroke-width="2" stroke-opacity="0.68"/>` +
        `<circle cx="60" cy="60" r="14" fill="none" stroke="${accentColor}" stroke-width="1.6" stroke-opacity="0.65"/>` +
        `<path d="M60 12 V28 M60 92 V108 M12 60 H28 M92 60 H108" stroke="rgba(226,232,240,0.4)" stroke-width="2" stroke-linecap="round"/>` +
      `</svg>`
    );
  }
  if (plate.shape === "nose") {
    return (
      `<svg class="sal25d-fairing-svg" viewBox="0 0 140 130" preserveAspectRatio="none" aria-hidden="true">` +
        grad +
        `<path d="M70 4 C96 22 122 68 132 108 L104 124 L36 124 L8 108 C18 68 44 22 70 4 Z" fill="url(#${gId})" stroke="${accentColor}" stroke-width="2.5" stroke-opacity="0.88"/>` +
        `<path d="M70 8 V120 M34 86 Q70 72 106 86" fill="none" stroke="rgba(203,213,225,0.42)" stroke-width="1.8"/>` +
        `<path d="M52 38 L70 26 L88 38" fill="none" stroke="#facc15" stroke-width="2" stroke-opacity="0.7"/>` +
      `</svg>`
    );
  }
  if (plate.shape === "wingL") {
    return (
      `<svg class="sal25d-fairing-svg" viewBox="0 0 140 140" preserveAspectRatio="none" aria-hidden="true">` +
        grad +
        `<path d="M98 10 L132 24 L132 114 L92 132 L14 96 L8 62 Z" fill="url(#${gId})" stroke="${accentColor}" stroke-width="2.4" stroke-opacity="0.86"/>` +
        `<path d="M36 66 L112 42 M44 82 L114 60 M54 96 L114 78" stroke="rgba(148,163,184,0.48)" stroke-width="2.2" stroke-linecap="round"/>` +
        `<path d="M98 16 L124 27" stroke="#f59e0b" stroke-width="2.5" stroke-opacity="0.85"/>` +
      `</svg>`
    );
  }
  if (plate.shape === "wingR") {
    return (
      `<svg class="sal25d-fairing-svg" viewBox="0 0 140 140" preserveAspectRatio="none" aria-hidden="true">` +
        grad +
        `<path d="M42 10 L8 24 L8 114 L48 132 L126 96 L132 62 Z" fill="url(#${gId})" stroke="${accentColor}" stroke-width="2.4" stroke-opacity="0.86"/>` +
        `<path d="M104 66 L28 42 M96 82 L26 60 M86 96 L26 78" stroke="rgba(148,163,184,0.48)" stroke-width="2.2" stroke-linecap="round"/>` +
        `<path d="M42 16 L16 27" stroke="#f59e0b" stroke-width="2.5" stroke-opacity="0.85"/>` +
      `</svg>`
    );
  }
  if (plate.shape === "spineWide") {
    return (
      `<svg class="sal25d-fairing-svg" viewBox="0 0 220 110" preserveAspectRatio="none" aria-hidden="true">` +
        grad +
        `<path d="M34 8 L186 8 L214 54 L196 102 L24 102 L6 54 Z" fill="url(#${gId})" stroke="${accentColor}" stroke-width="2.5" stroke-opacity="0.88"/>` +
        `<path d="M52 24 H168 M42 86 H178 M110 10 V100" stroke="rgba(203,213,225,0.36)" stroke-width="1.8"/>` +
      `</svg>`
    );
  }
  return (
    `<svg class="sal25d-fairing-svg" viewBox="0 0 130 130" preserveAspectRatio="none" aria-hidden="true">` +
      grad +
      `<path d="M34 6 L96 6 L122 34 L122 96 L96 124 L34 124 L8 96 L8 34 Z" fill="url(#${gId})" stroke="${accentColor}" stroke-width="2.5" stroke-opacity="0.88"/>` +
      `<path d="M36 44 H94 M36 65 H94 M36 86 H94" stroke="rgba(148,163,184,0.52)" stroke-width="2.6" stroke-linecap="round"/>` +
    `</svg>`
  );
}

function gearControlHtml(gear, unlocked) {
  return (
    `<button type="button" class="sal25d-mech-btn sal25d-gear-btn ${unlocked ? "is-released" : "is-locked"}" ` +
      `data-sal-gear="${gear.id}" style="left:${gear.x}%;top:${gear.y}%">` +
      `<svg class="sal25d-mech-svg" viewBox="0 0 56 32" aria-hidden="true">` +
        `<g class="sal25d-gear-wheel" transform="translate(18,16)">` +
          `<circle r="10" fill="#475569" stroke="#f59e0b" stroke-width="2.4" stroke-dasharray="3.2 2.1"/>` +
          `<circle r="4" fill="#0f172a"/>` +
        `</g>` +
        `<g class="sal25d-gear-wheel is-rev" transform="translate(38,16)">` +
          `<circle r="9" fill="#334155" stroke="#cbd5e1" stroke-width="2.2" stroke-dasharray="2.8 2.0"/>` +
          `<circle r="3.5" fill="#0f172a"/>` +
        `</g>` +
        `<path class="sal25d-pawl" d="M27 3 L32 12" stroke="${unlocked ? "#4ade80" : "#fb7185"}" stroke-width="3" stroke-linecap="round"/>` +
      `</svg>` +
      `<span>${unlocked ? "⚙️ ✓" : "🔒 " + t("齿轮锁")}</span>` +
    `</button>`
  );
}

function hydraulicControlHtml(hyd, vented) {
  return (
    `<button type="button" class="sal25d-mech-btn sal25d-hyd-btn ${vented ? "is-vented" : "is-pressurized"}" ` +
      `data-sal-hyd="${hyd.id}" style="left:${hyd.x}%;top:${hyd.y}%">` +
      `<svg class="sal25d-mech-svg" viewBox="0 0 58 28" aria-hidden="true">` +
        `<rect x="4" y="8" width="24" height="12" rx="3" fill="#334155" stroke="#94a3b8" stroke-width="1.8"/>` +
        `<rect class="sal25d-piston" x="28" y="11" width="${vented ? 8 : 22}" height="6" rx="2" fill="#e2e8f0"/>` +
        `<circle cx="16" cy="14" r="4.2" fill="${vented ? "#22c55e" : "#ef4444"}" stroke="#fde047" stroke-width="1.4"/>` +
      `</svg>` +
      `<span>${vented ? "💨 ✓" : "🔴 " + t("泄压阀")}</span>` +
    `</button>`
  );
}

function mount({ container, shipIndex = 0, planetId = null, onResult }) {
  window.ISLAND_MAP?.setPaused?.(true);

  const tierIdx = planetId
    ? Math.max(0, Math.min(TIER_SPECS.length - 1, Number(planetId) - 1))
    : Math.abs(Math.floor(Number(shipIndex) || 0)) % TIER_SPECS.length;
  const spec = TIER_SPECS[tierIdx];
  const uid = Date.now().toString(36);

  container.innerHTML =
    '<div class="sal25d-shell">' +
      '<div class="sal25d-top">' +
        '<div class="sal25d-title-pill">' +
          '<b id="sal-ship-name">🛸 ' + t(spec.name) + '</b>' +
          '<span class="sal25d-tier-tag">' + t(spec.badge) + '</span>' +
          '<em id="sal-progress">0/4</em>' +
        '</div>' +
        '<div class="sal25d-meters">' +
          '<span class="sal25d-stat is-stab" id="sal-stability"></span>' +
          '<span class="sal25d-stat is-time" id="sal-timer"></span>' +
        '</div>' +
      '</div>' +
      '<div class="sal25d-board" id="sal-board">' +
        '<div class="sal25d-ship" id="sal-ship">' +
          '<img class="sal25d-chassis-img" src="assets/salvage/alien_ship_cutaway.jpg?v=cg-v47" draggable="false" alt="">' +
          '<div class="sal25d-tier-tint" style="--hull-col:' + spec.hullColor + '"></div>' +
          '<svg class="sal25d-cables" id="sal-cables" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>' +
          '<div class="sal25d-cores" id="sal-cores"></div>' +
          '<div class="sal25d-plates" id="sal-plates"></div>' +
          '<div class="sal25d-switches" id="sal-switches"></div>' +
        '</div>' +
        '<canvas class="sal25d-fx scene3d-canvas" id="sal-fx"></canvas>' +
        '<div class="sal25d-boom-banner" id="sal-boom" hidden></div>' +
      '</div>' +
      '<div class="sal25d-bottom">' +
        '<div class="sal25d-eng-tip" id="sal-eng-tip"></div>' +
        '<div class="sal25d-hint" id="sal-hint"></div>' +
        '<div class="sal25d-actions">' +
          '<button type="button" id="sal-finish" class="primary-button"></button>' +
        '</div>' +
      '</div>' +
    '</div>';

  const boardEl = container.querySelector("#sal-board");
  const shipEl = container.querySelector("#sal-ship");
  const cablesEl = container.querySelector("#sal-cables");
  const coresEl = container.querySelector("#sal-cores");
  const platesEl = container.querySelector("#sal-plates");
  const switchesEl = container.querySelector("#sal-switches");
  const fxCanvas = container.querySelector("#sal-fx");
  const fCtx = fxCanvas.getContext("2d");
  const boomEl = container.querySelector("#sal-boom");
  const progressEl = container.querySelector("#sal-progress");
  const stabEl = container.querySelector("#sal-stability");
  const timerEl = container.querySelector("#sal-timer");
  const engTipEl = container.querySelector("#sal-eng-tip");
  const hintEl = container.querySelector("#sal-hint");
  const finishBtn = container.querySelector("#sal-finish");
  const nameEl = container.querySelector("#sal-ship-name");

  const cutConduits = new Set();
  const unlockedGears = new Set();
  const ventedHydraulics = new Set();
  const removedPlates = new Set();
  const collectedCores = new Set();
  const boltState = new Map();
  const flangeLastIdx = new Map();
  spec.plates.forEach((p) => {
    p.bolts.forEach((b) => boltState.set(b.id, { hp: b.hp, max: b.hp, idx: b.idx ?? null, plateId: p.id }));
  });

  let errorsLeft = spec.maxErrors;
  let timeLeft = spec.timeLimit;
  let timerStarted = false;
  let actionsTaken = 0;
  let secretCollected = false;
  let closed = false;
  let exploded = false;
  let finished = false;
  let engTipKey = "🔧 工程规范：先断高压汇流排 → 液压泄压/齿轮解耦 → 法兰对角拧螺栓 → 掀开弧面蒙皮";
  let hintState = { key: "对照航天工程结构依次解耦外层机关与弧面蒙皮，注意法兰对角松卸有时间奖励！", params: null };
  let lastTickMs = performance.now();
  let shakeUntil = 0;
  let flashAlpha = 0;
  let rafId = 0;

  const particles = [];
  const shockwaves = [];
  const popups = [];

  function shipPtToBoardPx(px, py) {
    const sx = shipEl?.offsetLeft || 0;
    const sy = shipEl?.offsetTop || 0;
    const sw = Math.max(1, shipEl?.clientWidth || boardEl.clientWidth);
    const sh = Math.max(1, shipEl?.clientHeight || boardEl.clientHeight);
    return { x: sx + (px / 100) * sw, y: sy + (py / 100) * sh };
  }

  function spawnSparks(px, py, color, count = 14, speed = 2.8) {
    const { x, y } = shipPtToBoardPx(px, py);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.9) * speed;
      particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.6, r: 2 + Math.random() * 3, color, life: 1.0 });
    }
  }

  function addPopup(px, py, text, color = "#fde047") {
    const { x, y } = shipPtToBoardPx(px, py);
    popups.push({ x, y: y - 10, text, color, life: 1.15 });
  }

  function addShockwave(px, py, color, maxR = 120) {
    const { x, y } = shipPtToBoardPx(px, py);
    shockwaves.push({ x, y, r: 8, maxR, color, life: 1.0 });
  }

  const isPlateBlocked = (plate) => plate.blockedBy.some((upId) => !removedPlates.has(upId));
  const isPlatePowered = (plate) => plate.conduit != null && !cutConduits.has(plate.conduit);
  const isGearLocked = (plate) => !!plate.gearLock && !unlockedGears.has(plate.gearLock.id);
  const isHydLocked = (plate) => !!plate.hydraulic && !ventedHydraulics.has(plate.hydraulic.id);
  const getRemainingBolts = (plate) => plate.bolts.filter((b) => (boltState.get(b.id)?.hp || 0) > 0);
  const isCoreCovered = (coreId) => spec.plates.some((p) => !removedPlates.has(p.id) && p.coversCores.includes(coreId));

  function checkPlateLock(plate, px, py) {
    const blockerId = plate.blockedBy.find((id) => !removedPlates.has(id));
    if (blockerId) {
      const bName = spec.plates.find((x) => x.id === blockerId)?.name || "";
      recordMistake(px, py, "⚠️ 蒙皮互锁！必须先卸除压在上层的「{upper}」。", { upper: t(bName) });
      return true;
    }
    if (isPlatePowered(plate)) {
      recordMistake(px, py, "⚡ 「{plate}」带高压电！先切断 #{n} 汇流排再操作！", { plate: t(plate.name), n: plate.conduit });
      return true;
    }
    if (isHydLocked(plate)) {
      recordMistake(px, py, "🦾 液压连杆高压顶紧！先点红阀液压泄压收缩，切勿硬拆！");
      return true;
    }
    if (isGearLocked(plate)) {
      recordMistake(px, py, "⚙️ 传动齿轮啮合自锁！先拨开「{gear}」棘爪解耦再拧紧固件！", { gear: t(plate.gearLock.label) });
      return true;
    }
    return false;
  }

  function triggerExplode(reasonKey) {
    if (exploded || finished) return;
    exploded = true;
    finished = true;
    sfx("error");
    shakeUntil = performance.now() + 950;
    flashAlpha = 0.9;
    addShockwave(50, 50, "#ff5c38", 210);
    addShockwave(50, 50, "#fde047", 155);
    spawnSparks(50, 50, "#ff5c38", 42, 5.2);
    spawnSparks(50, 50, "#fbbf24", 28, 4.0);
    hintState = { key: reasonKey, params: null };
    boomEl.hidden = false;
    boomEl.innerHTML = '<span>💥</span><b>' + t("核心过载引爆！残骸彻底报废！") + '</b>';
    refreshHeader();
    setTimeout(() => {
      if (closed) return;
      closed = true;
      onResult?.({ parts: [], exploded: true, bonusStars: 0, secretBonus: false });
    }, 1100);
  }

  function recordMistake(px, py, reasonKey, reasonParams = null) {
    if (exploded || finished) return;
    timerStarted = true;
    actionsTaken++;
    errorsLeft = Math.max(0, errorsLeft - 1);
    sfx("error");
    shakeUntil = performance.now() + 340;
    spawnSparks(px, py, "#fb7185", 16, 3.2);
    addPopup(px, py, "⚠️ " + t("稳态 -1"), "#fda4af");
    hintState = { key: reasonKey, params: reasonParams };
    if (errorsLeft <= 0) {
      triggerExplode("连续误操作触发链式短路，外星战舰残骸已炸毁报废！");
      return;
    }
    renderBoard();
    refreshHeader();
  }

  function handleSuccessDone() {
    if (finished || exploded) return;
    finished = true;
    sfx("victory");
    addShockwave(50, 50, "#4ade80", 170);
    spawnSparks(50, 50, "#fde047", 28, 3.8);
    setTimeout(() => {
      if (closed) return;
      closed = true;
      onResult?.({
        parts: [...collectedCores],
        exploded: false,
        bonusStars: secretCollected ? spec.secretStars : 0,
        secretBonus: secretCollected
      });
    }, 520);
  }

  function refreshHeader() {
    nameEl.textContent = "🛸 " + t(spec.name);
    progressEl.textContent = `${collectedCores.size}/4`;
    const hearts = "🛡️".repeat(errorsLeft) + "💔".repeat(Math.max(0, spec.maxErrors - errorsLeft));
    stabEl.textContent = t("稳态 {n}/{max}", { n: errorsLeft, max: spec.maxErrors }) + " " + hearts;
    stabEl.classList.toggle("is-low", errorsLeft <= 1);
    const secStr = Math.max(0, timeLeft).toFixed(1) + "s";
    timerEl.textContent = "⏱️ " + secStr;
    timerEl.classList.toggle("is-low", timeLeft <= 12);
    engTipEl.textContent = t(engTipKey);
    hintEl.textContent = t(hintState.key, hintState.params || {});

    if (exploded) {
      finishBtn.disabled = true;
      finishBtn.textContent = "💥 " + t("残骸已损毁");
    } else if (collectedCores.size >= 4) {
      finishBtn.disabled = false;
      finishBtn.textContent = "✨ " + t("全部拆解完成 · 收取配件 (4/4)");
    } else if (actionsTaken === 0) {
      finishBtn.disabled = false;
      finishBtn.textContent = t("撤离船坞（不消耗残骸）");
    } else {
      finishBtn.disabled = false;
      finishBtn.textContent = t("见好就收 · 带走已拆配件 ({n}/4)", { n: collectedCores.size });
    }
  }

  function renderBoard() {
    if (closed) return;

    cablesEl.innerHTML = spec.conduits.map((c) => {
      const isCut = cutConduits.has(c.id);
      const midX = (c.sx + c.ex) * 0.5;
      const d = `M ${c.sx} ${c.sy} Q ${midX} ${Math.min(c.sy, c.ey) - 6} ${c.ex} ${c.ey}`;
      return `<path class="sal25d-cable ${isCut ? "is-cut" : "is-live"}" d="${d}" />`;
    }).join("");

    const mechBtns = [];
    spec.plates.forEach((p) => {
      if (removedPlates.has(p.id)) return;
      if (p.gearLock && !unlockedGears.has(p.gearLock.id)) mechBtns.push(gearControlHtml(p.gearLock, false));
      if (p.hydraulic && !ventedHydraulics.has(p.hydraulic.id)) mechBtns.push(hydraulicControlHtml(p.hydraulic, false));
    });

    const switchBtns = spec.conduits.map((c) => {
      const isCut = cutConduits.has(c.id);
      const prevUncut = spec.conduits.some((o) => o.id < c.id && !cutConduits.has(o.id));
      const cls = isCut ? "is-cut" : prevUncut ? "is-locked" : "is-ready";
      return (
        `<button type="button" class="sal25d-switch ${cls}" data-sal-conduit="${c.id}" ` +
          `style="left:${c.sx}%;top:${c.sy}%" ${isCut || exploded ? "disabled" : ""}>` +
          `${isCut ? "✓" : "✂️"} ${t(c.label)}` +
        `</button>`
      );
    });
    switchesEl.innerHTML = switchBtns.join("") + mechBtns.join("");

    const coreNodes = Object.values(CORE_META).map((cm) => {
      const got = collectedCores.has(cm.id);
      const covered = isCoreCovered(cm.id);
      const cls = got ? "is-got" : covered ? "is-covered" : "is-ready";
      return (
        `<button type="button" class="sal25d-core ${cls}" data-sal-core="${cm.id}" ` +
          `style="left:${cm.x}%;top:${cm.y}%;--core-col:${cm.color}" ${got || exploded ? "disabled" : ""}>` +
          `<span>${got ? "✅" : cm.emoji}</span>` +
          `<small>${t(cm.name)}</small>` +
        `</button>`
      );
    });
    if (spec.secretStars > 0) {
      const sCov = isCoreCovered("secret");
      const sCls = secretCollected ? "is-got" : sCov ? "is-covered" : "is-ready";
      coreNodes.push(
        `<button type="button" class="sal25d-core is-secret ${sCls}" data-sal-secret="1" ` +
          `style="left:50%;top:52%;--core-col:#fde047" ${secretCollected || exploded ? "disabled" : ""}>` +
          `<span>${secretCollected ? "✅" : "🎁"}</span>` +
          `<small>+${spec.secretStars}★</small>` +
        `</button>`
      );
    }
    coresEl.innerHTML = coreNodes.join("");

    platesEl.innerHTML = spec.plates.map((p) => {
      if (removedPlates.has(p.id)) return "";
      const blocked = isPlateBlocked(p);
      const powered = isPlatePowered(p);
      const hydLock = isHydLocked(p);
      const gearLock = isGearLocked(p);
      const plateLocked = blocked || powered || hydLock || gearLock;
      const boltsLeft = getRemainingBolts(p);
      const ready = !plateLocked && boltsLeft.length === 0;
      const actionable = !plateLocked && boltsLeft.length > 0;
      const cls = ready ? "is-ready" : powered ? "is-powered" : plateLocked ? "is-blocked" : "is-bolted is-actionable";
      const lastIdx = flangeLastIdx.get(p.id);
      const boltsHtml = p.bolts.map((b) => {
        const st = boltState.get(b.id);
        if (!st || st.hp <= 0) return "";
        const isDiagTarget = p.isFlange && lastIdx != null && b.idx === (lastIdx + 2) % 4;
        const bCls = plateLocked
          ? "sal25d-bolt is-locked"
          : "sal25d-bolt is-active " + (st.hp > 1 ? "is-hard" : "is-one") + (isDiagTarget ? " is-diag-next" : "");
        const bLabel = plateLocked ? (st.hp > 1 ? "🔩" + st.hp : "🔩") : ("🔩" + st.hp);
        return (
          `<button type="button" class="${bCls}" data-sal-bolt="${b.id}" ` +
            `style="left:${b.x}%;top:${b.y}%" ${exploded || plateLocked ? "disabled" : ""} aria-label="${t("螺栓")}">` +
            bLabel +
          `</button>`
        );
      }).join("");
      const locks = [];
      if (powered) locks.push("⚡" + p.conduit);
      if (hydLock) locks.push("🔴");
      if (gearLock) locks.push("⚙️");
      const statusTag = ready ? "🔓 " + t("点此掀开")
        : locks.length ? locks.join(" ")
        : blocked ? "🔒"
        : "⚡ " + t("拧螺栓 ×{n}", { n: boltsLeft.length });
      return (
        `<div class="sal25d-plate ${cls}" data-sal-plate="${p.id}" ` +
          `style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%;z-index:${p.z}">` +
          buildFairingSvg(p, ready ? "#4ade80" : powered ? "#facc15" : actionable ? "#38bdf8" : spec.hullColor, uid) +
          `<button type="button" class="sal25d-plate-hit" data-sal-plate-hit="${p.id}" ${exploded ? "disabled" : ""}>` +
            `<b>${t(p.name)}</b>` +
            `<span>${statusTag}</span>` +
          `</button>` +
          boltsHtml +
        `</div>`
      );
    }).join("");

    switchesEl.querySelectorAll("[data-sal-conduit]").forEach((btn) => {
      btn.onclick = () => {
        if (exploded || finished) return;
        const cid = Number(btn.dataset.salConduit);
        const conduit = spec.conduits.find((x) => x.id === cid);
        if (!conduit || cutConduits.has(cid)) return;
        const blocker = spec.conduits.find((o) => o.id < cid && !cutConduits.has(o.id));
        if (blocker) {
          recordMistake(conduit.sx, conduit.sy, "高压汇流排互锁！必须先切断 {prev}！", { prev: t(blocker.label) });
          return;
        }
        timerStarted = true;
        actionsTaken++;
        cutConduits.add(cid);
        sfx("shield");
        spawnSparks(conduit.ex, conduit.ey, "#38bdf8", 14, 2.8);
        addPopup(conduit.sx, conduit.sy, "✂️ " + t("已断电"), "#7dd3fc");
        engTipKey = "⚡ 安全断电规范：切断母线汇流排可防止高压电弧击穿拆解工具";
        hintState = { key: "已切断 {label}！接下来解除液压/齿轮锁或松卸螺栓。", params: { label: t(conduit.label) } };
        renderBoard();
        refreshHeader();
      };
    });

    switchesEl.querySelectorAll("[data-sal-gear]").forEach((btn) => {
      btn.onclick = () => {
        if (exploded || finished) return;
        const gid = btn.dataset.salGear;
        const plate = spec.plates.find((p) => p.gearLock?.id === gid);
        if (!plate || unlockedGears.has(gid)) return;
        const g = plate.gearLock;
        timerStarted = true;
        actionsTaken++;
        unlockedGears.add(gid);
        sfx("assemble");
        spawnSparks(g.x, g.y, "#f59e0b", 12, 2.4);
        addPopup(g.x, g.y, "⚙️ " + t("棘爪脱开"), "#fde047");
        engTipKey = "⚙️ 传动自锁原理：拨开止动棘爪解除齿轮啮合扭矩后，蒙皮才能自由卸载";
        hintState = { key: "「{gear}」止动棘爪已脱开！现在可拧松「{plate}」紧固件。", params: { gear: t(g.label), plate: t(plate.name) } };
        renderBoard();
        refreshHeader();
      };
    });

    switchesEl.querySelectorAll("[data-sal-hyd]").forEach((btn) => {
      btn.onclick = () => {
        if (exploded || finished) return;
        const hid = btn.dataset.salHyd;
        const plate = spec.plates.find((p) => p.hydraulic?.id === hid);
        if (!plate || ventedHydraulics.has(hid)) return;
        const h = plate.hydraulic;
        timerStarted = true;
        actionsTaken++;
        ventedHydraulics.add(hid);
        sfx("shield");
        spawnSparks(h.x, h.y, "#e2e8f0", 18, 2.6);
        addPopup(h.x, h.y, "💨 " + t("液压泄压"), "#bae6fd");
        engTipKey = "🦾 液压作动原理：开启泄压阀排出高压油气，活塞杆收缩解除结构预紧力";
        hintState = { key: "「{hyd}」泄压完成并回缩！可继续拧出「{plate}」螺栓。", params: { hyd: t(h.label), plate: t(plate.name) } };
        renderBoard();
        refreshHeader();
      };
    });

    platesEl.querySelectorAll("[data-sal-bolt]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (exploded || finished) return;
        const bid = btn.dataset.salBolt;
        const st = boltState.get(bid);
        const plate = spec.plates.find((x) => x.id === st?.plateId);
        const bolt = plate?.bolts.find((b) => b.id === bid);
        if (!plate || !bolt || st.hp <= 0) return;
        const bx = plate.x + (bolt.x / 100) * plate.w;
        const by = plate.y + (bolt.y / 100) * plate.h;
        if (checkPlateLock(plate, bx, by)) return;

        timerStarted = true;
        actionsTaken++;
        st.hp--;
        if (st.hp > 0) {
          sfx("click");
          spawnSparks(bx, by, "#fde047", 8, 2.0);
          addPopup(bx, by, t("防松螺母 -1"), "#fef08a");
          hintState = { key: "双层防松螺母已拧松一半，再点 1 下彻底卸下！" };
        } else {
          sfx("dismantle");
          spawnSparks(bx, by, "#cbd5e1", 12, 2.6);
          let diagMsg = null;
          if (plate.isFlange && bolt.idx != null) {
            const prevIdx = flangeLastIdx.get(plate.id);
            flangeLastIdx.set(plate.id, bolt.idx);
            if (prevIdx != null && (prevIdx + 2) % 4 === bolt.idx) {
              timeLeft = Math.min(99, timeLeft + 1.5);
              addShockwave(bx, by, "#38bdf8", 75);
              addPopup(bx, by, "✨ " + t("对角松卸 +1.5s"), "#7dd3fc");
              engTipKey = "🔩 法兰密封准则：对角交替松紧螺栓可防止铜垫圈偏压泄漏！";
              diagMsg = { key: "✨ 完美对角松卸法兰螺栓！密封受力均衡，倒计时 +1.5s！" };
            }
          }
          if (!diagMsg) addPopup(bx, by, "🔩✓", "#a7f3d0");
          const rem = getRemainingBolts(plate).length;
          hintState = diagMsg || (rem > 0
            ? { key: "「{plate}」还剩 {n} 颗螺栓（法兰按对角线拧出可加时 +1.5s）。", params: { plate: t(plate.name), n: rem } }
            : { key: "「{plate}」紧固件全部卸除！点击弧面蒙皮即可掀开。", params: { plate: t(plate.name) } });
        }
        renderBoard();
        refreshHeader();
      };
    });

    platesEl.querySelectorAll("[data-sal-plate-hit]").forEach((btn) => {
      btn.onclick = () => {
        if (exploded || finished) return;
        const pid = btn.dataset.salPlateHit;
        const plate = spec.plates.find((x) => x.id === pid);
        if (!plate || removedPlates.has(pid)) return;
        const cx = plate.x + plate.w * 0.5;
        const cy = plate.y + plate.h * 0.5;
        if (checkPlateLock(plate, cx, cy)) return;
        const rem = getRemainingBolts(plate).length;
        if (rem > 0) {
          recordMistake(cx, cy, "🔩 还有 {n} 颗固定螺栓未拧下，强拉导致机构过载！", { n: rem });
          return;
        }
        timerStarted = true;
        actionsTaken++;
        removedPlates.add(pid);
        sfx("assemble");
        spawnSparks(cx, cy, spec.hullColor, 18, 3.0);
        addPopup(cx, cy, "🔓 " + t(plate.name), "#7dd3fc");
        hintState = { key: "成功卸除「{plate}」！提取露出的核芯或继续拆解下一层。", params: { plate: t(plate.name) } };
        renderBoard();
        refreshHeader();
      };
    });

    coresEl.querySelectorAll("[data-sal-core]").forEach((btn) => {
      btn.onclick = () => {
        if (exploded || finished) return;
        const cid = btn.dataset.salCore;
        const cm = CORE_META[cid];
        if (!cm || collectedCores.has(cid)) return;
        if (isCoreCovered(cid)) {
          recordMistake(cm.x, cm.y, "⚠️ 「{core}」仍被弧面蒙皮覆盖，请先拆除上层蒙皮！", { core: t(cm.name) });
          return;
        }
        timerStarted = true;
        actionsTaken++;
        collectedCores.add(cid);
        sfx("victory");
        addShockwave(cm.x, cm.y, cm.color, 95);
        spawnSparks(cm.x, cm.y, cm.color, 20, 3.4);
        addPopup(cm.x, cm.y, cm.emoji + " +1", cm.color);
        hintState = collectedCores.size >= 4
          ? { key: "🎉 全部 4 件精密核芯提取完毕！正在运出船坞…" }
          : { key: "✨ 提取「{core}」成功 ({n}/4)！", params: { core: t(cm.name), n: collectedCores.size } };
        renderBoard();
        refreshHeader();
        if (collectedCores.size >= 4) handleSuccessDone();
      };
    });

    coresEl.querySelector("[data-sal-secret]")?.addEventListener("click", () => {
      if (exploded || finished || secretCollected) return;
      if (isCoreCovered("secret")) {
        recordMistake(50, 52, "⚠️ 中央暗格仍被脊甲压住，无法强制撬开！");
        return;
      }
      timerStarted = true;
      actionsTaken++;
      secretCollected = true;
      sfx("victory");
      addShockwave(50, 52, "#fde047", 90);
      spawnSparks(50, 52, "#fde047", 18, 3.2);
      addPopup(50, 52, `🎁 +${spec.secretStars}★`, "#fde047");
      hintState = { key: "🎁 回收隐藏星核暗格！额外奖励 +{stars} 星币！", params: { stars: spec.secretStars } };
      renderBoard();
      refreshHeader();
    });
  }

  finishBtn.onclick = () => {
    if (exploded || finished || closed) return;
    finished = true;
    closed = true;
    sfx("click");
    onResult?.({
      parts: [...collectedCores],
      exploded: false,
      bonusStars: secretCollected ? spec.secretStars : 0,
      secretBonus: secretCollected
    });
  };

  function resize() {
    if (!boardEl || closed) return;
    const w = Math.max(240, boardEl.clientWidth);
    const h = Math.max(280, boardEl.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.round(w * dpr);
    fxCanvas.height = Math.round(h * dpr);
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Keep exact 3:4 aspect ratio centered inside boardEl so cutaway bays align 1:1
    const shipW = Math.floor(Math.min(w - 8, (h - 8) * 0.75));
    const shipH = Math.floor(shipW / 0.75);
    shipEl.style.width = `${shipW}px`;
    shipEl.style.height = `${shipH}px`;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(boardEl);
  resize();

  function animate(now) {
    if (closed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.08, Math.max(0.001, (now - lastTickMs) / 1000));
    lastTickMs = now;

    if (timerStarted && !exploded && !finished) {
      timeLeft = Math.max(0, timeLeft - dt);
      const secStr = timeLeft.toFixed(1) + "s";
      if (timerEl) {
        timerEl.textContent = "⏱️ " + secStr;
        timerEl.classList.toggle("is-low", timeLeft <= 12);
      }
      if (timeLeft <= 0) triggerExplode("⏱️ 反应釜超载倒计时归零，外星战舰残骸发生殉爆！");
    }

    if (now < shakeUntil) {
      const amp = exploded ? 7.5 : 4.2;
      boardEl.style.transform = `translate(${((Math.random() - 0.5) * amp * 2).toFixed(1)}px, ${((Math.random() - 0.5) * amp * 2).toFixed(1)}px)`;
    } else if (boardEl.style.transform) {
      boardEl.style.transform = "";
    }

    const w = Math.max(1, boardEl.clientWidth);
    const h = Math.max(1, boardEl.clientHeight);
    fCtx.clearRect(0, 0, w, h);

    if (flashAlpha > 0.01) {
      fCtx.fillStyle = `rgba(255, 160, 90, ${flashAlpha.toFixed(2)})`;
      fCtx.fillRect(0, 0, w, h);
      flashAlpha *= 0.88;
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.r += (s.maxR - s.r) * 0.14 + 2.5;
      s.life -= 0.036;
      if (s.life <= 0) { shockwaves.splice(i, 1); continue; }
      fCtx.save();
      fCtx.globalAlpha = Math.max(0, s.life);
      fCtx.strokeStyle = s.color;
      fCtx.lineWidth = 3.5 * s.life;
      fCtx.beginPath();
      fCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      fCtx.stroke();
      fCtx.restore();
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1;
      p.life -= 0.03;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      fCtx.save();
      fCtx.globalAlpha = Math.max(0, p.life);
      fCtx.fillStyle = p.color;
      fCtx.beginPath();
      fCtx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
      fCtx.fill();
      fCtx.restore();
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 0.65;
      pop.life -= 0.02;
      if (pop.life <= 0) { popups.splice(i, 1); continue; }
      fCtx.save();
      fCtx.globalAlpha = Math.max(0, pop.life);
      fCtx.font = "800 13px system-ui, sans-serif";
      fCtx.textAlign = "center";
      fCtx.fillStyle = pop.color;
      fCtx.fillText(pop.text, pop.x, pop.y);
      fCtx.restore();
    }
  }

  renderBoard();
  refreshHeader();
  rafId = requestAnimationFrame(animate);

  return {
    refreshLang() {
      renderBoard();
      refreshHeader();
    },
    dispose() {
      closed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    }
  };
}

window.SHIP_SALVAGE_3D = { mount };
