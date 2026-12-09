/* High-res 3D-rendered PNG prop sprites & subtle carved numerals for 2.5D island diorama. */

const KIND_PROP_MAP = {
  "森林关": { file: "forest.png", anim: "anim-forest", w: 54, h: 50 },
  "补给岛": { file: "chest.png", anim: "anim-chest", w: 40, h: 36 },
  "物品关": { file: "salvage.png", anim: "anim-float", w: 40, h: 38 },
  "工坊关": { file: "workshop.png", anim: "anim-workshop", w: 50, h: 48 },
  "炮台岛": { file: "turret.png", anim: "anim-turret", w: 46, h: 44 },
  "星门机关": { file: "stargate.png", anim: "anim-stargate", w: 52, h: 52 },
  "故障格": { file: "fault.png", anim: "anim-fault", w: 40, h: 42 },
  "探险格": { file: "lighthouse.png", anim: "anim-chest", w: 42, h: 54 },
  "星舰首领": { file: "boss_outpost.png", anim: "anim-float", w: 44, h: 56 },
  "敌机巡逻": { src: "assets/shooter/enemy_drone.png", anim: "anim-float", w: 44, h: 44 },
  "精英护航": { src: "assets/shooter/enemy_cruiser.png", anim: "anim-float", w: 48, h: 48 }
};

export function renderStageStructureHtml(spec, tileLevel = 1, isLocked = false, floor = 1, isClearedOnce = false) {
  const isFinale = !!spec?.isPlanetFinale;
  const cfg = isFinale
    ? { file: "summit_temple.png", anim: "anim-float", w: 72, h: 66 }
    : (KIND_PROP_MAP[spec?.kind] || KIND_PROP_MAP["补给岛"]);
  const stars = !isLocked && tileLevel >= 2 ? (tileLevel >= 3 ? "★★" : "★") : "";
  const bossRing = !isLocked && spec?.bossTier ? ` is-boss-${spec.bossTier}`
    : !isLocked && spec?.combatMode ? ` is-combat-${spec.combatMode}` : "";
  const badge = isLocked ? `🔒${floor}` : `${floor}${isClearedOnce ? "✓" : ""}${stars}`;
  const imgSrc = `${cfg.src || ("assets/props/" + cfg.file)}?v=cg-v34`;

  return (
    `<span class="map25d-ao-shadow${isFinale ? " is-large" : ""}"></span>` +
    `<img class="map25d-prop-img ${cfg.anim}" src="${imgSrc}" style="--prop-w:${cfg.w}px;--prop-h:${cfg.h}px" draggable="false" alt="">` +
    `<span class="map25d-num-stone${bossRing}">${badge}</span>`
  );
}

export function renderLandmarkHtml(type, opts = {}) {
  if (type === "home") {
    const damaged = (opts.islandIntegrity ?? 100) < 100;
    return (
      `<span class="map25d-ao-shadow is-large"></span>` +
      `<img class="map25d-prop-img anim-home" src="assets/props/home_cottage.png?v=cg-v34" style="--prop-w:84px;--prop-h:74px" draggable="false" alt="">` +
      (damaged ? '<span class="map25d-smoke-dot" aria-hidden="true">💨</span>' : "")
    );
  }
  if (type === "pad") {
    return (
      `<span class="map25d-ao-shadow is-large"></span>` +
      `<img class="map25d-prop-img anim-pad" src="assets/props/landing_pad.png?v=cg-v34" style="--prop-w:78px;--prop-h:68px" draggable="false" alt="">`
    );
  }
  if (type === "pavilion") {
    const awake = !!opts.awakened;
    return (
      `<span class="map25d-ao-shadow"></span>` +
      (awake ? '<span class="map25d-pavilion-aura" aria-hidden="true"></span>' : "") +
      `<img class="map25d-prop-img ${awake ? "anim-float" : ""}" src="assets/props/golden_pavilion.png?v=cg-v34" style="--prop-w:60px;--prop-h:62px" draggable="false" alt="">`
    );
  }
  return (
    `<img class="map25d-prop-img anim-float" src="assets/props/ufo.png?v=cg-v34" style="--prop-w:80px;--prop-h:62px" draggable="false" alt="">`
  );
}

export function renderExplorerHtml() {
  return (
    `<span class="map25d-ao-shadow is-tiny"></span>` +
    `<img class="map25d-explorer-img" src="assets/props/explorer.png?v=cg-v34" draggable="false" alt="">`
  );
}
