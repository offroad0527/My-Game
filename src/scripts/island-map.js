/**
 * Floating island route presentation.
 *
 * Keeps scene art and map movement visuals separate from the game rules.
 * The route tiles stay interactive HTML elements above a responsive SVG scene.
 */
(() => {
  const t = (...args) => (window.t ? window.t(...args) : args[0]);
  const ROUTE_POINTS = [
    [18, 28], [39, 26], [61, 25], [82, 28],
    [84, 42], [64, 64], [82, 72], [61, 75],
    [39, 75], [18, 72], [16, 58], [16, 40],
  ];
  const TILE_ELEVATIONS = [22, 50, 18, 42, 12, 56, 26, 46, 16, 16, 24, 14];

  // The artwork is an original light 2.5D vector scene, not a flattened map image.
  const ISLAND_ART = [
    '<svg class="island-scene-art" viewBox="0 0 600 620" preserveAspectRatio="none" aria-hidden="true">',
    '<defs>',
    '<linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a7b5ef"/><stop offset=".52" stop-color="#83c8df"/><stop offset="1" stop-color="#d8b9e5"/></linearGradient>',
    '<linearGradient id="grass" x1=".15" y1="0" x2=".85" y2="1"><stop stop-color="#c8e99b"/><stop offset=".52" stop-color="#8fd29a"/><stop offset="1" stop-color="#58a99b"/></linearGradient>',
    '<linearGradient id="rock" x1=".2" y1="0" x2=".8" y2="1"><stop stop-color="#716e9f"/><stop offset=".48" stop-color="#4d5988"/><stop offset="1" stop-color="#293b67"/></linearGradient>',
    '<linearGradient id="wing" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e8f5d2"/><stop offset="1" stop-color="#68a8b9"/></linearGradient>',
    '<linearGradient id="sail" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff8dc"/><stop offset="1" stop-color="#d9e7dd"/></linearGradient>',
    '<filter id="island-shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#28395c" flood-opacity=".4"/></filter>',
    '</defs>',
    '<rect width="600" height="620" fill="url(#sky)"/>',
    '<g fill="#fff" opacity=".3"><ellipse cx="85" cy="124" rx="64" ry="21"/><ellipse cx="511" cy="160" rx="73" ry="24"/><ellipse cx="525" cy="492" rx="94" ry="24"/><ellipse cx="100" cy="518" rx="84" ry="20"/></g>',
    // swept stabilizer wings and rigging
    '<g filter="url(#island-shadow)" stroke="#557d98" stroke-width="4" stroke-linejoin="round"><path d="M190 322 48 250 101 337 185 371Z" fill="url(#wing)"/><path d="m412 316 143-92-35 108-89 43Z" fill="url(#wing)"/><path d="m72 263 93 59M528 240l-91 73" fill="none" stroke="#f7f4d9" stroke-width="3"/><path d="m104 284 54 35m363-68-55 43" fill="none" stroke="#7fb8bc" stroke-width="2"/></g>',
    // canvas sails, masts, and cables
    '<g stroke="#506e81" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M156 301 149 114M150 169 96 220M150 219 202 260" fill="none"/><path d="M147 122 103 212 147 195Z" fill="url(#sail)"/><path d="M155 139 198 241 155 218Z" fill="#f4c88a"/><path d="m149 188-63 55m69-14 70 45" fill="none" stroke="#d9e6dc" stroke-width="2"/><path d="M431 318 452 187M450 221 505 265M448 254 401 281" fill="none"/><path d="m452 193 45 72-47-14Z" fill="url(#sail)"/><path d="m445 216-42 65 43-16Z" fill="#b5d9e7"/></g>',
    // jagged floating rock underside with large stone facets
    '<g filter="url(#island-shadow)" stroke="#33466f" stroke-width="2" stroke-linejoin="round"><path d="M76 354 117 322 159 337 200 308 246 325 291 302 335 324 382 305 426 330 474 320 520 353 512 403 480 432 463 483 425 469 394 524 354 493 323 553 286 500 249 554 221 493 184 524 165 476 126 481 119 434 87 407Z" fill="url(#rock)"/><path d="m76 354 82-17 21 78-54 66-6-47-32-27Z" fill="#6171a0"/><path d="m158 337 88-12 12 85-79 5Z" fill="#536795"/><path d="m246 325 89-1 4 82-81 4Z" fill="#6573a3"/><path d="m335 324 91 6-22 82-65-6Z" fill="#4b5d8c"/><path d="m426 330 94 23-40 79-76-20Z" fill="#596797"/><path d="m125 434 53-16 6 106-19-48-39 5Z" fill="#394d7c"/><path d="m258 398 81 8-16 147-37-53-28 54-8-68Z" fill="#344873"/><path d="m404 412 76 20-17 51-38-14-31 55-31-31Z" fill="#3c507c"/><path d="m198 309 48 16-39 74-27-4Z" fill="#7f86ad" opacity=".7"/><path d="m382 305 44 25-61 76-27-1Z" fill="#7b83ac" opacity=".65"/></g>',
    // layered grassy terraces on top of the rock
    '<g filter="url(#island-shadow)" stroke="#548b75" stroke-width="3" stroke-linejoin="round"><path d="M68 344 107 296 158 278 204 258 271 250 328 260 392 269 463 288 520 326 536 365 506 403 469 422 421 433 366 450 308 438 251 451 197 430 142 438 96 410 69 381Z" fill="url(#grass)"/><path d="m89 363 67-38 39 18-26 61-70 11Z" fill="#b2dc91"/><path d="m354 300 94-5 47 36-39 43-73-12Z" fill="#a7d58c"/><path d="m204 395 95-32 94 35-25 43-100 17-77-26Z" fill="#65b9a0"/><path d="m110 398 51-31 30 40-12 28-42 3Z" fill="#75bd89"/><path d="m446 379 56-18 4 42-37 19-44 11Z" fill="#58a8a0"/></g>',
    // mountain ridge, tiny workshop, trees, and a wooden dock
    '<g stroke="#617d6c" stroke-width="2" stroke-linejoin="round"><path d="m209 276 27-63 25 36 22-71 31 83 25-44 27 66-67 18-70-9Z" fill="#829b8d"/><path d="m236 213 25 36-18 4Zm25 36 22-71 13 42-19 40Zm44-29 7 41 34 14-38-5Z" fill="#d2e0cf"/><path d="M300 279v-49l22-18 23 18v58Z" fill="#8d786b"/><path d="m296 231 26-23 27 23Z" fill="#f2cb80"/><rect x="307" y="245" width="9" height="14" rx="2" fill="#e7e9be"/><rect x="328" y="245" width="9" height="14" rx="2" fill="#e7e9be"/><path d="m105 334 12-34 13 34Zm-4 16 16-43 17 43Zm367-27 12-34 13 34Zm-9 16 18-43 18 43Z" fill="#3e806d"/><path d="m173 386 62 20m-53-27 64 20m-42-29v51m-15-23h54" fill="none" stroke="#8c654b" stroke-width="5"/><path d="m413 374 45-16m-39 26 47-16m-31-15v38" fill="none" stroke="#8c654b" stroke-width="4"/></g>',
    '<path d="M116 414c24 12 33 10 54 2m278 4c19-8 31-14 48-12" fill="none" stroke="#e9f9ea" stroke-width="5" opacity=".8"/>',
    '</svg>',
  ].join("");

  function buildRoutePath(container) {
    const scale = 1000 / container.clientHeight;
    const points = ROUTE_POINTS.map(([x, y], index) => {
      const raisedY = y * 10 - (TILE_ELEVATIONS[index] * scale);
      return (x * 10) + "," + raisedY;
    });
    return "M " + points.join(" L ") + " Z";
  }

  /**
   * Draw the island once and move the character to the current route node.
   * @param {HTMLElement} container Map board element.
   * @param {object} config Game map data and current location.
   */
  function render(container, { kinds, icons, zoneAt, position, animate = false }) {
    if (!container.dataset.ready) {
      const tiles = kinds.map((kind, index) => {
        const [left, top] = ROUTE_POINTS[index];
        const elevation = TILE_ELEVATIONS[index];
        const depth = Math.round(8 + elevation / 5);
        const layer = Math.round(12 + top);

        return '<div class="board-tile" id="map-tile-' + index +
          '" style="left:' + left + '%;top:' + top + '%;--tile-rise:' +
          elevation + 'px;--tile-depth:' + depth + 'px;--tile-layer:' + layer + '">' +
          '<b>' + String(index + 1).padStart(2, "0") + '</b>' +
          '<span>' + icons[kind] + '</span>' +
          '<small>' + t(kind) + '</small>' +
          '<em>' + t(zoneAt(index)) + '</em>' +
          '</div>';
      }).join("");

      const routePath = buildRoutePath(container);
      container.innerHTML = ISLAND_ART +
        '<svg class="island-route-art" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">' +
          '<path class="island-route-shadow" d="' + routePath + '"/>' +
          '<path class="island-route-line" d="' + routePath + '"/>' +
        '</svg>' +
        '<div class="island-center"><strong>' + t('漂流工坊岛') + '</strong><span>' + t('中央工坊') + '</span></div>' +
        '<div class="island-zone zone-forest">🌲 ' + t('森林') + '</div>' +
        '<div class="island-zone zone-coast">🌊 ' + t('海岸') + '</div>' +
        '<div class="island-zone zone-ruins">🪨 ' + t('遗迹') + '</div>' +
        tiles +
        '<div id="player-piece" class="player-piece" role="img" aria-label="' + t('维修探险员小修') + '">' +
          '<span class="player-name">' + t('小修') + '</span><img src="assets/repair-explorer.svg" alt="">' +
        '</div>';
      container.dataset.ready = "1";
    }

    kinds.forEach((kind, index) => {
      const tile = document.getElementById("map-tile-" + index);
      tile.classList.toggle("current", index === position);
    });

    const [left, top] = ROUTE_POINTS[position];
    const character = document.getElementById("player-piece");
    character.style.left = left + "%";
    character.style.top = top + "%";
    character.style.setProperty("--tile-rise", TILE_ELEVATIONS[position] + "px");

    if (animate) {
      character.classList.remove("is-moving");
      void character.offsetWidth;
      character.classList.add("is-moving");
    }

    container.dataset.position = String(position);
  }

  window.ISLAND_MAP = Object.freeze({
    render,
    stepDuration: 360,
  });
})();
