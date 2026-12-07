/* Stylized 2.5D oblique SVG structures inlaid directly into mountain terraces (no white pill tags). */

function defs(id, topCol, botCol, stoneA = "#e5d7b8", stoneB = "#9e8865") {
  return (
    `<defs>` +
      `<linearGradient id="${id}_b" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${topCol}"/><stop offset="100%" stop-color="${botCol}"/></linearGradient>` +
      `<linearGradient id="${id}_s" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${stoneA}"/><stop offset="100%" stop-color="${stoneB}"/></linearGradient>` +
      `<linearGradient id="${id}_g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff8d6"/><stop offset="50%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/></linearGradient>` +
    `</defs>`
  );
}

function socketBase(id, tileLevel, floor, bossTier = "") {
  const ringTop = bossTier === "extreme" ? "#fda4af"
    : bossTier === "hard" ? "#fdba74"
    : bossTier === "normal" ? "#86efac"
    : tileLevel >= 3 ? "#fef08a"
    : tileLevel === 2 ? "#bae6fd"
    : "#9be854";
  const ringBot = bossTier === "extreme" ? "#be123c"
    : bossTier === "hard" ? "#c2410c"
    : bossTier === "normal" ? "#15803d"
    : tileLevel >= 3 ? "#d97706"
    : tileLevel === 2 ? "#0284c7"
    : "#3f9928";
  const crownHalo = tileLevel >= 3
    ? `<ellipse cx="44" cy="48" rx="34" ry="20" fill="rgba(251,191,36,0.28)"/>`
    : tileLevel === 2
    ? `<ellipse cx="44" cy="52" rx="30" ry="15" fill="rgba(56,189,248,0.22)"/>`
    : "";
  const sideCrystals = tileLevel >= 2
    ? `<polygon points="14,56 18,44 22,56" fill="${tileLevel >= 3 ? "#fde047" : "#67e8f9"}" stroke="#0f172a" stroke-width="0.8"/>` +
      `<polygon points="66,56 70,44 74,56" fill="${tileLevel >= 3 ? "#fde047" : "#67e8f9"}" stroke="#0f172a" stroke-width="0.8"/>`
    : "";
  const stars = tileLevel >= 3 ? "★★" : tileLevel === 2 ? "★" : "";
  return (
    crownHalo +
    `<ellipse cx="44" cy="64" rx="32" ry="12" fill="rgba(8,22,34,0.44)"/>` +
    `<ellipse cx="44" cy="59" rx="29" ry="10.5" fill="url(#${id}_s)" stroke="#4e3d28" stroke-width="1.2"/>` +
    `<ellipse cx="44" cy="56" rx="26" ry="8.5" fill="${ringTop}" stroke="${ringBot}" stroke-width="1.8"/>` +
    sideCrystals +
    `<rect x="33" y="61" width="22" height="12" rx="5" fill="#2b2118" stroke="${tileLevel >= 3 ? "#fbbf24" : "#8d7456"}" stroke-width="1.2"/>` +
    `<text x="44" y="69.5" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="9" fill="#fffbeb">${floor}${stars}</text>`
  );
}

