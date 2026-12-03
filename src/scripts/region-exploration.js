(() => {
  const t = (...args) => (window.t ? window.t(...args) : args[0]);
  const sfx = (name) => window.AUDIO_MANAGER?.play(name);

  function mountCoast({ container, partsPool, onResult }) {
    const DURATION_MS = 24000;
    const startAt = Date.now();
    let pausedAccum = 0;
    let pauseBegin = 0;
    let closed = false;
    let wires = 0;
    const foundParts = [];
    let spots = [];
    let statusState = { key: "趁着退潮快翻找沙滩！在涨潮淹没前点击撤离。" };
    let timer = 0;
    let unsubLang = null;
    let unsubPause = null;

    function refillSpots() {
      const icons = ["🐚", "🪨", "🪵", "🏝️", "🦀", "⚓", "🪙", "🫧", "✨"];
      spots = Array.from({ length: 9 }, (_, idx) => ({
        id: idx,
        icon: icons[(idx + Math.floor(Math.random() * icons.length)) % icons.length],
        opened: false,
        kind: Math.random() < 0.72 ? "wire" : (Math.random() < 0.55 ? "part" : "empty")
      }));
      if (!spots.some((s) => s.kind === "wire")) spots[0].kind = "wire";
    }
    refillSpots();

    function elapsedMs() {
      const now = pauseBegin || Date.now();
      return Math.max(0, now - startAt - pausedAccum);
    }

    function cleanup() {
      closed = true;
      clearInterval(timer);
      unsubLang?.();
      unsubPause?.();
    }

    function finishCoast(success, timeout = false) {
      if (closed) return;
      cleanup();
      if (timeout) {
        const keptWires = Math.floor(wires / 2);
        sfx("error");
        onResult({
          success: false,
          timeout: true,
          wires: keptWires,
          parts: [],
          reasonKey: "涨潮太快！你被海浪拍上岸，只保住了 {kept} 根导线，漂流零件被海浪卷走了。",
          reasonParams: { kept: keptWires }
        });
        return;
      }
      sfx(wires > 0 || foundParts.length > 0 ? "victory" : "click");
      if (wires > 0 || foundParts.length > 0) window.SDK_MANAGER?.happytime?.();
      onResult({
        success: true,
        timeout: false,
        wires,
        parts: foundParts,
        reasonKey: "成功在涨潮前撤离！带回导线 ×{wires} 与漂流零件 ×{parts}。",
        reasonParams: { wires, parts: foundParts.length }
      });
    }

    function render() {
      if (closed) return;
      const pct = Math.min(100, Math.round((elapsedMs() / DURATION_MS) * 100));
      const secLeft = Math.max(0, Math.ceil((DURATION_MS - elapsedMs()) / 1000));
      container.innerHTML =
        '<div class="coast-scene" style="--tide:' + pct + '%">' +
          '<div class="coast-water" aria-hidden="true"><span>🌊🌊🌊</span></div>' +
          '<div class="coast-hud">' +
            '<b>🌊 ' + t("退潮寻宝倒计时：{sec}秒", { sec: secLeft }) + '</b>' +
            '<span>' + t("潮位 {pct}%", { pct }) + '</span>' +
          '</div>' +
          '<div class="tide-meter"><i style="width:' + pct + '%"></i></div>' +
          '<div class="coast-grid">' +
            spots.map((s) =>
              '<button class="coast-spot ' + (s.opened ? "is-opened" : "") + '" data-spot="' + s.id + '" ' + (s.opened ? "disabled" : "") + '>' +
              (s.opened ? (s.kind === "wire" ? "⚡" : s.kind === "part" ? "🧩" : "💧") : s.icon) +
              '</button>'
            ).join("") +
          '</div>' +
        '</div>' +
        '<div class="goal-card"><b>' + t("已搜集：导线 ×{wires} · 漂流零件 ×{parts}", { wires, parts: foundParts.length }) + '</b>' +
        '<p id="coast-status">' + t(statusState.key, statusState.params) + '</p></div>' +
        '<div class="forest-actions">' +
          '<button id="coast-refresh" class="item-choice">' + t("换片沙滩搜寻") + '</button>' +
          '<button id="coast-evac" class="primary-button">' + t("携带战利品撤离") + '</button>' +
        '</div>';

      container.querySelectorAll("[data-spot]").forEach((btn) => {
        btn.onclick = () => {
          if (closed || window.SDK_MANAGER?.isPaused?.()) return;
          const spot = spots.find((s) => s.id === Number(btn.dataset.spot));
          if (!spot || spot.opened) return;
          spot.opened = true;
          if (spot.kind === "wire") {
            wires++;
            sfx("assemble");
            statusState = { key: "在贝壳下发现 1 根导线！" };
          } else if (spot.kind === "part" && partsPool?.length) {
            const p = partsPool[Math.floor(Math.random() * partsPool.length)];
            foundParts.push(p);
            sfx("assemble");
            statusState = { key: "捡到漂流零件：{emoji} {partName}！", params: { emoji: p.emoji, partName: t(p.name) } };
          } else {
            sfx("click");
            statusState = { key: "只有湿漉漉的海沙，继续翻找！" };
          }
          if (spots.every((s) => s.opened)) {
            refillSpots();
          }
          render();
        };
      });

      container.querySelector("#coast-refresh").onclick = () => {
        if (closed || window.SDK_MANAGER?.isPaused?.()) return;
        sfx("click");
        refillSpots();
        statusState = { key: "跑到下一段退潮沙滩继续搜寻！" };
        render();
      };

      container.querySelector("#coast-evac").onclick = () => {
        if (closed || window.SDK_MANAGER?.isPaused?.()) return;
        finishCoast(true, false);
      };
    }

    unsubPause = window.SDK_MANAGER?.onPauseChange?.((paused) => {
      if (paused) {
        pauseBegin = Date.now();
      } else if (pauseBegin) {
        pausedAccum += Date.now() - pauseBegin;
        pauseBegin = 0;
      }
    });
    unsubLang = window.I18N?.onLangChange?.(() => render());

    render();
    timer = setInterval(() => {
      if (closed || window.SDK_MANAGER?.isPaused?.()) return;
      if (elapsedMs() >= DURATION_MS) {
        finishCoast(false, true);
        return;
      }
      render();
    }, 500);

    return { dispose: cleanup };
  }

  function mountRuins({ container, onResult }) {
    const DIRS = ["⬆️", "➡️", "⬇️", "⬅️"];
    let dials = [0, 0, 0, 0];
    let moves = 0;
    let unlocked = false;
    let closed = false;
    let initialDials = [0, 0, 0, 0];
    let statusState = { key: "转动齿轮，让 4 个指示箭头全部朝上（⬆️）即可开启遗迹石门。" };
    let unsubLang = null;

    function rotateAt(arr, index) {
      for (const idx of [index - 1, index, index + 1]) {
        if (idx >= 0 && idx < arr.length) {
          arr[idx] = (arr[idx] + 1) % 4;
        }
      }
    }

    function generatePuzzle() {
      do {
        dials = [0, 0, 0, 0];
        const steps = 3 + Math.floor(Math.random() * 2);
        for (let s = 0; s < steps; s++) {
          rotateAt(dials, Math.floor(Math.random() * 4));
        }
      } while (dials.every((d) => d === 0));
      initialDials = [...dials];
      moves = 0;
    }
    generatePuzzle();

    function cleanup() {
      closed = true;
      unsubLang?.();
    }

    function render() {
      if (closed) return;
      container.innerHTML =
        '<div class="ruins-gate ' + (unlocked ? "is-unlocked" : "") + '">' +
          '<div class="ruins-arch">🏛️ ' + t(unlocked ? "遗迹石门已开启！" : "古代齿轮封印门") + '</div>' +
          '<div class="ruins-gears">' +
            dials.map((dir, i) =>
              '<button class="ruins-gear" data-gear="' + i + '" ' + (unlocked ? "disabled" : "") + ' aria-label="' + t("转动第 {index} 号齿轮", { index: i + 1 }) + '">' +
                '<span class="gear-wheel">⚙️</span>' +
                '<b class="gear-arrow">' + DIRS[dir] + '</b>' +
              '</button>'
            ).join("") +
          '</div>' +
          '<p class="ruins-note">' + t("提示：转动任一齿轮会同时带动相邻齿轮顺时针旋转 90°。") + '</p>' +
        '</div>' +
        '<div class="goal-card"><b>' + t("已调整 {moves} 步", { moves }) + '</b><p id="ruins-status">' + t(statusState.key, statusState.params) + '</p></div>' +
        '<div class="forest-actions">' +
          '<button id="ruins-reset" class="item-choice" ' + (unlocked ? "disabled" : "") + '>' + t("重置机关") + '</button>' +
        '</div>';

      container.querySelectorAll("[data-gear]").forEach((btn) => {
        btn.onclick = () => {
          if (closed || unlocked || window.SDK_MANAGER?.isPaused?.()) return;
          const idx = Number(btn.dataset.gear);
          rotateAt(dials, idx);
          moves++;
          if (dials.every((d) => d === 0)) {
            unlocked = true;
            sfx("victory");
            window.SDK_MANAGER?.happytime?.();
            statusState = { key: "咔哒！齿轮全部对齐，遗迹石门轰然开启！" };
            render();
            setTimeout(() => {
              if (!closed) onResult({ success: true, moves });
            }, 550);
          } else {
            sfx("click");
            statusState = { key: "齿轮啮合转动，继续对齐剩余箭头。" };
            render();
          }
        };
      });

      container.querySelector("#ruins-reset").onclick = () => {
        if (closed || unlocked) return;
        sfx("click");
        dials = [...initialDials];
        moves = 0;
        statusState = { key: "机关已复原，重新尝试对齐 4 个箭头。" };
        render();
      };
    }

    unsubLang = window.I18N?.onLangChange?.(() => render());
    render();
    return { dispose: cleanup };
  }

  window.REGION_EXPLORATION = { mountCoast, mountRuins };
})();
