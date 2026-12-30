/**
 * Rich, hand-crafted pixel-art Midnight Cityscape:
 *  - 6-band Bayer 4x4 ordered-dithered night sky
 *  - Dense twinkling starfield + 4-point cross (+) diamond sparkles + shooting stars
 *  - Chunky crescent moon with dithered indigo halo
 *  - Tall 3-tone far background cityscape silhouette with aviation beacons & windows
 *  - Detailed 5-tone panoramic foreground skyline:
 *      * Art-deco spires & stepped setbacks
 *      * Classical ribbed domed observatory
 *      * Detailed cross-braced wooden water towers
 *      * Hero Big-Ben-style Gothic Clock Tower with large luminous cream-gold dial
 *      * Far-right glowing golden rooftop neon billboard ("N·Y")
 *  - Sleek proportional brick parapet wall (~12.5% height) with segmented coping slabs
 *  - Sweeping catenary fairy string lights draped across the entire rooftop
 *  - 3 candy-striped clickable memory rockets with crisp dark-outlined arrows / hearts
 */
window.MidnightSkyline = (function () {
  const BAYER_4X4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  // Rich 6-band midnight gradient (top -> horizon)
  const SKY_BANDS = [
    "#050512",
    "#09081d",
    "#100f2e",
    "#191642",
    "#231e57",
    "#2e266b"
  ];

  // 5-tone foreground architecture palette
  const FG = {
    outline: "#0a0d22",
    shadow: "#141b3c",
    body: "#212e5c",
    mid: "#35467d",
    rim: "#566ba6",
    rimHi: "#7589c4"
  };

  const ROCKET_THEMES = {
    pink: {
      stripe: "#ff6b9d",
      shade: "#c9386b",
      nose: "#ff9bc0",
      white: "#fff6e5",
      heart: "#ff6b9d",
      heartHi: "#ffd1e2"
    },
    cyan: {
      stripe: "#5ce1e6",
      shade: "#2297a3",
      nose: "#a1f5f8",
      white: "#fff6e5",
      heart: "#5ce1e6",
      heartHi: "#d4fcff"
    },
    gold: {
      stripe: "#ffd452",
      shade: "#c2811b",
      nose: "#ffeca3",
      white: "#fff6e5",
      heart: "#ffd452",
      heartHi: "#fff5cc"
    }
  };

  function createRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  let vw = 384;
  let vh = 216;
  let cx = 192;
  let parapetHeight = 28;
  let horizonY = 188;
  let clockCenter = { x: 192, y: 120, r: 10 };
  let clockSpireTopY = 74;

  let skyCanvas = null;
  let farCanvas = null;
  let fgCanvas = null;

  let stars = [];
  let sparkles = [];
  let flickeringWindows = [];
  let beacons = [];
  let neonSign = { x: 0, y: 0, text: "N·Y" };
  let shootingStar = null;
  let nextShootTime = 6.5;

  let rockets = [
    { index: 0, x: 0, y: 0, theme: "pink", state: "unlaunched", sparkTimer: 0.35 },
    { index: 1, x: 0, y: 0, theme: "cyan", state: "unlaunched", sparkTimer: 0.9 },
    { index: 2, x: 0, y: 0, theme: "gold", state: "unlaunched", sparkTimer: 0.65 }
  ];
  let hoveredRocket = -1;
  let showIndicators = true;
  let fuseSparks = [];

  function makeOffscreen(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.floor(w));
    c.height = Math.max(1, Math.floor(h));
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    return { c, ctx };
  }

  function buildSkyAndMoon() {
    const { c, ctx } = makeOffscreen(vw, vh);

    // Wide crisp 4x4 Bayer checkerboard transitions across lower 60% of sky
    const stops = [0, 0.24, 0.44, 0.62, 0.78, 0.9, 1.0];
    for (let y = 0; y < vh; y++) {
      const t = y / Math.max(1, vh - 1);
      let band = 0;
      for (let i = 0; i < SKY_BANDS.length - 1; i++) {
        if (t >= stops[i] && t <= stops[i + 1]) {
          band = i;
          break;
        }
      }
      const localT = (t - stops[band]) / Math.max(0.001, stops[band + 1] - stops[band]);
      const colA = SKY_BANDS[band];
      const colB = SKY_BANDS[Math.min(SKY_BANDS.length - 1, band + 1)];

      for (let x = 0; x < vw; x++) {
        const th = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
        // Wide dither zone so checkerboard texture feels authentically 16-bit
        const ditherAmt = localT < 0.08 ? 0 : localT > 0.92 ? 1 : (localT - 0.08) / 0.84;
        ctx.fillStyle = ditherAmt > th ? colB : colA;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Soft dithered atmospheric horizon glow centered behind Clock Tower
    const glowR = Math.round(Math.min(vw * 0.46, 155));
    const glowCY = horizonY - 18;
    for (let y = Math.max(0, glowCY - glowR); y < Math.min(vh, glowCY + 30); y++) {
      for (let x = Math.max(0, cx - glowR); x < Math.min(vw, cx + glowR); x++) {
        const dx = (x - cx) / glowR;
        const dy = (y - glowCY) / (glowR * 0.54);
        const d2 = dx * dx + dy * dy;
        if (d2 < 1) {
          const strength = (1 - d2) * 0.42;
          const th = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
          if (strength > th) {
            ctx.fillStyle = d2 < 0.32 ? "#392b73" : "#2d2361";
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }

    // Chunky pixel crescent moon in upper-right quadrant (tucked cleanly clear of mobile hero title)
    const moonX = Math.round(vw > 260 ? vw * 0.83 : vw * 0.84);
    const moonY = Math.round(vh > vw ? vh * 0.085 : vh * 0.17);
    const moonR = Math.max(8, Math.min(11, Math.round(Math.min(vw, vh) * 0.044)));

    // Soft dithered indigo halo
    const haloR = moonR + 12;
    for (let dy = -haloR; dy <= haloR; dy++) {
      for (let dx = -haloR; dx <= haloR; dx++) {
        const dist = Math.hypot(dx, dy);
        if (dist > moonR && dist <= haloR) {
          const px = moonX + dx;
          const py = moonY + dy;
          if (px < 0 || px >= vw || py < 0 || py >= vh) continue;
          const f = (1 - (dist - moonR) / (haloR - moonR)) * 0.44;
          const th = (BAYER_4X4[py & 3][px & 3] + 0.5) / 16;
          if (f > th) {
            ctx.fillStyle = f > 0.24 ? "#352e6e" : "#201c4b";
            ctx.fillRect(px, py, 1, 1);
          }
        }
      }
    }

    // Crisp crescent disc
    const cutX = -Math.round(moonR * 0.46);
    const cutY = -Math.round(moonR * 0.24);
    const cutR = moonR * 0.88;
    for (let dy = -moonR; dy <= moonR; dy++) {
      for (let dx = -moonR; dx <= moonR; dx++) {
        const d = Math.hypot(dx, dy);
        const dc = Math.hypot(dx - cutX, dy - cutY);
        if (d <= moonR && dc > cutR) {
          const px = moonX + dx;
          const py = moonY + dy;
          ctx.fillStyle = d > moonR - 1.3 && dy > 1 ? "#ebd075" : "#fff6b8";
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }

    skyCanvas = c;

    // Dense rich starfield (2.5x denser!)
    const rng = createRng(20270101);
    stars = [];
    const starCount = Math.round((vw * vh) / 215);
    const starColors = ["#4c5082", "#696fa8", "#9ba1d6", "#d8dcff", "#ffffff", "#fff5c2"];
    for (let i = 0; i < starCount; i++) {
      const sx = Math.floor(rng() * vw);
      const sy = Math.floor(rng() * (horizonY - 12));
      if (Math.hypot(sx - moonX, sy - moonY) < moonR + 3) continue;
      // Slightly denser toward upper zenith
      if (sy > horizonY * 0.72 && rng() < 0.45) continue;
      stars.push({
        x: sx,
        y: sy,
        color: starColors[Math.floor(rng() * starColors.length)],
        phase: rng() * Math.PI * 2,
        speed: 0.9 + rng() * 2.4,
        bright: rng() < 0.14
      });
    }

    sparkles = [];
    const sparkleCount = vw > 260 ? 18 : 11;
    for (let i = 0; i < sparkleCount; i++) {
      const sx = 10 + Math.floor(rng() * (vw - 20));
      const sy = 8 + Math.floor(rng() * Math.max(30, horizonY - 68));
      if (Math.hypot(sx - moonX, sy - moonY) < moonR + 6) continue;
      sparkles.push({
        x: sx,
        y: sy,
        phase: rng() * Math.PI * 2,
        speed: 0.75 + rng() * 1.15,
        color: rng() < 0.36 ? "#fff6b8" : "#e8ecff"
      });
    }
  }

  function drawWindowGrid(ctx, x, y, w, h, rng, density, palette, allowFlicker, winW, winH, stepX, stepY) {
    const ww = winW || 2;
    const wh = winH || 2;
    const sx = stepX || 4;
    const sy = stepY || 4;
    for (let wy = y + 3; wy < y + h - wh - 2; wy += sy) {
      for (let wx = x + 2; wx < x + w - ww - 2; wx += sx) {
        if (rng() < density) {
          const r = rng();
          let col = palette[0];
          if (r > 0.88 && palette.length > 3) col = palette[3];
          else if (r > 0.65 && palette.length > 2) col = palette[2];
          else if (r > 0.35 && palette.length > 1) col = palette[1];
          ctx.fillStyle = col;
          ctx.fillRect(wx, wy, ww, wh);
          if (allowFlicker && rng() < 0.065) {
            flickeringWindows.push({
              x: wx,
              y: wy,
              w: ww,
              h: wh,
              color: col,
              offColor: "#141b3c",
              phase: rng() * Math.PI * 2,
              speed: 0.6 + rng() * 1.6
            });
          }
        }
      }
    }
  }

  function drawBlock(ctx, x, topY, w, bottomY, bodyCol, shadeCol, rimCol, outlineCol) {
    const h = bottomY - topY;
    if (h <= 0 || w <= 0) return;
    // Main body
    ctx.fillStyle = bodyCol || FG.body;
    ctx.fillRect(x, topY, w, h);
    // Right depth shadow
    const sw = Math.max(2, Math.floor(w * 0.2));
    ctx.fillStyle = shadeCol || FG.shadow;
    ctx.fillRect(x + w - sw, topY, sw, h);
    // Left rim light from moonlight
    ctx.fillStyle = FG.mid;
    ctx.fillRect(x, topY, 2, h);
    ctx.fillStyle = rimCol || FG.rim;
    ctx.fillRect(x, topY, 1, h);
    // Top stone cornice
    ctx.fillStyle = rimCol || FG.rim;
    ctx.fillRect(x, topY, w, 1);
    if (outlineCol) {
      ctx.fillStyle = outlineCol;
      ctx.fillRect(x - 1, topY, 1, h);
      ctx.fillRect(x + w, topY, 1, h);
    }
  }

  function drawWaterTower(ctx, x, roofY) {
    // Detailed cross-braced stilts
    ctx.fillStyle = FG.outline;
    ctx.fillRect(x + 1, roofY - 5, 1, 5);
    ctx.fillRect(x + 5, roofY - 5, 1, 5);
    ctx.fillRect(x + 9, roofY - 5, 1, 5);
    ctx.fillStyle = FG.mid;
    ctx.fillRect(x + 2, roofY - 3, 7, 1);
    ctx.fillRect(x + 2, roofY - 4, 1, 1);
    ctx.fillRect(x + 8, roofY - 4, 1, 1);

    // Cylindrical barrel with iron hoops
    ctx.fillStyle = "#2b3969";
    ctx.fillRect(x, roofY - 12, 11, 7);
    ctx.fillStyle = FG.shadow;
    ctx.fillRect(x + 8, roofY - 12, 3, 7);
    ctx.fillStyle = FG.rim;
    ctx.fillRect(x, roofY - 12, 2, 7);
    // Iron hoop bands
    ctx.fillStyle = FG.outline;
    ctx.fillRect(x, roofY - 10, 11, 1);
    ctx.fillRect(x, roofY - 7, 11, 1);

    // Conical roof
    ctx.fillStyle = FG.mid;
    ctx.fillRect(x - 1, roofY - 13, 13, 1);
    ctx.fillStyle = FG.rim;
    ctx.fillRect(x + 1, roofY - 14, 9, 1);
    ctx.fillRect(x + 3, roofY - 15, 5, 1);
    ctx.fillRect(x + 4, roofY - 16, 3, 1);
    ctx.fillRect(x + 5, roofY - 17, 1, 1);
  }

  function drawObservatory(ctx, x, topY, w, baseY) {
    // Classical base building with colonnade pillars
    drawBlock(ctx, x, topY, w, baseY, FG.body, FG.shadow, FG.rim, FG.outline);

    // Cornice molding
    ctx.fillStyle = FG.rimHi;
    ctx.fillRect(x - 1, topY, w + 2, 1);
    ctx.fillStyle = FG.mid;
    ctx.fillRect(x - 1, topY + 1, w + 2, 2);

    // Vertical columns flanking tall warm arched observatory windows
    for (let cx0 = x + 3; cx0 < x + w - 4; cx0 += 6) {
      ctx.fillStyle = FG.mid;
      ctx.fillRect(cx0, topY + 4, 2, 12);
      ctx.fillStyle = FG.rim;
      ctx.fillRect(cx0, topY + 4, 1, 12);
      if (cx0 + 4 < x + w - 3) {
        ctx.fillStyle = "#f5a631";
        ctx.fillRect(cx0 + 2, topY + 6, 3, 9);
        ctx.fillStyle = "#ffd966";
        ctx.fillRect(cx0 + 3, topY + 7, 1, 6);
      }
    }

    // Ribbed curved stone dome
    const dcx = x + Math.floor(w / 2);
    const dr = Math.floor(w * 0.42);
    for (let dy = -dr; dy <= 0; dy++) {
      const hw = Math.round(Math.sqrt(dr * dr - dy * dy));
      ctx.fillStyle = FG.mid;
      ctx.fillRect(dcx - hw, topY + dy, hw * 2, 1);
      ctx.fillStyle = FG.rimHi;
      ctx.fillRect(dcx - hw, topY + dy, Math.max(1, Math.floor(hw * 0.4)), 1);
      ctx.fillStyle = FG.shadow;
      ctx.fillRect(dcx + Math.floor(hw * 0.5), topY + dy, Math.max(1, hw - Math.floor(hw * 0.5)), 1);
    }
    // Ribs + telescope slit
    ctx.fillStyle = FG.outline;
    ctx.fillRect(dcx - 1, topY - dr + 2, 2, dr - 2);
    ctx.fillStyle = FG.rimHi;
    ctx.fillRect(dcx - 4, topY - dr + 4, 1, dr - 4);
    ctx.fillRect(dcx + 3, topY - dr + 4, 1, dr - 4);
    // Cupola finial
    ctx.fillStyle = FG.rimHi;
    ctx.fillRect(dcx - 2, topY - dr - 2, 4, 2);
    ctx.fillRect(dcx, topY - dr - 6, 1, 4);
  }

  /**
   * Hero Big-Ben-style Gothic Clock Tower centered at baseX.
   */
  function drawClockTower(ctx, baseX, bottomY) {
    const towerW = 34;
    const tx = Math.round(baseX - towerW / 2);
    const bodyH = 56;
    const bodyTop = bottomY - bodyH;
    const dialX = Math.round(baseX);
    const dialR = 11;
    const dialY = bodyTop + 14;
    clockCenter = { x: dialX, y: dialY, r: dialR };

    // Wide lower stone hall beneath main shaft
    ctx.fillStyle = FG.shadow;
    ctx.fillRect(tx - 6, bottomY - 26, towerW + 12, 26);
    ctx.fillStyle = FG.body;
    ctx.fillRect(tx - 5, bottomY - 26, towerW + 8, 26);
    ctx.fillStyle = FG.rim;
    ctx.fillRect(tx - 6, bottomY - 26, towerW + 12, 1);

    // Main vertical shaft (rich 5-tone masonry)
    ctx.fillStyle = FG.body;
    ctx.fillRect(tx, bodyTop, towerW, bodyH);
    // Outer outline
    ctx.fillStyle = FG.outline;
    ctx.fillRect(tx - 1, bodyTop, 1, bodyH);
    ctx.fillRect(tx + towerW, bodyTop, 1, bodyH);
    // Right shadow edge
    ctx.fillStyle = FG.shadow;
    ctx.fillRect(tx + towerW - 6, bodyTop, 6, bodyH);
    // Left highlight edge
    ctx.fillStyle = FG.mid;
    ctx.fillRect(tx, bodyTop, 3, bodyH);
    ctx.fillStyle = FG.rimHi;
    ctx.fillRect(tx, bodyTop, 1, bodyH);

    // Vertical Gothic buttress ribs
    ctx.fillStyle = FG.mid;
    ctx.fillRect(tx + 4, bodyTop + 26, 2, bodyH - 26);
    ctx.fillRect(tx + towerW - 8, bodyTop + 26, 2, bodyH - 26);
    ctx.fillRect(dialX - 1, bodyTop + 29, 2, bodyH - 29);

    // Tall warm glowing Gothic arched portal windows below dial
    for (let i = 0; i < 3; i++) {
      const ax = tx + 6 + i * 8;
      const ay = bodyTop + 31;
      ctx.fillStyle = FG.outline;
      ctx.fillRect(ax - 1, ay + 1, 6, 13);
      ctx.fillRect(ax, ay - 1, 4, 2);
      ctx.fillStyle = "#f59e30";
      ctx.fillRect(ax, ay + 1, 4, 11);
      ctx.fillStyle = "#ffe68c";
      ctx.fillRect(ax + 1, ay + 2, 2, 7);
    }

    // Ornate carved stone gallery & crenellations framing the clock face
    ctx.fillStyle = FG.rim;
    ctx.fillRect(tx - 2, bodyTop + 26, towerW + 4, 2);
    ctx.fillStyle = FG.mid;
    ctx.fillRect(tx - 2, bodyTop - 1, towerW + 4, 3);
    ctx.fillStyle = FG.rimHi;
    ctx.fillRect(tx - 2, bodyTop - 2, towerW + 4, 1);
    for (let mx = tx - 2; mx <= tx + towerW; mx += 4) {
      ctx.fillStyle = FG.rim;
      ctx.fillRect(mx, bodyTop - 4, 2, 2);
    }

    // Corner Gothic mini-pinnacles flanking the pitched roof
    [tx - 2, tx + towerW - 2].forEach((px) => {
      ctx.fillStyle = FG.mid;
      ctx.fillRect(px, bodyTop - 11, 4, 9);
      ctx.fillStyle = FG.rimHi;
      ctx.fillRect(px, bodyTop - 14, 2, 3);
      ctx.fillRect(px + 1, bodyTop - 17, 1, 3);
    });

    // Belfry lantern gallery above cornice
    const belfryTop = bodyTop - 11;
    ctx.fillStyle = FG.shadow;
    ctx.fillRect(tx + 4, belfryTop, towerW - 8, 9);
    for (let bx = tx + 6; bx < tx + towerW - 8; bx += 5) {
      ctx.fillStyle = "#ffbe4f";
      ctx.fillRect(bx, belfryTop + 2, 2, 6);
      ctx.fillStyle = "#fff2a8";
      ctx.fillRect(bx, belfryTop + 2, 1, 3);
    }
    ctx.fillStyle = FG.rim;
    ctx.fillRect(tx + 2, belfryTop - 1, towerW - 4, 2);

    // Steeply pitched Gothic slate roof with tiny glowing dormer windows
    const roofBaseY = belfryTop - 2;
    const roofH = 26;
    for (let row = 0; row < roofH; row++) {
      const p = row / roofH;
      const hw = Math.max(1, Math.round((towerW / 2 - 3) * (1 - p * 0.92)));
      const sy = roofBaseY - row;
      ctx.fillStyle = FG.body;
      ctx.fillRect(dialX - hw, sy, hw * 2, 1);
      ctx.fillStyle = FG.rim;
      ctx.fillRect(dialX - hw, sy, Math.max(1, Math.floor(hw * 0.45)), 1);
      ctx.fillStyle = FG.shadow;
      ctx.fillRect(dialX + Math.floor(hw * 0.35), sy, Math.max(1, hw - Math.floor(hw * 0.35)), 1);
      if (row % 5 === 0 && hw > 3) {
        ctx.fillStyle = FG.rimHi;
        ctx.fillRect(dialX - hw, sy, hw * 2, 1);
      }
    }
    // Tiny lit dormer windows on pitched roof
    ctx.fillStyle = "#ffe066";
    ctx.fillRect(dialX - 5, roofBaseY - 7, 2, 3);
    ctx.fillRect(dialX + 3, roofBaseY - 7, 2, 3);
    ctx.fillRect(dialX - 1, roofBaseY - 14, 2, 2);

    // Tall golden finial spire reaching into sky
    const spireTop = roofBaseY - roofH - 12;
    ctx.fillStyle = FG.rimHi;
    ctx.fillRect(dialX, spireTop + 3, 1, 10);
    ctx.fillStyle = "#ffd866";
    ctx.fillRect(dialX - 1, spireTop + 5, 3, 1);
    ctx.fillRect(dialX, spireTop, 1, 4);
    ctx.fillStyle = "#fff6b8";
    ctx.fillRect(dialX, spireTop + 4, 1, 1);
    clockSpireTopY = spireTop;

    // Warm square golden bezel panel housing the clock dial
    ctx.fillStyle = FG.outline;
    ctx.fillRect(dialX - dialR - 2, dialY - dialR - 2, (dialR + 2) * 2 + 1, (dialR + 2) * 2 + 1);
    ctx.fillStyle = FG.mid;
    ctx.fillRect(dialX - dialR - 1, dialY - dialR - 1, (dialR + 1) * 2 + 1, (dialR + 1) * 2 + 1);

    // Soft outer warm glow halo + golden bezel ring
    for (let dy = -dialR - 1; dy <= dialR + 1; dy++) {
      for (let dx = -dialR - 1; dx <= dialR + 1; dx++) {
        const d = Math.hypot(dx, dy);
        if (d <= dialR + 1.2 && d > dialR - 0.1) {
          ctx.fillStyle = "#e8a846";
          ctx.fillRect(dialX + dx, dialY + dy, 1, 1);
        }
      }
    }
  }

  function buildCityscape() {
    const far = makeOffscreen(vw, vh);
    const fg = makeOffscreen(vw, vh);
    flickeringWindows = [];
    beacons = [];

    const rng = createRng(772255);
    const baseBottom = vh - Math.round(parapetHeight * 0.45);

    // -------------------------------------------------------------
    // 1. FAR BACKGROUND 3-TONE CITYSCAPE SILHOUETTE
    // -------------------------------------------------------------
    let fx = -6;
    while (fx < vw + 12) {
      const bw = 14 + Math.floor(rng() * 20);
      const dist = Math.abs(fx + bw / 2 - cx);
      // Taller silhouettes framing the central Clock Tower
      const centerDip = Math.max(0, 1 - dist / 68) * 16;
      const bh = Math.round(46 + rng() * 58 - centerDip);
      const topY = baseBottom - bh;
      const body = rng() < 0.35 ? "#1a1742" : rng() < 0.7 ? "#221d52" : "#2b2463";

      far.ctx.fillStyle = body;
      far.ctx.fillRect(fx, topY, bw, vh - topY);
      // Subtle vertical shaded side
      far.ctx.fillStyle = "#151238";
      far.ctx.fillRect(fx + bw - 3, topY, 3, vh - topY);

      if (rng() < 0.5) {
        far.ctx.fillRect(fx + 2, topY - 5, Math.max(4, bw - 5), 5);
        if (rng() < 0.55) {
          const ax = fx + Math.floor(bw / 2);
          far.ctx.fillRect(ax, topY - 14, 1, 9);
          beacons.push({ x: ax, y: topY - 14, phase: rng() * Math.PI * 2 });
        }
      }

      drawWindowGrid(
        far.ctx,
        fx,
        topY,
        bw,
        baseBottom - topY - 6,
        rng,
        0.15,
        ["#6a63a8", "#f29e4c", "#ffd166"],
        false,
        1,
        2,
        3,
        4
      );
      fx += bw - 2 + Math.floor(rng() * 4);
    }

    // -------------------------------------------------------------
    // 2. FOREGROUND PANORAMIC SKYLINE (anchored around cx)
    // -------------------------------------------------------------
    const fgLayout = [
      // Left wing
      { ox: -222, w: 32, h: 98, type: "artdeco" },
      { ox: -192, w: 28, h: 68, type: "apt" },
      { ox: -166, w: 30, h: 108, type: "spire" },
      { ox: -138, w: 36, h: 52, type: "observatory" },
      { ox: -102, w: 28, h: 74, type: "water" },
      { ox: -76, w: 26, h: 56, type: "apt" },
      { ox: -52, w: 32, h: 80, type: "stepped" },
      // Right wing
      { ox: 20, w: 28, h: 54, type: "apt" },
      { ox: 46, w: 32, h: 86, type: "artdeco" },
      { ox: 76, w: 26, h: 64, type: "water" },
      { ox: 100, w: 34, h: 58, type: "apt" },
      { ox: 132, w: 30, h: 92, type: "spire" },
      { ox: 160, w: 36, h: 62, type: "neon" },
      { ox: 194, w: 32, h: 78, type: "stepped" }
    ];

    for (const b of fgLayout) {
      const bx = Math.round(cx + b.ox);
      if (bx + b.w < -16 || bx > vw + 16) continue;
      const topY = baseBottom - b.h;

      if (b.type === "observatory") {
        drawObservatory(fg.ctx, bx, topY, b.w, baseBottom + 16);
        continue;
      }

      drawBlock(fg.ctx, bx, topY, b.w, baseBottom + 16, FG.body, FG.shadow, FG.rim, FG.outline);

      if (b.type === "artdeco") {
        drawBlock(fg.ctx, bx + 4, topY - 10, b.w - 8, topY, FG.mid, FG.shadow, FG.rimHi, FG.outline);
        drawBlock(fg.ctx, bx + 9, topY - 18, b.w - 18, topY - 10, FG.rim, FG.mid, FG.rimHi, null);
        const ax = bx + Math.floor(b.w / 2);
        fg.ctx.fillStyle = FG.rimHi;
        fg.ctx.fillRect(ax, topY - 30, 1, 12);
        beacons.push({ x: ax, y: topY - 30, phase: rng() * Math.PI * 2 });
      } else if (b.type === "spire") {
        drawBlock(fg.ctx, bx + 4, topY - 8, b.w - 8, topY, FG.mid, FG.shadow, FG.rimHi, FG.outline);
        const sx = bx + Math.floor(b.w / 2);
        for (let r = 0; r < 14; r++) {
          const hw = Math.max(1, Math.round(b.w * 0.25 * (1 - r / 14)));
          fg.ctx.fillStyle = FG.mid;
          fg.ctx.fillRect(sx - hw, topY - 8 - r, hw * 2, 1);
          fg.ctx.fillStyle = FG.rimHi;
          fg.ctx.fillRect(sx - hw, topY - 8 - r, 1, 1);
        }
        fg.ctx.fillStyle = FG.rimHi;
        fg.ctx.fillRect(sx, topY - 30, 1, 8);
        beacons.push({ x: sx, y: topY - 30, phase: rng() * Math.PI * 2 });
      } else if (b.type === "stepped") {
        drawBlock(fg.ctx, bx + 5, topY - 6, b.w - 10, topY, FG.mid, FG.shadow, FG.rimHi, FG.outline);
        // Little chimneys
        fg.ctx.fillStyle = FG.outline;
        fg.ctx.fillRect(bx + 7, topY - 10, 3, 4);
        fg.ctx.fillRect(bx + b.w - 11, topY - 9, 3, 3);
      } else if (b.type === "water") {
        drawWaterTower(fg.ctx, bx + Math.floor((b.w - 11) / 2), topY);
      } else if (b.type === "neon") {
        // Steel rooftop billboard frame (golden pixel letters drawn animated)
        const sx = bx + 3;
        const sy = topY - 15;
        const sw = b.w - 6;
        fg.ctx.fillStyle = FG.outline;
        fg.ctx.fillRect(sx + 3, topY - 5, 2, 5);
        fg.ctx.fillRect(sx + sw - 5, topY - 5, 2, 5);
        fg.ctx.fillStyle = "#10142c";
        fg.ctx.fillRect(sx, sy, sw, 11);
        fg.ctx.fillStyle = FG.rim;
        fg.ctx.fillRect(sx, sy, sw, 1);
        fg.ctx.fillRect(sx, sy + 10, sw, 1);
        neonSign = {
          x: sx + sw / 2,
          y: sy + 2,
          text: (window.MidnightConfig && window.MidnightConfig.rooftopNeonText) || "N·Y"
        };
      }

      // Dense warm golden/amber windows + occasional cyan accents
      drawWindowGrid(
        fg.ctx,
        bx,
        topY,
        b.w - 2,
        b.h + 6,
        rng,
        0.42,
        ["#f5a631", "#ffbe4f", "#ffd966", "#5ce1e6"],
        true,
        2,
        2,
        4,
        4
      );
    }

    // Extra outer buildings for ultra-wide monitors
    let lx = cx - 222 - 30;
    while (lx > -40) {
      const w = 26 + Math.floor(rng() * 14);
      const h = 48 + Math.floor(rng() * 48);
      drawBlock(fg.ctx, lx, baseBottom - h, w, baseBottom + 16, FG.body, FG.shadow, FG.rim, FG.outline);
      drawWindowGrid(fg.ctx, lx, baseBottom - h, w - 2, h, rng, 0.36, ["#f5a631", "#ffbe4f", "#ffd966", "#5ce1e6"], true, 2, 2, 4, 4);
      lx -= w - 2;
    }
    let rx = cx + 226;
    while (rx < vw + 20) {
      const w = 26 + Math.floor(rng() * 14);
      const h = 48 + Math.floor(rng() * 48);
      drawBlock(fg.ctx, rx, baseBottom - h, w, baseBottom + 16, FG.body, FG.shadow, FG.rim, FG.outline);
      drawWindowGrid(fg.ctx, rx, baseBottom - h, w - 2, h, rng, 0.36, ["#f5a631", "#ffbe4f", "#ffd966", "#5ce1e6"], true, 2, 2, 4, 4);
      rx += w - 2;
    }

    // Hero Clock Tower ALWAYS on top of foreground skyline
    drawClockTower(fg.ctx, cx, baseBottom + 8);

    farCanvas = far.c;
    fgCanvas = fg.c;
  }

  function updateRocketPositions() {
    const spacing = vw < 230 ? 20 : 25;
    rockets[0].x = Math.round(cx - spacing);
    rockets[1].x = Math.round(cx);
    rockets[2].x = Math.round(cx + spacing);
    for (let i = 0; i < 3; i++) {
      rockets[i].y = horizonY; // wooden sticks rest flush on coping slab
    }
  }

  function resize(width, height) {
    vw = Math.max(160, Math.floor(width));
    vh = Math.max(180, Math.floor(height));
    cx = Math.floor(vw / 2);
    // Sleek proportional parapet wall (~12.5% height -> 3-4 chunky brick rows)
    parapetHeight = Math.max(25, Math.round(vh * 0.125));
    horizonY = vh - parapetHeight;

    buildSkyAndMoon();
    buildCityscape();
    updateRocketPositions();
  }

  function update(dt) {
    nextShootTime -= dt;
    if (nextShootTime <= 0 && !shootingStar) {
      shootingStar = {
        x: vw * (0.12 + Math.random() * 0.62),
        y: 10 + Math.random() * (horizonY * 0.32),
        vx: 108 + Math.random() * 44,
        vy: 36 + Math.random() * 18,
        life: 0,
        maxLife: 0.52 + Math.random() * 0.24
      };
      nextShootTime = 6 + Math.random() * 8;
    }
    if (shootingStar) {
      shootingStar.x += shootingStar.vx * dt;
      shootingStar.y += shootingStar.vy * dt;
      shootingStar.life += dt;
      if (shootingStar.life >= shootingStar.maxLife) shootingStar = null;
    }

    for (const r of rockets) {
      if (r.state === "unlaunched" && showIndicators) {
        r.sparkTimer -= dt;
        if (r.sparkTimer <= 0) {
          r.sparkTimer = 0.48 + Math.random() * 0.9;
          fuseSparks.push({
            x: r.x + (Math.random() - 0.5) * 3,
            y: r.y - 3,
            vx: (Math.random() - 0.5) * 11,
            vy: -12 - Math.random() * 9,
            life: 0,
            maxLife: 0.36 + Math.random() * 0.2,
            color: Math.random() < 0.5 ? "#ffe066" : "#ff9d42"
          });
        }
      }
    }

    for (let i = fuseSparks.length - 1; i >= 0; i--) {
      const s = fuseSparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 18 * dt;
      s.life += dt;
      if (s.life >= s.maxLife) fuseSparks.splice(i, 1);
    }
  }

  function drawSkyAndBackdrop(ctx, time, flashIntensity) {
    if (skyCanvas) ctx.drawImage(skyCanvas, 0, 0);

    if (flashIntensity > 0.01) {
      ctx.fillStyle = `rgba(145, 118, 225, ${Math.min(0.24, flashIntensity * 0.2).toFixed(3)})`;
      ctx.fillRect(0, 0, vw, horizonY + 8);
    }

    // Dense twinkling stars
    for (const st of stars) {
      const tw = Math.sin(time * st.speed + st.phase);
      if (tw < -0.58) continue;
      ctx.fillStyle = tw > 0.72 ? "#ffffff" : st.color;
      ctx.fillRect(st.x, st.y, 1, 1);
      if (st.bright && tw > 0.76) {
        ctx.fillStyle = "rgba(255,255,255,0.42)";
        ctx.fillRect(st.x - 1, st.y, 3, 1);
        ctx.fillRect(st.x, st.y - 1, 1, 3);
      }
    }

    // Animated 4-point cross (+) diamond sparkles
    for (const sp of sparkles) {
      const v = (Math.sin(time * sp.speed + sp.phase) + 1) * 0.5;
      ctx.fillStyle = sp.color;
      if (v > 0.74) {
        ctx.fillRect(sp.x, sp.y, 1, 1);
        ctx.fillRect(sp.x - 1, sp.y, 3, 1);
        ctx.fillRect(sp.x, sp.y - 1, 1, 3);
        ctx.fillStyle = "rgba(255, 250, 210, 0.5)";
        ctx.fillRect(sp.x - 2, sp.y, 1, 1);
        ctx.fillRect(sp.x + 2, sp.y, 1, 1);
        ctx.fillRect(sp.x, sp.y - 2, 1, 1);
        ctx.fillRect(sp.x, sp.y + 2, 1, 1);
      } else if (v > 0.3) {
        ctx.fillRect(sp.x, sp.y, 1, 1);
      }
    }

    if (shootingStar) {
      const alpha = 1 - shootingStar.life / shootingStar.maxLife;
      for (let t = 0; t < 13; t++) {
        const px = Math.round(shootingStar.x - (shootingStar.vx / 130) * t * 1.5);
        const py = Math.round(shootingStar.y - (shootingStar.vy / 130) * t * 1.5);
        const a = alpha * (1 - t / 13);
        if (a <= 0.05) continue;
        ctx.fillStyle =
          t < 2
            ? `rgba(255, 250, 220, ${a.toFixed(2)})`
            : `rgba(199, 203, 232, ${(a * 0.65).toFixed(2)})`;
        ctx.fillRect(px, py, 1, 1);
      }
    }
  }

  function drawClockHands(ctx, hour, minute) {
    const { x: dx, y: dy, r } = clockCenter;

    // Luminous soft warm cream glow behind dial
    ctx.fillStyle = "rgba(255, 240, 175, 0.14)";
    ctx.fillRect(dx - r - 2, dy - r - 2, (r + 2) * 2 + 1, (r + 2) * 2 + 1);

    // Cream-gold illuminated clock face
    for (let y = -r + 1; y <= r - 1; y++) {
      for (let x = -r + 1; x <= r - 1; x++) {
        const d = Math.hypot(x, y);
        if (d <= r - 0.3) {
          ctx.fillStyle = d > r - 2.1 ? "#f7df94" : "#fff6c2";
          ctx.fillRect(dx + x, dy + y, 1, 1);
        }
      }
    }

    // Crisp dark navy hour tick marks around perimeter
    const ticks = [
      [0, -r + 2],
      [0, r - 2],
      [-r + 2, 0],
      [r - 2, 0]
    ];
    ctx.fillStyle = "#4d3520";
    for (const [tx, ty] of ticks) {
      ctx.fillRect(dx + tx, dy + ty, 1, 1);
    }
    ctx.fillStyle = "#b87a24";
    ctx.fillRect(dx + 5, dy - 6, 1, 1);
    ctx.fillRect(dx - 5, dy - 6, 1, 1);
    ctx.fillRect(dx + 5, dy + 6, 1, 1);
    ctx.fillRect(dx - 5, dy + 6, 1, 1);

    const minAngle = ((minute % 60) / 60) * Math.PI * 2;
    const hrAngle = (((hour % 12) + (minute % 60) / 60) / 12) * Math.PI * 2;

    function drawHand(angle, length) {
      for (let i = 0; i <= length; i++) {
        const hx = Math.round(dx + Math.sin(angle) * i);
        const hy = Math.round(dy - Math.cos(angle) * i);
        ctx.fillStyle = "#100d28";
        ctx.fillRect(hx, hy, 1, 1);
      }
    }

    drawHand(hrAngle, Math.round(r * 0.5));
    drawHand(minAngle, Math.round(r * 0.72));

    ctx.fillStyle = "#b83a5e";
    ctx.fillRect(dx, dy, 1, 1);
  }

  function drawCityscapeLayers(ctx, time, clockTime, flashIntensity) {
    if (farCanvas) ctx.drawImage(farCanvas, 0, 0);
    if (fgCanvas) ctx.drawImage(fgCanvas, 0, 0);

    if (flashIntensity > 0.08) {
      ctx.fillStyle = `rgba(255, 224, 150, ${(flashIntensity * 0.08).toFixed(3)})`;
      ctx.fillRect(0, horizonY - 92, vw, 102);
    }

    for (const w of flickeringWindows) {
      ctx.fillStyle = Math.sin(time * w.speed + w.phase) > -0.35 ? w.color : w.offColor;
      ctx.fillRect(w.x, w.y, w.w, w.h);
    }

    for (const b of beacons) {
      if (Math.sin(time * 2.4 + b.phase) > 0.25) {
        ctx.fillStyle = "#ff4d6d";
        ctx.fillRect(b.x, b.y, 1, 1);
        ctx.fillStyle = "rgba(255, 77, 109, 0.35)";
        ctx.fillRect(b.x - 1, b.y, 3, 1);
        ctx.fillRect(b.x, b.y - 1, 1, 3);
      }
    }

    // Glowing golden rooftop neon sign ("N·Y")
    if (neonSign.x > 0 && neonSign.x < vw + 20 && window.MidnightPixelFont) {
      const pulse = Math.sin(time * 2.6) > -0.2 ? "#ffd866" : "#ff9e3d";
      ctx.fillStyle = "rgba(255, 200, 80, 0.22)";
      ctx.fillRect(Math.round(neonSign.x - 11), Math.round(neonSign.y - 1), 22, 9);
      window.MidnightPixelFont.drawBitmapText(ctx, neonSign.text, neonSign.x, neonSign.y, 1, pulse, 1);
    }

    drawClockHands(ctx, clockTime.hour, clockTime.minute);
  }

  function drawPixelHeart(ctx, x, y, color, hiColor) {
    const pattern = [
      ".ooo.ooo.",
      "o111o111o",
      "o1H11111o",
      "o1111111o",
      ".o11111o.",
      "..o111o..",
      "...o1o...",
      "....o...."
    ];
    const x0 = Math.round(x - 4);
    const y0 = Math.round(y - 4);
    for (let r = 0; r < pattern.length; r++) {
      for (let c = 0; c < pattern[r].length; c++) {
        const ch = pattern[r][c];
        if (ch === ".") continue;
        if (ch === "o") ctx.fillStyle = "#0a0818";
        else if (ch === "H") ctx.fillStyle = hiColor;
        else ctx.fillStyle = color;
        ctx.fillRect(x0 + c, y0 + r, 1, 1);
      }
    }
  }

  function drawPixelArrowDown(ctx, x, y, color) {
    const pattern = [
      "ooooooo",
      "o11111o",
      ".o111o.",
      "..o1o..",
      "...o..."
    ];
    const x0 = Math.round(x - 3);
    const y0 = Math.round(y);
    for (let r = 0; r < pattern.length; r++) {
      for (let c = 0; c < pattern[r].length; c++) {
        const ch = pattern[r][c];
        if (ch === ".") continue;
        ctx.fillStyle = ch === "o" ? "#0a0818" : color;
        ctx.fillRect(x0 + c, y0 + r, 1, 1);
      }
    }
  }

  function drawRocketSprite(ctx, x, yBase, themeName, glowHover) {
    const th = ROCKET_THEMES[themeName] || ROCKET_THEMES.pink;
    const rx = Math.round(x);
    const yb = Math.round(yBase);

    if (glowHover) {
      ctx.fillStyle = "rgba(255, 244, 190, 0.25)";
      ctx.fillRect(rx - 5, yb - 20, 11, 20);
    }

    // Wooden stick resting flush on stone coping
    ctx.fillStyle = "#8c6239";
    ctx.fillRect(rx, yb - 6, 1, 6);
    ctx.fillStyle = "#59381d";
    ctx.fillRect(rx + 1, yb - 4, 1, 4);

    // Side stabilizing fins
    ctx.fillStyle = th.shade;
    ctx.fillRect(rx - 3, yb - 8, 1, 3);
    ctx.fillRect(rx + 3, yb - 8, 1, 3);

    // Crisp candy-striped rocket body
    const bodyTop = yb - 15;
    for (let row = 0; row < 9; row++) {
      for (let col = -2; col <= 2; col++) {
        const stripe = ((row + col + 4) % 4) < 2;
        if (col === 2) ctx.fillStyle = stripe ? th.shade : "#dfd2ba";
        else ctx.fillStyle = stripe ? th.stripe : th.white;
        ctx.fillRect(rx + col, bodyTop + row, 1, 1);
      }
    }

    // Pointed cone nose
    ctx.fillStyle = th.nose;
    ctx.fillRect(rx - 3, bodyTop - 1, 7, 1);
    ctx.fillStyle = th.stripe;
    ctx.fillRect(rx - 2, bodyTop - 2, 5, 1);
    ctx.fillRect(rx - 1, bodyTop - 3, 3, 1);
    ctx.fillStyle = "#fff8dc";
    ctx.fillRect(rx, bodyTop - 4, 1, 1);
    ctx.fillStyle = th.shade;
    ctx.fillRect(rx + 2, bodyTop - 1, 1, 1);

    // Warm fuse spark pixel
    ctx.fillStyle = "#ffe066";
    ctx.fillRect(rx - 1, yb - 5, 1, 1);
  }

  function drawParapetAndRockets(ctx, time, parapetProgress) {
    if (parapetProgress <= 0.001) return;

    const slideOffset = Math.round((1 - parapetProgress) * (parapetHeight + 20));
    const ledgeTop = horizonY + slideOffset;

    // 1. Thin dark poles + sweeping catenary fairy string lights
    const poleSpan = vw < 240 ? 48 : 58;
    const startPoleX = cx - Math.ceil(cx / poleSpan) * poleSpan;
    const bulbColors = ["#ffe066", "#ff6b9d", "#5ce1e6", "#ffa366"];
    const poleTopY = ledgeTop - 15;

    for (let px = startPoleX; px <= vw + poleSpan; px += poleSpan) {
      if (px >= -2 && px <= vw + 2) {
        ctx.fillStyle = FG.outline;
        ctx.fillRect(px, poleTopY, 2, 15);
        ctx.fillStyle = FG.rim;
        ctx.fillRect(px, poleTopY, 1, 15);
        ctx.fillStyle = FG.rimHi;
        ctx.fillRect(px - 1, poleTopY - 1, 4, 1);
      }
    }

    let bulbIdx = 0;
    for (let px = startPoleX; px < vw + poleSpan; px += poleSpan) {
      const nextPx = px + poleSpan;
      for (let x = px + 2; x < nextPx; x++) {
        if (x < -4 || x > vw + 4) continue;
        const u = (x - px) / poleSpan;
        const sag = 4 * u * (1 - u) * 7.2;
        const wy = Math.round(poleTopY + 1 + sag);
        ctx.fillStyle = "#0e132b";
        ctx.fillRect(x, wy, 1, 1);

        if ((x - px) % 7 === 3) {
          const bc = bulbColors[bulbIdx % bulbColors.length];
          const tw = 0.72 + 0.28 * Math.sin(time * 3.0 + bulbIdx * 1.5);
          ctx.globalAlpha = 0.36 * tw;
          ctx.fillStyle = bc;
          ctx.fillRect(x - 1, wy + 1, 3, 3);
          ctx.globalAlpha = 1;
          ctx.fillStyle = tw > 0.85 ? "#fffdf0" : bc;
          ctx.fillRect(x, wy + 2, 1, 1);
          bulbIdx++;
        }
      }
    }

    // 2. Sleek chunky brick parapet wall with segmented coping slabs
    for (let sx = 0; sx < vw; sx += 16) {
      ctx.fillStyle = "#6373a6";
      ctx.fillRect(sx, ledgeTop, 15, 3);
      ctx.fillStyle = "#8596c9";
      ctx.fillRect(sx, ledgeTop, 15, 1);
      ctx.fillStyle = "#404e7d";
      ctx.fillRect(sx, ledgeTop + 3, 15, 1);
      ctx.fillStyle = "#080c1d";
      ctx.fillRect(sx + 15, ledgeTop, 1, 4);
    }

    const brickStart = ledgeTop + 4;
    ctx.fillStyle = "#080c1d";
    ctx.fillRect(0, brickStart, vw, vh - brickStart + 10);

    const brickH = 6;
    const brickW = 12;
    let rowIdx = 0;
    for (let y = brickStart + 1; y < vh + 4; y += brickH) {
      const xOffset = rowIdx % 2 === 0 ? 0 : Math.floor(brickW / 2);
      for (let x = -xOffset; x < vw + brickW; x += brickW) {
        const hash = (x * 11 + y * 17) & 7;
        ctx.fillStyle = hash < 3 ? "#162044" : hash < 6 ? "#1f2c59" : "#28376b";
        ctx.fillRect(x, y, brickW - 1, brickH - 1);
        ctx.fillStyle = "rgba(133, 150, 201, 0.16)";
        ctx.fillRect(x, y, brickW - 1, 1);
      }
      rowIdx++;
    }

    // 3. Three clickable candy-striped rockets + dark-outlined pointers / hearts
    const bob = Math.round(Math.sin(time * 4.2) * 1.6);
    for (const r of rockets) {
      if (r.state === "launching") continue;
      const ry = r.y + slideOffset;
      drawRocketSprite(ctx, r.x, ry, r.theme, hoveredRocket === r.index && showIndicators);

      if (showIndicators && parapetProgress > 0.85) {
        const th = ROCKET_THEMES[r.theme];
        if (r.state === "unlaunched") {
          drawPixelArrowDown(ctx, r.x, ry - 27 + bob, "#ff6b9d");
        } else if (r.state === "viewed") {
          drawPixelHeart(ctx, r.x, ry - 25 + bob, th.heart, th.heartHi);
        }
      }
    }

    // Ambient tiny fuse sparks
    for (const s of fuseSparks) {
      const a = 1 - s.life / s.maxLife;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y + slideOffset), 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  function hitTestRocket(vx, vy) {
    for (const r of rockets) {
      if (r.state === "launching") continue;
      if (Math.abs(vx - r.x) <= 12 && vy >= r.y - 34 && vy <= r.y + 4) {
        return r.index;
      }
    }
    return -1;
  }

  return {
    resize,
    update,
    drawSkyAndBackdrop,
    drawCityscapeLayers,
    drawParapetAndRockets,
    drawRocketSprite,
    hitTestRocket,
    setHoveredRocket: (idx) => {
      hoveredRocket = idx;
    },
    setRocketState: (idx, state) => {
      if (rockets[idx]) rockets[idx].state = state;
    },
    getRocketPosition: (idx) =>
      rockets[idx] ? { x: rockets[idx].x, y: rockets[idx].y } : { x: cx, y: horizonY },
    setShowIndicators: (show) => {
      showIndicators = !!show;
    },
    getMetrics: () => ({
      vw,
      vh,
      cx,
      horizonY,
      parapetHeight,
      clockCenter,
      clockSpireTopY
    })
  };
})();