function buildKindArt(id, spec, floor) {
  const kind = spec?.kind || "补给岛";
  const isFinale = !!(spec?.isPlanetFinale || floor === 15);

  if (isFinale) {
    return (
      `<path d="M18 54 Q10 26 24 14 Q28 24 27 50 Z" fill="url(#${id}_g)" stroke="#92400e" stroke-width="1.3"/>` +
      `<path d="M70 54 Q78 26 64 14 Q60 24 61 50 Z" fill="url(#${id}_g)" stroke="#92400e" stroke-width="1.3"/>` +
      `<rect x="26" y="44" width="36" height="12" rx="3" fill="url(#${id}_s)" stroke="#78350f" stroke-width="1.2"/>` +
      `<rect x="32" y="38" width="24" height="8" rx="2" fill="url(#${id}_g)"/>` +
      `<polygon class="svg-float" points="44,8 54,26 44,41 34,26" fill="url(#${id}_b)" stroke="#ecfeff" stroke-width="1.4"/>` +
      `<circle cx="21" cy="49" r="3.5" fill="#fef08a"/><circle cx="67" cy="49" r="3.5" fill="#fef08a"/>`
    );
  }
  if (kind === "森林关") {
    return (
      `<path d="M31 44 L31 55 M57 45 L57 55 M44 39 L44 56" stroke="#6b442a" stroke-width="4" stroke-linecap="round"/>` +
      `<ellipse cx="30" cy="39" rx="11" ry="10" fill="#2d9e49" stroke="#14532d" stroke-width="1"/>` +
      `<ellipse cx="58" cy="40" rx="10.5" ry="9.5" fill="#38b256" stroke="#14532d" stroke-width="1"/>` +
      `<ellipse cx="44" cy="31" rx="13.5" ry="12" fill="url(#${id}_b)" stroke="#166534" stroke-width="1.1"/>` +
      `<ellipse cx="40" cy="27" rx="5" ry="3.5" fill="rgba(255,255,255,0.28)"/>` +
      `<ellipse cx="29" cy="54" rx="6" ry="4" fill="#7c8b8f" stroke="#334155" stroke-width="0.9"/>` +
      `<circle cx="57" cy="53" r="3" fill="#fde047"/>`
    );
  }
  if (kind === "补给岛") {
    return (
      `<polygon points="24,52 29,34 35,52" fill="#22d3ee" stroke="#ecfeff" stroke-width="0.9"/>` +
      `<rect x="28" y="38" width="32" height="17" rx="3" fill="url(#${id}_b)" stroke="#451a03" stroke-width="1.3"/>` +
      `<path d="M27 38 Q44 26 61 38 Z" fill="#f59e0b" stroke="#451a03" stroke-width="1.3"/>` +
      `<rect x="33" y="33" width="4" height="22" fill="url(#${id}_g)"/><rect x="51" y="33" width="4" height="22" fill="url(#${id}_g)"/>` +
      `<rect x="40" y="37" width="8" height="7" rx="2" fill="#fef08a" stroke="#92400e" stroke-width="1"/>` +
      `<circle cx="44" cy="24" r="7" fill="rgba(254,240,138,0.45)"/>`
    );
  }
  if (kind === "物品关") {
    return (
      `<rect x="27" y="36" width="26" height="20" rx="3" fill="url(#${id}_b)" stroke="#5c3a1e" stroke-width="1.2"/>` +
      `<line x1="28" y1="37" x2="52" y2="55" stroke="#92400e" stroke-width="1.8"/>` +
      `<polygon points="48,26 67,34 61,51 44,44" fill="#94a3b8" stroke="#1e293b" stroke-width="1.2"/>` +
      `<polygon points="52,29 63,34 59,42 49,38" fill="#38bdf8"/>` +
      `<polygon class="svg-flicker" points="37,20 43,20 40,28 45,28 36,39 39,30 34,30" fill="#fde047" stroke="#b45309" stroke-width="0.8"/>`
    );
  }
  if (kind === "工坊关") {
    return (
      `<rect x="26" y="35" width="36" height="21" rx="3" fill="url(#${id}_s)" stroke="#334155" stroke-width="1.2"/>` +
      `<polygon points="22,36 44,21 66,36" fill="url(#${id}_b)" stroke="#7c2d12" stroke-width="1.2"/>` +
      `<g class="svg-spin" style="transform-origin:44px 44px">` +
        `<circle cx="44" cy="44" r="9" fill="url(#${id}_g)" stroke="#78350f" stroke-width="1.2"/>` +
        `<rect x="42" y="32" width="4" height="24" fill="#fbbf24"/><rect x="32" y="42" width="24" height="4" fill="#fbbf24"/>` +
        `<circle cx="44" cy="44" r="3.8" fill="#451a03"/>` +
      `</g>`
    );
  }
  if (kind === "炮台岛") {
    return (
      `<polygon points="26,55 31,40 57,40 62,55" fill="#475569" stroke="#0f172a" stroke-width="1.2"/>` +
      `<path d="M32 41 Q44 26 56 41 Z" fill="url(#${id}_b)" stroke="#0e7490" stroke-width="1.2"/>` +
      `<rect x="44" y="25" width="20" height="5.5" rx="2.5" transform="rotate(-22 44 28)" fill="#7dd3fc" stroke="#0f172a" stroke-width="1"/>` +
      `<rect x="46" y="32" width="18" height="4.5" rx="2" transform="rotate(-22 46 34)" fill="#38bdf8" stroke="#0f172a" stroke-width="0.9"/>` +
      `<circle cx="42" cy="36" r="4.2" fill="#e0f2fe"/>`
    );
  }
  if (kind === "星门机关") {
    return (
      `<circle cx="44" cy="36" r="18" fill="none" stroke="url(#${id}_s)" stroke-width="7"/>` +
      `<circle cx="44" cy="36" r="18" fill="none" stroke="#312e81" stroke-width="1.2"/>` +
      `<g class="svg-spin-slow" style="transform-origin:44px 36px">` +
        `<circle cx="44" cy="36" r="13.5" fill="url(#${id}_b)"/>` +
        `<path d="M44 25 A11 11 0 0 1 54 38 M44 47 A11 11 0 0 1 34 34" fill="none" stroke="#f5d0fe" stroke-width="2.2" stroke-linecap="round"/>` +
      `</g>` +
      `<circle cx="44" cy="18" r="2.6" fill="#e879f9"/>`
    );
  }
  if (kind === "故障格") {
    return (
      `<polygon points="25,55 31,32 39,55" fill="#4c3f59" stroke="#1e1b2e" stroke-width="1.1"/>` +
      `<polygon points="35,55 45,24 55,55" fill="url(#${id}_b)" stroke="#1e1b2e" stroke-width="1.2"/>` +
      `<polygon points="49,55 57,35 63,55" fill="#5b4b6b" stroke="#1e1b2e" stroke-width="1.1"/>` +
      `<polygon class="svg-flicker" points="42,18 49,18 44,30 51,30 39,46 43,33 37,33" fill="#fb923c" stroke="#fef08a" stroke-width="0.9"/>`
    );
  }
  if (kind === "探险格") {
    return (
      `<polygon points="36,55 39,27 49,27 52,55" fill="#fff7ed" stroke="#7c2d12" stroke-width="1.1"/>` +
      `<polygon points="37.5,42 50.5,42 49.8,35 38.2,35" fill="#ef4444"/>` +
      `<rect x="38" y="21" width="12" height="6.5" rx="1.5" fill="#fef08a" stroke="#78350f" stroke-width="1"/>` +
      `<polygon points="36,21 44,13 52,21" fill="#dc2626"/>` +
      `<path d="M53 54 Q61 44 63 39 M63 39 Q56 37 54 41 M63 39 Q68 36 70 42" fill="none" stroke="#22c55e" stroke-width="2.4" stroke-linecap="round"/>`
    );
  }
  // Elite Boss outpost (non-finale)
  const beam = spec?.bossTier === "hard" ? "#fb923c" : spec?.bossTier === "extreme" ? "#fb7185" : "#4ade80";
  return (
    `<polygon points="34,55 38,37 50,37 54,55" fill="#475569" stroke="#0f172a" stroke-width="1.2"/>` +
    `<rect x="41.5" y="29" width="5" height="9" fill="#94a3b8"/>` +
    `<g class="svg-float">` +
      `<ellipse cx="44" cy="24" rx="15" ry="5.5" fill="#64748b" stroke="#0f172a" stroke-width="1.2"/>` +
      `<path d="M35 22 Q44 12 53 22 Z" fill="${beam}" stroke="#fff" stroke-width="1"/>` +
      `<circle cx="36" cy="24" r="1.6" fill="#fef08a"/><circle cx="44" cy="25" r="1.6" fill="#fef08a"/><circle cx="52" cy="24" r="1.6" fill="#fef08a"/>` +
    `</g>`
  );
}

