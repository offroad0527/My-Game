/* 核心玩法：选择物品、逐步拆解、槽位组装、配方判定与奖励反馈。 */
(() => {
  const data = window.GAME_DATA;
  const state = { itemId: data.items[0].id, disassembled: new Set(), slots: {}, selectedPart: null, discoveries: new Set(), stars: 0 };
  const $ = (id) => document.getElementById(id);
  const item = () => data.items.find((entry) => entry.id === state.itemId);
  const allParts = () => data.items.flatMap((entry) => entry.parts);
  const partById = (id) => allParts().find((part) => part.id === id);

  function render() {
    renderPicker(); renderItem(); renderTray(); renderAssembly(); updateProgress();
  }
  function renderPicker() {
    $("item-picker").innerHTML = data.items.map((entry) =>
      `<button class="item-choice ${entry.id === state.itemId ? "is-active" : ""}" type="button" data-item="${entry.id}" aria-pressed="${entry.id === state.itemId}">${entry.emoji} <span>${entry.name}</span></button>`
    ).join("");
    $("item-picker").querySelectorAll("[data-item]").forEach((button) => button.addEventListener("click", () => {
      state.itemId = button.dataset.item; state.disassembled.clear(); state.slots = {}; state.selectedPart = null;
      $("result-card").hidden = true; render();
    }));
  }
  function renderItem() {
    const current = item();
    const remaining = current.parts.filter((part) => !state.disassembled.has(part.id));
    const removedCount = state.disassembled.size;
    $("item-card").innerHTML = `
      <div class="object-glow"></div><div class="object-emoji">${removedCount === 0 ? current.emoji : removedCount < 2 ? "🧩" : "🛠️"}</div>
      <div class="object-name">${removedCount === 0 ? current.name : removedCount === current.parts.length ? "已完全拆解" : "拆解中…"}</div>
      <div class="object-description">${removedCount === 0 ? current.description : "点下方零件，逐步拆开它。"}</div>
      <div class="part-stack">${remaining.map((part, index) => `<button class="loose-part" type="button" data-part="${part.id}" aria-label="拆下${part.name}" style="--part-index:${index}">${part.emoji}<span>${part.name}</span></button>`).join("") || '<div class="disassembled-note">零件已全部拆下，开始重新组合吧 ✦</div>'}</div>`;
    $("item-card").querySelectorAll("[data-part]").forEach((button) => button.addEventListener("click", () => {
      state.disassembled.add(button.dataset.part); render();
    }));
    $("part-count").textContent = `${state.disassembled.size} / ${current.parts.length}`;
  }
  function renderTray() {
    const parts = allParts().filter((part) => state.disassembled.has(part.id) || Object.values(state.slots).includes(part.id));
    $("part-tray").innerHTML = parts.length ? parts.map((part) => {
      const placed = Object.values(state.slots).includes(part.id);
      return `<button type="button" class="tray-part ${placed ? "is-placed" : ""} ${state.selectedPart === part.id ? "is-selected" : ""}" data-select-part="${part.id}" ${placed ? "disabled" : ""}><span>${part.emoji}</span><b>${part.name}</b><small>${data.partTypes[part.type]}</small></button>`;
    }).join("") : '<div class="empty-tray">拆下的零件会收纳在这里</div>';
    $("part-count").textContent = `${state.disassembled.size} / ${item().parts.length}`;
    $("part-tray").querySelectorAll("[data-select-part]").forEach((button) => button.addEventListener("click", () => { state.selectedPart = button.dataset.selectPart; renderTray(); renderAssembly(); const part = partById(state.selectedPart); $("assembly-progress").textContent = `已选中「${part.name}」，请点亮绿色接口放入`; $("assembly-stage").scrollIntoView({ behavior: "smooth", block: "center" }); }));
  }
  function renderAssembly() {
    $("assembly-stage").innerHTML = item().slots.map((slot) => {
      const id = state.slots[slot.id], part = id && partById(id);
      return `<button type="button" class="assembly-slot ${part ? "has-part" : ""} ${state.selectedPart && partById(state.selectedPart)?.type === slot.type ? "can-place" : ""}" data-slot="${slot.id}">
        <span class="slot-art">${part ? part.emoji : slot.emoji}</span><span class="slot-label">${slot.label}</span><span class="slot-content">${part ? part.name : "点击放入零件"}</span>
      </button>`;
    }).join("");
    $("assembly-stage").querySelectorAll("[data-slot]").forEach((button) => button.addEventListener("pointerup", (event) => {
      event.preventDefault();
      if (!state.selectedPart) { $("assembly-progress").textContent = "先从上方零件区选一个零件，再点绿色接口"; return; }
      const slot = item().slots.find((entry) => entry.id === button.dataset.slot);
      if (partById(state.selectedPart).type !== slot.type) { $("assembly-progress").textContent = `「${partById(state.selectedPart).name}」需要放到「${data.partTypes[partById(state.selectedPart).type]}」接口`; return; }
      const placedPart = partById(state.selectedPart); state.slots[slot.id] = state.selectedPart; state.selectedPart = null;
      $("result-card").hidden = true; render(); $("assembly-progress").textContent = `已将「${placedPart.name}」装入「${slot.label}」`;
    }));
  }
  function updateProgress() {
    const complete = item().slots.every((slot) => Boolean(state.slots[slot.id]));
    const disassembled = state.disassembled.size === item().parts.length;
    $("assembly-progress").textContent = !disassembled ? "先把物品完整拆开" : complete ? "所有接口都装好了，可以启动" : `已安装 ${Object.keys(state.slots).length} / ${item().slots.length} 个零件`;
    $("build-button").disabled = !complete || !disassembled;
  }
  function showResult() {
    const current = item();
    const build = Object.fromEntries(current.slots.map((slot) => [slot.id, state.slots[slot.id]]));
    const secret = data.hiddenRecipes.find((recipe) => Object.keys(recipe.matches).every((slotId) => recipe.matches[slotId] === build[slotId]));
    const correct = Object.keys(current.recipe).every((slotId) => current.recipe[slotId] === build[slotId]);
    const result = secret || (correct ? { title: "完美复原！", description: `${current.name}重新运转起来了，做得真棒。你获得了 1 颗星星。`, emoji: current.emoji, reward: "通关奖励 · 星星 +1", stars: 1 } : { title: "新作品诞生！", description: "这套组合成功启动了。换个零件试试，也许还能发现新的配方。", emoji: "🎨", reward: "创意组装 · 记录已保存", stars: 0 });
    if (secret && !state.discoveries.has(secret.id)) state.discoveries.add(secret.id);
    state.stars += result.stars || 0;
    $("star-count").textContent = state.stars;
    $("discovery-count").textContent = state.discoveries.size ? `已发现 ${state.discoveries.size} 个隐藏配方` : "还没有新发现";
    $("reward-display").innerHTML = `<div class="reward-art">${result.emoji}</div><h3>${result.title}</h3><p>${result.description}</p>`;
    $("result-card").innerHTML = `<span class="result-sparkle">✦</span><div><b>${result.title}</b><span>${result.reward}</span></div>`;
    $("result-card").hidden = false;
  }
  $("build-button").addEventListener("click", showResult);
  $("reset-button").addEventListener("click", () => {
    state.disassembled.clear(); state.slots = {}; state.selectedPart = null;
    $("result-card").hidden = true; render();
  });
  render();
})();
