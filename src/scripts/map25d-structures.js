/* High-res 3D-rendered PNG prop sprites & subtle carved numerals for 2.5D island diorama. */

const KIND_PROP_MAP = {
  "森林关": { file: "forest.png", anim: "anim-forest", size: 68 },
  "补给岛": { file: "chest.png", anim: "anim-chest", size: 58 },
  "物品关": { file: "salvage.png", anim: "anim-float", size: 60 },
  "工坊关": { file: "workshop.png", anim: "anim-workshop", size: 64 },
  "炮台岛": { file: "turret.png", anim: "anim-turret", size: 62 },
  "星门机关": { file: "stargate.png", anim: "anim-stargate", size: 66 },
  "故障格": { file: "fault.png", anim: "anim-fault", size: 60 },
  "探险格": { file: "lighthouse.png", anim: "anim-chest", size: 62 },
  "星舰首领": { file: "boss_outpost.png", anim: "anim-float", size: 64 }
};

export function renderStageStructureHtml(spec, tileLevel = 1, isLocked = false, floor = 1) {
  const isFinale = !!(spec?.isPlanetFinale || floor === 15);
  const cfg = isFinale
    ? { file: "summit_temple.png", anim: "anim-float", size: 86 }
    : (KIND_PROP_MAP[spec?.kind] || KIND_PROP_MAP["补给岛"]);
  const stars = !isLocked && tileLevel >= 2 ? (tileLevel >= 3 ? "★★" : "★") : "";
  const bossRing = !isLocked && spec?.bossTier ? ` is-boss-${spec.bossTier}` : "";

  return (
    `<span class="map25d-ao-shadow${isFinale ? " is-large" : ""}"></span>` +
    `<img class="map25d-prop-img ${cfg.anim}" src="assets/props/${cfg.file}?v=cg-v22" style="--prop-w:${cfg.size}px" draggable="false" alt="">` +
    `<span class="map25d-num-stone${bossRing}">${floor}${stars}</span>`
  );
}

export function renderLandmarkHtml(type, opts = {}) {
  if (type === "home") {
    const damaged = (opts.islandIntegrity ?? 100) < 100;
    return (
      `<span class="map25d-ao-shadow is-large"></span>` +
      `<img class="map25d-prop-img anim-home" src="assets/props/home_cottage.png?v=cg-v22" style="--prop-w:84px" draggable="false" alt="">` +
      (damaged ? '<span class="map25d-smoke-dot" aria-hidden="true">💨</span>' : "")
    );
  }
  if (type === "pad") {
    return (
      `<span class="map25d-ao-shadow is-large"></span>` +
      `<img class="map25d-prop-img anim-pad" src="assets/props/landing_pad.png?v=cg-v22" style="--prop-w:82px" draggable="false" alt="">`
    );
  }
  if (type === "pavilion") {
    const awake = !!opts.awakened;
    return (
      `<span class="map25d-ao-shadow"></span>` +
      (awake ? '<span class="map25d-pavilion-aura" aria-hidden="true"></span>' : "") +
      `<img class="map25d-prop-img ${awake ? "anim-float" : ""}" src="assets/props/golden_pavilion.png?v=cg-v22" style="--prop-w:76px" draggable="false" alt="">`
    );
  }
  return (
    `<img class="map25d-prop-img anim-float" src="assets/props/ufo.png?v=cg-v22" style="--prop-w:92px" draggable="false" alt="">`
  );
}

export function renderExplorerHtml() {
  return (
    `<span class="map25d-ao-shadow is-tiny"></span>` +
    `<img class="map25d-explorer-img" src="assets/props/explorer.png?v=cg-v22" draggable="false" alt="">`
  );
}
