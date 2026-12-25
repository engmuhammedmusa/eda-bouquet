/* ==========================================================================
   Procedural Botanical Graphics Engine
   100% Programmatic Canvas 2D Artwork:
   - Velvet Burgundy Roses & The Single Champagne-Gold Rose
   - Blush Pink Silk Tulips
   - Ivory Pearl Gardenias & Delicate Star-Jasmine / Gypsophila Sprays
   - Sculpted Two-Tone Emerald Foliage & De Casteljau Growing Bezier Stems
   - Couture Ivory Satin Ribbon with Subtle Vector "M ♡ E" Engraving
   - Filigree Golden Butterfly & Luminous Calligraphic Infinity Symbol (∞)
   ========================================================================== */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

// Partial Cubic Bezier subdivision [0, t] via De Casteljau
function drawPartialBezier(ctx, p0, p1, p2, p3, t) {
  const u = clamp(t, 0, 1);
  if (u <= 0.001) return p0;

  const q0 = { x: lerp(p0.x, p1.x, u), y: lerp(p0.y, p1.y, u) };
  const q1 = { x: lerp(p1.x, p2.x, u), y: lerp(p1.y, p2.y, u) };
  const q2 = { x: lerp(p2.x, p3.x, u), y: lerp(p2.y, p3.y, u) };

  const r0 = { x: lerp(q0.x, q1.x, u), y: lerp(q0.y, q1.y, u) };
  const r1 = { x: lerp(q1.x, q2.x, u), y: lerp(q1.y, q2.y, u) };

  const s = { x: lerp(r0.x, r1.x, u), y: lerp(r0.y, r1.y, u) };

  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.bezierCurveTo(q0.x, q0.y, r0.x, r0.y, s.x, s.y);
  ctx.stroke();
  return s;
}

function evalBezierPoint(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
  };
}

function evalBezierTangent(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const dx = 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
  const dy = 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
  return Math.atan2(dy, dx);
}

