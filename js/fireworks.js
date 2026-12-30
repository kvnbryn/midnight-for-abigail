/**
 * Refined Multi-Layered Pixel Firework & Photo Stardust Morph Engine:
 *  - Instantaneous white-hot detonation core flashes (0.12s crisp burst POP)
 *  - Multi-stage spark color cooling (white-hot -> vibrant hue -> warm ember)
 *  - Razor-crisp sky-tap bursts:
 *      * loveHeart     (double-outlined pink/white heart + golden inner willow drops)
 *      * starSpark     (5-point pixel star + glowing '+' tip flares + silver dust)
 *      * glitterStrobe (wide peony with rapid silver-gold strobe twinkle drift)
 *      * willowCascade (organic long/short golden willow strands + gentle breeze sway)
 *      * saturnRing    (tilted neon elliptical ring + contrasting core burst)
 *      * chrysanthemum (dense dual-color radial bursts + outer star crosses)
 *  - Signature Photo Materialize: ~1,800 cream-gold stardust pixels swirl gracefully
 *    into exact RGB photo pixels + crisp 1px shimmering border pulse at lock-in!
 *  - Signature Photo Disintegrate: luminous white-gold ignition wave peels bottom-to-top
 *    & edges inward into drifting golden pixel sand swaying in the night breeze!
 */
