/* ==========================================================================
   Magical Garden & Interactive Botanical Choreography Engine (scene.js)
   Manages:
   - Night sky starfield + periodic Heart Constellation
   - Ambient & swirling champagne-gold particles
   - 46 Hero Procedural Blooms + 36 Delicate Florets + 50 Sculpted Leaves
   - Act 2: Individual stem growth, leaf unfolding & organic blooming bouquet
   - Act 3: Swirling golden particles & graceful rearrangement into floral E D A
            + glowing Golden Infinity symbol (∞)
   - Act 4: Interactive glowing floral letters E, D, A
   - Act 5: Hidden Golden Butterfly (heart-trail flight), M ♡ E engraved ribbon,
            Single Golden Rose secret, Star-Heart constellation
   - Act 6: Final tableau featuring Eda's floral name, infinity symbol, AND
            the everlasting bouquet together
   ========================================================================== */

class BouquetScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.callbacks = callbacks;

    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    // Story States:
    // 'envelope' -> 'growing' -> 'bouquet_idle' -> 'particles_awaken' -> 'morphing_eda' -> 'eda_interactive' -> 'finale'
    this.phase = 'envelope';
    this.phaseTime = 0;
    this.globalTime = 0;
    this.lastFrameTs = 0;
    this.rafId = null;

    // Interactive states
    this.activeLetter = null; // 'E' | 'D' | 'A' | null
    this.letterGlow = { E: 0, D: 0, A: 0 };
    this.goldenRoseGlow = 0;
    this.ribbonShimmer = 0;

    // Finale companion bouquet bloom progress (0..1)
    this.finaleTransition = 0;
    this.finaleBouquetBloom = 0;
    this.infinityProgress = 0;

    // Collections
    this.stars = [];
    this.heartStars = [];
    this.constellationTimer = 3.5; // First heart constellation appears early
    this.constellationAlpha = 0;

    this.ambientParticles = [];
    this.magicParticles = [];
    this.trailParticles = [];

    this.botanicalNodes = []; // 46 hero blooms + 33 florets forming Bouquet -> E D A
    this.letterVineStrokes = []; // Living botanical vine backbones for E, D, A
    this.finaleBouquetNodes = []; // Companion everlasting bouquet for Act 6 finale

    this.butterfly = {
      flying: false,
      flightT: 0,
      x: 0,
      y: 0,
      angle: -0.35,
      startX: 0,
      startY: 0
    };

    this.layout = {};
    this._bindEvents();
    this.resize();
    this._initParticles();
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());
    this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    this.canvas.addEventListener('pointermove', (e) => this._onPointerMove(e));
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this._computeLayout();
    this._initStars();
    this._buildBotanicalChoreography();
    this._buildFinaleCompanionBouquet();

    if (this.callbacks.onLayoutUpdate) {
      this.callbacks.onLayoutUpdate(this.getInteractiveRegions());
    }
  }

  _computeLayout() {
    const w = this.width;
    const h = this.height;
    const minDim = Math.min(w, h);

    // Bouquet dimensions (Act 2)
    const bScale = clamp(minDim * 0.82, 260, 490);
    const bouquetCenterX = w * 0.5;
    const bouquetCenterY = h * 0.43;
    const ribbonY = bouquetCenterY + bScale * 0.34;
    const stemEndY = ribbonY + bScale * 0.23;

    // Floral Monogram E D A dimensions (Act 3 & 4)
    const monoW = clamp(w * 0.80, 268, Math.min(h * 0.68, 520));
    const monoH = monoW * 0.35;
    const monoCenterX = w * 0.5;
    const monoCenterY = h < 720 ? h * 0.37 : h * 0.395;

    // Finale layout (Act 6: E D A + Infinity at top crown, Everlasting Bouquet in center, Poem below)
    const finaleMonoScale = h < 700 ? 0.58 : 0.66;
    const finaleMonoY = h < 700 ? h * 0.165 : h * 0.185;
    const finaleBouquetY = h < 700 ? h * 0.38 : h * 0.415;
    const finaleBouquetScale = clamp(h * 0.235, 140, 232);

    this.layout = {
      w,
      h,
      bScale,
      bouquetCenterX,
      bouquetCenterY,
      ribbonX: bouquetCenterX,
      ribbonY,
      stemEndY,
      monoW,
      monoH,
      monoCenterX,
      monoCenterY,
      infRx: monoW * 0.58,
      infRy: monoH * 0.96,
      finaleMonoScale,
      finaleMonoY,
      finaleBouquetX: w * 0.5,
      finaleBouquetY,
      finaleBouquetScale
    };
  }

  /* ------------------------------------------------------------------------
     Background Night Stars & Periodic Celestial Heart Constellation
     ------------------------------------------------------------------------ */
  _initStars() {
    const rng = mulberry32(90210);
    this.stars = [];
    const count = clamp(Math.floor((this.width * this.height) / 14000), 48, 95);

    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: rng() * this.width,
        y: rng() * (this.height * 0.78),
        r: 0.45 + rng() * 1.15,
        phase: rng() * Math.PI * 2,
        speed: 0.7 + rng() * 1.5,
        warm: rng() > 0.45
      });
    }

    // 12 stars arranged along an organic tilted celestial heart in the upper-left sky
    const hcx = this.width < 600 ? this.width * 0.23 : this.width * 0.20;
    const hcy = this.height * 0.155;
    const hScale = clamp(Math.min(this.width, this.height) * 0.0021, 0.68, 1.35);
    const tilt = -0.14;

    this.heartStars = [];
    const totalPts = 12;
    for (let i = 0; i < totalPts; i++) {
      const t = (i / totalPts) * Math.PI * 2;
      const rawX = 16 * Math.pow(Math.sin(t), 3);
      const rawY = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const rx = rawX * Math.cos(tilt) - rawY * Math.sin(tilt);
      const ry = rawX * Math.sin(tilt) + rawY * Math.cos(tilt);

      this.heartStars.push({
        x: hcx + rx * hScale * 2.15,
        y: hcy + ry * hScale * 2.15,
        r: 0.95 + (i % 3) * 0.3,
        phase: i * 0.65
      });
    }
  }

  _initParticles() {
    const rng = mulberry32(4242);
    this.ambientParticles = [];
    const pCount = this.reducedMotion ? 18 : 48;
    for (let i = 0; i < pCount; i++) {
      this.ambientParticles.push({
        x: rng() * this.width,
        y: rng() * this.height,
        vx: (rng() - 0.5) * 11,
        vy: -4 - rng() * 11,
        r: 0.8 + rng() * 1.9,
        alpha: 0.18 + rng() * 0.55,
        phase: rng() * Math.PI * 2
      });
    }
  }

  /* ------------------------------------------------------------------------
     Construct Bouquet -> Floral "E D A" Botanical Architecture
     Every letter E, D, A is woven 100% from flowers, leaves & living vines!
     ------------------------------------------------------------------------ */
  _buildBotanicalChoreography() {
    const L = this.layout;
    const rng = mulberry32(199805);

    const cx = L.monoCenterX;
    const cy = L.monoCenterY;
    const mw = L.monoW;
    const mh = L.monoH;

    // Letter bounding centers and dimensions
    const lw = mw * 0.21;
    const lh = mh;
    const eX = cx - mw * 0.335;
    const dX = cx - mw * 0.015;
    const aX = cx + mw * 0.33;

    const topY = cy - lh * 0.5;
    const midY = cy - lh * 0.02;
    const botY = cy + lh * 0.5;

    // 1. Define living emerald vine backbones for E, D, A
    this.letterVineStrokes = [
      // E: vertical spine + top, middle, bottom botanical branches
      { letter: 'E', p0: { x: eX - lw * 0.42, y: botY }, p1: { x: eX - lw * 0.46, y: cy + lh * 0.18 }, p2: { x: eX - lw * 0.46, y: cy - lh * 0.18 }, p3: { x: eX - lw * 0.42, y: topY } },
      { letter: 'E', p0: { x: eX - lw * 0.42, y: topY }, p1: { x: eX - lw * 0.08, y: topY - lh * 0.05 }, p2: { x: eX + lw * 0.25, y: topY - lh * 0.03 }, p3: { x: eX + lw * 0.48, y: topY + lh * 0.04 } },
      { letter: 'E', p0: { x: eX - lw * 0.42, y: midY }, p1: { x: eX - lw * 0.12, y: midY - lh * 0.03 }, p2: { x: eX + lw * 0.14, y: midY + lh * 0.02 }, p3: { x: eX + lw * 0.34, y: midY } },
      { letter: 'E', p0: { x: eX - lw * 0.42, y: botY }, p1: { x: eX - lw * 0.06, y: botY + lh * 0.05 }, p2: { x: eX + lw * 0.26, y: botY + lh * 0.03 }, p3: { x: eX + lw * 0.50, y: botY - lh * 0.04 } },

      // D: vertical spine + sweeping botanical arch
      { letter: 'D', p0: { x: dX - lw * 0.42, y: botY }, p1: { x: dX - lw * 0.45, y: cy + lh * 0.16 }, p2: { x: dX - lw * 0.45, y: cy - lh * 0.16 }, p3: { x: dX - lw * 0.42, y: topY } },
      { letter: 'D', p0: { x: dX - lw * 0.42, y: topY }, p1: { x: dX + lw * 0.24, y: topY - lh * 0.06 }, p2: { x: dX + lw * 0.58, y: cy - lh * 0.30 }, p3: { x: dX + lw * 0.58, y: cy } },
      { letter: 'D', p0: { x: dX + lw * 0.58, y: cy }, p1: { x: dX + lw * 0.58, y: cy + lh * 0.30 }, p2: { x: dX + lw * 0.24, y: botY + lh * 0.06 }, p3: { x: dX - lw * 0.42, y: botY } },

      // A: left & right sweeping rose vines meeting at apex + blossom crossbar
      { letter: 'A', p0: { x: aX - lw * 0.54, y: botY }, p1: { x: aX - lw * 0.36, y: cy + lh * 0.10 }, p2: { x: aX - lw * 0.18, y: cy - lh * 0.22 }, p3: { x: aX, y: topY - lh * 0.02 } },
      { letter: 'A', p0: { x: aX, y: topY - lh * 0.02 }, p1: { x: aX + lw * 0.18, y: cy - lh * 0.22 }, p2: { x: aX + lw * 0.36, y: cy + lh * 0.10 }, p3: { x: aX + lw * 0.54, y: botY } },
      { letter: 'A', p0: { x: aX - lw * 0.31, y: cy + lh * 0.13 }, p1: { x: aX - lw * 0.10, y: cy + lh * 0.10 }, p2: { x: aX + lw * 0.10, y: cy + lh * 0.10 }, p3: { x: aX + lw * 0.31, y: cy + lh * 0.13 } }
    ];

    // 2. Sample exact floral target coordinates along E, D, and A
    const targets = [];

    const addTarget = (letter, x, y, type, sizeMult = 1.0) => {
      targets.push({ letter, x, y, type, sizeMult });
    };

    // --- LETTER E (15 Hero Blooms + 11 Delicate Florets) ---
    const eSpineX = eX - lw * 0.42;
    const eTypes = ['rose', 'gardenia', 'tulip', 'rose', 'gardenia', 'rose'];
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      addTarget('E', eSpineX - Math.sin(t * Math.PI) * lw * 0.03, lerp(topY, botY, t), eTypes[i], i === 0 || i === 5 ? 1.05 : 0.96);
    }
    // E Top arm
    addTarget('E', lerp(eSpineX, eX + lw * 0.48, 0.36), topY - lh * 0.025, 'tulip', 0.92);
    addTarget('E', lerp(eSpineX, eX + lw * 0.48, 0.70), topY - lh * 0.015, 'rose', 0.96);
    addTarget('E', eX + lw * 0.48, topY + lh * 0.03, 'gardenia', 0.90);
    // E Middle arm
    addTarget('E', lerp(eSpineX, eX + lw * 0.34, 0.46), midY - lh * 0.01, 'gardenia', 0.88);
    addTarget('E', eX + lw * 0.34, midY, 'tulip', 0.92);
    // E Bottom arm
    addTarget('E', lerp(eSpineX, eX + lw * 0.50, 0.35), botY + lh * 0.025, 'gardenia', 0.92);
    addTarget('E', lerp(eSpineX, eX + lw * 0.50, 0.68), botY + lh * 0.02, 'tulip', 0.94);
    addTarget('E', eX + lw * 0.50, botY - lh * 0.03, 'rose', 0.98);
    // E Accent Florets along gaps
    for (let i = 0; i < 5; i++) {
      addTarget('E', eSpineX + (rng() - 0.5) * 4, lerp(topY, botY, (i + 0.5) / 5), 'floret', 0.68);
    }
    addTarget('E', lerp(eSpineX, eX + lw * 0.48, 0.53), topY - lh * 0.03, 'floret', 0.66);
    addTarget('E', eX + lw * 0.56, topY + lh * 0.06, 'floret', 0.58);
    addTarget('E', lerp(eSpineX, eX + lw * 0.34, 0.75), midY, 'floret', 0.64);
    addTarget('E', lerp(eSpineX, eX + lw * 0.50, 0.52), botY + lh * 0.03, 'floret', 0.66);
    addTarget('E', eX + lw * 0.58, botY - lh * 0.06, 'floret', 0.58);

    // --- LETTER D (15 Hero Blooms + 11 Delicate Florets) ---
    const dSpineX = dX - lw * 0.42;
    const dSpineTypes = ['rose', 'tulip', 'gardenia', 'tulip', 'gardenia', 'rose'];
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      addTarget('D', dSpineX, lerp(topY, botY, t), dSpineTypes[i], i === 0 || i === 5 ? 1.04 : 0.95);
    }
    // D Curved Bowl (9 points along smooth arch from top spine to bottom spine)
    const dArcTypes = ['gardenia', 'tulip', 'rose', 'gardenia', 'rose', 'tulip', 'rose', 'gardenia', 'tulip'];
    for (let i = 1; i <= 9; i++) {
      const u = i / 10; // (0, 1) exclusive of spine endpoints
      let pt;
      if (u <= 0.5) {
        pt = evalBezierPoint(
          { x: dSpineX, y: topY },
          { x: dX + lw * 0.24, y: topY - lh * 0.05 },
          { x: dX + lw * 0.58, y: cy - lh * 0.30 },
          { x: dX + lw * 0.58, y: cy },
          u * 2
        );
      } else {
        pt = evalBezierPoint(
          { x: dX + lw * 0.58, y: cy },
          { x: dX + lw * 0.58, y: cy + lh * 0.30 },
          { x: dX + lw * 0.24, y: botY + lh * 0.05 },
          { x: dSpineX, y: botY },
          (u - 0.5) * 2
        );
      }
      addTarget('D', pt.x, pt.y, dArcTypes[i - 1], i === 5 ? 1.05 : 0.93);
    }
    // D Accent Florets
    for (let i = 0; i < 5; i++) {
      addTarget('D', dSpineX + (rng() - 0.5) * 4, lerp(topY, botY, (i + 0.5) / 5), 'floret', 0.66);
    }
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI * 0.44 + (i / 5) * Math.PI * 0.88;
      addTarget('D', dX + Math.cos(ang) * lw * 0.56, cy + Math.sin(ang) * lh * 0.48, 'floret', 0.65);
    }

    // --- LETTER A (15 Hero Blooms + 11 Delicate Florets) ---
    // Apex Crown Rose
    addTarget('A', aX, topY - lh * 0.02, 'rose', 1.08);
    const aLegTypes = ['gardenia', 'tulip', 'rose', 'gardenia', 'tulip', 'rose'];
    // Left & Right diagonals (6 each)
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
      const lx = lerp(aX, aX - lw * 0.54, t);
      const rx = lerp(aX, aX + lw * 0.54, t);
      const ly = lerp(topY - lh * 0.02, botY, t);
      addTarget('A', lx, ly, aLegTypes[i - 1], i === 6 ? 1.0 : 0.93);
      addTarget('A', rx, ly, aLegTypes[(i + 1) % 6], i === 6 ? 1.0 : 0.93);
    }
    // Crossbar of A (2 inner blooms)
    addTarget('A', aX - lw * 0.14, cy + lh * 0.115, 'gardenia', 0.86);
    addTarget('A', aX + lw * 0.14, cy + lh * 0.115, 'tulip', 0.88);
    // A Accent Florets
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 6;
      addTarget('A', lerp(aX, aX - lw * 0.54, t), lerp(topY, botY, t), 'floret', 0.64);
      addTarget('A', lerp(aX, aX + lw * 0.54, t), lerp(topY, botY, t), 'floret', 0.64);
    }
    addTarget('A', aX, cy + lh * 0.11, 'floret', 0.66);

    // --- THE SINGLE GOLDEN ROSE (Hidden Romantic Detail #3) ---
    // Positioned in foreground of Bouquet in Act 2, and nestled gracefully at the floral crest clasp
    // just above the M ♡ E ribbon (below D) in Act 3-4 so touching it never conflicts with E, D, or A!
    addTarget('GOLD', cx, cy + lh * 0.86, 'goldenRose', 1.24);

    // 3. Assign rich natural Bouquet coordinates (Act 2) to every target bloom!
    const baseMonoFlowerRadius = clamp(mw * 0.032, 8.8, 16.5);
    const baseBouquetRadius = clamp(L.bScale * 0.072, 17.5, 33);

    // Generate organic phyllotaxis-inspired natural bouquet dome positions
    const totalCount = targets.length;
    const bouquetSlots = [];
    const goldenAng = 2.39996323;

    for (let i = 0; i < totalCount; i++) {
      const norm = (i + 0.5) / totalCount;
      const rNorm = Math.sqrt(norm);
      const theta = i * goldenAng;

      // Dome-shaped florist arrangement (wider horizontally, arched crown vertically)
      const rx = L.bScale * 0.42 * rNorm * (0.88 + 0.24 * rng());
      const ry = L.bScale * 0.31 * rNorm * (0.86 + 0.24 * rng());
      const bx = L.bouquetCenterX + Math.cos(theta) * rx;
      const by = (L.bouquetCenterY - L.bScale * 0.03) + Math.sin(theta) * ry - (1 - rNorm) * L.bScale * 0.04;

      bouquetSlots.push({
        bx,
        by,
        rNorm,
        depth: (1 - rNorm) + Math.sin(theta) * 0.18
      });
    }

    // Separate florets to outer/ airy slots and hero blooms to rich inner/mid dome slots
    const heroTargets = targets.filter((t) => t.type !== 'floret' && t.type !== 'goldenRose');
    const floretTargets = targets.filter((t) => t.type === 'floret');
    const goldTarget = targets.find((t) => t.type === 'goldenRose');

    // Sort slots: outer ring for airy florets, inner/mid dome for lush roses, tulips & gardenias
    const sortedByRadius = [...bouquetSlots].sort((a, b) => a.rNorm - b.rNorm);

    // Pick a distinct, prominent yet harmonious foreground slot for the Single Golden Rose!
    const goldSlot = {
      bx: L.bouquetCenterX + L.bScale * 0.145,
      by: L.bouquetCenterY + L.bScale * 0.045,
      rNorm: 0.34,
      depth: 1.45 // Foreground hero depth
    };

    this.botanicalNodes = [];

    const createNode = (target, slot, idx) => {
      const seed = 1000 + idx * 97;
      const nRng = mulberry32(seed);
      const isFloret = target.type === 'floret';
      const isGold = target.type === 'goldenRose';

      const bRadius = isFloret
        ? baseBouquetRadius * 0.50
        : isGold
          ? baseBouquetRadius * 1.05
          : baseBouquetRadius * (0.82 + nRng() * 0.32);

      const mRadius = isFloret
        ? baseMonoFlowerRadius * 0.62
        : baseMonoFlowerRadius * target.sizeMult;

      // Stem geometry in Bouquet state: emerges from below the ivory ribbon waist, passes through waist, curves to bloom!
      const waistSpread = ((slot.bx - L.bouquetCenterX) / (L.bScale * 0.45)) * (L.bScale * 0.065);
      const stemBottomX = L.ribbonX - waistSpread * 2.3 + (nRng() - 0.5) * 10;
      const stemBottomY = L.stemEndY - nRng() * (L.bScale * 0.05);

      const p0 = { x: stemBottomX, y: stemBottomY };
      const p1 = { x: L.ribbonX + waistSpread * 0.4, y: L.ribbonY };
      const p2 = { x: lerp(L.ribbonX, slot.bx, 0.58), y: lerp(L.ribbonY, slot.by, 0.52) };
      const p3 = { x: slot.bx, y: slot.by };

      // Attached leaves on this stem
      const leaves = [];
      const leafCount = isFloret ? 0 : (nRng() > 0.35 ? 2 : 1);
      for (let l = 0; l < leafCount; l++) {
        const stemT = 0.46 + l * 0.24 + nRng() * 0.1;
        leaves.push({
          stemT,
          length: bRadius * (0.95 + nRng() * 0.45),
          width: bRadius * (0.42 + nRng() * 0.16),
          sideAngle: (l % 2 === 0 ? -1 : 1) * (0.55 + nRng() * 0.38),
          flip: l % 2 === 0 ? 1 : -1,
          monoAngle: nRng() * Math.PI * 2
        });
      }

      // Staggered organic growth & bloom timing in Act 2
      const growDelay = clamp((1 - slot.rNorm) * 0.35 + nRng() * 0.55, 0, 0.9);
      const growDuration = 1.35 + nRng() * 0.55;
      const bloomDelay = growDelay + growDuration * 0.74;
      const bloomDuration = 1.35 + nRng() * 0.65;

      // Smooth curved arc control point for Bouquet -> E D A transition
      const midArcX = (slot.bx + target.x) * 0.5 + (nRng() - 0.5) * L.monoW * 0.26;
      const midArcY = (slot.by + target.y) * 0.5 - (0.06 + nRng() * 0.14) * L.h;

      this.botanicalNodes.push({
        id: idx,
        seed,
        type: target.type,
        letter: target.letter,
        isGold,
        isFloret,
        depth: slot.depth,
        bx: slot.bx,
        by: slot.by,
        bRadius,
        tx: target.x,
        ty: target.y,
        mRadius,
        midArcX,
        midArcY,
        stem: { p0, p1, p2, p3, thickness: isFloret ? 1.5 : 2.8 },
        leaves,
        growDelay,
        growDuration,
        bloomDelay,
        bloomDuration,
        morphDelay: nRng() * 0.24,
        swayPhase: nRng() * Math.PI * 2,
        swaySpeed: 0.9 + nRng() * 0.6,
        rot0: (nRng() - 0.5) * 0.5,
        rot1: (nRng() - 0.5) * 0.4,
        // Live computed screen position for pointer hit-testing
        curX: slot.bx,
        curY: slot.by,
        curR: bRadius
      });
    };

    let nodeIdx = 0;
    heroTargets.forEach((t, i) => {
      createNode(t, sortedByRadius[i % sortedByRadius.length], nodeIdx++);
    });
    floretTargets.forEach((t, i) => {
      const slotIndex = sortedByRadius.length - 1 - (i % sortedByRadius.length);
      createNode(t, sortedByRadius[Math.max(0, slotIndex)], nodeIdx++);
    });
    if (goldTarget) {
      createNode(goldTarget, goldSlot, nodeIdx++);
    }

    // Sort back-to-front so foreground velvet roses & the Golden Rose sit cleanly on top
    this.botanicalNodes.sort((a, b) => a.depth - b.depth);
  }

  /* ------------------------------------------------------------------------
     Build Companion Everlasting Bouquet for Act 6 Final Composition
     (So Act 6 simultaneously showcases Eda's Floral Name + Infinity + Bouquet!)
     ------------------------------------------------------------------------ */
  _buildFinaleCompanionBouquet() {
    const L = this.layout;
    const rng = mulberry32(777123);
    const cx = L.finaleBouquetX;
    const cy = L.finaleBouquetY;
    const sc = L.finaleBouquetScale;
    const ribY = cy + sc * 0.34;
    const endY = ribY + sc * 0.22;

    const specs = [
      { type: 'floret', dx: -0.44, dy: -0.10, r: 0.055 },
      { type: 'floret', dx: 0.44, dy: -0.12, r: 0.055 },
      { type: 'floret', dx: -0.32, dy: -0.30, r: 0.055 },
      { type: 'floret', dx: 0.33, dy: -0.29, r: 0.055 },
      { type: 'floret', dx: 0.0, dy: -0.38, r: 0.055 },
      { type: 'tulip', dx: -0.35, dy: -0.04, r: 0.088 },
      { type: 'tulip', dx: 0.35, dy: -0.03, r: 0.088 },
      { type: 'gardenia', dx: -0.24, dy: -0.20, r: 0.092 },
      { type: 'tulip', dx: 0.23, dy: -0.21, r: 0.090 },
      { type: 'gardenia', dx: 0.0, dy: -0.27, r: 0.095 },
      { type: 'rose', dx: -0.21, dy: 0.04, r: 0.105 },
      { type: 'gardenia', dx: 0.22, dy: 0.05, r: 0.094 },
      { type: 'rose', dx: -0.11, dy: -0.12, r: 0.112 },
      { type: 'tulip', dx: 0.12, dy: -0.11, r: 0.096 },
      { type: 'rose', dx: -0.02, dy: 0.03, r: 0.118 },
      { type: 'goldenRose', dx: 0.13, dy: 0.06, r: 0.108 }
    ];

    this.finaleBouquetNodes = specs.map((sp, i) => {
      const bx = cx + sp.dx * sc;
      const by = cy + sp.dy * sc;
      const waistOffset = sp.dx * sc * 0.14;
      return {
        seed: 5500 + i * 71,
        type: sp.type,
        isGold: sp.type === 'goldenRose',
        x: bx,
        y: by,
        r: sc * sp.r,
        delay: i * 0.06,
        swayPhase: rng() * Math.PI * 2,
        stem: {
          p0: { x: cx - waistOffset * 2.1, y: endY - (i % 3) * 4 },
          p1: { x: cx + waistOffset * 0.4, y: ribY },
          p2: { x: lerp(cx, bx, 0.56), y: lerp(ribY, by, 0.52) },
          p3: { x: bx, y: by }
        },
        leafSide: i % 2 === 0 ? 1 : -1
      };
    });
  }

  /* ------------------------------------------------------------------------
     Lifecycle & Story Phase Transitions
     ------------------------------------------------------------------------ */
  start() {
    if (this.rafId) return;
    this.lastFrameTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastFrameTs) / 1000);
      this.lastFrameTs = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  openEnvelopeAndBeginGarden() {
    if (this.phase !== 'envelope') return;
    // Spawn golden seal burst particles from center
    this._spawnGoldenBurst(this.width * 0.5, this.height * 0.54, this.reducedMotion ? 16 : 46);
    this.phase = 'growing';
    this.phaseTime = 0;
  }

  replayFromGarden() {
    this.activeLetter = null;
    this.letterGlow = { E: 0, D: 0, A: 0 };
    this.finaleTransition = 0;
    this.finaleBouquetBloom = 0;
    this.infinityProgress = 0;
    this.magicParticles = [];
    this.phase = 'growing';
    this.phaseTime = 0;
  }

  transitionToFinale() {
    if (this.phase === 'finale') return;
    this.phase = 'finale';
    this.phaseTime = 0;
    if (this.callbacks.onPhaseChange) {
      this.callbacks.onPhaseChange('finale');
    }
  }

  selectLetter(letter) {
    if (!['E', 'D', 'A'].includes(letter)) return;
    this.activeLetter = letter;
    this.letterGlow[letter] = 1.0;

    // Emit warm champagne pollen around that letter's flowers
    this.botanicalNodes.forEach((n) => {
      if (n.letter === letter && !n.isFloret && Math.random() < 0.55) {
        this._spawnPollenSpark(n.curX, n.curY);
      }
    });

    if (this.callbacks.onLetterTouch) {
      this.callbacks.onLetterTouch(letter);
    }
  }

  triggerButterflyFlight() {
    if (this.butterfly.flying) return;
    const perch = this._getButterflyPerch();
    this.butterfly.flying = true;
    this.butterfly.flightT = 0;
    this.butterfly.startX = perch.x;
    this.butterfly.startY = perch.y;
    if (this.callbacks.onButterflyTouch) {
      this.callbacks.onButterflyTouch();
    }
  }

  triggerGoldenRose() {
    this.goldenRoseGlow = 1.0;
    const goldPos = this._getActiveGoldenRosePosition();
    if (goldPos) {
      this._spawnGoldenBurst(goldPos.x, goldPos.y, this.reducedMotion ? 10 : 24);
    }
    if (this.callbacks.onGoldenRoseTouch) {
      this.callbacks.onGoldenRoseTouch();
    }
  }

  /* ------------------------------------------------------------------------
     Interactive Hit Testing (Touch, Mouse & Synced Accessible Regions)
     ------------------------------------------------------------------------ */
  getInteractiveRegions() {
    const L = this.layout;
    const isFinale = this.phase === 'finale';
    const sc = isFinale ? L.finaleMonoScale : 1.0;
    const cy = isFinale ? L.finaleMonoY : L.monoCenterY;
    const mw = L.monoW * sc;
    const mh = L.monoH * sc;
    const lw = mw * 0.25;
    const lh = mh * 1.24;

    return {
      E: { x: L.monoCenterX - mw * 0.335 - lw * 0.5, y: cy - lh * 0.5, w: lw, h: lh },
      D: { x: L.monoCenterX - mw * 0.015 - lw * 0.5, y: cy - lh * 0.5, w: lw, h: lh },
      A: { x: L.monoCenterX + mw * 0.33 - lw * 0.5, y: cy - lh * 0.5, w: lw, h: lh }
    };
  }

  _getButterflyPerch() {
    const L = this.layout;
    if (this.phase === 'growing' || this.phase === 'bouquet_idle' || this.phase === 'particles_awaken') {
      return {
        x: L.bouquetCenterX + L.bScale * 0.255,
        y: L.bouquetCenterY - L.bScale * 0.165
      };
    }
    if (this.phase === 'finale') {
      return {
        x: L.finaleBouquetX + L.finaleBouquetScale * 0.29,
        y: L.finaleBouquetY - L.finaleBouquetScale * 0.18
      };
    }
    return {
      x: L.monoCenterX + L.monoW * 0.42,
      y: L.monoCenterY - L.monoH * 0.58
    };
  }

  _getActiveGoldenRosePosition() {
    if (this.phase === 'finale' && this.finaleBouquetBloom > 0.5) {
      const g = this.finaleBouquetNodes.find((n) => n.isGold);
      if (g) return { x: g.x, y: g.y, r: Math.max(26, g.r * 1.45) };
    }
    const gNode = this.botanicalNodes.find((n) => n.isGold);
    if (gNode) {
      return { x: gNode.curX, y: gNode.curY, r: Math.max(28, gNode.curR * 1.55) };
    }
    return null;
  }

  _getActiveRibbonPosition() {
    const L = this.layout;
    if (this.phase === 'finale') {
      return { x: L.finaleBouquetX, y: L.finaleBouquetY + L.finaleBouquetScale * 0.34, r: 44 };
    }
    if (this.phase === 'eda_interactive' || this.phase === 'morphing_eda') {
      return { x: L.monoCenterX, y: L.monoCenterY + L.monoH * 1.12, r: 44 };
    }
    return { x: L.ribbonX, y: L.ribbonY, r: 48 };
  }

  _onPointerMove(e) {
    if (this.phase === 'envelope') return;
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    let interactive = false;
    const bf = this.butterfly.flying ? { x: this.butterfly.x, y: this.butterfly.y } : this._getButterflyPerch();
    if (Math.hypot(px - bf.x, py - bf.y) < 32) interactive = true;

    const gr = this._getActiveGoldenRosePosition();
    if (gr && Math.hypot(px - gr.x, py - gr.y) < gr.r) interactive = true;

    if (this.phase === 'eda_interactive' || this.phase === 'finale') {
      const regs = this.getInteractiveRegions();
      for (const k of ['E', 'D', 'A']) {
        const r = regs[k];
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
          interactive = true;
        }
      }
    }

    this.canvas.style.cursor = interactive ? 'pointer' : 'default';
  }

  _onPointerDown(e) {
    if (this.phase === 'envelope') return;
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // 1. Check Hidden Golden Butterfly first (generous 36px touch target for iPhone)
    const bf = this.butterfly.flying ? { x: this.butterfly.x, y: this.butterfly.y } : this._getButterflyPerch();
    if (Math.hypot(px - bf.x, py - bf.y) < 36) {
      this._haptic(14);
      this.triggerButterflyFlight();
      return;
    }

    // 2. Check Single Golden Rose (generous touch target, checked before letter zones!)
    const gr = this._getActiveGoldenRosePosition();
    if (gr && Math.hypot(px - gr.x, py - gr.y) < gr.r) {
      this._haptic(16);
      this.triggerGoldenRose();
      return;
    }

    // 3. Check Subtle M ♡ E Engraved Ivory Ribbon
    const rib = this._getActiveRibbonPosition();
    if (rib && Math.abs(px - rib.x) < rib.r && Math.abs(py - rib.y) < 24) {
      this._haptic(10);
      this.ribbonShimmer = 1.0;
      this._spawnGoldenBurst(rib.x, rib.y, 12);
      return;
    }

    // 4. Check Interactive Floral Letters E, D, A (in Act 4 & Act 6!)
    if (this.phase === 'eda_interactive' || this.phase === 'finale') {
      const regs = this.getInteractiveRegions();
      for (const letter of ['E', 'D', 'A']) {
        const r = regs[letter];
        if (px >= r.x - 8 && px <= r.x + r.w + 8 && py >= r.y - 8 && py <= r.y + r.h + 8) {
          this._haptic(12);
          this.selectLetter(letter);
          return;
        }
      }
    }

    // 5. Touching upper night sky awakens the Star-Heart Constellation
    if (py < this.height * 0.25) {
      this.constellationTimer = 0.05;
    }
  }

  _haptic(ms = 12) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
     Particle Helpers
     ------------------------------------------------------------------------ */
  _spawnGoldenBurst(x, y, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 68;
      this.trailParticles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        r: 1.0 + Math.random() * 2.2,
        life: 0,
        maxLife: 1.2 + Math.random() * 1.1,
        warmBlush: Math.random() < 0.22
      });
    }
  }

  _spawnPollenSpark(x, y) {
    for (let i = 0; i < 3; i++) {
      this.trailParticles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 16,
        vy: -12 - Math.random() * 22,
        r: 1.1 + Math.random() * 1.7,
        life: 0,
        maxLife: 1.3 + Math.random() * 0.9,
        warmBlush: false
      });
    }
  }

  _spawnInterFlowerParticles() {
    if (this.botanicalNodes.length < 4) return;
    const count = this.reducedMotion ? 1 : 3;
    for (let i = 0; i < count; i++) {
      const a = this.botanicalNodes[Math.floor(Math.random() * this.botanicalNodes.length)];
      const b = this.botanicalNodes[Math.floor(Math.random() * this.botanicalNodes.length)];
      if (a === b) continue;
      this.magicParticles.push({
        sx: a.curX,
        sy: a.curY,
        ex: b.curX,
        ey: b.curY,
        cx: (a.curX + b.curX) * 0.5 + (Math.random() - 0.5) * 70,
        cy: (a.curY + b.curY) * 0.5 - 20 - Math.random() * 45,
        t: 0,
        speed: 0.55 + Math.random() * 0.5,
        r: 1.2 + Math.random() * 1.8
      });
    }
  }

  /* ------------------------------------------------------------------------
     Main Frame Update Loop
     ------------------------------------------------------------------------ */
  update(dt) {
    this.globalTime += dt;
    this.phaseTime += dt;

    // 1. Periodic Star-Heart Constellation cycle
    this.constellationTimer -= dt;
    if (this.constellationTimer <= 0) {
      // Active for 5.2s every ~15s cycle
      const activeAge = -this.constellationTimer;
      if (activeAge < 1.5) {
        this.constellationAlpha = activeAge / 1.5;
      } else if (activeAge < 4.0) {
        this.constellationAlpha = 1.0;
      } else if (activeAge < 5.6) {
        this.constellationAlpha = 1 - (activeAge - 4.0) / 1.6;
      } else {
        this.constellationAlpha = 0;
        this.constellationTimer = 11.5;
      }
    }

    // 2. Ambient floating champagne dust motes
    for (const p of this.ambientParticles) {
      p.x += p.vx * dt + Math.sin(this.globalTime * 0.7 + p.phase) * 5 * dt;
      p.y += p.vy * dt;
      if (p.y < -12) {
        p.y = this.height + 12;
        p.x = Math.random() * this.width;
      }
      if (p.x < -12) p.x = this.width + 12;
      if (p.x > this.width + 12) p.x = -12;
    }

    // 3. Story Phase Progression
    if (this.phase === 'growing') {
      const growTotal = this.reducedMotion ? 1.8 : 4.25;
      if (this.phaseTime >= growTotal) {
        this.phase = 'bouquet_idle';
        this.phaseTime = 0;
        if (this.callbacks.onPhaseChange) this.callbacks.onPhaseChange('bouquet_idle');
      }
    } else if (this.phase === 'bouquet_idle') {
      // Let Eda admire the natural blooming bouquet before golden particles awaken
      if (this.phaseTime >= 2.3) {
        this.phase = 'particles_awaken';
        this.phaseTime = 0;
        if (this.callbacks.onPhaseChange) this.callbacks.onPhaseChange('particles_awaken');
      }
    } else if (this.phase === 'particles_awaken') {
      // Golden particles weave between flowers AND teaser quote appears:
      // "Of all the flowers in the world, my favorite has three letters."
      this._spawnInterFlowerParticles();
      // Dramatic pause (2.5s) to read teaser before flowers rearrange into E D A!
      if (this.phaseTime >= 2.65) {
        this.phase = 'morphing_eda';
        this.phaseTime = 0;
        if (this.callbacks.onPhaseChange) this.callbacks.onPhaseChange('morphing_eda');
      }
    } else if (this.phase === 'morphing_eda') {
      const morphDur = this.reducedMotion ? 1.6 : 3.9;
      if (Math.random() < 0.65) this._spawnInterFlowerParticles();
      this.infinityProgress = clamp((this.phaseTime - morphDur * 0.36) / (morphDur * 0.72), 0, 1);

      if (this.phaseTime >= morphDur + 0.35) {
        this.infinityProgress = 1;
        this.phase = 'eda_interactive';
        this.phaseTime = 0;
        if (this.callbacks.onPhaseChange) this.callbacks.onPhaseChange('eda_interactive');
        if (this.callbacks.onLayoutUpdate) this.callbacks.onLayoutUpdate(this.getInteractiveRegions());
      }
    } else if (this.phase === 'finale') {
      this.infinityProgress = 1;
      this.finaleTransition = clamp(this.finaleTransition + dt * 0.62, 0, 1);
      if (this.finaleTransition > 0.32) {
        this.finaleBouquetBloom = clamp(this.finaleBouquetBloom + dt * 0.48, 0, 1);
      }
      if (this.callbacks.onLayoutUpdate && this.finaleTransition < 1) {
        this.callbacks.onLayoutUpdate(this.getInteractiveRegions());
      }
    }

    // 4. Decay interactive glows
    for (const k of ['E', 'D', 'A']) {
      const targetGlow = this.activeLetter === k ? 0.68 : 0;
      if (this.letterGlow[k] > targetGlow) {
        this.letterGlow[k] = Math.max(targetGlow, this.letterGlow[k] - dt * 0.55);
      } else {
        this.letterGlow[k] = lerp(this.letterGlow[k], targetGlow, dt * 3.5);
      }
    }
    this.goldenRoseGlow = Math.max(0, this.goldenRoseGlow - dt * 0.45);
    this.ribbonShimmer = Math.max(0, this.ribbonShimmer - dt * 0.55);

    // 5. Update Magic Flower-to-Flower Golden Particles
    for (let i = this.magicParticles.length - 1; i >= 0; i--) {
      const mp = this.magicParticles[i];
      mp.t += mp.speed * dt;
      if (mp.t >= 1) {
        this.magicParticles.splice(i, 1);
      }
    }

    // 6. Update Hidden Golden Butterfly & Heart-Shaped Sparkling Trail
    if (this.butterfly.flying) {
      const flightDuration = 5.4;
      this.butterfly.flightT += dt / flightDuration;
      const ft = this.butterfly.flightT;

      if (ft >= 1) {
        this.butterfly.flying = false;
        const p = this._getButterflyPerch();
        this.butterfly.x = p.x;
        this.butterfly.y = p.y;
        this.butterfly.angle = -0.35;
      } else {
        const pos = this._evalButterflyHeartFlight(ft);
        const nextPos = this._evalButterflyHeartFlight(Math.min(1, ft + 0.012));
        this.butterfly.x = pos.x;
        this.butterfly.y = pos.y;
        this.butterfly.angle = Math.atan2(nextPos.y - pos.y, nextPos.x - pos.x) + Math.PI * 0.5;

        // Emit sparkling heart-shaped stardust trail during heart loop [0.12 .. 0.88]
        if (ft >= 0.11 && ft <= 0.89) {
          const emitCount = this.reducedMotion ? 1 : 2;
          for (let k = 0; k < emitCount; k++) {
            this.trailParticles.push({
              x: pos.x + (Math.random() - 0.5) * 5,
              y: pos.y + (Math.random() - 0.5) * 5,
              vx: (Math.random() - 0.5) * 5,
              vy: (Math.random() - 0.5) * 5 + 1.5,
              r: 1.15 + Math.random() * 1.9,
              life: 0,
              maxLife: 2.5 + Math.random() * 0.9, // Lingers so full sparkling heart shape glows in mid-air!
              warmBlush: Math.random() < 0.3
            });
          }
        }
      }
    } else {
      const p = this._getButterflyPerch();
      this.butterfly.x = p.x;
      this.butterfly.y = p.y;
      this.butterfly.angle = -0.35 + Math.sin(this.globalTime * 1.1) * 0.05;
    }

    // 7. Update Trail & Spark Particles
    for (let i = this.trailParticles.length - 1; i >= 0; i--) {
      const tp = this.trailParticles[i];
      tp.life += dt;
      if (tp.life >= tp.maxLife) {
        this.trailParticles.splice(i, 1);
        continue;
      }
      tp.x += tp.vx * dt;
      tp.y += tp.vy * dt;
      tp.vx *= 0.96;
      tp.vy *= 0.96;
    }
  }

  _evalButterflyHeartFlight(ft) {
    const hcx = this.width * 0.5;
    const hcy = this.height * 0.41;
    const hRadius = clamp(Math.min(this.width, this.height) * 0.0105, 3.2, 6.4);

    const heartPoint = (u) => {
      const theta = u * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(theta), 3);
      const hy = -(13 * Math.cos(theta) - 5 * Math.cos(2 * theta) - 2 * Math.cos(3 * theta) - Math.cos(4 * theta));
      return {
        x: hcx + hx * hRadius,
        y: hcy + hy * hRadius
      };
    };

    const cleft = heartPoint(0);
    const perch = this._getButterflyPerch();

    if (ft < 0.14) {
      const u = easeInOutCubic(ft / 0.14);
      return {
        x: lerp(this.butterfly.startX, cleft.x, u),
        y: lerp(this.butterfly.startY, cleft.y, u) - Math.sin(u * Math.PI) * 28
      };
    } else if (ft <= 0.86) {
      const u = (ft - 0.14) / 0.72;
      return heartPoint(u);
    } else {
      const u = easeInOutCubic((ft - 0.86) / 0.14);
      return {
        x: lerp(cleft.x, perch.x, u),
        y: lerp(cleft.y, perch.y, u) - Math.sin(u * Math.PI) * 24
      };
    }
  }

  /* ------------------------------------------------------------------------
     Main Render Pipeline
     ------------------------------------------------------------------------ */
  render() {
    const ctx = this.ctx;
    const L = this.layout;

    // 1. Deep Midnight Obsidian Background
    const bgGrad = ctx.createRadialGradient(
      L.w * 0.5, L.h * 0.42, 10,
      L.w * 0.5, L.h * 0.45, Math.max(L.w, L.h) * 0.8
    );
    const warmBoost = (this.phase === 'morphing_eda' || this.phase === 'eda_interactive' || this.phase === 'finale') ? 1 : 0;
    bgGrad.addColorStop(0, warmBoost ? '#150f14' : '#0c090e');
    bgGrad.addColorStop(0.55, '#070609');
    bgGrad.addColorStop(1, '#030305');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, L.w, L.h);

    // 2. Background Twinkling Stars & Periodic Heart Constellation
    this._renderStarfield(ctx);

    // 3. Back Layer Ambient Champagne Dust Motes
    this._renderAmbientParticles(ctx);

    // 4. Botanical Artwork Stages
    if (this.phase !== 'envelope') {
      this._renderBotanicalGarden(ctx);
    }

    // 5. Magic Weaving Golden Particles & Heart-Trail Stardust
    this._renderMagicAndTrailParticles(ctx);

    // 6. Hidden Filigree Golden Butterfly (visible once bouquet begins blooming)
    if (this.phase !== 'envelope') {
      let bfAlpha = 1;
      if (this.phase === 'growing') {
        bfAlpha = clamp((this.phaseTime - 2.3) / 1.2, 0, 1);
      }
      if (bfAlpha > 0.01) {
        const wingFlap = this.butterfly.flying
          ? 0.22 + 0.78 * Math.abs(Math.cos(this.globalTime * 25))
          : 0.82 + 0.16 * Math.sin(this.globalTime * 1.9);
        const bfScale = clamp(L.bScale / 360, 0.76, 1.08);
        BotanicalArt.drawGoldenButterfly(
          ctx,
          this.butterfly.x,
          this.butterfly.y,
          this.butterfly.angle,
          wingFlap,
          bfScale,
          bfAlpha
        );
      }
    }
  }

  _renderStarfield(ctx) {
    // General night stars
    for (const st of this.stars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.globalTime * st.speed + st.phase));
      ctx.fillStyle = st.warm
        ? `rgba(245, 226, 184, ${tw * 0.58})`
        : `rgba(232, 236, 248, ${tw * 0.45})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Constellation Heart Stars (always subtly present as natural stars; occasionally connect into a glowing heart!)
    const ca = easeInOutCubic(this.constellationAlpha);
    if (ca > 0.01 && this.heartStars.length > 2) {
      ctx.save();
      ctx.strokeStyle = `rgba(226, 194, 128, ${ca * 0.42})`;
      ctx.lineWidth = 0.85;
      ctx.shadowColor = 'rgba(235, 204, 138, 0.6)';
      ctx.shadowBlur = 6 * ca;

      ctx.beginPath();
      const totalEdges = this.heartStars.length;
      const drawProgress = this.constellationTimer < 0 && (-this.constellationTimer) < 1.5
        ? (-this.constellationTimer) / 1.5
        : 1;
      const maxIdx = Math.ceil(totalEdges * drawProgress);

      for (let i = 0; i <= maxIdx; i++) {
        const pt = this.heartStars[i % totalEdges];
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (const hs of this.heartStars) {
      const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(this.globalTime * 1.4 + hs.phase));
      const boost = ca * 0.45;
      ctx.fillStyle = `rgba(250, 234, 196, ${Math.min(1, tw * 0.55 + boost)})`;
      ctx.beginPath();
      ctx.arc(hs.x, hs.y, hs.r + ca * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderAmbientParticles(ctx) {
    for (const p of this.ambientParticles) {
      const pulse = 0.55 + 0.45 * Math.sin(this.globalTime * 1.8 + p.phase);
      const a = p.alpha * pulse;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.4);
      g.addColorStop(0, `rgba(255, 245, 214, ${a})`);
      g.addColorStop(0.5, `rgba(218, 185, 120, ${a * 0.55})`);
      g.addColorStop(1, 'rgba(218, 185, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderMagicAndTrailParticles(ctx) {
    // Swirling golden threads between blooms
    for (const mp of this.magicParticles) {
      const u = mp.t;
      const inv = 1 - u;
      const x = inv * inv * mp.sx + 2 * inv * u * mp.cx + u * u * mp.ex;
      const y = inv * inv * mp.sy + 2 * inv * u * mp.cy + u * u * mp.ey;
      const alpha = Math.sin(u * Math.PI) * 0.92;

      const g = ctx.createRadialGradient(x, y, 0, x, y, mp.r * 3.2);
      g.addColorStop(0, `rgba(255, 250, 230, ${alpha})`);
      g.addColorStop(0.45, `rgba(228, 192, 118, ${alpha * 0.65})`);
      g.addColorStop(1, 'rgba(218, 185, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, mp.r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Butterfly Heart-Shaped Stardust Trail & Golden Bursts
    for (const tp of this.trailParticles) {
      const lifeRatio = 1 - tp.life / tp.maxLife;
      const twinkle = 0.65 + 0.35 * Math.sin(this.globalTime * 14 + tp.x);
      const a = lifeRatio * twinkle;

      const g = ctx.createRadialGradient(tp.x, tp.y, 0, tp.x, tp.y, tp.r * 2.8);
      if (tp.warmBlush) {
        g.addColorStop(0, `rgba(255, 240, 244, ${a})`);
        g.addColorStop(0.5, `rgba(232, 162, 182, ${a * 0.6})`);
        g.addColorStop(1, 'rgba(220, 140, 165, 0)');
      } else {
        g.addColorStop(0, `rgba(255, 250, 232, ${a})`);
        g.addColorStop(0.45, `rgba(232, 196, 122, ${a * 0.65})`);
        g.addColorStop(1, 'rgba(218, 185, 120, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, tp.r * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderBotanicalGarden(ctx) {
    const L = this.layout;
    const isMorphOrLater = (this.phase === 'morphing_eda' || this.phase === 'eda_interactive' || this.phase === 'finale');
    const morphDur = this.reducedMotion ? 1.6 : 3.9;

    // Finale upward transform for the E D A floral crest + Golden Infinity
    const finEased = easeInOutCubic(this.finaleTransition);
    const monoScale = lerp(1.0, L.finaleMonoScale, finEased);
    const monoOffsetY = lerp(0, L.finaleMonoY - L.monoCenterY, finEased);

    // Helper to project a monogram point through the Act 6 crest transform
    const projectMono = (x, y) => ({
      x: L.monoCenterX + (x - L.monoCenterX) * monoScale,
      y: L.monoCenterY + monoOffsetY + (y - L.monoCenterY) * monoScale
    });

    // 1. Soft Warm Illumination Halo behind E D A
    if (isMorphOrLater) {
      const haloAlpha = this.phase === 'morphing_eda'
        ? clamp(this.phaseTime / morphDur, 0, 1) * 0.22
        : 0.22;
      const hCenter = projectMono(L.monoCenterX, L.monoCenterY);
      const hRad = L.monoW * 0.68 * monoScale;
      const hg = ctx.createRadialGradient(hCenter.x, hCenter.y, 10, hCenter.x, hCenter.y, hRad);
      hg.addColorStop(0, `rgba(218, 185, 120, ${haloAlpha})`);
      hg.addColorStop(0.55, `rgba(132, 24, 48, ${haloAlpha * 0.42})`);
      hg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(hCenter.x, hCenter.y, hRad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Glowing Golden Infinity Symbol (∞) behind the floral letters E D A
    if (this.infinityProgress > 0.005) {
      const infCenter = projectMono(L.monoCenterX, L.monoCenterY);
      BotanicalArt.drawGoldenInfinity(
        ctx,
        infCenter.x,
        infCenter.y,
        L.infRx * monoScale,
        L.infRy * monoScale,
        this.infinityProgress,
        1.0,
        this.globalTime
      );
    }

    // 3. Bouquet Stems (fade cleanly as stems weave into the E D A botanical letter vines)
    let bouquetStemAlpha = 1;
    if (this.phase === 'morphing_eda') {
      bouquetStemAlpha = 1 - clamp(this.phaseTime / (morphDur * 0.58), 0, 1);
    } else if (this.phase === 'eda_interactive' || this.phase === 'finale') {
      bouquetStemAlpha = 0;
    }

    if (bouquetStemAlpha > 0.01) {
      for (const node of this.botanicalNodes) {
        const stemProg = this.phase === 'growing'
          ? clamp((this.phaseTime - node.growDelay) / (this.reducedMotion ? 0.6 : node.growDuration), 0, 1)
          : 1;
        if (stemProg <= 0.01) continue;

        const sway = this.reducedMotion ? 0 : Math.sin(this.globalTime * node.swaySpeed + node.swayPhase) * 2.4;
        const p3Sway = { x: node.stem.p3.x + sway, y: node.stem.p3.y };

        BotanicalArt.drawStem(
          ctx,
          node.stem.p0,
          node.stem.p1,
          node.stem.p2,
          p3Sway,
          easeOutCubic(stemProg),
          node.stem.thickness,
          bouquetStemAlpha
        );

        // Unfolding leaves along bouquet stems
        for (const lf of node.leaves) {
          if (stemProg > lf.stemT) {
            const lfProg = clamp((stemProg - lf.stemT) / 0.35, 0, 1);
            const pt = evalBezierPoint(node.stem.p0, node.stem.p1, node.stem.p2, p3Sway, lf.stemT);
            const tang = evalBezierTangent(node.stem.p0, node.stem.p1, node.stem.p2, p3Sway, lf.stemT);
            ctx.save();
            ctx.globalAlpha = bouquetStemAlpha;
            ctx.translate(pt.x, pt.y);
            BotanicalArt.drawLeaf(ctx, lf.length, lf.width, lfProg, tang + lf.sideAngle, lf.flip);
            ctx.restore();
          }
        }
      }
    }

    // 4. Living Emerald Vine Backbones of Floral Letters E, D, A
    if (isMorphOrLater) {
      const vineProg = this.phase === 'morphing_eda'
        ? clamp((this.phaseTime - morphDur * 0.22) / (morphDur * 0.65), 0, 1)
        : 1;

      if (vineProg > 0.01) {
        for (const vs of this.letterVineStrokes) {
          const p0 = projectMono(vs.p0.x, vs.p0.y);
          const p1 = projectMono(vs.p1.x, vs.p1.y);
          const p2 = projectMono(vs.p2.x, vs.p2.y);
          const p3 = projectMono(vs.p3.x, vs.p3.y);
          BotanicalArt.drawStem(ctx, p0, p1, p2, p3, vineProg, 2.7 * monoScale, vineProg);
        }

        // Delicate emerald stem under the Single Golden Rose in Act 3-4 (fades out when Act 6 bouquet takes over)
        const singleStemAlpha = vineProg * (1 - finEased);
        if (singleStemAlpha > 0.02) {
          const gy = L.monoCenterY + L.monoH * 0.86;
          const gx = L.monoCenterX;
          BotanicalArt.drawStem(
            ctx,
            { x: gx - 34, y: gy + 8 },
            { x: gx - 14, y: gy + 2 },
            { x: gx - 6, y: gy },
            { x: gx, y: gy },
            1,
            2.2,
            singleStemAlpha
          );
        }
      }
    }

    // 5. Render All 46 Hero Blooms + 33 Delicate White Florets + Monogram Leaves
    for (const node of this.botanicalNodes) {
      let bloom = 1;
      if (this.phase === 'growing') {
        const bDur = this.reducedMotion ? 0.7 : node.bloomDuration;
        const bDel = this.reducedMotion ? node.growDelay * 0.4 : node.bloomDelay;
        bloom = clamp((this.phaseTime - bDel) / bDur, 0, 1);
      }
      if (bloom <= 0.01) continue;

      let morphT = 0;
      if (this.phase === 'morphing_eda') {
        morphT = easeInOutCubic(clamp((this.phaseTime - node.morphDelay * morphDur) / (morphDur * (1 - node.morphDelay)), 0, 1));
      } else if (this.phase === 'eda_interactive' || this.phase === 'finale') {
        morphT = 1;
      }

      // Compute interpolated position along curved golden-dust trajectory
      const targetProj = projectMono(node.tx, node.ty);
      let x, y;
      if (morphT <= 0.001) {
        x = node.bx;
        y = node.by;
      } else if (morphT >= 0.999) {
        x = targetProj.x;
        y = targetProj.y;
      } else {
        const inv = 1 - morphT;
        x = inv * inv * node.bx + 2 * inv * morphT * node.midArcX + morphT * morphT * targetProj.x;
        y = inv * inv * node.by + 2 * inv * morphT * node.midArcY + morphT * morphT * targetProj.y;
      }

      // In Act 6 Finale, the standalone Golden Rose below D yields gracefully to the Golden Rose in the companion bouquet
      let nodeAlpha = 1;
      if (node.isGold && finEased > 0.01) {
        nodeAlpha = 1 - finEased;
      }
      if (nodeAlpha <= 0.01) continue;

      // Organic gentle breeze sway
      const swayAmp = this.reducedMotion ? 0.2 : lerp(2.3, 1.15, morphT);
      const swayX = Math.sin(this.globalTime * node.swaySpeed + node.swayPhase) * swayAmp;
      const swayY = Math.cos(this.globalTime * node.swaySpeed * 0.85 + node.swayPhase) * swayAmp * 0.65;

      const drawX = x + swayX;
      const drawY = y + swayY;
      const radius = lerp(node.bRadius, node.mRadius * monoScale, morphT);
      const rot = lerp(node.rot0, node.rot1, morphT) + swayX * 0.015;

      // Save live screen coords for pointer hit-testing
      node.curX = drawX;
      node.curY = drawY;
      node.curR = radius;

      // Letter or Golden Rose interactive radiance
      const lGlow = (morphT > 0.7 && this.letterGlow[node.letter]) ? this.letterGlow[node.letter] : 0;
      const gGlow = node.isGold ? Math.max(0.22 + 0.14 * Math.sin(this.globalTime * 2.2), this.goldenRoseGlow) : 0;
      const totalGlow = Math.max(lGlow, gGlow);
      const swell = 1 + lGlow * 0.12 + (node.isGold ? this.goldenRoseGlow * 0.14 : 0);

      ctx.save();
      ctx.globalAlpha = nodeAlpha;
      ctx.translate(drawX, drawY);

      // Botanical emerald leaves tucked beneath monogram flowers
      if (morphT > 0.15 && node.leaves.length > 0) {
        const lfScale = clamp((morphT - 0.15) / 0.85, 0, 1);
        for (const lf of node.leaves) {
          BotanicalArt.drawLeaf(
            ctx,
            radius * 1.42,
            radius * 0.62,
            lfScale,
            lf.monoAngle,
            lf.flip
          );
        }
      }

      // Warm golden volumetric glow when Eda touches a floral letter or the Golden Rose
      if (totalGlow > 0.02) {
        const auraR = radius * 2.25;
        const ag = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, auraR);
        ag.addColorStop(0, `rgba(248, 224, 168, ${totalGlow * 0.52})`);
        ag.addColorStop(0.55, `rgba(218, 175, 98, ${totalGlow * 0.22})`);
        ag.addColorStop(1, 'rgba(218, 185, 120, 0)');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.rotate(rot);
      ctx.scale(swell, swell);
      BotanicalArt.drawFlower(ctx, node.type, radius, bloom, node.seed, this.dpr);

      ctx.restore();
    }

    // 6. Sculpted Ivory Silk Ribbon engraved with "M ♡ E"
    // In Act 2: wraps the bouquet waist. In Act 3-4: glides gracefully below the infinity crest.
    let ribAlpha = 1;
    if (this.phase === 'growing') {
      ribAlpha = clamp((this.phaseTime - 0.35) / 1.1, 0, 1);
    }
    if (this.phase === 'finale') {
      ribAlpha = 1 - finEased;
    }

    if (ribAlpha > 0.01) {
      let ribMove = 0;
      if (this.phase === 'morphing_eda') {
        ribMove = easeInOutCubic(clamp(this.phaseTime / morphDur, 0, 1));
      } else if (this.phase === 'eda_interactive' || this.phase === 'finale') {
        ribMove = 1;
      }
      const rx = lerp(L.ribbonX, L.monoCenterX, ribMove);
      const ry = lerp(L.ribbonY, L.monoCenterY + L.monoH * 1.12, ribMove);
      const rScale = clamp(L.bScale / 350, 0.78, 1.15) * lerp(1.0, 0.86, ribMove);
      BotanicalArt.drawIvoryRibbon(ctx, rx, ry, rScale, ribAlpha, this.globalTime, this.ribbonShimmer);
    }

    // 7. Act 6 Companion Everlasting Bouquet (below E D A + Golden Infinity!)
    if (this.phase === 'finale' && this.finaleBouquetBloom > 0.01) {
      this._renderFinaleCompanionBouquet(ctx);
    }
  }

  _renderFinaleCompanionBouquet(ctx) {
    const L = this.layout;
    const p = this.finaleBouquetBloom;

    // Stems & foliage
    for (const fn of this.finaleBouquetNodes) {
      const sp = clamp((p - fn.delay * 0.4) / 0.65, 0, 1);
      if (sp <= 0.01) continue;
      const sway = this.reducedMotion ? 0 : Math.sin(this.globalTime * 1.1 + fn.swayPhase) * 1.6;
      const p3 = { x: fn.stem.p3.x + sway, y: fn.stem.p3.y };
      BotanicalArt.drawStem(ctx, fn.stem.p0, fn.stem.p1, fn.stem.p2, p3, sp, fn.type === 'floret' ? 1.3 : 2.3, 1);

      if (sp > 0.5 && fn.type !== 'floret') {
        const pt = evalBezierPoint(fn.stem.p0, fn.stem.p1, fn.stem.p2, p3, 0.55);
        const tang = evalBezierTangent(fn.stem.p0, fn.stem.p1, fn.stem.p2, p3, 0.55);
        ctx.save();
        ctx.translate(pt.x, pt.y);
        BotanicalArt.drawLeaf(ctx, fn.r * 1.15, fn.r * 0.5, (sp - 0.5) * 2, tang + fn.leafSide * 0.65, fn.leafSide);
        ctx.restore();
      }
    }

    // Blooms
    for (const fn of this.finaleBouquetNodes) {
      const bp = clamp((p - 0.22 - fn.delay * 0.45) / 0.68, 0, 1);
      if (bp <= 0.01) continue;
      const sway = this.reducedMotion ? 0 : Math.sin(this.globalTime * 1.1 + fn.swayPhase) * 1.6;

      ctx.save();
      ctx.translate(fn.x + sway, fn.y);

      if (fn.isGold) {
        const gg = Math.max(0.25 + 0.12 * Math.sin(this.globalTime * 2.2), this.goldenRoseGlow);
        const ag = ctx.createRadialGradient(0, 0, fn.r * 0.2, 0, 0, fn.r * 2.2);
        ag.addColorStop(0, `rgba(248, 224, 168, ${gg * 0.5})`);
        ag.addColorStop(1, 'rgba(218, 185, 120, 0)');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(0, 0, fn.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      BotanicalArt.drawFlower(ctx, fn.type, fn.r, bp, fn.seed, this.dpr);
      ctx.restore();
    }

    // Ivory Silk Ribbon ("M ♡ E") wrapping the Everlasting Bouquet in Act 6
    const ribScale = clamp(L.finaleBouquetScale / 265, 0.62, 0.88);
    BotanicalArt.drawIvoryRibbon(
      ctx,
      L.finaleBouquetX,
      L.finaleBouquetY + L.finaleBouquetScale * 0.34,
      ribScale,
      clamp(p * 1.3, 0, 1),
      this.globalTime,
      this.ribbonShimmer
    );
  }
}
