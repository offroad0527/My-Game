/**
 * Floating island route presentation.
 *
 * Keeps map rendering and player movement visuals outside the main game flow.
 * The game loop supplies the current position; this module handles the scene.
 */
(() => {
  const ROUTE_POINTS = [
    [50, 8], [69, 12], [84, 25], [91, 43],
    [88, 63], [77, 81], [59, 91], [40, 91],
    [22, 82], [10, 65], [9, 44], [20, 23],
  ];
  const TILE_HEIGHTS = [12, 24, 10, 29, 15, 25, 12, 22, 14, 30, 17, 24];

  /**
   * Draw the island once and move the character to the current route node.
   * @param {HTMLElement} container Map board element.
   * @param {object} config Game map data and current location.
   */
  function render(container, { kinds, icons, zoneAt, position, animate = false }) {
    if (!container.dataset.ready) {
      const tiles = kinds.map((kind, index) => {
        const [left, top] = ROUTE_POINTS[index];
        const height = TILE_HEIGHTS[index];
        const depth = Math.round(6 + height / 3);
        const layer = Math.round(3 + top / 10);

        return `
          <div
            class="board-tile"
            id="map-tile-${index}"
            style="left:${left}%;top:${top}%;--tile-rise:${height}px;--tile-depth:${depth}px;--tile-layer:${layer}"
          >
            <b>${String(index + 1).padStart(2, "0")}</b>
            <span>${icons[kind]}</span>
            <small>${kind}</small>
            <em>${zoneAt(index)}</em>
          </div>
        `;
      }).join("");

      container.innerHTML = `
        <div class="map-island" aria-hidden="true"></div>
        <div class="island-center">
          <strong>漂流工坊岛</strong>
          <span>中央工坊</span>
        </div>
        <div class="island-zone zone-forest">🌲 森林</div>
        <div class="island-zone zone-coast">🌊 海岸</div>
        <div class="island-zone zone-ruins">🪨 遗迹</div>
        <div class="route-dashes" aria-hidden="true"></div>
        ${tiles}
        <div id="player-piece" class="player-piece" role="img" aria-label="维修探险员小修">
          <span class="player-name">小修</span>
          <img src="assets/repair-explorer.svg" alt="">
        </div>
      `;
      container.dataset.ready = "1";
    }

    kinds.forEach((kind, index) => {
      const tile = document.getElementById(`map-tile-${index}`);
      tile.classList.toggle("current", index === position);
    });

    const [left, top] = ROUTE_POINTS[position];
    const character = document.getElementById("player-piece");
    character.style.left = `${left}%`;
    character.style.top = `${top}%`;
    character.style.setProperty("--tile-rise", `${TILE_HEIGHTS[position]}px`);

    if (animate) {
      character.classList.remove("is-moving");
      void character.offsetWidth;
      character.classList.add("is-moving");
    }

    container.dataset.position = String(position);
  }

  window.ISLAND_MAP = Object.freeze({
    render,
    stepDuration: 320,
  });
})();
