/* 独立飞船战斗场景：负责回合交互与动画，不耦合地图状态。 */
(() => {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function mount({ container, modules, loadout, unlocked, battleNumber, onExit, onResult }) {
    const enemy = { name: "外星侦察机", hp: 26, shield: 10, attack: 9, weakness: "电弧武器" };
    const hull = modules.find((module) => module.id === loadout.船体);
    const engine = modules.find((module) => module.id === loadout.引擎);
    let weapon = modules.find((module) => module.id === loadout.武器);
    let playerHp = hull.hp;
    let playerShield = 0;
    let enemyHp = enemy.hp;
    let enemyShield = enemy.shield;
    let round = 1;
    let locked = false;
    let ended = false;
    const log = ["侦察机进入射程，正在锁定你的飞船。"];

    function bar(label, value, max, color) {
      const percent = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
      return '<div class="combat-meter"><div><b>' + label + '</b><span>' + value + '/' + max + '</span></div><i><span style="width:' + percent + '%;background:' + color + '"></span></i></div>';
    }

    function render(result) {
      const weaponButtons = modules
        .filter((module) => module.slot === "武器" && unlocked.includes(module.id))
        .map((module) => '<button class="combat-weapon ' + (module.id === weapon.id ? "is-selected" : "") + '" data-weapon="' + module.id + '"><b>' + module.emoji + ' ' + module.name + '</b><small>火力 ' + module.damage + (module.type === "electric" ? " · 克制弱点" : " · 普通伤害") + '</small></button>')
        .join("");

      container.innerHTML = '<div class="combat-screen">' +
        '<header class="combat-header"><div><span class="step-label">战术战斗 · 第 ' + battleNumber + ' 次出击</span><h2>' + (result ? (result.won ? "侦察机已击退" : "飞船撤出战场") : "敌方锁定中") + '</h2></div><button class="item-choice" id="combat-exit">返回飞船工坊</button></header>' +
        '<div class="combat-scene"><div class="combat-stars"></div><div class="combat-planet"></div><div class="combat-platform"></div>' +
        '<div class="combat-ship combat-ship-player"><span>🚀</span><small>我方飞船</small></div>' +
        '<div class="combat-ship combat-ship-enemy"><span>' + (result ? (result.won ? "💥" : "🛸") : "🛸") + '</span><small>' + (result && result.won ? "已撤退" : enemy.name) + '</small></div>' +
        '<div class="combat-beam"></div><div class="combat-warning">' + (result ? (result.won ? "目标解除" : "战术撤离") : "⚠ 敌方正在充能") + '</div></div>' +
        '<div class="combat-hud"><section><b>我方状态</b>' + bar("船体", playerHp, hull.hp, "#56bfda") + bar("护盾", playerShield, Math.max(1, 8 + engine.speed), "#8e9cf0") + '</section><section><b>敌方状态</b>' + bar("侦察机", enemyHp, enemy.hp, "#e38a78") + bar("护盾", enemyShield, enemy.shield, "#8e9cf0") + '</section></div>' +
        (result ? '<div class="goal-card combat-result"><b>' + (result.won ? "🏆 战斗胜利 · 获得 +2 星和齿轮 ×1" : "飞船受损 · 本次没有战利品") + '</b><p>' + (result.won ? "击退侦察机，战利品已带回工坊。" : "可以调整武器或战术，再次出击。") + '</p></div>' :
        '<div class="combat-controls"><div class="combat-turn"><b>第 ' + round + ' 回合</b><small>侦察机准备发射电磁弹。选择武器和行动：</small></div><div class="combat-weapon-list">' + weaponButtons + '</div><div class="combat-actions"><button class="combat-action" data-action="strike"><b>🎯 精准打击</b><small>全额武器伤害；电弧炮额外克制护盾</small></button><button class="combat-action" data-action="disrupt"><b>📡 干扰推进器</b><small>造成部分伤害，削弱敌方本回合反击</small></button><button class="combat-action" data-action="evade"><b>🌀 机动规避</b><small>放弃攻击，生成护盾抵挡本回合反击</small></button></div></div>') +
        '<div class="combat-log"><b>交战记录</b>' + log.slice(-4).map((line) => '<p>' + line + '</p>').join("") + '</div>' +
        (result ? '<button class="primary-button" id="combat-finish">返回飞船配置</button>' : '') +
        '</div>';

      container.querySelector("#combat-exit").onclick = onExit;
      if (result) {
        container.querySelector("#combat-finish").onclick = onExit;
        return;
      }
      container.querySelectorAll("[data-weapon]").forEach((button) => {
        button.onclick = () => {
          weapon = modules.find((module) => module.id === button.dataset.weapon);
          loadout.武器 = weapon.id;
          render();
        };
      });
      container.querySelectorAll("[data-action]").forEach((button) => {
        button.onclick = () => takeTurn(button.dataset.action);
      });
    }

    async function takeTurn(action) {
      if (locked || ended) return;
      locked = true;
      const playerShip = container.querySelector(".combat-ship-player");
      const enemyShip = container.querySelector(".combat-ship-enemy");
      if (action !== "evade") playerShip.classList.add("is-firing");
      else playerShip.classList.add("is-evading");
      await wait(360);

      let damage = weapon.damage + (engine.speed >= 4 ? 2 : 0);
      if (action === "disrupt") damage = Math.round(damage * 0.6);
      if (weapon.type === "electric") damage = Math.round(damage * 1.5);
      if (action === "evade") damage = 0;

      const shieldDamage = Math.min(enemyShield, damage);
      enemyShield -= shieldDamage;
      enemyHp = Math.max(0, enemyHp - (damage - shieldDamage));
      if (action === "evade") {
        playerShield = Math.min(8 + engine.speed, playerShield + 6 + engine.speed);
        log.push("你选择机动规避，生成 " + (6 + engine.speed) + " 点护盾。");
      } else {
        log.push("第 " + round + " 回合：用" + weapon.name + "造成 " + damage + " 点伤害（敌方护盾吸收 " + shieldDamage + "）。");
      }

      if (enemyHp <= 0) {
        ended = true;
        log.push("侦察机失去动力，战斗结束。");
        onResult({ won: true });
        render({ won: true });
        return;
      }

      enemyShip.classList.add("is-firing");
      await wait(320);
      const tacticGuard = action === "disrupt" ? 4 : 0;
      const rawAttack = Math.max(2, enemy.attack - hull.armor - tacticGuard);
      const absorbed = Math.min(playerShield, rawAttack);
      playerShield -= absorbed;
      playerHp = Math.max(0, playerHp - (rawAttack - absorbed));
      log.push("侦察机反击 " + rawAttack + " 点，护盾挡下 " + absorbed + " 点。");

      if (playerHp <= 0) {
        ended = true;
        log.push("飞船耐久耗尽，自动撤离。");
        onResult({ won: false });
        render({ won: false });
        return;
      }
      round += 1;
      locked = false;
      render();
    }

    render();
  }

  window.BATTLE_SCENE = { mount };
})();
