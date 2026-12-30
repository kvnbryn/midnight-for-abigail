/**
 * Crisp 5x7 pixel bitmap font & firework shape point samplers.
 * Provides dense heart shapes, 5-point star sparks, and vertical-gradient
 * pixel metadata for countdown digits (10..1) and finale sky text.
 */
window.MidnightPixelFont = (function () {
  const GLYPHS = {
    A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    G: ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
    H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
    J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
    K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    V: ["10001", "10001", "10001", "10001", "01010", "01010", "00100"],
    W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
    "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
    "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
    ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
    "·": ["00000", "00000", "00100", "01110", "00100", "00000", "00000"],
    "•": ["00000", "00000", "00100", "01110", "00100", "00000", "00000"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
    "♥": ["01010", "11111", "11111", "11111", "01110", "00100", "00000"],
    " ": ["000", "000", "000", "000", "000", "000", "000"]
  };

  function getGlyph(ch) {
    return GLYPHS[String(ch).toUpperCase()] || GLYPHS[" "];
  }

  function measureLineWidth(line, scale, spacing) {
    if (!line.length) return 0;
    let total = 0;
    for (let i = 0; i < line.length; i++) {
      total += getGlyph(line[i])[0].length * scale;
      if (i < line.length - 1) total += spacing;
    }
    return total;
  }

  function wrapTextLines(text, scale, maxWidth, spacing) {
    const clean = String(text || "").trim();
    if (!clean) return [];
    if (!maxWidth || measureLineWidth(clean, scale, spacing) <= maxWidth) {
      return [clean];
    }
    const words = clean.split(/\s+/);
    const lines = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? current + " " + word : word;
      if (current && measureLineWidth(candidate, scale, spacing) > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  /**
   * Returns centered pixel coordinates [{x, y, rowRatio, colRatio, blockSize}]
   * for crisp vertical-gradient bitmap sky fireworks.
   */
  function sampleTextPoints(text, scale, maxWidth, subdivide) {
    const s = Math.max(1, scale || 2);
    const charSpacing = Math.max(1, s * 1.15);
    const lineGap = Math.max(2, s * 2.2);
    const lines = wrapTextLines(text, s, maxWidth, charSpacing);

    let effectiveScale = s;
    let effectiveSpacing = charSpacing;
    if (maxWidth && lines.length) {
      const widest = Math.max(
        ...lines.map((l) => measureLineWidth(l, effectiveScale, effectiveSpacing))
      );
      if (widest > maxWidth && widest > 0) {
        const ratio = maxWidth / widest;
        effectiveScale = Math.max(1, effectiveScale * ratio);
        effectiveSpacing = Math.max(0.8, effectiveSpacing * ratio);
      }
    }

    const glyphH = 7 * effectiveScale;
    const totalH = lines.length * glyphH + (lines.length - 1) * lineGap;
    const sub = subdivide || 1;
    const points = [];

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const lineW = measureLineWidth(line, effectiveScale, effectiveSpacing);
      let cursorX = -lineW / 2;
      const baseY = -totalH / 2 + li * (glyphH + lineGap);

      for (let ci = 0; ci < line.length; ci++) {
        const g = getGlyph(line[ci]);
        const cols = g[0].length;
        for (let r = 0; r < g.length; r++) {
          for (let c = 0; c < cols; c++) {
            if (g[r][c] !== "1") continue;
            for (let sy = 0; sy < sub; sy++) {
              for (let sx = 0; sx < sub; sx++) {
                const px = cursorX + (c + (sx + 0.5) / sub) * effectiveScale;
                const py = baseY + (r + (sy + 0.5) / sub) * effectiveScale;
                points.push({
                  x: px,
                  y: py,
                  rowRatio: Math.max(0, Math.min(1, (r + sy / sub) / 7)),
                  colRatio: Math.max(0, Math.min(1, (px + lineW / 2) / Math.max(1, lineW))),
                  blockSize: Math.max(1, Math.round(effectiveScale / sub))
                });
              }
            }
          }
        }
        cursorX += cols * effectiveScale + effectiveSpacing;
      }
    }

    return points;
  }

  /**
   * Dense double-outlined glowing heart shape for love-spark fireworks.
   */
  function sampleHeartPoints(radius) {
    const r = radius || 22;
    const points = [];
    const outerSteps = 76;
    for (let i = 0; i < outerSteps; i++) {
      const t = (i / outerSteps) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      );
      points.push({ x: (hx / 16) * r, y: (hy / 16) * r, ring: "outer" });
    }
    const midSteps = 44;
    for (let i = 0; i < midSteps; i++) {
      const t = (i / midSteps) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      );
      points.push({ x: (hx / 16) * (r * 0.72), y: (hy / 16) * (r * 0.72), ring: "mid" });
    }
    const innerSteps = 24;
    for (let i = 0; i < innerSteps; i++) {
      const t = (i / innerSteps) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      );
      points.push({ x: (hx / 16) * (r * 0.42), y: (hy / 16) * (r * 0.42), ring: "inner" });
    }
    return points;
  }

  /**
   * Crisp 5-pointed star outline + glowing inner rays for star-spark fireworks.
   */
  function sampleStarPoints(radius) {
    const outerR = radius || 24;
    const innerR = outerR * 0.42;
    const vertices = [];
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? outerR : innerR;
      vertices.push({ x: Math.cos(ang) * rad, y: Math.sin(ang) * rad });
    }

    const points = [];
    // Sample densely along every star edge
    for (let i = 0; i < 10; i++) {
      const a = vertices[i];
      const b = vertices[(i + 1) % 10];
      const steps = 8;
      for (let s = 0; s < steps; s++) {
        const u = s / steps;
        points.push({
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u,
          ring: s === 0 && i % 2 === 0 ? "tip" : "edge"
        });
      }
    }
    // Inner glowing core rays toward the 5 points
    for (let i = 0; i < 5; i++) {
      const tip = vertices[i * 2];
      for (let k = 1; k <= 4; k++) {
        const f = k * 0.19;
        points.push({
          x: tip.x * f,
          y: tip.y * f,
          ring: "ray"
        });
      }
    }
    return points;
  }

  function drawBitmapText(ctx, text, centerX, topY, scale, color, spacing) {
    const s = Math.max(1, Math.round(scale || 1));
    const sp = spacing !== undefined ? spacing : s;
    const str = String(text || "");
    const w = measureLineWidth(str, s, sp);
    let cursorX = Math.round(centerX - w / 2);
    const y0 = Math.round(topY);

    ctx.fillStyle = color;
    for (let i = 0; i < str.length; i++) {
      const g = getGlyph(str[i]);
      for (let r = 0; r < g.length; r++) {
        for (let c = 0; c < g[r].length; c++) {
          if (g[r][c] === "1") {
            ctx.fillRect(cursorX + c * s, y0 + r * s, s, s);
          }
        }
      }
      cursorX += g[0].length * s + sp;
    }
  }

  function drawGradientBitmapText(ctx, text, centerX, topY, scale, rowColors, spacing) {
    const s = Math.max(1, Math.round(scale || 1));
    const sp = spacing !== undefined ? spacing : s;
    const str = String(text || "");
    const w = measureLineWidth(str, s, sp);
    let cursorX = Math.round(centerX - w / 2);
    const y0 = Math.round(topY);

    for (let i = 0; i < str.length; i++) {
      const g = getGlyph(str[i]);
      for (let r = 0; r < g.length; r++) {
        const col = rowColors[Math.min(rowColors.length - 1, r)];
        ctx.fillStyle = col;
        for (let c = 0; c < g[r].length; c++) {
          if (g[r][c] === "1") {
            ctx.fillRect(cursorX + c * s, y0 + r * s, s, s);
          }
        }
      }
      cursorX += g[0].length * s + sp;
    }
  }

  return {
    getGlyph,
    measureLineWidth,
    sampleTextPoints,
    sampleHeartPoints,
    sampleStarPoints,
    drawBitmapText,
    drawGradientBitmapText
  };
})();
