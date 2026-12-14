/* Modular visual customization & battle-damage rendering for Hangar 2.5D & Battle Canvas (cg-v38). */
(() => {
  const HULL_PALETTES = {
    "hull-basic": { main: "#b47b44", rim: "#fde68a", glow: "rgba(217,119,6,.35)" },
    "hull-reinforced": { main: "#64748b", rim: "#fbbf24", glow: "rgba(251,191,36,.42)" },
    "hull-titanium": { main: "#0284c7", rim: "#67e8f9", glow: "rgba(56,189,248,.6)" }
  };

  const ENGINE_STYLES = {
    "engine-basic": { flame: "#fb923c", glow: "rgba(251,146,60,.5)", twin: false, warp: false },
    "engine-turbo": { flame: "#38bdf8", glow: "rgba(56,189,248,.65)", twin: true, warp: false },
    "engine-warp": { flame: "#a855f7", glow: "rgba(192,132,252,.78)", twin: true, warp: true }
  };

  const WEAPON_VISUALS = {
    "weapon-basic": { col: "#fde047", icon: "🔫" },
    "weapon-bio-vine": { col: "#4ade80", icon: "🌱" },
    "weapon-cryo-beam": { col: "#7dd3fc", icon: "❄️" },
    "weapon-arc": { col: "#60a5fa", icon: "🧲" },
    "weapon-plasma": { col: "#fb923c", icon: "💥" },
    "weapon-flamethrower-fan": { col: "#f97316", icon: "🔥🌀" },
    "weapon-icbm-toast": { col: "#facc15", icon: "🍞🚀" },
    "weapon-ufo-vacuum": { col: "#38bdf8", icon: "📻🧲" },
    "weapon-pogo-toaster": { col: "#4ade80", icon: "🍞🦘" }
  };

  function renderHangarShipMarkup({ loadout = {}, modules = [], damaged = false, tempMashup = null }) {
    const hullId = loadout.船体 || "hull-basic";
    const engId = loadout.引擎 || "engine-basic";
    const wpnId = loadout.武器 || "weapon-basic";
    const gadId = loadout.外挂 || null;

    const hp = HULL_PALETTES[hullId] || HULL_PALETTES["hull-basic"];
    const ep = ENGINE_STYLES[engId] || ENGINE_STYLES["engine-basic"];
    const wv = WEAPON_VISUALS[wpnId] || WEAPON_VISUALS["weapon-basic"];
    const gadMod = gadId ? modules.find((m) => m.id === gadId) : null;

    const hullSvg =
      `<svg class="ship25d-layer-svg" viewBox="0 0 120 120" aria-hidden="true">` +
        (hullId === "hull-titanium"
          ? `<polygon points="18,66 36,52 38,78 16,80" fill="${hp.main}" stroke="${hp.rim}" stroke-width="2.2"/>` +
            `<polygon points="102,66 84,52 82,78 104,80" fill="${hp.main}" stroke="${hp.rim}" stroke-width="2.2"/>` +
            `<polygon points="60,26 67,44 60,52 53,44" fill="${hp.rim}" opacity=".85"/>`
          : hullId === "hull-reinforced"
          ? `<rect x="20" y="58" width="16" height="18" rx="4" fill="${hp.main}" stroke="${hp.rim}" stroke-width="2"/>` +
            `<rect x="84" y="58" width="16" height="18" rx="4" fill="${hp.main}" stroke="${hp.rim}" stroke-width="2"/>` +
            `<circle cx="60" cy="46" r="6" fill="${hp.main}" stroke="${hp.rim}" stroke-width="1.8"/>`
          : `<path d="M26 70 L38 58 L38 76 Z" fill="${hp.main}" stroke="${hp.rim}" stroke-width="1.5"/>` +
            `<path d="M94 70 L82 58 L82 76 Z" fill="${hp.main}" stroke="${hp.rim}" stroke-width="1.5"/>`) +
      `</svg>`;

    const flameCls = damaged ? " is-dim" : "";
    const engineHtml =
      `<div class="ship25d-engines${flameCls}" style="--eng-col:${ep.flame};--eng-glow:${ep.glow}">` +
        (ep.warp ? `<span class="ship25d-warp-wing is-l"></span><span class="ship25d-warp-wing is-r"></span>` : "") +
        (ep.twin
          ? `<span class="ship25d-jet is-l"></span><span class="ship25d-jet is-r"></span>`
          : `<span class="ship25d-jet is-center"></span>`) +
      `</div>`;

    const weaponHtml =
      `<div class="ship25d-weapons" style="--wpn-col:${wv.col}">` +
        `<span class="ship25d-pod is-l">${wv.icon}</span>` +
        `<span class="ship25d-pod is-r">${wv.icon}</span>` +
      `</div>`;

    const gadgetHtml = gadMod
      ? `<span class="ship25d-gadget-badge" title="${gadMod.name}">${gadMod.emoji}</span>`
      : "";

    const tempHtml = tempMashup
      ? `<span class="ship25d-temp-pod" title="${tempMashup.name}">🧪 ${tempMashup.emoji}</span>`
      : "";

    const damageHtml = damaged
      ? `<svg class="ship25d-damage-svg" viewBox="0 0 120 120" aria-hidden="true">` +
          `<path d="M48 34 L57 49 L46 58 L62 72 L53 86" fill="none" stroke="#1e293b" stroke-width="4.2" stroke-linecap="round"/>` +
          `<path d="M48 34 L57 49 L46 58 L62 72 L53 86" fill="none" stroke="#f97316" stroke-width="1.7" stroke-linecap="round"/>` +
          `<path d="M74 44 L66 56 L79 68" fill="none" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round"/>` +
          `<path d="M74 44 L66 56 L79 68" fill="none" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 3" stroke-linecap="round"/>` +
        `</svg>` +
        `<span class="ship25d-smoke s1">💨</span><span class="ship25d-smoke s2">⚡</span>`
      : "";

    return (
      `<div class="ship25d-rig hull-${hullId}${damaged ? " is-damaged" : ""}" style="--hull-glow:${hp.glow};--wpn-col:${wv.col}">` +
        engineHtml +
        `<img class="hangar25d-ship-img" src="assets/shooter/player_ship.png?v=cg-v38" draggable="false" alt="">` +
        hullSvg +
        weaponHtml +
        gadgetHtml +
        tempHtml +
        damageHtml +
      `</div>`
    );
  }

  function drawBattleShipOverlays(ctx, x, y, size, opts = {}) {
    const { loadout = {}, damaged = false, tempMashup = null, elapsed = 0 } = opts;
    const hullId = loadout.船体 || "hull-basic";
    const engId = loadout.引擎 || "engine-basic";
    const wpnId = loadout.武器 || "weapon-basic";
    const hp = HULL_PALETTES[hullId] || HULL_PALETTES["hull-basic"];
    const ep = ENGINE_STYLES[engId] || ENGINE_STYLES["engine-basic"];
    const wv = WEAPON_VISUALS[wpnId] || WEAPON_VISUALS["weapon-basic"];

    ctx.save();
    ctx.translate(x, y);

    // Thruster flame geometry based on equipped Engine
    const pulse = damaged ? 0.5 : (0.85 + Math.sin(elapsed * 26) * 0.2);
    const jetOffsets = ep.twin ? [-10, 10] : [0];
    jetOffsets.forEach((ox) => {
      ctx.fillStyle = ep.flame;
      ctx.globalAlpha = damaged ? 0.42 : 0.85;
      ctx.beginPath();
      ctx.moveTo(ox - 4, size * 0.34);
      ctx.lineTo(ox + 4, size * 0.34);
      ctx.lineTo(ox, size * 0.34 + 16 * pulse);
      ctx.closePath();
      ctx.fill();
    });
    if (ep.warp) {
      ctx.strokeStyle = "rgba(192,132,252,0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 4, size * 0.48, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();
    }

    // Hull wing armor accents
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = hp.main;
    ctx.strokeStyle = hp.rim;
    ctx.lineWidth = 1.6;
    if (hullId === "hull-titanium") {
      [-1, 1].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(s * 18, 2);
        ctx.lineTo(s * 30, 14);
        ctx.lineTo(s * 20, 20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (hullId === "hull-reinforced") {
      [-22, 16].forEach((rx) => {
        ctx.fillRect(rx, 4, 6, 13);
        ctx.strokeRect(rx, 4, 6, 13);
      });
    }

    // Twin wing weapon pods colored by equipped weapon
    ctx.fillStyle = wv.col;
    [-22, 22].forEach((wx) => {
      ctx.beginPath();
      ctx.arc(wx, 2, 4.4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Temp mashup orbiting mini-pod
    if (tempMashup) {
      const ox = Math.cos(elapsed * 2.8) * 34;
      const oy = Math.sin(elapsed * 2.8) * 14 - 8;
      ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ox, oy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🧪", ox, oy + 1);
    }

    // Battle-damaged crack & smoke trail indicator
    if (damaged) {
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.lineTo(2, -2);
      ctx.lineTo(-4, 8);
      ctx.stroke();
      const smokeY = 18 + ((elapsed * 24) % 16);
      ctx.fillStyle = "rgba(100,116,139,0.55)";
      ctx.beginPath();
      ctx.arc(-5, smokeY, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  window.SHIP_VISUALS = Object.freeze({ renderHangarShipMarkup, drawBattleShipOverlays });
})();