export function renderStageStructureSvg(spec, tileLevel = 1, isLocked = false, floor = 1) {
  const id = `st_${floor}`;
  const kind = spec?.kind || "补给岛";
  const palette = {
    "森林关": ["#7de852", "#229647"],
    "补给岛": ["#d99242", "#8f4e16"],
    "物品关": ["#d29b5e", "#87572a"],
    "工坊关": ["#ef7b54", "#b44323"],
    "炮台岛": ["#38bdf8", "#0369a1"],
    "星门机关": ["#c084fc", "#6d28d9"],
    "故障格": ["#7c6990", "#3a2d4d"],
    "探险格": ["#fb7185", "#be123c"],
    "星舰首领": ["#67f7ff", "#0ea5e9"]
  }[kind] || ["#94a3b8", "#475569"];

  return (
    `<svg class="map25d-svg" viewBox="0 0 88 78" width="70" height="62" aria-hidden="true">` +
      defs(id, palette[0], palette[1]) +
      socketBase(id, tileLevel, floor, !isLocked ? spec?.bossTier : "") +
      buildKindArt(id, spec, floor) +
    `</svg>`
  );
}

export function renderLandmarkSvg(type, opts = {}) {
  if (type === "home") {
    const lv = Math.max(0, Number(opts.homeLevel) || 0);
    const dmg = (opts.islandIntegrity ?? 100) < 100;
    const roof = lv >= 4 ? "#60a5fa" : lv >= 2 ? "#f4c855" : "#e39850";
    const smoke = dmg
      ? `<circle cx="72" cy="24" r="6" fill="rgba(71,85,105,0.68)"/><circle cx="78" cy="15" r="8" fill="rgba(71,85,105,0.45)"/>`
      : "";
    const obs = lv >= 3
      ? `<circle cx="52" cy="28" r="9" fill="#94a3b8" stroke="#1e293b" stroke-width="1.2"/><rect x="52" y="17" width="15" height="4.5" rx="2" transform="rotate(-28 52 20)" fill="#fde047"/>`
      : "";
    const pylons = lv >= 4
      ? `<polygon points="15,62 19,40 23,62" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1"/><polygon points="81,62 85,40 89,62" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1"/>`
      : "";
    return (
      `<svg class="map25d-svg" viewBox="0 0 104 86" width="88" height="72" aria-hidden="true">` +
        `<ellipse cx="52" cy="70" rx="38" ry="12" fill="rgba(8,22,34,0.42)"/>` +
        `<ellipse cx="52" cy="65" rx="34" ry="10" fill="#7be039" stroke="#3f9928" stroke-width="1.6"/>` +
        (lv === 0
          ? `<polygon points="28,63 52,32 76,63" fill="#f3d28f" stroke="#7c4a21" stroke-width="1.4"/><polygon points="46,63 52,44 58,63" fill="#5c3a1e"/>`
          : `<rect x="27" y="41" width="50" height="25" rx="3" fill="#f6ebd4" stroke="#6b4423" stroke-width="1.4"/>` +
            `<polygon points="21,43 52,18 83,43" fill="${roof}" stroke="#6b4423" stroke-width="1.4"/>` +
            `<rect x="65" y="21" width="7" height="14" fill="#9a7254" stroke="#5c3a1e" stroke-width="1"/>` +
            `<rect x="46" y="48" width="12" height="18" rx="2" fill="#8c5b3b"/>` +
            `<rect x="33" y="48" width="9" height="9" rx="1.5" fill="#ffe066" stroke="#8c5b3b" stroke-width="1"/>` +
            `<rect x="62" y="48" width="9" height="9" rx="1.5" fill="#ffe066" stroke="#8c5b3b" stroke-width="1"/>`) +
        obs + pylons + smoke +
      `</svg>`
    );
  }
  if (type === "pad") {
    return (
      `<svg class="map25d-svg" viewBox="0 0 96 76" width="80" height="64" aria-hidden="true">` +
        `<ellipse cx="48" cy="58" rx="36" ry="12" fill="rgba(8,22,34,0.44)"/>` +
        `<polygon points="16,52 28,41 68,41 80,52 68,63 28,63" fill="#475569" stroke="#1e293b" stroke-width="1.5"/>` +
        `<ellipse cx="48" cy="51" rx="23" ry="7.5" fill="none" stroke="#38f2ff" stroke-width="2.4"/>` +
        `<polygon points="30,44 66,44 55,34 41,34" fill="#94a3b8"/>` +
        `<polygon points="27,42 46,36 69,43 47,48" fill="#fb923c" stroke="#7c2d12" stroke-width="1"/>` +
        `<polygon points="36,39 58,36 67,41 44,44" fill="#f8fafc" stroke="#334155" stroke-width="1"/>` +
        `<ellipse cx="52" cy="38" rx="5" ry="2.6" fill="#38bdf8"/>` +
      `</svg>`
    );
  }
  const alert = !!opts.threatAlert;
  return (
    `<svg class="map25d-svg svg-float" viewBox="0 0 116 74" width="98" height="62" aria-hidden="true">` +
      `<ellipse cx="58" cy="52" rx="22" ry="7" fill="${alert ? "rgba(244,63,94,0.45)" : "rgba(255,215,90,0.45)"}"/>` +
      `<ellipse cx="58" cy="40" rx="46" ry="12" fill="#d9a43b" stroke="#78350f" stroke-width="1.5"/>` +
      `<ellipse cx="58" cy="37" rx="44" ry="10.5" fill="#f7d472"/>` +
      `<path d="M35 34 Q58 8 81 34 Z" fill="${alert ? "#fb7185" : "#ffe066"}" stroke="#b45309" stroke-width="1.4"/>` +
      `<ellipse cx="52" cy="24" rx="8" ry="4" fill="rgba(255,255,255,0.45)"/>` +
      `<circle cx="28" cy="39" r="3" fill="#fffbeb"/><circle cx="43" cy="42" r="3" fill="#fffbeb"/>` +
      `<circle cx="58" cy="43" r="3" fill="#fffbeb"/><circle cx="73" cy="42" r="3" fill="#fffbeb"/><circle cx="88" cy="39" r="3" fill="#fffbeb"/>` +
    `</svg>`
  );
}

export function renderExplorerSvg() {
  return (
    `<svg class="map25d-explorer-svg" viewBox="0 0 44 52" width="32" height="38" aria-hidden="true">` +
      `<ellipse cx="22" cy="48" rx="12" ry="4" fill="rgba(15,23,42,0.42)"/>` +
      `<rect x="14" y="25" width="16" height="18" rx="7" fill="#3b9a72" stroke="#14532d" stroke-width="1.3"/>` +
      `<rect x="11" y="27" width="4" height="12" rx="2" fill="#8b6543"/>` +
      `<circle cx="22" cy="17" r="10" fill="#fbd2b0" stroke="#78350f" stroke-width="1.2"/>` +
      `<path d="M12 16 Q22 4 32 16 Z" fill="#facc15" stroke="#854d0e" stroke-width="1.2"/>` +
      `<rect x="16" y="14" width="12" height="5" rx="2.5" fill="#bae6fd" stroke="#0369a1" stroke-width="0.9"/>` +
      `<circle cx="19" cy="21" r="1.3" fill="#1e293b"/><circle cx="25" cy="21" r="1.3" fill="#1e293b"/>` +
    `</svg>`
  );
}
