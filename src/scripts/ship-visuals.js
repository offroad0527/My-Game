/* Integrated sculpted starship anatomy & battle-damage rendering for Hangar 2.5D & Battle Canvas (cg-v48). */
(() => {
  const HULL_PALETTES = {
    "hull-basic": { main: "#a16227", shade: "#713f12", rim: "#fde68a", glow: "rgba(217,119,6,.36)" },
    "hull-reinforced": { main: "#475569", shade: "#1e293b", rim: "#fbbf24", glow: "rgba(251,191,36,.44)" },
    "hull-titanium": { main: "#0369a1", shade: "#0c4a6e", rim: "#67e8f9", glow: "rgba(56,189,248,.62)" }
  };

  const ENGINE_STYLES = {
    "engine-basic": { flame: "#fb923c", core: "#fef08a", glow: "rgba(251,146,60,.52)", twin: false, warp: false },
    "engine-turbo": { flame: "#38bdf8", core: "#e0f2fe", glow: "rgba(56,189,248,.68)", twin: true, warp: false },
    "engine-warp": { flame: "#a855f7", core: "#f5d0fe", glow: "rgba(192,132,252,.8)", twin: true, warp: true }
  };

  const WEAPON_COLORS = {
    "weapon-basic": "#fde047",
    "weapon-bio-vine": "#4ade80",
    "weapon-cryo-beam": "#7dd3fc",
    "weapon-arc": "#60a5fa",
    "weapon-plasma": "#fb923c",
    "weapon-flamethrower-fan": "#f97316",
    "weapon-icbm-toast": "#facc15",
    "weapon-ufo-vacuum": "#38bdf8",
    "weapon-pogo-toaster": "#4ade80",
    "weapon-meteor-hammer": "#f59e0b"
  };

  const TEMP_PART_COLORS = {
    chili: "#fb923c",
    rocket: "#38bdf8",
    spring: "#4ade80",
    magnet: "#a855f7",
    ice: "#67e8f9",
    disco: "#f472b6"
  };

  function symBoth(fn) {
    return fn(-1) + fn(1);
  }

  function svgHullLayer(hullId, hp) {
    if (hullId === "hull-titanium") {
      return (
        symBoth((s) => {
          const x1 = 80 + s * 13, x2 = 80 + s * 44, x3 = 80 + s * 52, x4 = 80 + s * 18;
          const kx1 = 80 + s * 9, kx2 = 80 + s * 22;
          return (
            `<polygon points="${x1},74 ${x2},92 ${x3},106 ${x4},104" fill="${hp.main}" stroke="${hp.rim}" stroke-width="1.8" stroke-linejoin="round"/>` +
            `<line x1="${80 + s * 16}" y1="81" x2="${80 + s * 46}" y2="101" stroke="#38bdf8" stroke-width="1.5" opacity=".88"/>` +
            `<polygon points="${kx1},46 ${kx2},60 ${80 + s * 15},67 ${kx1},57" fill="${hp.shade}" stroke="${hp.rim}" stroke-width="1.4"/>`
          );
        }) +
        `<polygon points="80,55 86,67 80,79 74,67" fill="${hp.shade}" stroke="${hp.rim}" stroke-width="1.6"/>` +
        `<circle cx="80" cy="67" r="2.6" fill="#67e8f9"/>`
      );
    }
    if (hullId === "hull-reinforced") {
      return (
        symBoth((s) => {
          const bx = s < 0 ? 44 : 98;
          const gx = 80 + s * 20;
          return (
            `<rect x="${bx}" y="76" width="18" height="24" rx="4" transform="rotate(${s * 18} ${bx + 9} 88)" fill="${hp.main}" stroke="${hp.rim}" stroke-width="1.8"/>` +
            `<line x1="${bx + 4}" y1="82" x2="${bx + 14}" y2="82" stroke="${hp.rim}" stroke-width="1.3"/>` +
            `<circle cx="${gx}" cy="88" r="5" fill="${hp.shade}" stroke="${hp.rim}" stroke-width="1.6"/>`
          );
        }) +
        `<rect x="73" y="58" width="14" height="16" rx="3" fill="${hp.main}" stroke="${hp.rim}" stroke-width="1.6"/>`
      );
    }
    return symBoth((s) => {
      const p1 = `${80 + s * 14},78 ${80 + s * 36},92 ${80 + s * 32},103 ${80 + s * 16},98`;
      return (
        `<polygon points="${p1}" fill="${hp.main}" stroke="${hp.rim}" stroke-width="1.4" stroke-linejoin="round"/>` +
        `<circle cx="${80 + s * 22}" cy="89" r="1.4" fill="${hp.rim}"/>` +
        `<circle cx="${80 + s * 29}" cy="95" r="1.4" fill="${hp.rim}"/>`
      );
    });
  }

  function svgEngineLayer(engId, ep, damaged) {
    const dim = damaged ? 0.35 : 0.92;
    const len = damaged ? 13 : 26;
    let out = "";
    if (ep.twin) {
      out += symBoth((s) => {
        const cx = 80 + s * 15;
        return (
          `<polygon points="${cx - 6},114 ${cx + 6},114 ${cx + 8},125 ${cx - 8},125" fill="#334155" stroke="${ep.flame}" stroke-width="1.5"/>` +
          `<ellipse cx="${cx}" cy="${126 + len * 0.45}" rx="6.5" ry="${len * 0.55}" fill="${ep.flame}" opacity="${dim}"/>` +
          `<ellipse cx="${cx}" cy="${125 + len * 0.25}" rx="3.2" ry="${len * 0.32}" fill="${ep.core}" opacity="${dim}"/>`
        );
      });
    } else {
      out +=
        `<polygon points="73,115 87,115 89,125 71,125" fill="#475569" stroke="${ep.flame}" stroke-width="1.4"/>` +
        `<ellipse cx="80" cy="${126 + len * 0.44}" rx="7.5" ry="${len * 0.54}" fill="${ep.flame}" opacity="${dim}"/>` +
        `<ellipse cx="80" cy="${125 + len * 0.24}" rx="3.8" ry="${len * 0.32}" fill="${ep.core}" opacity="${dim}"/>`;
    }
    if (ep.warp) {
      out +=
        symBoth((s) => {
          const ax = 80 + s * 26;
          return (
            `<path d="M${80 + s * 14} 112 Q${ax + s * 18} 102 ${ax + s * 16} 122 Q${ax} 131 ${80 + s * 14} 121" fill="none" stroke="#c084fc" stroke-width="2.4" opacity=".88"/>` +
            `<circle cx="${ax + s * 12}" cy="114" r="3" fill="#e879f9"/>`
          );
        });
    }
    return out;
  }

  function svgWeaponLayer(wpnId) {
    if (wpnId === "weapon-bio-vine") {
      return symBoth((s) => {
        const wx = 80 + s * 54, mx = 80 + s * 32, sx = 80 + s * 16;
        return (
          `<path d="M${sx},84 Q${mx},76 ${mx + s * 8},94 T${wx},102" fill="none" stroke="#15803d" stroke-width="4.4" stroke-linecap="round"/>` +
          `<path d="M${sx},84 Q${mx},76 ${mx + s * 8},94 T${wx},102" fill="none" stroke="#4ade80" stroke-width="2.1" stroke-linecap="round"/>` +
          `<ellipse cx="${mx}" cy="80" rx="5.5" ry="2.8" transform="rotate(${s * -24} ${mx} 80)" fill="#22c55e" stroke="#bbf7d0" stroke-width="1"/>` +
          `<ellipse cx="${80 + s * 44}" cy="96" rx="5" ry="2.6" transform="rotate(${s * 18} ${80 + s * 44} 96)" fill="#4ade80" stroke="#dcfce7" stroke-width="1"/>` +
          `<path d="M${wx - s * 4},104 L${wx},86 L${wx + s * 5},104 Z" fill="#166534" stroke="#86efac" stroke-width="1.3"/>` +
          `<circle cx="${wx}" cy="84" r="4.2" fill="#f472b6" stroke="#bbf7d0" stroke-width="1.2"/>`
        );
      });
    }
    if (wpnId === "weapon-pogo-toaster" || wpnId === "weapon-icbm-toast") {
      const isMissile = wpnId === "weapon-icbm-toast";
      return symBoth((s) => {
        const cx = 80 + s * 42;
        const body =
          `<rect x="${cx - 10}" y="82" width="20" height="22" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="1.6"/>` +
          `<rect x="${cx - 7}" y="85" width="14" height="5" rx="1.5" fill="#1e293b"/>` +
          `<path d="M${cx - 5},85 L${cx - 5},74 Q${cx},71 ${cx + 5},74 L${cx + 5},85 Z" fill="#d97706" stroke="#fde68a" stroke-width="1.3"/>` +
          `<rect x="${cx - 3.5}" y="76" width="7" height="7" fill="#fef08a"/>`;
        const extra = isMissile
          ? `<polygon points="${cx - 5},76 ${cx},63 ${cx + 5},76" fill="#c084fc" stroke="#f5d0fe" stroke-width="1.2"/>` +
            `<line x1="${cx - 6}" y1="95" x2="${cx + 6}" y2="95" stroke="#f97316" stroke-width="2.2"/>`
          : `<path d="M${cx - 5},104 L${cx + 5},107 L${cx - 5},110 L${cx + 5},113" fill="none" stroke="#4ade80" stroke-width="2.3" stroke-linecap="round"/>`;
        return extra + body;
      });
    }
    if (wpnId === "weapon-cryo-beam") {
      return symBoth((s) => {
        const cx = 80 + s * 44;
        return (
          `<polygon points="${cx - 6},102 ${cx},64 ${cx + 6},102 ${cx},112" fill="rgba(125,211,252,.86)" stroke="#e0f2fe" stroke-width="1.5"/>` +
          `<polygon points="${cx - s * 13},94 ${cx - s * 4},83 ${cx - s * 2},100" fill="#38bdf8" stroke="#bae6fd" stroke-width="1.1"/>` +
          `<circle cx="${cx}" cy="90" r="3" fill="#ffffff"/>`
        );
      });
    }
    if (wpnId === "weapon-arc") {
      return symBoth((s) => {
        const cx = 80 + s * 42;
        return (
          `<rect x="${cx - 7}" y="86" width="14" height="16" rx="3" fill="#1e3a8a" stroke="#60a5fa" stroke-width="1.5"/>` +
          `<path d="M${cx - 5},86 L${cx - 5},70 M${cx + 5},86 L${cx + 5},70" stroke="#93c5fd" stroke-width="2.6" stroke-linecap="round"/>` +
          `<path d="M${cx - 4},73 L${cx},76 L${cx + 4},72" fill="none" stroke="#fef08a" stroke-width="1.4"/>`
        );
      });
    }
    if (wpnId === "weapon-plasma") {
      return symBoth((s) => {
        const cx = 80 + s * 40;
        return (
          `<rect x="${cx - 6}" y="72" width="12" height="32" rx="3" fill="#334155" stroke="#fb923c" stroke-width="1.6"/>` +
          `<rect x="${cx - 4}" y="67" width="8" height="7" rx="1.5" fill="#fb923c"/>` +
          `<line x1="${cx - 3}" y1="81" x2="${cx + 3}" y2="81" stroke="#fde047" stroke-width="2"/>` +
          `<line x1="${cx - 3}" y1="88" x2="${cx + 3}" y2="88" stroke="#fde047" stroke-width="2"/>`
        );
      });
    }
    if (wpnId === "weapon-flamethrower-fan") {
      return symBoth((s) => {
        const cx = 80 + s * 42, cy = 91;
        return (
          `<g transform="translate(${cx},${cy})">` +
            `<circle r="12" fill="#1e293b" stroke="#f97316" stroke-width="2.2"/>` +
            `<g class="ship25d-fan-rotor">` +
              `<path d="M-2,-9 L3,-2 L-3,0 Z M9,-2 L2,3 L0,-3 Z M2,9 L-3,2 L3,0 Z M-9,2 L-2,-3 L0,3 Z" fill="#fb923c" stroke="#fef08a" stroke-width=".7"/>` +
            `</g>` +
            `<circle r="3" fill="#fde047"/>` +
          `</g>`
        );
      });
    }
    if (wpnId === "weapon-ufo-vacuum") {
      return symBoth((s) => {
        const cx = 80 + s * 44;
        return (
          `<rect x="${cx - 6}" y="86" width="12" height="16" rx="3" fill="#92400e" stroke="#fbbf24" stroke-width="1.4"/>` +
          `<polygon points="${cx - 8},76 ${cx + 8},76 ${cx + 4},87 ${cx - 4},87" fill="#0ea5e9" stroke="#bae6fd" stroke-width="1.4"/>` +
          `<ellipse cx="${cx}" cy="71" rx="8" ry="2.8" fill="none" stroke="#67e8f9" stroke-width="1.5"/>`
        );
      });
    }
    if (wpnId === "weapon-meteor-hammer") {
      return symBoth((s) => {
        const cx = 80 + s * 42;
        return (
          `<polygon points="${cx - 8},98 ${cx - 5},70 ${cx + 5},70 ${cx + 8},98" fill="#57534e" stroke="#fbbf24" stroke-width="1.6"/>` +
          `<circle cx="${cx}" cy="78" r="3.4" fill="#fde047"/>`
        );
      });
    }
    return symBoth((s) => {
      const cx = 80 + s * 36;
      return (
        `<rect x="${cx - 3}" y="77" width="6" height="18" rx="2" fill="#475569" stroke="#fde047" stroke-width="1.3"/>` +
        `<circle cx="${cx}" cy="75" r="2.4" fill="#fde047"/>`
      );
    });
  }

  function svgGadgetLayer(gadId) {
    if (!gadId) return "";
    if (gadId === "gadget-disco-lamp") {
      return (
        `<g transform="translate(80,68)">` +
          `<circle r="10.5" fill="#312e81" stroke="#f472b6" stroke-width="1.8"/>` +
          `<polygon points="0,-9 8,-2 5,8 -5,8 -8,-2" fill="#a855f7" opacity=".75" stroke="#fde047" stroke-width="1"/>` +
          `<circle cx="-3" cy="-3" r="2.2" fill="#38bdf8"/><circle cx="3.5" cy="1" r="2" fill="#fde047"/>` +
          `<line x1="-13" y1="-8" x2="-9" y2="-4" stroke="#f472b6" stroke-width="1.5"/>` +
          `<line x1="13" y1="-8" x2="9" y2="-4" stroke="#38bdf8" stroke-width="1.5"/>` +
        `</g>`
      );
    }
    if (gadId === "gadget-blizzard-ac") {
      return (
        `<g transform="translate(80,69)">` +
          `<rect x="-11" y="-7" width="22" height="14" rx="4" fill="#0f172a" stroke="#7dd3fc" stroke-width="1.7"/>` +
          `<line x1="-7" y1="-2" x2="7" y2="-2" stroke="#bae6fd" stroke-width="1.6"/>` +
          `<line x1="-7" y1="2.5" x2="7" y2="2.5" stroke="#38bdf8" stroke-width="1.6"/>` +
        `</g>`
      );
    }
    if (gadId === "gadget-runaway-clock") {
      return (
        `<g transform="translate(80,69)">` +
          `<circle cx="-7" cy="-8" r="3.4" fill="#f59e0b"/><circle cx="7" cy="-8" r="3.4" fill="#f59e0b"/>` +
          `<circle r="9" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>` +
          `<path d="M0,-5 L0,0 L4,2" fill="none" stroke="#1e293b" stroke-width="1.8" stroke-linecap="round"/>` +
        `</g>`
      );
    }
    if (gadId === "gadget-spore-pod") {
      return (
        `<g transform="translate(80,68)">` +
          `<ellipse rx="10" ry="7" fill="#166534" stroke="#4ade80" stroke-width="1.8"/>` +
          `<circle cx="-3" cy="-1" r="2.3" fill="#bbf7d0"/><circle cx="3.5" cy="1" r="2.2" fill="#f472b6"/>` +
        `</g>`
      );
    }
    if (gadId === "gadget-fridge-lamp") {
      return (
        `<g transform="translate(80,68)">` +
          `<path d="M-9,5 L-7,-6 Q0,-12 7,-6 L9,5 Z" fill="rgba(186,230,253,.88)" stroke="#38bdf8" stroke-width="1.8"/>` +
          `<circle cx="0" cy="-1" r="3.5" fill="#fef08a"/>` +
        `</g>`
      );
    }
    return (
      `<g transform="translate(80,68)">` +
        `<rect x="-9" y="-8" width="18" height="15" rx="6" fill="#475569" stroke="#fb923c" stroke-width="1.8"/>` +
        `<line x1="-5" y1="-3" x2="5" y2="-3" stroke="#fed7aa" stroke-width="1.4"/>` +
        `<line x1="-5" y1="1" x2="5" y2="1" stroke="#f97316" stroke-width="1.4"/>` +
      `</g>`
    );
  }

  function svgSocketHighlight(slot) {
    if (!slot) return "";
    const ring = (cx, cy, r) =>
      `<g class="ship25d-socket-ring">` +
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(74,222,128,.16)" stroke="#4ade80" stroke-width="2.2" stroke-dasharray="5 3"/>` +
        `<circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="none" stroke="#fde047" stroke-width="1.2" opacity=".7"/>` +
      `</g>`;
    if (slot === "武器") return ring(38, 91, 16) + ring(122, 91, 16);
    if (slot === "外挂") return ring(80, 68, 17);
    if (slot === "引擎") return ring(80, 120, 22);
    return ring(80, 82, 26);
  }

  function renderHangarShipMarkup({ loadout = {}, damaged = false, tempMashup = null, highlightSlot = null, activeSpeciesShield = null }) {
    const hullId = loadout.船体 || "hull-basic";
    const engId = loadout.引擎 || "engine-basic";
    const wpnId = loadout.武器 || "weapon-basic";
    const gadId = loadout.外挂 || null;

    const hp = HULL_PALETTES[hullId] || HULL_PALETTES["hull-basic"];
    const ep = ENGINE_STYLES[engId] || ENGINE_STYLES["engine-basic"];
    const wCol = WEAPON_COLORS[wpnId] || "#fde047";
    const tCol = tempMashup ? (TEMP_PART_COLORS[tempMashup.partId] || "#fbbf24") : null;

    const tempSvg = tempMashup
      ? `<g transform="translate(124,62)">` +
          `<circle r="8" fill="#0f172a" stroke="${tCol}" stroke-width="1.8"/>` +
          `<rect x="-2.2" y="-12" width="4.4" height="7" rx="1.2" fill="${tCol}"/>` +
          `<circle r="3" fill="#fef08a"/>` +
        `</g>`
      : "";

    const dmgSvg = damaged
      ? `<g opacity=".95">` +
          `<ellipse cx="52" cy="86" rx="10" ry="6" fill="rgba(15,23,42,.72)"/>` +
          `<path d="M58,40 L69,56 L56,69 L72,86 L61,102" fill="none" stroke="#0f172a" stroke-width="4.4" stroke-linecap="round"/>` +
          `<path d="M58,40 L69,56 L56,69 L72,86 L61,102" fill="none" stroke="#f97316" stroke-width="1.8" stroke-linecap="round"/>` +
          `<path d="M98,54 L87,68 L102,82" fill="none" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="3 3" stroke-linecap="round"/>` +
          `<circle cx="48" cy="70" r="6" fill="rgba(148,163,184,.36)"/><circle cx="43" cy="60" r="4.5" fill="rgba(100,116,139,.28)"/>` +
        `</g>`
      : "";

    const shieldCol = ({ vineBuffer: "#4ade80", seaInsulator: "#38bdf8", runePurifier: "#f59e0b" })[activeSpeciesShield];
    const shieldSvg = shieldCol
      ? `<circle cx="80" cy="78" r="64" fill="none" stroke="${shieldCol}" stroke-width="2.4" stroke-dasharray="8 5" opacity=".78"/>`
      : "";

    return (
      `<div class="ship25d-rig hull-${hullId}${damaged ? " is-damaged" : ""}" style="--hull-glow:${hp.glow};--wpn-col:${wCol}">` +
        `<img class="hangar25d-ship-img" src="assets/shooter/player_ship.png?v=cg-v48" draggable="false" alt="">` +
        `<svg class="ship25d-anatomy-svg" viewBox="0 0 160 160" aria-hidden="true">` +
          shieldSvg +
          svgEngineLayer(engId, ep, damaged) +
          svgHullLayer(hullId, hp) +
          svgWeaponLayer(wpnId) +
          svgGadgetLayer(gadId) +
          tempSvg +
          dmgSvg +
          svgSocketHighlight(highlightSlot) +
        `</svg>` +
      `</div>`
    );
  }

  function drawBattleShipOverlays(ctx, x, y, size, opts = {}) {
    const { loadout = {}, damaged = false, tempMashup = null, elapsed = 0 } = opts;
    const hullId = loadout.船体 || "hull-basic";
    const engId = loadout.引擎 || "engine-basic";
    const wpnId = loadout.武器 || "weapon-basic";
    const gadId = loadout.外挂 || null;
    const hp = HULL_PALETTES[hullId] || HULL_PALETTES["hull-basic"];
    const ep = ENGINE_STYLES[engId] || ENGINE_STYLES["engine-basic"];
    const wCol = WEAPON_COLORS[wpnId] || "#fde047";
    const sc = size / 160;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);

    // 1. Engine thrusters & warp arcs
    const pulse = damaged ? 0.52 : (0.88 + Math.sin(elapsed * 26) * 0.18);
    const jetOffsets = ep.twin ? [-15, 15] : [0];
    jetOffsets.forEach((ox) => {
      ctx.fillStyle = ep.flame;
      ctx.globalAlpha = damaged ? 0.4 : 0.88;
      ctx.beginPath();
      ctx.ellipse(ox, 50 + 11 * pulse, 6, 13 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ep.core;
      ctx.beginPath();
      ctx.ellipse(ox, 47 + 6 * pulse, 3, 7 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 0.96;
    if (ep.warp) {
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 2.4;
      [-1, 1].forEach((s) => {
        ctx.beginPath();
        ctx.arc(s * 24, 34, 14, s > 0 ? -0.9 : 1.9, s > 0 ? 1.2 : 4.0);
        ctx.stroke();
      });
    }

    // 2. Hull flank armor plates
    ctx.fillStyle = hp.main;
    ctx.strokeStyle = hp.rim;
    ctx.lineWidth = 1.6;
    [-1, 1].forEach((s) => {
      if (hullId === "hull-titanium") {
        ctx.beginPath();
        ctx.moveTo(s * 14, -4); ctx.lineTo(s * 46, 14); ctx.lineTo(s * 50, 26); ctx.lineTo(s * 18, 22);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (hullId === "hull-reinforced") {
        ctx.fillRect(s < 0 ? -36 : 18, -4, 18, 22);
        ctx.strokeRect(s < 0 ? -36 : 18, -4, 18, 22);
      } else {
        ctx.beginPath();
        ctx.moveTo(s * 14, -2); ctx.lineTo(s * 34, 12); ctx.lineTo(s * 18, 20);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    });

    // 3. Embedded twin wing weapons
    [-1, 1].forEach((s) => {
      const cx = s * 42;
      if (wpnId === "weapon-bio-vine") {
        ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.moveTo(s * 16, 4); ctx.quadraticCurveTo(s * 32, -3, s * 52, 20); ctx.stroke();
        ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.arc(s * 52, 10, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f472b6"; ctx.beginPath(); ctx.arc(s * 52, 4, 3.2, 0, Math.PI * 2); ctx.fill();
      } else if (wpnId === "weapon-pogo-toaster" || wpnId === "weapon-icbm-toast") {
        ctx.fillStyle = "#cbd5e1"; ctx.strokeStyle = "#475569";
        ctx.fillRect(cx - 9, 2, 18, 20); ctx.strokeRect(cx - 9, 2, 18, 20);
        ctx.fillStyle = "#d97706"; ctx.fillRect(cx - 5, -7, 10, 10);
        ctx.fillStyle = wpnId === "weapon-icbm-toast" ? "#c084fc" : "#fde047";
        ctx.fillRect(cx - 3, -10, 6, 5);
      } else if (wpnId === "weapon-flamethrower-fan") {
        ctx.save(); ctx.translate(cx, 11);
        ctx.fillStyle = "#1e293b"; ctx.strokeStyle = "#f97316"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.rotate(elapsed * 14 * s);
        ctx.fillStyle = "#fb923c";
        for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI * 0.5); ctx.fillRect(-1.5, -8, 3, 7); }
        ctx.restore();
      } else if (wpnId === "weapon-cryo-beam") {
        ctx.fillStyle = "#7dd3fc"; ctx.strokeStyle = "#e0f2fe";
        ctx.beginPath(); ctx.moveTo(cx - 5, 22); ctx.lineTo(cx, -14); ctx.lineTo(cx + 5, 22); ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = wCol;
        ctx.fillRect(cx - 4, -6, 8, 20);
      }
    });

    // 4. Dorsal gadget mount
    if (gadId) {
      ctx.fillStyle = gadId === "gadget-disco-lamp" ? "#a855f7" : gadId === "gadget-blizzard-ac" ? "#38bdf8" : gadId === "gadget-runaway-clock" ? "#fbbf24" : "#f97316";
      ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, -12, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // 5. Temp mashup mechanical mini-turret orbit
    if (tempMashup) {
      const ox = Math.cos(elapsed * 2.8) * 68;
      const oy = Math.sin(elapsed * 2.8) * 26 - 14;
      const tCol = TEMP_PART_COLORS[tempMashup.partId] || "#fde047";
      ctx.fillStyle = "#0f172a"; ctx.strokeStyle = tCol; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(ox, oy, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tCol; ctx.fillRect(ox - 2.5, oy - 13, 5, 7);
    }

    // 6. Battle-damaged hull crack & vector smoke
    if (damaged) {
      ctx.strokeStyle = "#f97316"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-18, -28); ctx.lineTo(-4, -8); ctx.lineTo(-14, 12); ctx.stroke();
      const smokeY = 34 + ((elapsed * 42) % 28);
      ctx.fillStyle = "rgba(100,116,139,0.52)";
      ctx.beginPath(); ctx.arc(-10, smokeY, 8, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  const MODULE_ICON_SVGS = {
    "weapon-ufo-vacuum": `<rect x="7" y="13" width="18" height="19" rx="3" fill="#92400e" stroke="#fbbf24" stroke-width="1.5"/><rect x="10" y="17" width="8" height="7" rx="1.2" fill="#1e293b"/><line x1="12" y1="13" x2="8" y2="5" stroke="#93c5fd" stroke-width="1.8" stroke-linecap="round"/><circle cx="8" cy="5" r="2" fill="#38bdf8"/><path d="M23 16c6 0 11 2 11 7s-5 7-11 7" fill="none" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/><path d="M23 16h3M23 30h3" stroke="#e2e8f0" stroke-width="3.2" stroke-linecap="round"/><path d="M31 19l4-3M31 27l4 3" stroke="#a855f7" stroke-width="1.6" stroke-linecap="round"/>`,
    "gadget-blizzard-ac": `<rect x="6" y="11" width="22" height="18" rx="4" fill="#0e7490" stroke="#7dd3fc" stroke-width="1.6"/><circle cx="15" cy="20" r="6" fill="#082f49" stroke="#38bdf8" stroke-width="1.4"/><path d="M15 15v10M11 17.5l8 5M11 22.5l8-5" stroke="#bae6fd" stroke-width="1.5" stroke-linecap="round"/><path d="M27 14c4-3 7-1 8 2M28 20h8M27 26c4 3 7 1 8-2" fill="none" stroke="#e0f2fe" stroke-width="1.8" stroke-linecap="round"/><circle cx="34" cy="10" r="2" fill="#bae6fd"/><circle cx="35" cy="29" r="2" fill="#7dd3fc"/>`,
    "gadget-disco-lamp": `<path d="M9 35h12M15 35V14c0-5 5-7 10-7" fill="none" stroke="#cbd5e1" stroke-width="2.4" stroke-linecap="round"/><circle cx="25" cy="18" r="9.5" fill="#1e1b4b" stroke="#f472b6" stroke-width="1.6"/><path d="M16 18h18M25 8.5v19M18 12.5c4 2 10 2 14 0M18 23.5c4-2 10-2 14 0" fill="none" stroke="#e879f9" stroke-width="1.2"/><circle cx="22" cy="15" r="2.2" fill="#38bdf8"/><circle cx="28" cy="21" r="2.2" fill="#fde047"/><path d="M33 8l4-3M35 18h4M33 27l4 3" stroke="#fde047" stroke-width="1.5" stroke-linecap="round"/>`,
    "weapon-flamethrower-fan": `<circle cx="16" cy="21" r="10.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.8"/><path d="M16 13c2.5 0 4 3 1.5 7l-1.5 1-1.5-1C12 16 13.5 13 16 13zM8 21c0-2.5 3-4 7-1.5l1 1.5-1 1.5C11 25 8 23.5 8 21zM24 21c0 2.5-3 4-7 1.5l-1-1.5 1-1.5C21 17 24 18.5 24 21z" fill="#38bdf8"/><path d="M23 13c6-5 13-3 12 4 3 2 2 8-4 8-3 4-9 2-9-2 4-2 5-6 1-10z" fill="#f97316"/><path d="M25 16c3-2 7-1 6 3 1 2-1 4-4 4-1-3-1-5-2-7z" fill="#fde047"/>`,
    "weapon-icbm-toast": `<path d="M7 18c0-4 3-7 9-7s9 3 9 7v14H7V18z" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1.6"/><rect x="11" y="21" width="10" height="4" rx="1.5" fill="#334155"/><path d="M21 17l11-11 3 3-11 11z" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.2"/><polygon points="29,6 35,5 34,11" fill="#ef4444"/><path d="M17 20l-4 4 3 2 4-4z" fill="#f97316"/><circle cx="13" cy="28" r="2" fill="#f97316"/>`,
    "weapon-pogo-toaster": `<rect x="10" y="9" width="20" height="14" rx="4" fill="#cbd5e1" stroke="#4ade80" stroke-width="1.6"/><rect x="14" y="6" width="5" height="5" rx="1" fill="#d97706"/><rect x="21" y="6" width="5" height="5" rx="1" fill="#d97706"/><path d="M20 23l-5 3 10 3-10 3 10 3h-5v3" fill="none" stroke="#4ade80" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="13" y="36" width="14" height="2.5" rx="1.2" fill="#86efac"/>`,
    "gadget-runaway-clock": `<circle cx="13" cy="11" r="4" fill="#fb7185"/><circle cx="27" cy="11" r="4" fill="#fb7185"/><circle cx="20" cy="19" r="9.5" fill="#fffbeb" stroke="#f59e0b" stroke-width="2"/><path d="M20 13v6l4.5 2.5" fill="none" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/><path d="M14 28l-3 4 5 2-3 4M26 28l3 4-5 2 3 4" fill="none" stroke="#fde047" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    "gadget-fridge-lamp": `<rect x="11" y="7" width="18" height="27" rx="3" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.8"/><line x1="11" y1="18" x2="29" y2="18" stroke="#0284c7" stroke-width="1.6"/><line x1="25" y1="11" x2="25" y2="15" stroke="#0369a1" stroke-width="1.8" stroke-linecap="round"/><line x1="25" y1="21" x2="25" y2="27" stroke="#0369a1" stroke-width="1.8" stroke-linecap="round"/><circle cx="20" cy="12" r="3" fill="#fef08a"/><path d="M6 12l3 1M34 12l-3 1M6 26l3-1M34 26l-3-1" stroke="#7dd3fc" stroke-width="1.6" stroke-linecap="round"/>`,
    "gadget-hot-mic": `<rect x="14" y="6" width="12" height="17" rx="6" fill="#475569" stroke="#e2e8f0" stroke-width="1.6"/><path d="M14 13h12M14 17h12" stroke="#94a3b8" stroke-width="1.2"/><path d="M11 19c0 5 4 8 9 8s9-3 9-8M20 27v7M14 34h12" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/><path d="M29 10c4-2 6 3 4 7M7 11c-4 3-3 8 1 9" fill="none" stroke="#fb923c" stroke-width="2.2" stroke-linecap="round"/><circle cx="31" cy="22" r="2.2" fill="#ef4444"/>`,
    "weapon-basic": `<rect x="16" y="7" width="8" height="24" rx="3" fill="#fde047" stroke="#fef9c3" stroke-width="1.4"/><polygon points="20,4 25,11 15,11" fill="#fff"/><path d="M11 19h18" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round"/>`,
    "weapon-bio-vine": `<path d="M11 33c2-9 6-17 9-26 3 9 7 17 9 26" fill="none" stroke="#22c55e" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="12" r="5" fill="#4ade80" stroke="#bbf7d0" stroke-width="1.4"/><path d="M11 22c-3-2-5 1-3 4M29 22c3-2 5 1 3 4" fill="none" stroke="#86efac" stroke-width="2" stroke-linecap="round"/>`,
    "weapon-meteor-hammer": `<path d="M20 34V18" stroke="#a8a29e" stroke-width="3.2" stroke-linecap="round"/><polygon points="10,10 20,5 30,10 31,19 20,23 9,19" fill="#78716c" stroke="#c084fc" stroke-width="1.8"/><circle cx="17" cy="13" r="2.5" fill="#e9d5ff"/>`,
    "weapon-cryo-beam": `<polygon points="20,4 25,16 34,20 25,24 20,36 15,24 6,20 15,16" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.5"/><circle cx="20" cy="20" r="4" fill="#fff"/>`,
    "weapon-arc": `<path d="M11 29V17a9 9 0 0 1 18 0v12" fill="none" stroke="#60a5fa" stroke-width="5" stroke-linecap="round"/><path d="M11 28v4M29 28v4" stroke="#e2e8f0" stroke-width="5" stroke-linecap="round"/><path d="M16 14l4 4-3 3 5 4" fill="none" stroke="#fde047" stroke-width="2" stroke-linecap="round"/>`,
    "weapon-plasma": `<rect x="11" y="13" width="18" height="19" rx="4" fill="#ea580c" stroke="#fed7aa" stroke-width="1.6"/><circle cx="20" cy="22" r="5" fill="#fef08a"/><polygon points="20,4 26,13 14,13" fill="#fb923c"/>`,
    "gadget-spore-pod": `<ellipse cx="20" cy="22" rx="10" ry="11" fill="#15803d" stroke="#86efac" stroke-width="1.8"/><circle cx="16" cy="18" r="2.5" fill="#bbf7d0"/><circle cx="24" cy="24" r="3" fill="#4ade80"/><path d="M20 11V5M14 13l-4-4M26 13l4-4" stroke="#4ade80" stroke-width="2" stroke-linecap="round"/>`,
    "hull-basic": `<path d="M20 6l12 5v9c0 8-5 13-12 16-7-3-12-8-12-16v-9z" fill="#b45309" stroke="#fde68a" stroke-width="1.6"/><path d="M14 14h12M14 21h12" stroke="#f59e0b" stroke-width="1.5"/>`,
    "hull-reinforced": `<path d="M20 6l12 5v9c0 8-5 13-12 16-7-3-12-8-12-16v-9z" fill="#475569" stroke="#93c5fd" stroke-width="1.8"/><circle cx="20" cy="19" r="5" fill="#1e293b" stroke="#cbd5e1" stroke-width="2"/>`,
    "hull-titanium": `<path d="M20 5l13 5v10c0 9-5.5 14-13 17-7.5-3-13-8-13-17V10z" fill="#0369a1" stroke="#7dd3fc" stroke-width="1.8"/><polygon points="20,11 26,19 20,27 14,19" fill="#bae6fd"/>`,
    "engine-basic": `<polygon points="20,6 27,22 20,19 13,22" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5"/><path d="M16 23l4 11 4-11" fill="#f97316"/>`,
    "engine-turbo": `<rect x="11" y="10" width="7" height="16" rx="2" fill="#38bdf8"/><rect x="22" y="10" width="7" height="16" rx="2" fill="#38bdf8"/><path d="M14.5 27v7M25.5 27v7" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>`,
    "engine-warp": `<circle cx="20" cy="20" r="11" fill="none" stroke="#a855f7" stroke-width="2.6"/><circle cx="20" cy="20" r="6" fill="#38bdf8"/><path d="M10 10l20 20M30 10L10 30" stroke="#e9d5ff" stroke-width="1.4" stroke-linecap="round"/>`
  };

  function renderModuleIcon(modOrId, sizeClass = "md") {
    const id = typeof modOrId === "string" ? modOrId : modOrId?.id;
    const svgBody = MODULE_ICON_SVGS[id];
    if (svgBody) {
      return `<span class="mod-svg-icon is-${sizeClass}" aria-hidden="true"><svg viewBox="0 0 40 40">${svgBody}</svg></span>`;
    }
    const fallback = typeof modOrId === "object" && modOrId?.emoji ? modOrId.emoji : "❔";
    return `<span class="mod-svg-icon is-${sizeClass} is-emoji" aria-hidden="true">${fallback}</span>`;
  }

  window.SHIP_VISUALS = Object.freeze({ renderHangarShipMarkup, drawBattleShipOverlays, renderModuleIcon });
})();