const BotanicalArt = {
  spriteCache: new Map(),

  // Pre-bake high-DPI flower sprite once bloomed for 60fps battery efficiency
  getBloomedSprite(type, radius, seed, dpr) {
    const qRadius = Math.round(radius * 2) / 2;
    const key = `${type}_${qRadius}_${seed}_${dpr}`;
    if (this.spriteCache.has(key)) {
      return this.spriteCache.get(key);
    }

    const pad = Math.ceil(qRadius * 2.75);
    const size = pad * 2;
    const off = document.createElement('canvas');
    off.width = Math.ceil(size * dpr);
    off.height = Math.ceil(size * dpr);
    const octx = off.getContext('2d');
    octx.scale(dpr, dpr);
    octx.translate(pad, pad);

    this.drawFlowerDirect(octx, type, qRadius, 1.0, seed);

    const entry = { canvas: off, pad, size };
    this.spriteCache.set(key, entry);
    return entry;
  },

  drawFlower(ctx, type, radius, bloom, seed, dpr = 2) {
    if (bloom <= 0.01) return;
    if (bloom >= 0.995) {
      const sprite = this.getBloomedSprite(type, radius, seed, dpr);
      ctx.drawImage(sprite.canvas, -sprite.pad, -sprite.pad, sprite.size, sprite.size);
      return;
    }
    this.drawFlowerDirect(ctx, type, radius, bloom, seed);
  },

  drawFlowerDirect(ctx, type, radius, bloom, seed) {
    if (type === 'rose') {
      this.drawRose(ctx, radius, bloom, seed, 'burgundy');
    } else if (type === 'goldenRose') {
      this.drawRose(ctx, radius, bloom, seed, 'gold');
    } else if (type === 'tulip') {
      this.drawTulip(ctx, radius, bloom, seed);
    } else if (type === 'gardenia') {
      this.drawGardenia(ctx, radius, bloom, seed);
    } else if (type === 'floret') {
      this.drawFloretCluster(ctx, radius, bloom, seed);
    }
  },

  /* ------------------------------------------------------------------------
     1. Procedural Velvet Rose (Burgundy & Champagne Gold variants)
     26 phyllotaxis-spiraled ruffled petals with chiaroscuro lighting
     ------------------------------------------------------------------------ */
  drawRose(ctx, radius, bloom, seed, paletteType = 'burgundy') {
    const rng = mulberry32(seed);
    const b = easeOutCubic(bloom);
    const isGold = paletteType === 'gold';

    ctx.save();

    // Soft ambient shadow beneath flower head
    const baseShadow = ctx.createRadialGradient(0, radius * 0.14, radius * 0.1, 0, radius * 0.14, radius * 1.35 * (0.45 + 0.55 * b));
    baseShadow.addColorStop(0, isGold ? 'rgba(35, 22, 6, 0.58)' : 'rgba(10, 2, 5, 0.62)');
    baseShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = baseShadow;
    ctx.beginPath();
    ctx.arc(0, radius * 0.14, radius * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Subtle emerald calyx sepals peeking beneath outer petals
    const sepalScale = clamp(b * 1.3, 0.25, 1) * radius;
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2 + rng() * 0.3;
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sepalScale * 0.22, -sepalScale * 0.55, 0, -sepalScale * 1.12);
      ctx.quadraticCurveTo(-sepalScale * 0.22, -sepalScale * 0.55, 0, 0);
      ctx.fillStyle = '#133927';
      ctx.fill();
      ctx.restore();
    }

    const totalPetals = 22;
    const goldenAngle = 2.39996323;
    const rotOffset = rng() * Math.PI * 2;

    const jitters = [];
    for (let i = 0; i < totalPetals; i++) {
      jitters.push({
        a: (rng() - 0.5) * 0.18,
        w: 0.92 + rng() * 0.18,
        r: 0.94 + rng() * 0.12,
        cusp: (rng() - 0.5) * 0.12
      });
    }

    // Draw from outermost cupped whorl (i = totalPetals - 1) inward to tight spiral rosebud core (i = 0)
    for (let i = totalPetals - 1; i >= 0; i--) {
      const norm = i / (totalPetals - 1); // 1 = outer cupped petals, 0 = tight spiral center
      const jit = jitters[i];

      const openDelay = (1 - norm) * 0.34;
      const localOpen = clamp((b - openDelay) / (1 - openDelay * 0.72), 0.12, 1);

      const angle = i * goldenAngle + rotOffset + jit.a;
      // Radial distance of the cupped petal crest from center
      const rOuter = radius * (0.18 + Math.pow(norm, 0.78) * 0.84) * jit.r * (0.42 + 0.58 * localOpen);
      const rBase = rOuter * (0.16 + 0.18 * norm);
      // Circumferential half-width (broad wrapping crescent, wider than radial thickness!)
      const halfArc = rOuter * (0.72 + 0.24 * (1 - norm * 0.35)) * jit.w;

      ctx.save();
      ctx.rotate(angle);

      ctx.shadowColor = isGold ? 'rgba(26, 15, 3, 0.46)' : 'rgba(12, 1, 4, 0.55)';
      ctx.shadowBlur = radius * 0.15;
      ctx.shadowOffsetX = radius * 0.02;
      ctx.shadowOffsetY = radius * 0.03;

      // Broad circumferential crescent rose petal wrapping around the center
      ctx.beginPath();
      ctx.moveTo(rBase, -halfArc * 0.48);
      ctx.bezierCurveTo(
        rOuter * 0.55, -halfArc * 1.04,
        rOuter * 1.02, -halfArc * 0.76,
        rOuter * (0.98 + jit.cusp * 0.25), -halfArc * 0.08
      );
      // Subtle reflexed rose petal peak / lip in center of arc
      ctx.quadraticCurveTo(
        rOuter * 1.07, jit.cusp * halfArc * 0.3,
        rOuter * (0.98 - jit.cusp * 0.25), halfArc * 0.08
      );
      ctx.bezierCurveTo(
        rOuter * 1.02, halfArc * 0.76,
        rOuter * 0.55, halfArc * 1.04,
        rBase, halfArc * 0.48
      );
      ctx.quadraticCurveTo(rBase * 0.55, 0, rBase, -halfArc * 0.48);
      ctx.closePath();

      const lightFactor = 0.5 + 0.5 * Math.cos(angle + 2.15);
      const grad = ctx.createRadialGradient(
        rBase * 0.7, 0, rOuter * 0.05,
        rOuter * 0.62, 0, rOuter * 1.08
      );

      if (isGold) {
        const rim = lightFactor > 0.48 ? '#fdf0cb' : '#ebd08e';
        const mid = lightFactor > 0.48 ? '#d4a957' : '#ba8e3d';
        grad.addColorStop(0, '#3d2608');
        grad.addColorStop(0.46, '#875e1f');
        grad.addColorStop(0.82, mid);
        grad.addColorStop(1, rim);
      } else {
        const rim = lightFactor > 0.48 ? '#d13050' : '#a81936';
        const mid = lightFactor > 0.48 ? '#821027' : '#61091b';
        grad.addColorStop(0, '#1f0207');
        grad.addColorStop(0.44, '#460512');
        grad.addColorStop(0.80, mid);
        grad.addColorStop(1, rim);
      }

      ctx.fillStyle = grad;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;

      // Luminous curled petal edge catching candlelight along the outer crescent
      ctx.beginPath();
      ctx.moveTo(rOuter * 0.74, -halfArc * 0.78);
      ctx.quadraticCurveTo(rOuter * 1.09, 0, rOuter * 0.74, halfArc * 0.78);
      ctx.strokeStyle = isGold
        ? `rgba(255, 250, 232, ${0.32 + 0.34 * lightFactor})`
        : `rgba(244, 134, 156, ${0.18 + 0.28 * lightFactor})`;
      ctx.lineWidth = Math.max(0.6, radius * 0.032);
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.restore();
    }

    // Tight inner spiral rosebud scroll at the very heart
    ctx.save();
    ctx.rotate(rotOffset);
    ctx.strokeStyle = isGold ? 'rgba(255, 245, 212, 0.55)' : 'rgba(232, 112, 136, 0.36)';
    ctx.lineWidth = Math.max(0.65, radius * 0.03);
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 3.1; a += 0.25) {
      const sr = radius * 0.028 * a;
      const sx = Math.cos(a) * sr;
      const sy = Math.sin(a) * sr;
      if (a === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  },

  /* ------------------------------------------------------------------------
     2. Procedural Blush Pink Silk Tulip
     Sculpted 6-tepal chalice cup with silk feathering and inner depth
     ------------------------------------------------------------------------ */
  drawTulip(ctx, radius, bloom, seed) {
    const rng = mulberry32(seed);
    const b = easeOutCubic(bloom);
    const tilt = (rng() - 0.5) * 0.24;

    ctx.save();
    ctx.rotate(tilt);

    const cupH = radius * (1.28 + 0.22 * b);
    const cupW = radius * (0.52 + 0.58 * b);

    // Soft drop shadow
    const sh = ctx.createRadialGradient(0, radius * 0.15, radius * 0.08, 0, radius * 0.15, radius * 1.25);
    sh.addColorStop(0, 'rgba(12, 3, 7, 0.55)');
    sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(0, radius * 0.15, radius * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Helper to draw a single silken tulip tepal
    const drawTepal = (offsetX, spreadAngle, widthScale, heightScale, depthTone, showVeins) => {
      ctx.save();
      ctx.translate(offsetX, cupH * 0.42);
      ctx.rotate(spreadAngle);

      const h = cupH * heightScale;
      const w = cupW * widthScale;

      ctx.shadowColor = 'rgba(18, 4, 10, 0.38)';
      ctx.shadowBlur = radius * 0.14;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-w * 0.78, -h * 0.22, -w * 0.72, -h * 0.82, 0, -h);
      ctx.bezierCurveTo(w * 0.72, -h * 0.82, w * 0.78, -h * 0.22, 0, 0);
      ctx.closePath();

      const g = ctx.createLinearGradient(0, 0, 0, -h);
      if (depthTone === 'back') {
        g.addColorStop(0, '#4f1728');
        g.addColorStop(0.55, '#8f3953');
        g.addColorStop(0.9, '#c9728b');
        g.addColorStop(1, '#e8b3c3');
      } else if (depthTone === 'mid') {
        g.addColorStop(0, '#692136');
        g.addColorStop(0.48, '#ba5b76');
        g.addColorStop(0.85, '#e69db2');
        g.addColorStop(1, '#f8dce4');
      } else {
        g.addColorStop(0, '#78283f');
        g.addColorStop(0.42, '#cc6d88');
        g.addColorStop(0.8, '#efb2c3');
        g.addColorStop(1, '#fdf0f4');
      }

      ctx.fillStyle = g;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;

      // Delicate silken longitudinal feather veins
      if (showVeins) {
        ctx.strokeStyle = 'rgba(255, 244, 248, 0.22)';
        ctx.lineWidth = Math.max(0.45, radius * 0.02);
        for (let v = -2; v <= 2; v++) {
          ctx.beginPath();
          ctx.moveTo(v * w * 0.05, -h * 0.08);
          ctx.quadraticCurveTo(v * w * 0.22, -h * 0.52, v * w * 0.07, -h * 0.92);
          ctx.stroke();
        }
      }

      // Soft pearl rim edge
      ctx.strokeStyle = 'rgba(255, 238, 244, 0.34)';
      ctx.lineWidth = Math.max(0.5, radius * 0.022);
      ctx.stroke();

      ctx.restore();
    };

    // Back 3 tepals forming inner chalice shadow
    drawTepal(-cupW * 0.16 * b, -0.22 * b, 0.62, 0.95, 'back', false);
    drawTepal(cupW * 0.16 * b, 0.22 * b, 0.62, 0.95, 'back', false);
    drawTepal(0, 0, 0.68, 1.0, 'back', false);

    // Subtle golden-tipped stamens peeking inside open cup
    if (b > 0.45) {
      const stAlpha = (b - 0.45) / 0.55;
      ctx.save();
      ctx.globalAlpha = stAlpha;
      for (let k = -2; k <= 2; k++) {
        const sx = k * radius * 0.085;
        const sy = -cupH * 0.22 + Math.abs(k) * radius * 0.03;
        ctx.fillStyle = '#e8c77b';
        ctx.beginPath();
        ctx.ellipse(sx, sy, radius * 0.032, radius * 0.065, k * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Side cradling tepals
    drawTepal(-cupW * 0.22 * b, -0.34 * b, 0.68, 0.96, 'mid', true);
    drawTepal(cupW * 0.22 * b, 0.34 * b, 0.68, 0.96, 'mid', true);

    // Front central embracing silken tepal
    drawTepal(0, (rng() - 0.5) * 0.05, 0.76, 0.93, 'front', true);

    // Emerald stem receptacle base
    ctx.beginPath();
    ctx.ellipse(0, cupH * 0.42, radius * 0.18, radius * 0.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1b4f37';
    ctx.fill();

    ctx.restore();
  },

  /* ------------------------------------------------------------------------
     3. Procedural Ivory Gardenia / White Anemone Blossom
     Layered pearl-ivory petals with champagne-gold stamen crown
     ------------------------------------------------------------------------ */
  drawGardenia(ctx, radius, bloom, seed) {
    const rng = mulberry32(seed);
    const b = easeOutCubic(bloom);

    ctx.save();

    // Soft ambient shadow
    const sh = ctx.createRadialGradient(0, radius * 0.1, radius * 0.08, 0, radius * 0.1, radius * 1.25);
    sh.addColorStop(0, 'rgba(8, 6, 10, 0.55)');
    sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(0, radius * 0.1, radius * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Three concentric whorls of silken ivory petals (outer 8, mid 7, inner 6)
    const rings = [
      { count: 8, len: 1.0, wid: 0.48, delay: 0.0, rot: rng() * Math.PI },
      { count: 7, len: 0.78, wid: 0.44, delay: 0.16, rot: rng() * Math.PI + 0.4 },
      { count: 6, len: 0.54, wid: 0.40, delay: 0.30, rot: rng() * Math.PI + 0.85 }
    ];

    rings.forEach((ring, rIdx) => {
      const rb = clamp((b - ring.delay) / (1 - ring.delay * 0.8), 0.1, 1);
      for (let i = 0; i < ring.count; i++) {
        const ang = ring.rot + (i / ring.count) * Math.PI * 2 + (rng() - 0.5) * 0.12;
        const pLen = radius * ring.len * (0.38 + 0.62 * rb) * (0.94 + rng() * 0.12);
        const pWid = pLen * ring.wid;

        ctx.save();
        ctx.rotate(ang);

        ctx.shadowColor = 'rgba(20, 16, 12, 0.28)';
        ctx.shadowBlur = radius * 0.12;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(pLen * 0.28, -pWid, pLen * 0.85, -pWid * 0.92, pLen, 0);
        ctx.bezierCurveTo(pLen * 0.85, pWid * 0.92, pLen * 0.28, pWid, 0, 0);
        ctx.closePath();

        const g = ctx.createLinearGradient(0, 0, pLen, 0);
        if (rIdx === 0) {
          g.addColorStop(0, '#bfb19e');
          g.addColorStop(0.38, '#e3d9ca');
          g.addColorStop(0.85, '#f7f2ea');
          g.addColorStop(1, '#ffffff');
        } else {
          g.addColorStop(0, '#c8baa6');
          g.addColorStop(0.42, '#ebe3d6');
          g.addColorStop(1, '#fdfbf7');
        }

        ctx.fillStyle = g;
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = Math.max(0.4, radius * 0.018);
        ctx.stroke();

        ctx.restore();
      }
    });

    // Delicate champagne-gold stamen crown & pale sage pistil center
    if (b > 0.35) {
      const cb = (b - 0.35) / 0.65;
      const stamenCount = 22;
      ctx.save();
      ctx.globalAlpha = cb;
      for (let s = 0; s < stamenCount; s++) {
        const a = (s / stamenCount) * Math.PI * 2 + rng() * 0.2;
        const rLen = radius * (0.16 + (s % 3) * 0.055) * cb;
        const sx = Math.cos(a) * rLen;
        const sy = Math.sin(a) * rLen;

        ctx.strokeStyle = 'rgba(184, 142, 72, 0.72)';
        ctx.lineWidth = Math.max(0.5, radius * 0.022);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        ctx.fillStyle = '#f5dfb0';
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.9, radius * 0.036), 0, Math.PI * 2);
        ctx.fill();
      }

      const centerG = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.11);
      centerG.addColorStop(0, '#506b4c');
      centerG.addColorStop(1, '#283d29');
      ctx.fillStyle = centerG;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.1 * cb, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  },

  /* ------------------------------------------------------------------------
     4. Delicate White Star-Jasmine / Gypsophila Spray Cluster
     Adds airy botanical grace to both the bouquet and E-D-A letter strokes
     ------------------------------------------------------------------------ */
  drawFloretCluster(ctx, radius, bloom, seed) {
    const rng = mulberry32(seed);
    const b = easeOutCubic(bloom);

    ctx.save();
    const subCount = 3;
    for (let k = 0; k < subCount; k++) {
      const ang = (k / subCount) * Math.PI * 2 + rng() * 0.8;
      const dist = k === 0 ? 0 : radius * (0.55 + rng() * 0.35) * b;
      const fx = Math.cos(ang) * dist;
      const fy = Math.sin(ang) * dist;
      const subR = radius * (k === 0 ? 0.62 : 0.46) * b;

      if (k > 0) {
        ctx.strokeStyle = 'rgba(46, 108, 76, 0.72)';
        ctx.lineWidth = Math.max(0.6, radius * 0.07);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(fx * 0.5, fy * 0.2, fx, fy);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(rng() * Math.PI);

      for (let p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p / 5) * Math.PI * 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(subR * 0.5, -subR * 0.36, subR, 0);
        ctx.quadraticCurveTo(subR * 0.5, subR * 0.36, 0, 0);
        ctx.fillStyle = p % 2 === 0 ? '#faf6ef' : '#ebe3d5';
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = '#e7c980';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.8, subR * 0.2), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  },

  /* ------------------------------------------------------------------------
     5. Sculpted Two-Tone Botanical Emerald Leaf
     ------------------------------------------------------------------------ */
  drawLeaf(ctx, length, width, unfold, angle, flip = 1) {
    if (unfold <= 0.02) return;
    const u = easeOutCubic(unfold);
    const L = length * u;
    const W = width * (0.35 + 0.65 * u);

    ctx.save();
    ctx.rotate(angle);
    ctx.scale(1, flip);

    // Upper lit half of leaf blade
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(L * 0.28, -W * 0.95, L * 0.72, -W * 0.75, L, -W * 0.08);
    ctx.quadraticCurveTo(L * 0.52, -W * 0.05, 0, 0);
    const gTop = ctx.createLinearGradient(0, 0, L, -W * 0.5);
    gTop.addColorStop(0, '#123826');
    gTop.addColorStop(0.55, '#256145');
    gTop.addColorStop(1, '#448765');
    ctx.fillStyle = gTop;
    ctx.fill();

    // Lower shaded half of leaf blade
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(L * 0.52, -W * 0.05, L, -W * 0.08);
    ctx.bezierCurveTo(L * 0.74, W * 0.78, L * 0.28, W * 0.92, 0, 0);
    const gBot = ctx.createLinearGradient(0, 0, L, W * 0.5);
    gBot.addColorStop(0, '#0a2116');
    gBot.addColorStop(0.6, '#15402c');
    gBot.addColorStop(1, '#23593f');
    ctx.fillStyle = gBot;
    ctx.fill();

    // Central midrib & delicate lateral veins
    ctx.strokeStyle = 'rgba(138, 194, 156, 0.36)';
    ctx.lineWidth = Math.max(0.55, length * 0.028);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(L * 0.52, -W * 0.05, L * 0.94, -W * 0.07);
    ctx.stroke();

    ctx.lineWidth = Math.max(0.4, length * 0.018);
    ctx.strokeStyle = 'rgba(138, 194, 156, 0.22)';
    for (let v = 1; v <= 3; v++) {
      const vt = v * 0.23;
      const vx = L * vt;
      ctx.beginPath();
      ctx.moveTo(vx, -W * 0.03);
      ctx.quadraticCurveTo(vx + L * 0.1, -W * 0.32, vx + L * 0.18, -W * 0.44);
      ctx.moveTo(vx, -W * 0.02);
      ctx.quadraticCurveTo(vx + L * 0.1, W * 0.28, vx + L * 0.18, W * 0.38);
      ctx.stroke();
    }

    ctx.restore();
  },

  /* ------------------------------------------------------------------------
     6. Cylindrical Shaded Living Bezier Stem
     ------------------------------------------------------------------------ */
  drawStem(ctx, p0, p1, p2, p3, progress, thickness, alpha = 1) {
    if (progress <= 0.005 || alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';

    // Deep forest base stroke
    ctx.strokeStyle = '#0d2b1d';
    ctx.lineWidth = thickness;
    const tip = drawPartialBezier(ctx, p0, p1, p2, p3, progress);

    //Lit emerald highlight core
    ctx.strokeStyle = '#245e43';
    ctx.lineWidth = Math.max(0.8, thickness * 0.56);
    drawPartialBezier(ctx, p0, p1, p2, p3, progress);

    // Subtle sage specular rim
    ctx.strokeStyle = 'rgba(126, 182, 144, 0.28)';
    ctx.lineWidth = Math.max(0.5, thickness * 0.22);
    drawPartialBezier(ctx, p0, p1, p2, p3, progress);

    ctx.restore();
    return tip;
  },

  /* ------------------------------------------------------------------------
     7. Elegant Ivory Silk Ribbon with Subtle Vector "M ♡ E" Engraving
     ------------------------------------------------------------------------ */
  drawIvoryRibbon(ctx, x, y, scale, alpha, time, shimmerBoost = 0) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const breeze = Math.sin(time * 1.35) * 4.5;
    const breeze2 = Math.cos(time * 1.1 + 0.8) * 5.2;

    // Flowing left & right satin ribbon tails behind wrap
    const drawTail = (dir, sway) => {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;

      ctx.beginPath();
      ctx.moveTo(8, 10);
      ctx.bezierCurveTo(26, 34, 42 + sway * 0.5, 68, 56 + sway, 104);
      // Swallowtail V-notch tip
      ctx.lineTo(44 + sway * 0.9, 95);
      ctx.lineTo(35 + sway * 0.85, 108);
      ctx.bezierCurveTo(22 + sway * 0.4, 72, 12, 40, -2, 14);
      ctx.closePath();

      const tg = ctx.createLinearGradient(6, 10, 52 + sway, 106);
      tg.addColorStop(0, '#b5a58e');
      tg.addColorStop(0.32, '#ebe2d3');
      tg.addColorStop(0.65, '#dfd3c0');
      tg.addColorStop(1, '#c2b29b');
      ctx.fillStyle = tg;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255, 252, 245, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    };

    drawTail(-1, -breeze);
    drawTail(1, breeze2);

    // Sculpted Left & Right Silk Bow Loops
    const drawBowLoop = (dir) => {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
      ctx.shadowBlur = 12;

      ctx.beginPath();
      ctx.moveTo(10, -2);
      ctx.bezierCurveTo(38, -24, 66, -18, 64, 4);
      ctx.bezierCurveTo(62, 24, 34, 22, 10, 8);
      ctx.closePath();

      const lg = ctx.createLinearGradient(10, -16, 64, 14);
      lg.addColorStop(0, '#b8a890');
      lg.addColorStop(0.45, '#f4ede1');
      lg.addColorStop(0.8, '#e3d7c5');
      lg.addColorStop(1, '#bfb09a');
      ctx.fillStyle = lg;
      ctx.fill();

      // Inner fold shadow inside bow loop
      ctx.shadowColor = 'transparent';
      ctx.beginPath();
      ctx.moveTo(14, 2);
      ctx.quadraticCurveTo(42, -4, 54, 4);
      ctx.quadraticCurveTo(38, 11, 14, 5);
      ctx.fillStyle = 'rgba(130, 112, 88, 0.34)';
      ctx.fill();

      ctx.restore();
    };

    drawBowLoop(-1);
    drawBowLoop(1);

    // Main Central Satin Waist Band (where "M ♡ E" is subtly engraved!)
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;

    ctx.beginPath();
    ctx.moveTo(-42, -13);
    ctx.quadraticCurveTo(0, -19, 42, -13);
    ctx.quadraticCurveTo(45, 2, 40, 15);
    ctx.quadraticCurveTo(0, 21, -40, 15);
    ctx.quadraticCurveTo(-45, 2, -42, -13);
    ctx.closePath();

    const wg = ctx.createLinearGradient(-44, 0, 44, 0);
    wg.addColorStop(0, '#bfb09a');
    wg.addColorStop(0.22, '#ebe2d3');
    wg.addColorStop(0.5, '#fbf7f0');
    wg.addColorStop(0.78, '#eadfce');
    wg.addColorStop(1, '#b8a892');
    ctx.fillStyle = wg;
    ctx.fill();

    ctx.shadowColor = 'transparent';

    // Satin stitched edge hairlines
    ctx.strokeStyle = 'rgba(168, 145, 108, 0.38)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-39, -10);
    ctx.quadraticCurveTo(0, -15.5, 39, -10);
    ctx.moveTo(-37, 12);
    ctx.quadraticCurveTo(0, 17.5, 37, 12);
    ctx.stroke();

    // Subtle Letterpress / Hot-Foil Engraving: "M ♡ E"
    // Custom vector heart + serif capitals so zero emojis are used!
    const gleam = clamp(shimmerBoost, 0, 1);
    const engraveAlpha = 0.66 + 0.34 * gleam;

    ctx.save();
    ctx.translate(0, 2.2);

    // Subtle white-ivory deboss highlight offset by 0.6px
    ctx.font = '600 10.5px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillText('M', -16.5, 0.7);
    ctx.fillText('E', 16.5, 0.7);

    // Antique burnished champagne-gold foil fill
    ctx.fillStyle = gleam > 0.05
      ? `rgba(198, 152, 72, ${engraveAlpha})`
      : `rgba(146, 112, 58, ${engraveAlpha})`;
    if (gleam > 0.05) {
      ctx.shadowColor = 'rgba(243, 215, 148, 0.85)';
      ctx.shadowBlur = 8 * gleam;
    }
    ctx.fillText('M', -16.5, 0);
    ctx.fillText('E', 16.5, 0);

    // Delicate custom vector filigree heart between M and E
    ctx.beginPath();
    const hs = 3.6;
    ctx.moveTo(0, hs * 0.95);
    ctx.bezierCurveTo(-hs * 1.45, hs * 0.1, -hs * 1.35, -hs * 1.05, 0, -hs * 0.35);
    ctx.bezierCurveTo(hs * 1.35, -hs * 1.05, hs * 1.45, hs * 0.1, 0, hs * 0.95);
    ctx.strokeStyle = gleam > 0.05
      ? `rgba(206, 158, 76, ${engraveAlpha})`
      : `rgba(148, 112, 56, ${engraveAlpha})`;
    ctx.lineWidth = 1.05;
    ctx.stroke();

    ctx.restore();
    ctx.restore();

    ctx.restore();
  },

  /* ------------------------------------------------------------------------
     8. Hidden Filigree Golden Butterfly
     ------------------------------------------------------------------------ */
  drawGoldenButterfly(ctx, x, y, angle, wingFlap, scale = 1, alpha = 1) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Soft golden aura
    const aura = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
    aura.addColorStop(0, 'rgba(243, 220, 162, 0.32)');
    aura.addColorStop(1, 'rgba(218, 185, 120, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    // Left & Right wing pairs with 3D perspective flap compression
    const drawSide = (dir) => {
      ctx.save();
      ctx.scale(dir * Math.max(0.16, wingFlap), 1);

      // Hindwing
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.bezierCurveTo(10, 2, 15, 11, 9, 16);
      ctx.bezierCurveTo(5, 19, 1, 13, 0, 5);
      ctx.closePath();

      const hg = ctx.createRadialGradient(2, 4, 1, 7, 10, 16);
      hg.addColorStop(0, '#8a6220');
      hg.addColorStop(0.55, '#dcb66c');
      hg.addColorStop(1, '#fff0c4');
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(110, 76, 22, 0.6)';
      ctx.lineWidth = 0.6;
      ctx.stroke();

      // Forewing
      ctx.beginPath();
      ctx.moveTo(0, -1);
      ctx.bezierCurveTo(9, -14, 21, -13, 18, -2);
      ctx.bezierCurveTo(16, 4, 7, 4, 0, 2);
      ctx.closePath();

      const fg = ctx.createRadialGradient(2, -2, 1, 10, -6, 19);
      fg.addColorStop(0, '#7d571b');
      fg.addColorStop(0.45, '#d9b266');
      fg.addColorStop(0.85, '#f7e1ab');
      fg.addColorStop(1, '#fff8e3');
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.stroke();

      // Filigree inner wing veins
      ctx.strokeStyle = 'rgba(120, 84, 26, 0.42)';
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      ctx.moveTo(1, -1);
      ctx.quadraticCurveTo(9, -7, 15, -6);
      ctx.moveTo(1, 0);
      ctx.quadraticCurveTo(8, -2, 14, -1);
      ctx.moveTo(1, 3);
      ctx.quadraticCurveTo(6, 9, 8, 13);
      ctx.stroke();

      ctx.restore();
    };

    drawSide(-1);
    drawSide(1);

    // Slender burnished gold thorax/abdomen & antennae
    ctx.fillStyle = '#5c3e10';
    ctx.beginPath();
    ctx.ellipse(0, 2, 1.3, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#e8c882';
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(-0.5, -5);
    ctx.quadraticCurveTo(-3.5, -10, -5.5, -11);
    ctx.moveTo(0.5, -5);
    ctx.quadraticCurveTo(3.5, -10, 5.5, -11);
    ctx.stroke();

    ctx.restore();
  },

  /* ------------------------------------------------------------------------
     9. Glowing Calligraphic Golden Infinity Symbol (∞) around E D A
     ------------------------------------------------------------------------ */
  evalInfinityPoint(t, rx, ry) {
    // Smooth wide calligraphic infinity loop embracing all three letters E D A
    const s = Math.sin(t);
    const c = Math.cos(t);
    const denom = 1 + s * s * 0.42;
    return {
      x: (rx * c) / denom,
      y: (ry * s * c * 1.32) / denom
    };
  },

  drawGoldenInfinity(ctx, cx, cy, rx, ry, progress, alpha, time) {
    if (progress <= 0.005 || alpha <= 0.005) return;
    const p = easeInOutCubic(progress);
    const steps = 150;
    const maxStep = Math.floor(steps * p);
    if (maxStep < 2) return;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;

    // 1. Soft outer champagne-gold bloom
    ctx.beginPath();
    for (let i = 0; i <= maxStep; i++) {
      const t = (i / steps) * Math.PI * 2;
      const pt = this.evalInfinityPoint(t, rx, ry);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = 'rgba(218, 185, 120, 0.16)';
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 2. Primary luminous champagne-gold ribbon stroke
    const grad = ctx.createLinearGradient(-rx, -ry * 0.5, rx, ry * 0.5);
    grad.addColorStop(0, 'rgba(184, 140, 68, 0.72)');
    grad.addColorStop(0.28, 'rgba(245, 224, 176, 0.96)');
    grad.addColorStop(0.5, 'rgba(218, 182, 112, 0.85)');
    grad.addColorStop(0.74, 'rgba(255, 242, 206, 0.98)');
    grad.addColorStop(1, 'rgba(184, 140, 68, 0.72)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.85;
    ctx.shadowColor = 'rgba(235, 202, 132, 0.65)';
    ctx.shadowBlur = 12;
    ctx.stroke();

    // 3. Secondary delicate intertwined filigree strand
    ctx.shadowBlur = 0;
    ctx.beginPath();
    for (let i = 0; i <= maxStep; i++) {
      const t = (i / steps) * Math.PI * 2;
      const pt = this.evalInfinityPoint(t, rx * 1.035, ry * 0.93);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = 'rgba(243, 223, 179, 0.28)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // 4. Two eternal orbiting golden light sparks gliding along ∞
    if (p > 0.4) {
      for (let k = 0; k < 2; k++) {
        const sparkT = (time * 0.55 + k * Math.PI) % (Math.PI * 2);
        if (sparkT / (Math.PI * 2) <= p) {
          const sp = this.evalInfinityPoint(sparkT, rx, ry);
          const sg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, 9);
          sg.addColorStop(0, 'rgba(255, 250, 232, 0.95)');
          sg.addColorStop(0.4, 'rgba(232, 198, 126, 0.55)');
          sg.addColorStop(1, 'rgba(218, 185, 120, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }
};