window.MidnightFireworks = (function () {
  const PALETTES = {
    gold: ["#fffbe0", "#ffe066", "#f5a642", "#c96d1e"],
    rose: ["#fff2f7", "#ff8ab8", "#ff4d8c", "#c92a6a"],
    cyan: ["#e6ffff", "#5ce1e6", "#2eb8d9", "#9ef7ff"],
    emerald: ["#e8fff1", "#5ef2a5", "#27c27d", "#b5ffd6"],
    violet: ["#f5e8ff", "#c77dff", "#9d4edd", "#e6c7ff"],
    coral: ["#fff0e8", "#ff9b71", "#ff6b6b", "#ffd166"],
    silver: ["#ffffff", "#e6e9ff", "#b8c0f0", "#ffe9ad"]
  };

  // Rich weighted sky-tap pool (heavy on love hearts, stars, strobes & willows!)
  const SKY_TAP_POOL = [
    "loveHeart",
    "loveHeart",
    "loveHeart",
    "starSpark",
    "starSpark",
    "glitterStrobe",
    "glitterStrobe",
    "willowCascade",
    "willowCascade",
    "chrysanthemum",
    "saturnRing"
  ];

  const GOLD_TEXT_GRAD = [
    "#fffbe0",
    "#fff0a8",
    "#ffd95c",
    "#ffbe3d",
    "#f59b2c",
    "#e87e24",
    "#c95d1e"
  ];
  const PINK_TEXT_GRAD = [
    "#ffffff",
    "#fff0f7",
    "#ffd1e8",
    "#ff9bc8",
    "#ff6ba8",
    "#f0488a",
    "#d12c6f"
  ];

  let rockets = [];
  let particles = [];
  let rings = [];
  let flashes = [];
  let photoPixels = [];
  let lockPulses = [];
  let skyFlash = 0;

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function addRing(x, y, maxR, color, layer, duration) {
    rings.push({
      x,
      y,
      r: 2,
      maxR: maxR || 24,
      color: color || "#fff8d6",
      layer: layer || "front",
      life: 0,
      maxLife: duration || 0.48
    });
  }

  function addBurstFlash(x, y, radius, color, layer) {
    flashes.push({
      x,
      y,
      r: radius || 9,
      color: color || "#ffffff",
      layer: layer || "front",
      life: 0,
      maxLife: 0.13
    });
  }

  function spawnSmokePuff(x, y, layer) {
    for (let i = 0; i < 10; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 4,
        y: y + (Math.random() - 0.5) * 2,
        vx: (Math.random() - 0.5) * 20,
        vy: -5 - Math.random() * 14,
        gravity: -4,
        drag: 0.94,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.35,
        color: i % 2 === 0 ? "#8e94b8" : "#c7cbe8",
        hotColor: "#ffffff",
        emberColor: "#5e6487",
        size: 1,
        layer: layer || "front",
        mode: "smoke",
        twinkle: false
      });
    }
  }

  function drawStarCross(ctx, x, y, color, alpha, big) {
    const px = Math.round(x);
    const py = Math.round(y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(px, py, 1, 1);
    ctx.globalAlpha = alpha * 0.72;
    ctx.fillRect(px - 1, py, 3, 1);
    ctx.fillRect(px, py - 1, 1, 3);
    if (big) {
      ctx.globalAlpha = alpha * 0.42;
      ctx.fillRect(px - 2, py, 1, 1);
      ctx.fillRect(px + 2, py, 1, 1);
      ctx.fillRect(px, py - 2, 1, 1);
      ctx.fillRect(px, py + 2, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  function explodeBurst(x, y, style, paletteKey, options) {
    const opts = options || {};
    const layer = opts.layer || "front";
    const pal = PALETTES[paletteKey] || PALETTES.gold;
    const scale = opts.scale || 1;

    skyFlash = Math.min(1, skyFlash + (opts.flash || 0.4) * scale);
    addBurstFlash(x, y, Math.round(9 * scale), "#fffef2", layer);

    if (window.MidnightAudio && !opts.silent) {
      window.MidnightAudio.playBurst(
        opts.soundIntensity !== undefined ? opts.soundIntensity : 0.8 * scale,
        style
      );
    }

    addRing(x, y, Math.round(21 * scale), pal[0], layer, 0.44);

    // 1. LOVE HEART: crisp uniform radial bloom + glowing double outline + golden inner drips
    if (style === "loveHeart" || style === "heart") {
      const pts = window.MidnightPixelFont.sampleHeartPoints(Math.round(22 * scale));
      const hPal =
        paletteKey === "cyan" ? PALETTES.cyan : paletteKey === "gold" ? PALETTES.gold : PALETTES.rose;
      for (const p of pts) {
        // Uniform expansion keeps heart silhouette razor crisp!
        const speed = 1.46;
        particles.push({
          x,
          y,
          vx: p.x * speed,
          vy: p.y * speed - 4,
          gravity: 13.5,
          drag: 0.96,
          life: 0,
          maxLife: 1.95 + Math.random() * 0.5,
          color: p.ring === "inner" ? "#fff8fb" : p.ring === "mid" ? hPal[1] : hPal[2],
          hotColor: "#ffffff",
          emberColor: hPal[3],
          size: 1,
          layer,
          mode: p.ring === "inner" && Math.random() < 0.35 ? "willow" : "spark",
          trailTimer: 0,
          seed: Math.random() * 6.28,
          twinkle: true
        });
      }
      // Delicate golden weeping drops & twinkle star crosses drifting from inside the heart
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 10 + Math.random() * 26;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * sp * scale,
          vy: Math.sin(a) * sp * scale - 2,
          gravity: 22,
          drag: 0.958,
          life: 0,
          maxLife: 1.7 + Math.random() * 0.55,
          color: i % 2 === 0 ? "#fff6c2" : "#ffd452",
          hotColor: "#ffffff",
          emberColor: "#d97724",
          size: 1,
          layer,
          mode: i % 3 === 0 ? "sparkStar" : "willow",
          trailTimer: 0,
          seed: Math.random() * 6.28,
          twinkle: true
        });
      }
      return;
    }

    // 2. STAR SPARK: razor-sharp 5-pointed star + bright '+' tip flares + silver dust
    if (style === "starSpark") {
      const sPal = pick([PALETTES.gold, PALETTES.cyan, PALETTES.silver]);
      const pts = window.MidnightPixelFont.sampleStarPoints(Math.round(24 * scale));
      for (const p of pts) {
        const sp = 1.54;
        particles.push({
          x,
          y,
          vx: p.x * sp,
          vy: p.y * sp,
          gravity: 15,
          drag: 0.958,
          life: 0,
          maxLife: 1.85 + Math.random() * 0.48,
          color: p.ring === "tip" ? "#ffffff" : p.ring === "ray" ? sPal[0] : sPal[1],
          hotColor: "#ffffff",
          emberColor: sPal[3],
          size: 1,
          layer,
          mode: p.ring === "tip" ? "bigStar" : "streak",
          trailTimer: 0,
          seed: Math.random() * 6.28,
          twinkle: true
        });
      }
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 22 + Math.random() * 34;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * sp * scale,
          vy: Math.sin(a) * sp * scale,
          gravity: 22,
          drag: 0.952,
          life: 0,
          maxLife: 1.5 + Math.random() * 0.45,
          color: i % 2 === 0 ? "#ffffff" : sPal[1],
          hotColor: "#ffffff",
          emberColor: sPal[2],
          size: 1,
          layer,
          mode: "sparkStar",
          seed: Math.random() * 6.28,
          twinkle: true
        });
      }
      return;
    }

    // 3. GLITTER STROBE: wide peony shell with rapid silver-gold strobe twinkle!
    if (style === "glitterStrobe") {
      const gPal = pick([PALETTES.silver, PALETTES.gold, PALETTES.cyan]);
      const count = Math.round(78 * scale);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = (14 + Math.random() * 44) * scale;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 4,
          gravity: 16,
          drag: 0.956,
          life: 0,
          maxLife: 2.25 + Math.random() * 0.85,
          color: i % 3 === 0 ? "#ffffff" : gPal[1],
          hotColor: "#ffffff",
          emberColor: gPal[2],
          size: 1,
          layer,
          mode: i % 5 === 0 ? "sparkStar" : "strobe",
          seed: Math.random() * 12.56,
          breeze: true,
          twinkle: true
        });
      }
      return;
    }

    // 4. SATURN RING: vibrant tilted neon ellipse + contrasting core burst
    if (style === "saturnRing") {
      const ringPal = pick([PALETTES.emerald, PALETTES.cyan]);
      const corePal = pick([PALETTES.rose, PALETTES.gold, PALETTES.violet]);
      const tilt = (Math.random() < 0.5 ? 1 : -1) * 0.42;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const count = Math.round(58 * scale);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const rx = Math.cos(a) * 60 * scale;
        const ry = Math.sin(a) * 18 * scale;
        particles.push({
          x,
          y,
          vx: rx * cosT - ry * sinT,
          vy: rx * sinT + ry * cosT,
          gravity: 14,
          drag: 0.958,
          life: 0,
          maxLife: 1.7 + Math.random() * 0.45,
          color: i % 3 === 0 ? ringPal[0] : ringPal[1],
          hotColor: "#ffffff",
          emberColor: ringPal[2],
          size: 1,
          layer,
          mode: "streak",
          trailTimer: 0,
          seed: Math.random() * 6.28,
          twinkle: true
        });
      }
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (12 + Math.random() * 25) * scale;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          gravity: 22,
          drag: 0.954,
          life: 0,
          maxLife: 1.45 + Math.random() * 0.35,
          color: i % 2 === 0 ? corePal[0] : corePal[1],
          hotColor: "#ffffff",
          emberColor: corePal[3],
          size: 1,
          layer,
          mode: "spark",
          seed: Math.random() * 6.28,
          twinkle: true
        });
      }
      return;
    }

    // 5. WILLOW CASCADE: organic variable-length golden strands swaying in the breeze!
    if (style === "willowCascade" || style === "willow") {
      const count = Math.round(78 * scale);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
        const isLong = i % 3 !== 0;
        const speed = (isLong ? 22 + Math.random() * 34 : 12 + Math.random() * 22) * scale;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 9,
          gravity: isLong ? 34 : 24,
          drag: isLong ? 0.962 : 0.956,
          life: 0,
          maxLife: isLong ? 2.45 + Math.random() * 0.95 : 1.7 + Math.random() * 0.55,
          color: isLong ? "#ffe066" : "#fffbe0",
          hotColor: "#ffffff",
          emberColor: "#c96d1e",
          size: 1,
          layer,
          mode: isLong ? "willow" : "strobe",
          trailTimer: 0,
          breeze: true,
          seed: Math.random() * 12.56,
          twinkle: true
        });
      }
      // Subtle staggered secondary crackle flashes inside the drooping willow
      for (let c = 0; c < 6; c++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 18 + Math.random() * 28;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * sp * scale,
          vy: Math.sin(a) * sp * scale,
          gravity: 26,
          drag: 0.96,
          life: -0.35 - Math.random() * 0.45,
          maxLife: 0.45,
          color: "#ffffff",
          hotColor: "#ffffff",
          emberColor: "#ffd452",
          size: 1,
          layer,
          mode: "bigStar",
          seed: Math.random() * 6.28,
          twinkle: false
        });
      }
      return;
    }

    // 6. Dense dual-color CHRYSANTHEMUM / PEONY
    const count = Math.round(80 * scale);
    const secondPal = pick(Object.values(PALETTES));
    for (let i = 0; i < count; i++) {
      const isOuter = i < count * 0.68;
      const a = isOuter
        ? (i / (count * 0.68)) * Math.PI * 2 + (Math.random() - 0.5) * 0.1
        : Math.random() * Math.PI * 2;
      const speed = (isOuter ? 35 + Math.random() * 24 : 14 + Math.random() * 20) * scale;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        gravity: 25,
        drag: 0.96,
        life: 0,
        maxLife: (isOuter ? 1.65 : 1.3) + Math.random() * 0.45,
        color: isOuter ? (Math.random() < 0.28 ? pal[0] : pick(pal)) : pick(secondPal),
        hotColor: "#ffffff",
        emberColor: isOuter ? pal[3] : secondPal[3],
        size: 1,
        layer,
        mode: isOuter ? "streak" : "spark",
        trailTimer: 0,
        seed: Math.random() * 6.28,
        twinkle: true
      });
    }
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      const sp = 54 * scale;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        gravity: 22,
        drag: 0.955,
        life: 0,
        maxLife: 1.5 + Math.random() * 0.35,
        color: pal[0],
        hotColor: "#ffffff",
        emberColor: pal[2],
        size: 1,
        layer,
        mode: "sparkStar",
        seed: Math.random() * 6.28,
        twinkle: true
      });
    }
  }

  function launchSkyFirework(targetX, targetY, opts) {
    const o = opts || {};
    const style = o.style || pick(SKY_TAP_POOL);
    const paletteKey =
      o.palette ||
      (style === "loveHeart"
        ? pick(["rose", "rose", "coral"])
        : style === "willowCascade"
        ? "gold"
        : style === "glitterStrobe"
        ? pick(["silver", "gold", "cyan"])
        : pick(["gold", "rose", "cyan", "emerald", "violet", "coral", "silver"]));
    const startX = targetX + (Math.random() - 0.5) * 18;
    const metrics = window.MidnightSkyline.getMetrics();
    const startY = o.startY !== undefined ? o.startY : metrics.horizonY + 2;
    const duration = o.duration || 0.42 + Math.random() * 0.16;

    if (window.MidnightAudio && !o.silent) {
      window.MidnightAudio.playLaunch(false);
    }

    rockets.push({
      kind: "sky",
      x: startX,
      y: startY,
      startX,
      startY,
      targetX,
      targetY,
      elapsed: 0,
      duration,
      palette: paletteKey,
      style,
      layer: o.layer || "front",
      scale: o.scale || 1,
      flash: o.flash || 0.34,
      silent: !!o.silent,
      soundIntensity: o.soundIntensity,
      trailTimer: 0
    });
  }

  function samplePhotoColors(imgEl, rect, cols, rows) {
    const samples = [];
    const fallbackPalette = [
      [255, 240, 200],
      [245, 198, 130],
      [224, 152, 128],
      [196, 126, 152],
      [148, 112, 168],
      [255, 248, 226]
    ];

    let data = null;
    try {
      if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
        const off = document.createElement("canvas");
        off.width = cols;
        off.height = rows;
        const octx = off.getContext("2d");
        const imgAspect = imgEl.naturalWidth / imgEl.naturalHeight;
        const dstAspect = cols / rows;
        let sx = 0,
          sy = 0,
          sw = imgEl.naturalWidth,
          sh = imgEl.naturalHeight;
        if (imgAspect > dstAspect) {
          sw = sh * dstAspect;
          sx = (imgEl.naturalWidth - sw) / 2;
        } else {
          sh = sw / dstAspect;
          sy = (imgEl.naturalHeight - sh) / 2;
        }
        octx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, cols, rows);
        data = octx.getImageData(0, 0, cols, rows).data;
      }
    } catch (_) {
      data = null;
    }

    const cellW = rect.w / cols;
    const cellH = rect.h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let rgb;
        if (data) {
          const i = (r * cols + c) * 4;
          rgb = [data[i], data[i + 1], data[i + 2]];
        } else {
          rgb = fallbackPalette[(r * 7 + c * 11) % fallbackPalette.length];
        }
        samples.push({
          tx: rect.x + (c + 0.5) * cellW,
          ty: rect.y + (r + 0.5) * cellH,
          nr: r / Math.max(1, rows - 1),
          nc: c / Math.max(1, cols - 1),
          r: rgb[0],
          g: rgb[1],
          b: rgb[2]
        });
      }
    }
    return samples;
  }

  function launchPhotoMaterialize(imgEl, targetRect, startX, startY, themeName, onMaterialized) {
    const centerX = targetRect.x + targetRect.w / 2;
    const centerY = targetRect.y + targetRect.h / 2;
    spawnSmokePuff(startX, startY - 2, "front");
    if (window.MidnightAudio) window.MidnightAudio.playLaunch(true);

    rockets.push({
      kind: "memory",
      themeName,
      x: startX,
      y: startY,
      startX,
      startY,
      targetX: centerX,
      targetY: centerY,
      targetRect,
      imgEl,
      elapsed: 0,
      duration: 0.72,
      layer: "front",
      trailTimer: 0,
      onBurst: onMaterialized
    });
  }

  function spawnPhotoMaterializeSphere(imgEl, targetRect, themeName, onMaterialized) {
    const cx = targetRect.x + targetRect.w / 2;
    const cy = targetRect.y + targetRect.h / 2;
    const maxR = Math.max(targetRect.w, targetRect.h) * 0.94;
    const paletteMap = { pink: "rose", cyan: "cyan", gold: "gold" };
    const ringPal = PALETTES[paletteMap[themeName] || "gold"];

    skyFlash = Math.min(1, skyFlash + 0.78);
    addBurstFlash(cx, cy, 14, "#ffffff", "front");
    addRing(cx, cy, Math.round(maxR * 1.18), ringPal[0], "front", 0.62);
    addRing(cx, cy, Math.round(maxR * 0.8), "#fff8dc", "front", 0.48);

    if (window.MidnightAudio) {
      window.MidnightAudio.playBurst(1.05, "chrysanthemum");
      setTimeout(() => {
        if (window.MidnightAudio) window.MidnightAudio.playPhotoMaterialize();
      }, 260);
    }

    for (let i = 0; i < 68; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 28 + Math.random() * 54;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        gravity: 20,
        drag: 0.96,
        life: 0,
        maxLife: 1.5 + Math.random() * 0.65,
        color: i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#ffe89e" : ringPal[1],
        hotColor: "#ffffff",
        emberColor: ringPal[2],
        size: 1,
        layer: "front",
        mode: i % 4 === 0 ? "sparkStar" : "spark",
        seed: Math.random() * 6.28,
        twinkle: true
      });
    }

    // Denser ~1,800 crisp RGB pixels with graceful angular swirl into photo frame!
    const cols = 42;
    const rows = Math.max(30, Math.round((cols * targetRect.h) / Math.max(1, targetRect.w)));
    const samples = samplePhotoColors(imgEl, targetRect, cols, rows);
    const sz = Math.max(1, Math.ceil(targetRect.w / cols));

    for (const s of samples) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * maxR;
      const sx = cx + Math.cos(a) * dist;
      const sy = cy + Math.sin(a) * dist;
      const isWarmWhite = Math.random() < 0.45;
      photoPixels.push({
        mode: "materialize",
        x: cx,
        y: cy,
        startX: cx,
        startY: cy,
        cx,
        cy,
        sphereX: sx,
        sphereY: sy,
        sphereAngle: Math.atan2(sy - cy, sx - cx),
        sphereDist: dist,
        swirlDir: Math.random() < 0.5 ? 1 : -1,
        tx: s.tx,
        ty: s.ty,
        sr: 255,
        sg: isWarmWhite ? 250 : 216,
        sb: isWarmWhite ? 228 : 130,
        tr: s.r,
        tg: s.g,
        tb: s.b,
        elapsed: 0,
        expandDur: 0.34 + Math.random() * 0.12,
        gatherDelay: Math.random() * 0.14,
        gatherDur: 0.54 + Math.random() * 0.18,
        holdEnd: 1.24,
        size: sz
      });
    }

    // Crisp 1px shimmering cream-gold border pulse right at lock-in (~0.94s)!
    setTimeout(() => {
      lockPulses.push({
        rect: targetRect,
        life: 0,
        maxLife: 0.38
      });
    }, 900);

    setTimeout(() => {
      if (typeof onMaterialized === "function") onMaterialized();
    }, 960);
  }

  function triggerPhotoDisintegrate(imgEl, rect, onDone) {
    if (window.MidnightAudio) window.MidnightAudio.playPhotoDisintegrate();

    const cols = 42;
    const rows = Math.max(30, Math.round((cols * rect.h) / Math.max(1, rect.w)));
    const samples = samplePhotoColors(imgEl, rect, cols, rows);
    const sz = Math.max(1, Math.ceil(rect.w / cols));

    for (const s of samples) {
      const edgeFactor = Math.abs(s.nc - 0.5) * 2;
      const delay = (1 - s.nr) * 0.38 + (1 - edgeFactor) * 0.16 + Math.random() * 0.12;
      photoPixels.push({
        mode: "disintegrate",
        x: s.tx,
        y: s.ty,
        vx: (s.nc - 0.5) * 26 + (Math.random() - 0.5) * 16,
        vy: -6 + Math.random() * 14,
        r: s.r,
        g: s.g,
        b: s.b,
        delay,
        elapsed: 0,
        maxLife: 1.55 + Math.random() * 0.95,
        seed: Math.random() * 12.56,
        size: sz
      });
    }

    for (let i = 0; i < 48; i++) {
      particles.push({
        x: rect.x + Math.random() * rect.w,
        y: rect.y + Math.random() * rect.h,
        vx: (Math.random() - 0.5) * 22,
        vy: -8 + Math.random() * 16,
        gravity: 14,
        drag: 0.98,
        life: -Math.random() * 0.35,
        maxLife: 1.6 + Math.random() * 0.8,
        color: i % 2 === 0 ? "#fff8d6" : "#ffd452",
        hotColor: "#ffffff",
        emberColor: "#d97724",
        size: 1,
        layer: "front",
        mode: "sparkStar",
        breeze: true,
        seed: Math.random() * 12.56,
        twinkle: true
      });
    }

    if (typeof onDone === "function") {
      setTimeout(onDone, 920);
    }
  }

  function launchCountdownDigit(digitNum, originX, targetY, onBurst) {
    const metrics = window.MidnightSkyline.getMetrics();
    spawnSmokePuff(originX, metrics.horizonY, "front");
    if (window.MidnightAudio) window.MidnightAudio.playLaunch(false);

    rockets.push({
      kind: "countdown",
      digitNum: Number(digitNum),
      digitText: String(digitNum),
      x: originX,
      y: metrics.horizonY + 2,
      startX: originX,
      startY: metrics.horizonY + 2,
      targetX: originX,
      targetY,
      elapsed: 0,
      duration: 0.36,
      layer: "front",
      trailTimer: 0,
      onBurst
    });
  }

  function launchTextBurst(text, centerX, centerY, gradTheme, scale, holdDuration, glitterCascade) {
    const metrics = window.MidnightSkyline.getMetrics();
    const maxW = Math.round(metrics.vw * 0.88);
    const sub = metrics.vw > 280 ? 2 : 1;
    const pts = window.MidnightPixelFont.sampleTextPoints(text, scale || 2, maxW, sub);
    const grad = gradTheme === "pink" ? PINK_TEXT_GRAD : GOLD_TEXT_GRAD;

    skyFlash = Math.min(1, skyFlash + 0.68);
    addBurstFlash(centerX, centerY, 13, "#fffef2", "front");
    addRing(centerX, centerY, Math.round(metrics.vw * 0.16), grad[0], "front", 0.5);
    if (window.MidnightAudio) window.MidnightAudio.playBurst(1.0, "chrysanthemum");

    for (const p of pts) {
      const idx = Math.min(grad.length - 1, Math.floor(p.rowRatio * grad.length));
      // Break up gracefully from outer edges inward during disintegration!
      const edgeDelay = Math.abs(p.colRatio - 0.5) < 0.25 ? 0.45 : 0;
      particles.push({
        x: centerX + (Math.random() - 0.5) * 14,
        y: centerY + (Math.random() - 0.5) * 8,
        homeX: centerX + p.x,
        homeY: centerY + p.y,
        colRatio: p.colRatio,
        vx: 0,
        vy: 0,
        life: 0,
        holdTime: holdDuration + edgeDelay + Math.random() * 0.4,
        maxLife:
          holdDuration +
          edgeDelay +
          (glitterCascade ? 3.3 + Math.random() * 2.1 : 1.5 + Math.random() * 0.8),
        color: grad[idx],
        altColor: "#ffffff",
        size: Math.max(2, p.blockSize || 1),
        layer: "front",
        mode: "text",
        glitterCascade: !!glitterCascade,
        breeze: true,
        seed: Math.random() * 12.56,
        twinkle: true
      });
    }
  }

  function spawnGlitterCurtain(count) {
    const metrics = window.MidnightSkyline.getMetrics();
    const total = count || 130;
    for (let i = 0; i < total; i++) {
      particles.push({
        x: Math.random() * metrics.vw,
        y: 6 + Math.random() * (metrics.horizonY * 0.45),
        vx: (Math.random() - 0.5) * 12,
        vy: 8 + Math.random() * 18,
        gravity: 6,
        drag: 0.992,
        life: -Math.random() * 1.1,
        maxLife: 3.1 + Math.random() * 2.2,
        color: i % 4 === 0 ? "#fffbe0" : i % 4 === 1 ? "#ffd452" : i % 4 === 2 ? "#ff9bc8" : "#ffba52",
        size: 1,
        layer: "front",
        mode: "glitter",
        breeze: true,
        seed: Math.random() * 12.56,
        twinkle: true
      });
    }
  }

  function update(dt, time) {
    const tNow = time || performance.now() / 1000;
    skyFlash = Math.max(0, skyFlash - dt * 1.6);

    // 1. Burst flashes
    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].life += dt;
      if (flashes[i].life >= flashes[i].maxLife) flashes.splice(i, 1);
    }

    // 2. Lock-in border pulses
    for (let i = lockPulses.length - 1; i >= 0; i--) {
      lockPulses[i].life += dt;
      if (lockPulses[i].life >= lockPulses[i].maxLife) lockPulses.splice(i, 1);
    }

    // 3. Flying rockets
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.elapsed += dt;
      const t = Math.min(1, r.elapsed / r.duration);
      const ease = 1 - (1 - t) * (1 - t);
      r.x = r.startX + (r.targetX - r.startX) * t;
      r.y = r.startY + (r.targetY - r.startY) * ease;

      r.trailTimer -= dt;
      if (r.trailTimer <= 0) {
        r.trailTimer = r.kind === "memory" ? 0.015 : 0.024;
        const count = r.kind === "memory" ? 4 : 2;
        for (let k = 0; k < count; k++) {
          particles.push({
            x: r.x + (Math.random() - 0.5) * (r.kind === "memory" ? 3 : 1.5),
            y: r.y + (Math.random() - 0.5) * 1.5,
            vx: (Math.random() - 0.5) * (r.kind === "memory" ? 22 : 12),
            vy: 14 + Math.random() * 18,
            gravity: 22,
            drag: 0.94,
            life: 0,
            maxLife: r.kind === "memory" ? 0.42 + Math.random() * 0.2 : 0.26 + Math.random() * 0.14,
            color: k === 0 ? "#fff8d6" : Math.random() < 0.5 ? "#ffcf5c" : "#ff8a3d",
            hotColor: "#ffffff",
            emberColor: "#c96d1e",
            size: 1,
            layer: r.layer,
            mode: "spark",
            twinkle: true
          });
        }
      }

      if (t >= 1) {
        rockets.splice(i, 1);
        if (r.kind === "memory") {
          spawnPhotoMaterializeSphere(r.imgEl, r.targetRect, r.themeName, r.onBurst);
        } else if (r.kind === "countdown") {
          const isPink = r.digitNum <= 4;
          const grad = isPink ? PINK_TEXT_GRAD : GOLD_TEXT_GRAD;
          skyFlash = Math.min(1, skyFlash + 0.58);
          addBurstFlash(r.targetX, r.targetY, 11, "#fffef2", "front");
          addRing(r.targetX, r.targetY, 34, isPink ? "#ffb8d8" : "#ffe89e", "front", 0.5);
          if (window.MidnightAudio) {
            window.MidnightAudio.playBurst(0.76, "chrysanthemum");
            window.MidnightAudio.playCountdownTick(r.digitNum);
          }
          const digitPts = window.MidnightPixelFont.sampleTextPoints(r.digitText, 4.2, 86, 1);
          for (const p of digitPts) {
            const gi = Math.min(grad.length - 1, Math.floor(p.rowRatio * grad.length));
            particles.push({
              x: r.targetX + (Math.random() - 0.5) * 6,
              y: r.targetY + (Math.random() - 0.5) * 6,
              homeX: r.targetX + p.x,
              homeY: r.targetY + p.y,
              colRatio: p.colRatio,
              vx: 0,
              vy: 0,
              life: 0,
              holdTime: 0.64 + Math.random() * 0.14,
              maxLife: 1.2 + Math.random() * 0.28,
              color: grad[gi],
              altColor: "#ffffff",
              size: 4,
              layer: "front",
              mode: "text",
              glitterCascade: false,
              twinkle: true
            });
          }
          for (let s = 0; s < 40; s++) {
            const a = (s / 40) * Math.PI * 2;
            const sp = 32 + Math.random() * 20;
            particles.push({
              x: r.targetX,
              y: r.targetY,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              gravity: 22,
              drag: 0.955,
              life: 0,
              maxLife: 0.92 + Math.random() * 0.35,
              color: s % 2 === 0 ? grad[0] : grad[3],
              hotColor: "#ffffff",
              emberColor: grad[5],
              size: 1,
              layer: "front",
              mode: s % 5 === 0 ? "sparkStar" : "willow",
              trailTimer: 0,
              breeze: true,
              seed: Math.random() * 6.28,
              twinkle: true
            });
          }
          if (typeof r.onBurst === "function") r.onBurst();
        } else {
          explodeBurst(r.targetX, r.targetY, r.style, r.palette, {
            layer: r.layer,
            scale: r.scale,
            flash: r.flash,
            silent: r.silent,
            soundIntensity: r.soundIntensity
          });
        }
      }
    }

    // 4. Shockwave rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.life += dt;
      const t = rg.life / rg.maxLife;
      rg.r = rg.maxR * (1 - Math.pow(1 - t, 3));
      if (rg.life >= rg.maxLife) rings.splice(i, 1);
    }

    // 5. Firework particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life < 0) continue;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }

      if (p.mode === "text") {
        if (p.life < p.holdTime) {
          p.x += (p.homeX - p.x) * Math.min(1, dt * 14);
          p.y += (p.homeY - p.y) * Math.min(1, dt * 14);
        } else {
          if (p.vx === 0 && p.vy === 0) {
            p.vx = (Math.random() - 0.5) * (p.glitterCascade ? 22 : 18);
            p.vy = p.glitterCascade ? 6 + Math.random() * 15 : -2 + Math.random() * 18;
            p.size = Math.min(p.size, 1);
          }
          if (p.breeze) p.x += Math.sin(tNow * 2.1 + (p.seed || 0)) * 5 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += (p.glitterCascade ? 14 : 26) * dt;
          p.vx *= 0.985;
        }
        continue;
      }

      if (p.breeze) {
        p.x += Math.sin(tNow * 2.2 + (p.seed || 0)) * 6 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.gravity || 24) * dt;
      const df = Math.pow(p.drag || 0.96, dt * 60);
      p.vx *= df;
      p.vy *= df;

      if ((p.mode === "willow" || p.mode === "streak") && p.life < p.maxLife * 0.8) {
        p.trailTimer -= dt;
        if (p.trailTimer <= 0) {
          p.trailTimer = p.mode === "willow" ? 0.03 : 0.04;
          const progress = p.life / p.maxLife;
          const tailCol =
            p.mode === "willow"
              ? progress < 0.22
                ? "#fffbe0"
                : progress < 0.52
                ? "#ffd452"
                : "#d97a26"
              : progress < 0.14
              ? "#ffffff"
              : p.color;
          particles.push({
            x: p.x,
            y: p.y,
            vx: (Math.random() - 0.5) * 3,
            vy: 2 + Math.random() * 5,
            gravity: p.mode === "willow" ? 12 : 8,
            drag: 0.92,
            life: 0,
            maxLife: p.mode === "willow" ? 0.58 : 0.28,
            color: tailCol,
            size: 1,
            layer: p.layer,
            mode: "ember",
            twinkle: false
          });
        }
      }
    }

    // 6. Photo materialize (angular swirl!) & disintegrate (breeze sand!)
    for (let i = photoPixels.length - 1; i >= 0; i--) {
      const pp = photoPixels[i];
      pp.elapsed += dt;

      if (pp.mode === "materialize") {
        if (pp.elapsed < pp.expandDur) {
          const u = pp.elapsed / pp.expandDur;
          const ease = 1 - Math.pow(1 - u, 3);
          pp.x = pp.startX + (pp.sphereX - pp.startX) * ease;
          pp.y = pp.startY + (pp.sphereY - pp.startY) * ease;
        } else if (pp.elapsed < pp.expandDur + pp.gatherDelay) {
          pp.y += 4 * dt;
        } else {
          const gTime = pp.elapsed - pp.expandDur - pp.gatherDelay;
          const u = Math.min(1, gTime / pp.gatherDur);
          const ease = u * u * (3 - 2 * u);
          // Graceful angular swirl offset that tapers cleanly to 0 at lock-in
          const swirlAmp = Math.sin(u * Math.PI) * 10 * pp.swirlDir;
          const perpX = -Math.sin(pp.sphereAngle) * swirlAmp;
          const perpY = Math.cos(pp.sphereAngle) * swirlAmp;
          pp.x = pp.sphereX + (pp.tx - pp.sphereX) * ease + perpX;
          pp.y = pp.sphereY + (pp.ty - pp.sphereY) * ease + perpY;
        }
        if (pp.elapsed >= pp.holdEnd) {
          photoPixels.splice(i, 1);
        }
      } else {
        if (pp.elapsed >= pp.delay) {
          const dTime = pp.elapsed - pp.delay;
          pp.x += pp.vx * dt + Math.sin(tNow * 2.4 + pp.seed) * 7 * dt;
          pp.y += pp.vy * dt;
          pp.vy += 24 * dt;
          pp.vx *= 0.985;
          if (dTime >= pp.maxLife) {
            photoPixels.splice(i, 1);
          }
        }
      }
    }
  }

  function drawLayer(ctx, targetLayer, time) {
    // 1. Instantaneous white-hot detonation core flashes
    for (const f of flashes) {
      if (f.layer !== targetLayer) continue;
      const a = Math.max(0, 1 - f.life / f.maxLife);
      const r = Math.round(f.r * (0.4 + 0.6 * (1 - a)));
      ctx.globalAlpha = a * 0.85;
      ctx.fillStyle = f.color;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy <= r * r) {
            ctx.fillRect(Math.round(f.x + dx), Math.round(f.y + dy), 1, 1);
          }
        }
      }
    }
    ctx.globalAlpha = 1;

    // 2. Shockwave rings
    for (const rg of rings) {
      if (rg.layer !== targetLayer) continue;
      const a = Math.max(0, 1 - rg.life / rg.maxLife);
      ctx.globalAlpha = a * 0.56;
      ctx.fillStyle = rg.color;
      const dots = Math.max(14, Math.round(rg.r * 1.9));
      for (let i = 0; i < dots; i++) {
        const ang = (i / dots) * Math.PI * 2;
        ctx.fillRect(
          Math.round(rg.x + Math.cos(ang) * rg.r),
          Math.round(rg.y + Math.sin(ang) * rg.r),
          1,
          1
        );
      }
    }
    ctx.globalAlpha = 1;

    // 3. Firework particles (with multi-stage cooling & traveling text glint!)
    const glintPos = (time * 0.55) % 1.4 - 0.2;
    for (const p of particles) {
      if (p.layer !== targetLayer || p.life < 0) continue;
      const ratio = p.life / p.maxLife;
      let alpha = 1;
      if (p.mode === "text") {
        if (p.life < p.holdTime) alpha = 1;
        else alpha = Math.max(0, 1 - (p.life - p.holdTime) / Math.max(0.01, p.maxLife - p.holdTime));
      } else if (p.mode === "smoke") {
        alpha = Math.max(0, (1 - ratio) * 0.45);
      } else if (p.mode === "glitter") {
        alpha = Math.sin(Math.min(1, ratio) * Math.PI) * 0.95;
      } else {
        alpha = Math.max(0, 1 - Math.pow(ratio, 1.85));
      }

      if (p.mode === "strobe") {
        if (Math.sin(time * 36 + (p.seed || 0)) < 0.05) continue;
      } else if (p.twinkle && ratio > 0.28 && Math.sin(time * 24 + p.x * 3 + p.y * 5) < -0.35) {
        continue;
      }

      // Multi-stage cooling: white-hot core -> vibrant hue -> warm ember
      let col = p.color;
      if (p.mode === "text" && p.life < p.holdTime) {
        if (p.colRatio !== undefined && Math.abs(p.colRatio - glintPos) < 0.06) {
          col = "#ffffff";
        }
      } else if (p.hotColor && ratio < 0.11 && p.mode !== "ember" && p.mode !== "smoke") {
        col = p.hotColor;
      } else if (p.emberColor && ratio > 0.72 && p.mode !== "ember" && p.mode !== "smoke") {
        col = p.emberColor;
      }

      if (p.mode === "sparkStar" || p.mode === "bigStar") {
        drawStarCross(ctx, p.x, p.y, col, alpha, p.mode === "bigStar");
        continue;
      }

      ctx.globalAlpha = alpha;
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size || 1, p.size || 1);
    }
    ctx.globalAlpha = 1;

    // 4. Flying rockets
    for (const r of rockets) {
      if (r.layer !== targetLayer) continue;
      if (r.kind === "memory") {
        window.MidnightSkyline.drawRocketSprite(ctx, r.x, r.y, r.themeName, false);
      } else {
        ctx.fillStyle = "#fff8d6";
        ctx.fillRect(Math.round(r.x), Math.round(r.y), 1, 2);
        ctx.fillStyle = "#ffba52";
        ctx.fillRect(Math.round(r.x), Math.round(r.y + 2), 1, 1);
      }
    }

    // 5. Photo materialize swirl & luminous ignition-wave sand dissolve
    if (targetLayer === "front" && photoPixels.length > 0) {
      for (const pp of photoPixels) {
        if (pp.mode === "materialize") {
          const gTime = Math.max(0, pp.elapsed - pp.expandDur - pp.gatherDelay);
          const colorT = Math.min(1, gTime / Math.max(0.01, pp.gatherDur));
          const r = Math.round(pp.sr + (pp.tr - pp.sr) * colorT);
          const g = Math.round(pp.sg + (pp.tg - pp.sg) * colorT);
          const b = Math.round(pp.sb + (pp.tb - pp.sb) * colorT);
          ctx.globalAlpha =
            pp.elapsed > pp.holdEnd - 0.16 ? Math.max(0, (pp.holdEnd - pp.elapsed) / 0.16) : 1;
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(Math.round(pp.x), Math.round(pp.y), pp.size, pp.size);
        } else {
          if (pp.elapsed < pp.delay) {
            ctx.globalAlpha = 1;
            ctx.fillStyle = `rgb(${pp.r},${pp.g},${pp.b})`;
            ctx.fillRect(Math.round(pp.x), Math.round(pp.y), pp.size, pp.size);
          } else {
            const dTime = pp.elapsed - pp.delay;
            // Brief luminous white-gold ignition flash right along the peeling wave!
            if (dTime < 0.13) {
              ctx.globalAlpha = 1;
              ctx.fillStyle = "#fffbe0";
              ctx.fillRect(Math.round(pp.x), Math.round(pp.y), pp.size, pp.size);
              continue;
            }
            const dRatio = dTime / Math.max(0.01, pp.maxLife);
            const goldT = Math.min(1, dRatio * 2.0);
            const r = Math.round(pp.r + (255 - pp.r) * goldT);
            const g = Math.round(pp.g + (214 - pp.g) * goldT);
            const b = Math.round(pp.b + (108 - pp.b) * goldT);
            ctx.globalAlpha = Math.max(0, 1 - Math.pow(dRatio, 1.5));
            if (goldT > 0.3 && Math.sin(time * 26 + pp.x * 5) < -0.45) continue;
            ctx.fillStyle = `rgb(${r},${g},${b})`;
            ctx.fillRect(
              Math.round(pp.x),
              Math.round(pp.y),
              goldT > 0.45 ? 1 : pp.size,
              goldT > 0.45 ? 1 : pp.size
            );
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    // 6. Shimmering 1px cream-gold border lock-in pulse
    if (targetLayer === "front" && lockPulses.length > 0) {
      for (const lp of lockPulses) {
        const a = Math.max(0, 1 - lp.life / lp.maxLife);
        const rx = Math.round(lp.rect.x - 1);
        const ry = Math.round(lp.rect.y - 1);
        const rw = Math.round(lp.rect.w + 2);
        const rh = Math.round(lp.rect.h + 2);
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = "#fffbe0";
        ctx.lineWidth = 1;
        ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
      }
      ctx.globalAlpha = 1;
    }
  }

  return {
    launchSkyFirework,
    launchPhotoMaterialize,
    triggerPhotoDisintegrate,
    launchCountdownDigit,
    launchTextBurst,
    spawnGlitterCurtain,
    update,
    drawLayer,
    getSkyFlashIntensity: () => skyFlash
  };
})();
