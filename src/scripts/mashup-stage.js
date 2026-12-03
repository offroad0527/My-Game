/* 立体感工坊混搭动态展示台：三段式碰撞组装演出 + 成品表情与粒子系统。 */
(() => {
  const t = (...args) => (window.t ? window.t(...args) : args[0]);
  const sfx = (name) => window.AUDIO_MANAGER?.play(name);

  const W = 380;
  const H = 220;

  const ATTR_COLORS = {
    chili: "#f06438",
    rocket: "#3db9f5",
    spring: "#62cf7c",
    magnet: "#5c92f0",
    ice: "#76e0f5",
    disco: "#e673d6"
  };

  function mount({ container }) {
    container.innerHTML =
      '<div class="mashup-stage-wrap">' +
        '<canvas class="mashup-canvas" width="' + W + '" height="' + H + '" aria-label="' + t("奇葩混搭动态展示台") + '"></canvas>' +
        '<span class="mashup-stage-hint" id="mashup-stage-hint">' + t("点击实验台可互动逗弄成品") + '</span>' +
      '</div>';

    const canvas = container.querySelector(".mashup-canvas");
    const ctx = canvas.getContext("2d");
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    resizeCanvas();

    let mode = "preview"; // preview | collide | showcase
    let previewItem = "fan";
    let previewPart = "chili";
    let activeResult = null;
    let animStart = performance.now();
    let pokeUntil = 0;
    let shake = 0;
    let particles = [];
    let raf = 0;
    let disposed = false;

    const spawn = (p) => {
      if (particles.length < 110) particles.push(p);
    };

    function emitBurst(cx, cy, color, count = 20) {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 1.4 + Math.random() * 3.4;
        spawn({
          kind: "spark",
          x: cx,
          y: cy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 0.8,
          r: 2.2 + Math.random() * 2.5,
          life: 1,
          decay: 0.025 + Math.random() * 0.02,
          color
        });
      }
    }

    function emitProductParticles(partId, cx, cy, itemId) {
      if (partId === "chili") {
        // 浓密灰黑冒烟 + 火花（暴躁闹钟更旺）
        const smokeCount = itemId === "alarm" ? 2 : 1;
        for (let i = 0; i < smokeCount; i++) {
          if (Math.random() < 0.72) {
            spawn({
              kind: "smoke",
              x: cx + (Math.random() - 0.5) * 38,
              y: cy - 30 + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 0.55,
              vy: -0.9 - Math.random() * 0.9,
              r: 6 + Math.random() * 7,
              life: 1,
              decay: 0.014 + Math.random() * 0.008,
              color: Math.random() < 0.45 ? "#2e3138" : "#565b66"
            });
          }
        }
        if (itemId === "fan") {
          for (let i = 0; i < 2; i++) {
            spawn({
              kind: "flame",
              x: cx + 24,
              y: cy - 6 + (Math.random() - 0.5) * 20,
              vx: 2.6 + Math.random() * 2.4,
              vy: (Math.random() - 0.5) * 0.75,
              r: 6 + Math.random() * 5,
              life: 1,
              decay: 0.045,
              color: Math.random() < 0.45 ? "#ffe373" : "#ff6b2b"
            });
          }
        } else if (Math.random() < 0.55) {
          spawn({
            kind: "spark",
            x: cx + (Math.random() - 0.5) * 44,
            y: cy - 10 + (Math.random() - 0.5) * 24,
            vx: (Math.random() - 0.5) * 1.4,
            vy: -1.4 - Math.random() * 1.4,
            r: 2 + Math.random() * 2,
            life: 1,
            decay: 0.032,
            color: Math.random() < 0.5 ? "#ffcf4d" : "#ff5722"
          });
        }
      } else if (partId === "rocket") {
        spawn({
          kind: "flame",
          x: cx - 10 + (Math.random() - 0.5) * 8,
          y: cy + 28,
          vx: (Math.random() - 0.5) * 0.6,
          vy: 2.1 + Math.random() * 1.4,
          r: 5 + Math.random() * 4,
          life: 1,
          decay: 0.055,
          color: Math.random() < 0.5 ? "#9bf3ff" : "#35a7ff"
        });
        spawn({
          kind: "flame",
          x: cx + 10 + (Math.random() - 0.5) * 8,
          y: cy + 28,
          vx: (Math.random() - 0.5) * 0.6,
          vy: 2.1 + Math.random() * 1.4,
          r: 5 + Math.random() * 4,
          life: 1,
          decay: 0.055,
          color: Math.random() < 0.5 ? "#9bf3ff" : "#35a7ff"
        });
      } else if (partId === "spring") {
        if (Math.random() < 0.35) {
          spawn({
            kind: "sweat",
            x: cx + (Math.random() < 0.5 ? -28 : 28),
            y: cy - 22,
            vx: (Math.random() < 0.5 ? -1.1 : 1.1),
            vy: -1.2 - Math.random() * 0.7,
            r: 3.2,
            life: 1,
            decay: 0.035,
            color: "#7be0ff"
          });
        }
      } else if (partId === "ice") {
        if (Math.random() < 0.45) {
          spawn({
            kind: "snow",
            x: cx + (Math.random() - 0.5) * 76,
            y: cy - 42,
            vx: (Math.random() - 0.5) * 0.5,
            vy: 0.6 + Math.random() * 0.6,
            r: 2.2 + Math.random() * 2,
            life: 1,
            decay: 0.018,
            color: "#dbf9ff"
          });
        }
      } else if (partId === "magnet") {
        if (Math.random() < 0.35) {
          const a = Math.random() * Math.PI * 2;
          spawn({
            kind: "spark",
            x: cx + Math.cos(a) * 42,
            y: cy + Math.sin(a) * 28,
            vx: -Math.cos(a) * 0.9,
            vy: -Math.sin(a) * 0.9,
            r: 2.4,
            life: 1,
            decay: 0.04,
            color: "#7ee8ff"
          });
        }
      } else if (partId === "disco") {
        if (Math.random() < 0.5) {
          const cols = ["#ff68b4", "#ffd54f", "#64ffda", "#7c9bff"];
          spawn({
            kind: "confetti",
            x: cx + (Math.random() - 0.5) * 90,
            y: cy - 55,
            vx: (Math.random() - 0.5) * 1.1,
            vy: 0.9 + Math.random() * 0.9,
            r: 3.2,
            life: 1,
            decay: 0.016,
            color: cols[Math.floor(Math.random() * cols.length)]
          });
        }
      }
    }

    function drawBackground(time, glowColor) {
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 16, W * 0.5, H * 0.5, W * 0.72);
      bg.addColorStop(0, "#294666");
      bg.addColorStop(1, "#132236");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Blueprint grid
      ctx.strokeStyle = "rgba(155, 205, 240, 0.08)";
      ctx.lineWidth = 1;
      for (let x = 20; x < W; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 20; y < H; y += 24) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      // Spotlight beam
      const spot = ctx.createLinearGradient(W * 0.5, 0, W * 0.5, H * 0.88);
      spot.addColorStop(0, "rgba(255, 248, 220, 0.16)");
      spot.addColorStop(1, "rgba(255, 248, 220, 0)");
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.moveTo(W * 0.34, 0);
      ctx.lineTo(W * 0.66, 0);
      ctx.lineTo(W * 0.82, H * 0.88);
      ctx.lineTo(W * 0.18, H * 0.88);
      ctx.closePath();
      ctx.fill();

      // Disco sweeping beams
      if (mode === "showcase" && activeResult?.part?.id === "disco") {
        const beamCols = ["rgba(255,95,180,0.18)", "rgba(95,230,255,0.18)", "rgba(255,220,90,0.18)"];
        beamCols.forEach((c, idx) => {
          ctx.save();
          ctx.translate(W * 0.5, 16);
          ctx.rotate(Math.sin(time * 2.4 + idx * 2.1) * 0.65);
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.lineTo(54, 210); ctx.lineTo(-54, 210);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
      }

      // 3D turntable pedestal
      const px = W * 0.5;
      const py = H * 0.79;
      ctx.fillStyle = "rgba(5, 12, 22, 0.45)";
      ctx.beginPath(); ctx.ellipse(px, py + 19, 98, 20, 0, 0, Math.PI * 2); ctx.fill();

      const rim = ctx.createLinearGradient(px - 88, py, px + 88, py);
      rim.addColorStop(0, "#4a6178");
      rim.addColorStop(0.5, "#7e99b3");
      rim.addColorStop(1, "#3b4e63");
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.moveTo(px - 86, py);
      ctx.lineTo(px - 86, py + 15);
      ctx.ellipse(px, py + 15, 86, 17, 0, Math.PI, 0, true);
      ctx.lineTo(px + 86, py);
      ctx.closePath();
      ctx.fill();

      const top = ctx.createRadialGradient(px - 18, py - 5, 8, px, py, 86);
      top.addColorStop(0, "#a8bfd4");
      top.addColorStop(1, "#5c748c");
      ctx.fillStyle = top;
      ctx.beginPath(); ctx.ellipse(px, py, 86, 17, 0, 0, Math.PI * 2); ctx.fill();

      // Glowing ring
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2.5 + Math.sin(time * 4) * 0.7;
      ctx.beginPath(); ctx.ellipse(px, py, 74, 13, 0, 0, Math.PI * 2); ctx.stroke();
    }

    function drawFace(x, y, partId, time, isAngryAlarm) {
      ctx.save();
      ctx.translate(x, y);
      if (partId === "chili") {
        // 暴躁皱眉表情 + 咬牙抖动
        const gritX = Math.sin(time * 44) * 1.2;
        ctx.strokeStyle = "#2b0d08";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        // Angry slanted eyebrows
        ctx.beginPath();
        ctx.moveTo(-14, -7); ctx.lineTo(-4, -3);
        ctx.moveTo(14, -7); ctx.lineTo(4, -3);
        ctx.stroke();
        // Glowing fierce eyes
        ctx.fillStyle = "#fff6a8";
        ctx.beginPath(); ctx.arc(-9, -1, 3.2, 0, Math.PI * 2); ctx.arc(9, -1, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#9e1406";
        ctx.beginPath(); ctx.arc(-8.5, -1, 1.5, 0, Math.PI * 2); ctx.arc(8.5, -1, 1.5, 0, Math.PI * 2); ctx.fill();
        // Gritted teeth mouth
        ctx.fillStyle = "#fffdf5";
        ctx.strokeStyle = "#2b0d08";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-11 + gritX, 5, 22, 8, 3);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-4 + gritX, 5); ctx.lineTo(-4 + gritX, 13);
        ctx.moveTo(4 + gritX, 5); ctx.lineTo(4 + gritX, 13);
        ctx.moveTo(-11 + gritX, 9); ctx.lineTo(11 + gritX, 9);
        ctx.stroke();

        // Pulsing anger vein mark 💢
        const s = 0.85 + Math.sin(time * 12) * 0.16;
        ctx.save();
        ctx.translate(isAngryAlarm ? 26 : 22, -24);
        ctx.scale(s, s);
        ctx.strokeStyle = "#ff3b30";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-5, -2); ctx.lineTo(-1, -1); ctx.lineTo(-2, -5);
        ctx.moveTo(5, 2); ctx.lineTo(1, 1); ctx.lineTo(2, 5);
        ctx.moveTo(-5, 2); ctx.lineTo(-1, 1); ctx.lineTo(-2, 5);
        ctx.moveTo(5, -2); ctx.lineTo(1, -1); ctx.lineTo(2, -5);
        ctx.stroke();
        ctx.restore();
      } else if (partId === "spring") {
        // Panicked wide eyes + wavy mouth
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#22343c";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(-9, -2, 4.4, 0, Math.PI * 2); ctx.arc(9, -2, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#18242b";
        const px = Math.sin(time * 9) * 1.2;
        ctx.beginPath(); ctx.arc(-9 + px, -2, 1.8, 0, Math.PI * 2); ctx.arc(9 + px, -2, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, 8, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      } else if (partId === "ice") {
        // Shivering eyes + chattering teeth
        ctx.strokeStyle = "#154659";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, -3); ctx.lineTo(-6, -1); ctx.lineTo(-12, 1);
        ctx.moveTo(12, -3); ctx.lineTo(6, -1); ctx.lineTo(12, 1);
        ctx.stroke();
        ctx.fillStyle = "#e6fbff";
        ctx.beginPath(); ctx.roundRect(-8, 5 + Math.sin(time * 36) * 0.9, 16, 6, 2); ctx.fill();
      } else if (partId === "disco") {
        // Cool shades + grin
        ctx.fillStyle = "#191c2b";
        ctx.strokeStyle = "#ffd54f";
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-16, -6, 14, 9, 2); ctx.roundRect(2, -6, 14, 9, 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(2, -2); ctx.stroke();
        ctx.strokeStyle = "#fff";
        ctx.beginPath(); ctx.arc(0, 6, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      } else if (partId === "magnet") {
        // Hypnotized dizzy eyes
        ctx.strokeStyle = "#1a3b5c";
        ctx.lineWidth = 1.8;
        [-8, 8].forEach((ex) => {
          ctx.beginPath();
          ctx.arc(ex, -2, 4, 0, Math.PI * 1.5);
          ctx.stroke();
        });
        ctx.beginPath(); ctx.moveTo(-6, 7); ctx.lineTo(0, 5); ctx.lineTo(6, 7); ctx.stroke();
      } else {
        // Rocket / default determined grin
        ctx.fillStyle = "#1b2c3b";
        ctx.beginPath(); ctx.arc(-8, -2, 2.5, 0, Math.PI * 2); ctx.arc(8, -2, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#1b2c3b";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 4, 7, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      }
      ctx.restore();
    }

    function drawContraption(cx, cy, time, itemId, partId) {
      ctx.save();
      let ox = cx;
      let oy = cy;
      let rot = 0;

      if (partId === "chili" && itemId === "alarm") {
        ox += Math.sin(time * 48) * 2.5;
        oy += Math.cos(time * 41) * 1.5;
      } else if (partId === "spring") {
        const hop = Math.abs(Math.sin(time * 6.5));
        oy -= hop * 24;
        rot = Math.sin(time * 6.5) * 0.08;
      } else if (partId === "rocket") {
        oy -= 14 + Math.sin(time * 8) * 3.5;
        ox += Math.sin(time * 32) * 0.9;
      } else if (partId === "ice") {
        ox += Math.sin(time * 36) * 0.8;
      }

      if (performance.now() < pokeUntil) {
        const k = (pokeUntil - performance.now()) / 280;
        ctx.translate(ox, oy);
        ctx.scale(1 + k * 0.14, 1 - k * 0.12);
        ctx.rotate(Math.sin(k * 16) * 0.1);
        ctx.translate(-ox, -oy);
      } else {
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.translate(-ox, -oy);
      }

      const tint = ATTR_COLORS[partId] || "#9bc5d8";

      // Spring legs if spring attribute
      if (partId === "spring") {
        ctx.strokeStyle = "#c9d9e6";
        ctx.lineWidth = 2.6;
        [-14, 14].forEach((lx) => {
          ctx.beginPath();
          ctx.moveTo(ox + lx, oy + 20);
          for (let i = 1; i <= 5; i++) {
            ctx.lineTo(ox + lx + (i % 2 ? 6 : -6), oy + 20 + i * 3.5);
          }
          ctx.stroke();
        });
      }

      // Rocket boosters if rocket attribute
      if (partId === "rocket") {
        [-13, 13].forEach((nx) => {
          ctx.fillStyle = "#5c6d80";
          ctx.beginPath();
          ctx.moveTo(ox + nx - 6, oy + 18);
          ctx.lineTo(ox + nx + 6, oy + 18);
          ctx.lineTo(ox + nx + 9, oy + 28);
          ctx.lineTo(ox + nx - 9, oy + 28);
          ctx.closePath();
          ctx.fill();
        });
      }

      // Draw Base Item 3D-shaded body
      if (itemId === "alarm") {
        // Twin bells
        const rattle = partId === "chili" ? Math.sin(time * 52) * 3.2 : Math.sin(time * 18) * 1.2;
        [-21, 21].forEach((bx, idx) => {
          ctx.save();
          ctx.translate(ox + bx, oy - 24 + (idx ? rattle : -rattle));
          ctx.fillStyle = partId === "chili" ? "#ff5238" : "#f2c14e";
          ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0); ctx.closePath(); ctx.fill();
          ctx.restore();
        });
        // Body sphere with 3D gradient
        const bodyG = ctx.createRadialGradient(ox - 10, oy - 12, 5, ox, oy, 32);
        if (partId === "chili") {
          bodyG.addColorStop(0, "#ff7854");
          bodyG.addColorStop(0.6, "#db3222");
          bodyG.addColorStop(1, "#7c110a");
        } else if (partId === "ice") {
          bodyG.addColorStop(0, "#d4fbff");
          bodyG.addColorStop(1, "#4aa4c4");
        } else {
          bodyG.addColorStop(0, "#fff2cf");
          bodyG.addColorStop(0.7, "#e88a68");
          bodyG.addColorStop(1, "#a64c38");
        }
        ctx.fillStyle = bodyG;
        ctx.beginPath(); ctx.arc(ox, oy, 29, 0, Math.PI * 2); ctx.fill();
        // Dial plate
        ctx.fillStyle = partId === "chili" ? "#ffe3dc" : "#fffcf2";
        ctx.beginPath(); ctx.arc(ox, oy, 22, 0, Math.PI * 2); ctx.fill();
        // Wild clock hands behind face
        ctx.strokeStyle = "rgba(70,40,35,0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(time * 9) * 14, oy + Math.sin(time * 9) * 14);
        ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(-time * 4) * 10, oy + Math.sin(-time * 4) * 10);
        ctx.stroke();
        drawFace(ox, oy + 1, partId, time, partId === "chili");
      } else if (itemId === "fan") {
        // Stand
        ctx.fillStyle = "#566a7d";
        ctx.fillRect(ox - 6, oy + 14, 12, 16);
        ctx.beginPath(); ctx.ellipse(ox, oy + 30, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
        // Fan cage
        const fanG = ctx.createRadialGradient(ox - 10, oy - 12, 4, ox, oy - 4, 30);
        fanG.addColorStop(0, partId === "chili" ? "#ff946b" : "#bce6f5");
        fanG.addColorStop(1, partId === "chili" ? "#a6311d" : "#447a96");
        ctx.fillStyle = fanG;
        ctx.beginPath(); ctx.arc(ox, oy - 4, 28, 0, Math.PI * 2); ctx.fill();
        // Spinning blades
        ctx.save();
        ctx.translate(ox, oy - 4);
        ctx.rotate(time * 18);
        ctx.fillStyle = "rgba(255,255,255,0.72)";
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath(); ctx.ellipse(11, 0, 10, 4.5, 0.25, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        drawFace(ox, oy - 3, partId, time, false);
      } else if (itemId === "toaster") {
        // Launching toast slice
        const toastLift = partId === "rocket" ? 16 + Math.sin(time * 7) * 5 : Math.max(0, Math.sin(time * 4)) * 9;
        ctx.fillStyle = "#e7b16a";
        ctx.strokeStyle = "#8a5724";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(ox - 16, oy - 28 - toastLift, 32, 22, 6);
        ctx.fill(); ctx.stroke();
        // Chrome body
        const tg = ctx.createLinearGradient(ox - 28, oy - 14, ox + 28, oy + 22);
        tg.addColorStop(0, partId === "chili" ? "#ff8866" : "#eef5fa");
        tg.addColorStop(0.5, partId === "chili" ? "#d9452b" : "#b8cad9");
        tg.addColorStop(1, partId === "chili" ? "#8a2214" : "#6c8094");
        ctx.fillStyle = tg;
        ctx.beginPath(); ctx.roundRect(ox - 28, oy - 12, 56, 36, 10); ctx.fill();
        drawFace(ox, oy + 6, partId, time, false);
      } else if (itemId === "lamp") {
        // Light beam
        ctx.fillStyle = partId === "disco"
          ? `hsla(${(time * 120) % 360}, 90%, 68%, 0.25)`
          : partId === "ice" ? "rgba(155, 240, 255, 0.24)" : "rgba(255, 232, 138, 0.26)";
        ctx.beginPath();
        ctx.moveTo(ox - 10, oy - 10);
        ctx.lineTo(ox + 22, oy - 10);
        ctx.lineTo(ox + 48, oy + 36);
        ctx.lineTo(ox - 34, oy + 36);
        ctx.closePath();
        ctx.fill();
        // Base + arm + shade
        ctx.fillStyle = "#5c6d7e";
        ctx.beginPath(); ctx.ellipse(ox - 6, oy + 26, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#cfdce6";
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(ox - 8, oy + 24); ctx.quadraticCurveTo(ox - 22, oy - 8, ox + 4, oy - 22); ctx.stroke();
        ctx.fillStyle = tint;
        ctx.beginPath();
        ctx.moveTo(ox - 8, oy - 26); ctx.lineTo(ox + 18, oy - 26); ctx.lineTo(ox + 26, oy - 6); ctx.lineTo(ox - 14, oy - 6);
        ctx.closePath(); ctx.fill();
        drawFace(ox + 6, oy - 15, partId, time, false);
      } else {
        // Retro Radio
        const rg = ctx.createLinearGradient(ox - 30, oy - 16, ox + 30, oy + 24);
        rg.addColorStop(0, partId === "chili" ? "#e85d3f" : "#c78f59");
        rg.addColorStop(1, partId === "chili" ? "#7a2315" : "#784c27");
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.roundRect(ox - 30, oy - 14, 60, 38, 8); ctx.fill();
        // Antenna
        ctx.strokeStyle = "#dce8f2";
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(ox + 16, oy - 14); ctx.lineTo(ox + 28, oy - 38); ctx.stroke();
        ctx.fillStyle = tint;
        ctx.beginPath(); ctx.arc(ox + 28, oy - 38, 3.5, 0, Math.PI * 2); ctx.fill();
        // Speaker grille
        ctx.fillStyle = "#2c3742";
        ctx.beginPath(); ctx.arc(ox - 13, oy + 6, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff4d9";
        ctx.beginPath(); ctx.roundRect(ox + 3, oy - 4, 21, 20, 4); ctx.fill();
        drawFace(ox + 13, oy + 6, partId, time, false);
      }

      // Attribute badge halo / icicles / magnet arcs
      if (partId === "ice") {
        ctx.fillStyle = "#d9fbff";
        [-16, 0, 16].forEach((ix) => {
          ctx.beginPath();
          ctx.moveTo(ox + ix - 3, oy + 20);
          ctx.lineTo(ox + ix + 3, oy + 20);
          ctx.lineTo(ox + ix, oy + 28);
          ctx.closePath();
          ctx.fill();
        });
      } else if (partId === "magnet") {
        ctx.strokeStyle = "rgba(126, 232, 255, 0.85)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(ox, oy, 38, 16, Math.sin(time * 4) * 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    function updateParticles() {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.kind === "smoke") p.r += 0.22;
        p.life -= p.decay;
        if (p.life <= 0) particles.splice(i, 1);
      }
    }

    function drawParticles() {
      for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        if (p.kind === "confetti") {
          ctx.fillRect(p.x - p.r, p.y - p.r * 0.6, p.r * 2, p.r * 1.2);
        } else if (p.kind === "sweat") {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - p.r);
          ctx.quadraticCurveTo(p.x + p.r, p.y + p.r, p.x, p.y + p.r * 1.2);
          ctx.quadraticCurveTo(p.x - p.r, p.y + p.r, p.x, p.y - p.r);
          ctx.fill();
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    function tick(now) {
      if (disposed || !canvas.isConnected) return;
      raf = requestAnimationFrame(tick);
      if (window.SDK_MANAGER?.isPaused?.()) return;

      const time = now / 1000;
      const elapsed = (now - animStart) / 1000;
      const partId = mode === "preview" ? previewPart : activeResult?.part?.id || previewPart;
      const itemId = mode === "preview" ? previewItem : activeResult?.item?.id || previewItem;
      const glow = ATTR_COLORS[partId] || "#7ee8ff";

      ctx.save();
      ctx.scale(dpr, dpr);
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        shake *= 0.86;
      }

      drawBackground(time, glow);

      if (mode === "preview") {
        // Show two ingredients ready to collide on the turntable
        const itemObj = window.MASHUP_DATA?.baseItems?.find((x) => x.id === previewItem);
        const partObj = window.MASHUP_DATA?.attrParts?.find((x) => x.id === previewPart);
        const bob = Math.sin(time * 3) * 4;
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(132, 118); ctx.quadraticCurveTo(190, 92, 248, 118); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = "36px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(itemObj?.emoji || "🌀", 122, 118 + bob);
        ctx.fillText(partObj?.emoji || "🌶️", 258, 118 - bob);
        ctx.font = "700 13px sans-serif";
        ctx.fillStyle = "#ffe59e";
        ctx.fillText("×", 190, 114);
      } else if (mode === "collide") {
        const p = Math.min(1, elapsed / 0.34);
        const ease = p * p * (3 - 2 * p);
        const itemObj = activeResult?.item;
        const partObj = activeResult?.part;
        ctx.font = "38px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(itemObj?.emoji || "🌀", 110 + ease * 80, 116);
        ctx.fillText(partObj?.emoji || "🌶️", 270 - ease * 80, 116);
        if (elapsed >= 0.34) {
          mode = "showcase";
          shake = 9;
          emitBurst(W * 0.5, H * 0.52, glow, 26);
        }
      } else {
        emitProductParticles(partId, W * 0.5, H * 0.55, itemId);
        drawContraption(W * 0.5, H * 0.56, time, itemId, partId);
      }

      updateParticles();
      drawParticles();
      ctx.restore();
    }

    canvas.addEventListener("pointerdown", () => {
      if (window.SDK_MANAGER?.isPaused?.()) return;
      pokeUntil = performance.now() + 280;
      shake = 4.5;
      const partId = mode === "preview" ? previewPart : activeResult?.part?.id || previewPart;
      emitBurst(W * 0.5, H * 0.52, ATTR_COLORS[partId] || "#ffd54f", 12);
      sfx(partId === "chili" ? "dismantle" : "click");
    });

    raf = requestAnimationFrame(tick);

    return {
      setPreview(itemId, partId) {
        previewItem = itemId;
        previewPart = partId;
        if (mode !== "collide") {
          mode = "preview";
          activeResult = null;
        }
      },
      playMashup(result) {
        activeResult = result;
        previewItem = result.item.id;
        previewPart = result.part.id;
        mode = "collide";
        animStart = performance.now();
        particles = [];
      },
      refreshLang() {
        const hint = container.querySelector("#mashup-stage-hint");
        if (hint) hint.textContent = t("点击实验台可互动逗弄成品");
        canvas.setAttribute("aria-label", t("奇葩混搭动态展示台"));
      },
      dispose() {
        disposed = true;
        cancelAnimationFrame(raf);
      }
    };
  }

  window.MASHUP_STAGE = { mount };
})();
