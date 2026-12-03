/* 独立飞船战斗场景：负责元素克制、能量技能、逐回合交互与动画。 */
(() => {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const t = (...args) => (window.t ? window.t(...args) : args[0]);
  const sfx = (name) => window.AUDIO_MANAGER?.play(name);

  // 五行映射为科幻能量。相克循环沿用五行相克关系，克制伤害倍率保持温和。
  const elements = {
    bio: { name: "生物能", icon: "🌱", style: "#68a978" },
    thermal: { name: "热能", icon: "🔥", style: "#e47f54" },
    gravity: { name: "引力", icon: "🪨", style: "#9276bd" },
    magnetic: { name: "磁能", icon: "🧲", style: "#5a90c4" },
    cryo: { name: "冷凝", icon: "❄️", style: "#58b8ce" }
  };
  const counters = {
    bio: "gravity",
    gravity: "cryo",
    cryo: "thermal",
    thermal: "magnetic",
    magnetic: "bio"
  };
  const energySkills = [
    { id: "bio", cost: 35, damage: 8, heal: 6, label: "孢子修复", detail: "伤害敌人并修复船体", icon: "🌱" },
    { id: "thermal", cost: 40, damage: 15, label: "热能爆发", detail: "高伤害；若敌人被冻结则追加伤害", icon: "🔥" },
    { id: "gravity", cost: 30, damage: 6, shield: 8, label: "引力护盾", detail: "造成伤害并生成护盾", icon: "🪨" },
    { id: "magnetic", cost: 30, damage: 9, breakShield: 12, label: "磁暴破盾", detail: "优先削减敌方护盾", icon: "🧲" },
    { id: "cryo", cost: 40, damage: 8, freeze: true, label: "冷凝冻结", detail: "造成伤害并冻结敌方一回合", icon: "❄️" }
  ];

  function mount({ container, modules, loadout, unlocked, battleNumber, buffs = null, onExit, onResult }) {
    const enemy = { name: "引力侦察机", type: "gravity", hp: 30, shield: 12, attack: 9 };
    const hull = modules.find((module) => module.id === loadout.船体);
    const engine = modules.find((module) => module.id === loadout.引擎);
    let weapon = modules.find((module) => module.id === loadout.武器);
    let playerHp = hull.hp;
    let playerShield = buffs?.frostArmor ? 10 : 0;
    let energy = 30;
    let enemyHp = enemy.hp;
    let enemyShield = enemy.shield;
    let enemyFrozen = !!buffs?.frostArmor;
    let hasFlameBuff = !!buffs?.flameShield;
    if (buffs?.frostArmor) buffs.frostArmor = false;
    let round = 1;
    let locked = false;
    let ended = false;
    let active = true;
    let lastResult = null;
    let unsubscribeLang = null;

    const exit = () => {
      active = false;
      unsubscribeLang?.();
      unsubscribeLang = null;
      onExit();
    };

    const log = [{ key: "侦察机进入射程，正在锁定你的飞船。" }];
    if (enemyFrozen) log.push({ key: "暴风雪空调启动！开局获得 10 点护盾并冻结敌方！" });
    if (hasFlameBuff) log.push({ key: "喷火扇预热就绪！下次攻击追加 +6 火焰伤害。" });
    const pushLog = (key, params) => { log.push({ key, params }); };

    function formatLog(entry) {
      if (typeof entry === "string") return t(entry);
      const params = entry.params ? { ...entry.params } : undefined;
      if (params) {
        if (params.weaponName) params.weaponName = t(params.weaponName);
        if (params.actionName) params.actionName = t(params.actionName);
        if (params.elementName) params.elementName = t(params.elementName);
      }
      return t(entry.key, params);
    }

    function multiplierFor(type) {
      if (counters[type] === enemy.type) return 1.25;
      if (counters[enemy.type] === type) return 0.8;
      return 1;
    }

    function bar(label, value, max, color) {
      const percent = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
      return '<div class="combat-meter"><div><b>' + label + '</b><span>' + value + '/' + max + '</span></div><i><span style="width:' + percent + '%;background:' + color + '"></span></i></div>';
    }

    function render(result) {
      if (result !== undefined) lastResult = result;
      const weaponButtons = modules
        .filter((module) => module.slot === "武器" && unlocked.includes(module.id))
        .map((module) => {
          const weaponTypeLabel = t(module.type === "magnetic" ? "磁能" : "脉冲");
          return '<button type="button" aria-pressed="' + (module.id === weapon.id) + '" class="combat-weapon ' + (module.id === weapon.id ? "is-selected" : "") + '" data-weapon="' + module.id + '"><b>' + module.emoji + ' ' + t(module.name) + '</b><small>' + t("火力 {damage} · {kind}", { damage: module.damage, kind: weaponTypeLabel }) + '</small><em>' + t(module.id === weapon.id ? "已选中 · 用下方攻击按钮开火" : "点击切换为本回合武器") + '</em></button>';
        })
        .join("");

      const skillButtons = energySkills.map((skill) => {
        const countered = counters[skill.id] === enemy.type;
        const resisted = counters[enemy.type] === skill.id;
        const relation = t(countered ? "克制 +25%" : resisted ? "受克 -20%" : "普通伤害");
        return '<button class="combat-action energy-skill ' + skill.id + '" data-action="' + skill.id + '" ' + (energy < skill.cost ? "disabled" : "") + '><b>' + skill.icon + ' ' + t(skill.label) + '</b><small>' + t(skill.detail) + '</small><em>' + t("{cost} 能量 · {relation}", { cost: skill.cost, relation }) + '</em></button>';
      }).join("");

      container.innerHTML = '<div class="combat-screen">' +
        '<header class="combat-header"><div><span class="step-label">' + t("战术战斗 · 第 {n} 次出击", { n: battleNumber }) + '</span><h2>' + t(lastResult ? (lastResult.won ? "侦察机已击退" : "飞船撤出战场") : "敌方锁定中") + '</h2></div><button class="item-choice" id="combat-exit">' + t("返回飞船工坊") + '</button></header>' +
        '<div class="combat-scene"><div class="combat-stars"></div><div class="combat-planet"></div><div class="combat-platform"></div>' +
        '<div class="combat-ship combat-ship-player"><span>🚀</span><small>' + t("我方飞船") + '</small></div>' +
        '<div class="combat-ship combat-ship-enemy"><span>' + (lastResult ? (lastResult.won ? "💥" : "🛸") : "🛸") + '</span><small>' + (lastResult && lastResult.won ? t("已撤退") : t(enemy.name)) + '</small></div>' +
        '<div class="combat-beam"></div><div class="combat-warning">' + t(lastResult ? (lastResult.won ? "目标解除" : "战术撤离") : "⚠ 敌方正在充能") + '</div></div>' +
        '<div class="combat-hud"><section><b>' + t("我方状态") + '</b>' + bar(t("船体"), playerHp, hull.hp, "#56bfda") + bar(t("护盾"), playerShield, Math.max(1, 8 + engine.speed), "#8e9cf0") + bar(t("能量"), energy, 100, "#e7a64d") + '</section><section><b>' + t("敌方状态") + '</b>' + bar(t("侦察机"), enemyHp, enemy.hp, "#e38a78") + bar(t("护盾"), enemyShield, enemy.shield, "#8e9cf0") + '<div class="enemy-element">' + elements[enemy.type].icon + ' ' + t("引力型 · 弱点：生物能") + '</div></section></div>' +
        (lastResult ? '<div class="goal-card combat-result"><b>' + t(lastResult.won ? "🏆 战斗胜利 · 获得 +2 星和齿轮 ×1" : "飞船受损 · 本次没有战利品") + '</b><p>' + t(lastResult.won ? "击退侦察机，战利品已带回工坊。" : "可以调整武器或战术，再次出击。") + '</p></div>' :
        '<div class="combat-controls"><div class="combat-turn"><b>' + t("第 {round} 回合", { round }) + '</b><small>' + t(enemyFrozen ? "侦察机被冻结，趁机行动！" : "侦察机准备发射电磁弹。") + '　' + t("引擎机动 {speed}", { speed: engine.speed }) + '</small></div><div class="counter-wheel">' + t("五行相克：生物 ＞ 引力 ＞ 冷凝 ＞ 热能 ＞ 磁能 ＞ 生物") + '</div><div class="combat-weapon-list"><div class="weapon-selection-note">' + t("先选武器，再点下方攻击按钮开火") + '</div>' + weaponButtons + '</div><div class="combat-actions"><button class="combat-action basic-attack" data-action="basic"><b>' + weapon.emoji + ' ' + t("{name}攻击", { name: t(weapon.name) }) + '</b><small>' + t("造成 {damage} 点伤害；攻击后回复 25 能量", { damage: weapon.damage }) + '</small><em>' + t("已装备武器 · 无需能量") + '</em></button><button class="combat-action evade-action" data-action="evade"><b>🌀 ' + t("机动规避") + '</b><small>' + t("不造成伤害，生成护盾并回复能量") + '</small><em>' + t("回复 18 能量") + '</em></button>' + skillButtons + '</div></div>') +
        '<div class="combat-log"><b>' + t("交战记录") + '</b>' + log.slice(-4).map((line) => '<p>' + formatLog(line) + '</p>').join("") + '</div>' +
        (lastResult ? '<button class="primary-button" id="combat-finish">' + t("返回飞船配置") + '</button>' : '') +
        '</div>';

      container.querySelector("#combat-exit").onclick = exit;
      if (lastResult) {
        container.querySelector("#combat-finish").onclick = exit;
        return;
      }
      container.querySelectorAll("[data-weapon]").forEach((button) => {
        button.onclick = () => {
          sfx("click");
          weapon = modules.find((module) => module.id === button.dataset.weapon);
          loadout.武器 = weapon.id;
          pushLog("已选中{weaponName}；点击下方“{weaponName}攻击”按钮开火。", { weaponName: weapon.name });
          render();
        };
      });
      container.querySelectorAll("[data-action]").forEach((button) => {
        button.onclick = () => takeTurn(button.dataset.action);
      });
    }

    async function takeTurn(action) {
      if (!active || locked || ended) return;
      const skill = energySkills.find((item) => item.id === action);
      if (skill && energy < skill.cost) return;
      locked = true;
      container.querySelectorAll("[data-action], [data-weapon]").forEach((button) => { button.disabled = true; });

      const playerShip = container.querySelector(".combat-ship-player");
      if (action === "evade") {
        sfx("shield");
        playerShip.classList.add("is-evading");
      } else {
        sfx(action === "gravity" ? "shield" : "laser");
        playerShip.classList.add("is-firing");
      }
      await wait(360);
      if (!active) return;

      const frozenBeforeAction = enemyFrozen;
      let damage = 0;
      let attackType = weapon.type === "magnetic" ? "magnetic" : null;
      let energyGain = 0;
      let skipEnemyAttack = false;
      let ignoreShield = false;
      let extraShieldBreak = 0;
      let heal = 0;
      let shieldGain = 0;

      if (action === "basic") {
        damage = weapon.damage;
        attackType = weapon.type === "magnetic" ? "magnetic" : null;
        energyGain = 25;
      } else if (action === "evade") {
        const gain = 6 + engine.speed;
        playerShield = Math.min(8 + engine.speed, playerShield + gain);
        energyGain = 18;
        pushLog("选择机动规避，生成 {shield} 点护盾。", { shield: gain });
      } else {
        energy -= skill.cost;
        damage = skill.damage;
        attackType = skill.id;
        heal = skill.heal || 0;
        shieldGain = skill.shield || 0;
        skipEnemyAttack = !!skill.freeze;
        ignoreShield = false;
        extraShieldBreak = skill.breakShield || 0;
        if (skill.id === "thermal" && enemyFrozen) {
          damage += 5;
          enemyFrozen = false;
          pushLog("热能引爆冻结层，追加 5 点伤害。");
        }
        if (skill.freeze) enemyFrozen = true;
        if (skill.id === "magnetic") {
          const broken = Math.min(enemyShield, extraShieldBreak);
          enemyShield -= broken;
          pushLog("磁能脉冲削减敌方护盾 {broken} 点。", { broken });
        }
      }

      if (damage > 0 && attackType) {
        const multiplier = multiplierFor(attackType);
        damage = Math.round(damage * multiplier);
        if (multiplier > 1) pushLog("{elementName}克制引力型目标，伤害提升。", { elementName: elements[attackType].name });
        if (multiplier < 1) pushLog("引力型目标抵抗{elementName}，伤害降低。", { elementName: elements[attackType].name });
      }

      let absorbed = 0;
      if (damage > 0) {
        if (hasFlameBuff) {
          hasFlameBuff = false;
          if (buffs) buffs.flameShield = false;
          damage += 6;
          pushLog("喷火扇烈焰助威，追加 6 点火焰伤害！");
        }
        if (!ignoreShield) {
          absorbed = Math.min(enemyShield, damage);
          enemyShield -= absorbed;
        }
        enemyHp = Math.max(0, enemyHp - (damage - absorbed));
        pushLog("第 {round} 回合：用{actionName}造成 {damage} 点伤害，敌方护盾吸收 {absorbed}。", {
          round,
          actionName: skill ? skill.label : weapon.name,
          damage,
          absorbed
        });
      }
      playerHp = Math.min(hull.hp, playerHp + heal);
      playerShield = Math.min(8 + engine.speed, playerShield + shieldGain);
      energy = Math.min(100, energy + energyGain);

      if (enemyHp <= 0) {
        ended = true;
        sfx("victory");
        pushLog("侦察机失去动力，战斗结束。");
        onResult({ won: true });
        render({ won: true });
        return;
      }

      const enemyShip = container.querySelector(".combat-ship-enemy");
      if (skipEnemyAttack) {
        enemyFrozen = true;
        pushLog("侦察机被冻结，本回合无法反击；冻结状态持续到下一次行动。");
      } else if (frozenBeforeAction && skill?.id !== "thermal") {
        enemyFrozen = false;
        pushLog("侦察机仍处于冻结状态，无法反击；冻结效果解除。");
      } else {
        enemyFrozen = false;
        enemyShip.classList.add("is-firing");
        await wait(320);
        if (!active) return;
        const rawAttack = Math.max(2, enemy.attack - hull.armor);
        const blocked = Math.min(playerShield, rawAttack);
        playerShield -= blocked;
        playerHp = Math.max(0, playerHp - (rawAttack - blocked));
        pushLog("侦察机反击 {rawAttack} 点，护盾挡下 {blocked} 点。", { rawAttack, blocked });
      }

      if (playerHp <= 0) {
        ended = true;
        sfx("error");
        pushLog("飞船耐久耗尽，自动撤离。");
        onResult({ won: false });
        render({ won: false });
        return;
      }
      round += 1;
      locked = false;
      render();
    }

    unsubscribeLang = window.I18N?.onLangChange(() => {
      if (active) render();
    });

    render(null);
  }

  window.BATTLE_SCENE = { mount };
})();
