# Artistic & Technical Architecture — EDA: A Bouquet That Never Dies

## 1. Visual & Aesthetic Philosophy

Inspired by Dutch Golden Age chiaroscuro floral still-life paintings (Rachel Ruysch, Jan Davidsz. de Heem) paired with contemporary haute-couture botanical jewelry, the visual system avoids flat cartoon icons, emojis, and generic templates in favor of genuine procedural depth.

### Curated Palette
- **Midnight Obsidian Background:** `#050507` -> `#0a080c` -> warm candlelight `#150f14`, textured with an ultra-subtle archival velvet grain (`feTurbulence` at `3.2%` opacity).
- **Burgundy Velvet Roses:** Deep claret base `#1f0207`, rich crimson `#460512`, velvet ruby `#821027`, and luminous candlelit petal rims `#d13050`.
- **Blush Pink Silk Tulips:** Dusty rose receptacle `#692136`, romantic blush `#cc6d88`, silken pearl-pink `#efb2c3`, and warm translucent ivory tips `#fdf0f4`.
- **Ivory Gardenias & Jasmine Sprays:** Warm antique silk shadow `#bfb19e` transitioning to pure pearl `#fdfbf7` with 22 champagne-gold pollen stamens (`#f5dfb0`).
- **Botanical Emerald Foliage:** Split two-tone blade shading (`#0a2116` shaded half vs. `#256145 -> #448765` lit half) with feather venation and cylindrical stem highlights.
- **18k Champagne Gold:** Antique bronze `#6e4e1c`, burnished gold `#b88c42`, champagne satin `#dab978`, and luminous pale gold `#fff4d4`.

### Typography
- **Calligraphic Script:** `Alex Brush` (with graceful offline fallback to `Snell Roundhand` and `Apple Chancery`) for the opening dedication and Muhammed's handwritten signature.
- **Editorial Serif:** `Cormorant Garamond` (with fallback to `Baskerville` and `Georgia`) for poetic verses and tracked small-caps titles.

---

## 2. Procedural Botanical Graphics (`src/botanical.js`)

1. **Cupped Velvet Roses (`drawRose`)**:
   - Uses a deterministic seeded PRNG (`mulberry32`) so every rose in the bouquet has unique organic petal variations.
   - Renders 5 emerald calyx sepals beneath **22 phyllotaxis-spiraled (`137.508°` golden angle) circumferential crescent petals** that wrap tangentially around a tight spiral rosebud scroll, casting directional drop shadows onto outer whorls.
   - Supports both the **Burgundy Velvet** palette and the **18k Champagne-Gold** palette (for the Single Golden Rose).

2. **Blush Silk Tulips (`drawTulip`)**:
   - Sculpted 6-tepal goblet architecture (3 inner chalice tepals cradling golden stamens + 3 outer embracing silken tepals) with longitudinal silk feather veins.

3. **Ivory Pearl Blossoms & Star-Jasmine Florets (`drawGardenia`, `drawFloretCluster`)**:
   - Three concentric whorls of 21 pearl-ivory petals crowned with 22 individual golden-anther stamens, complemented by 3-blossom airy gypsophila/star-jasmine clusters.

4. **De Casteljau Growing Stems & Unfolding Leaves (`drawStem`, `drawLeaf`)**:
   - Cubic Bezier stems subdivide smoothly along `[0, t]` via De Casteljau's algorithm during Act 2 growth, unfolding two-tone veined emerald leaves as growth passes each stem node.

5. **Couture Ivory Satin Ribbon (`drawIvoryRibbon`)**:
   - Multi-layered silk bow loops, gently swaying swallowtail ribbon ends, satin stitch hairlines, and a subtle letterpress hot-foil engraving of **`M ♡ E`** rendered with a custom vector filigree heart (zero emojis).

6. **Battery-Conscious HiDPI Sprite Baking**:
   - During Act 2 (`~4.25s`), every petal unfolds dynamically frame-by-frame. Once a flower reaches full bloom (`1.0`), its crisp Retina offscreen portrait is cached at device pixel ratio (`up to 2x`), keeping idle and interactive frame rendering under `1.2 ms/frame` on iPhone for minimal battery draw.

---

## 3. Six-Act Narrative Choreography (`src/scene.js` & `src/app.js`)

- **Act 1 — Opening Experience:** Midnight canvas with drifting champagne particles, twinkling stars, handwritten dedication, and a 3D-unfolding antique ivory envelope sealed with a breathing golden heart wax stamp.
- **Act 2 — The Everlasting Bouquet:** 46 hero blooms, 33 delicate white floret clusters, and over 50 emerald leaves grow upward from gathered stems wrapped in the `M ♡ E` ivory silk ribbon.
- **Act 3 — The Secret of Eda:** Golden particles awaken and weave from flower to flower as the background warms with candlelight. The poetic line *“Of all the flowers in the world, my favorite has three letters.”* appears with a dramatic pause before all 79 blooms and living emerald vines gracefully rearrange into **`E  D  A`** framed inside a glowing calligraphic **Golden Infinity Symbol (`∞`)**.
- **Act 4 — Three Letters, Three Meanings:** Touching `E`, `D`, or `A` bathes that letter's flowers in golden radiance, releases floating pollen sparks, plays a distinct harmonic felt-piano chord, and reveals its personal message.
- **Act 5 — Hidden Romantic Details:** All four hidden details (Golden Butterfly with sparkling heart flight trail, `M ♡ E` ribbon shimmer, Single Golden Rose secret message, and periodic Star-Heart constellation) are woven organically across the garden.
- **Act 6 — Final Romantic Reveal:** The floral `E D A` + glowing golden `∞` rises to crown the upper sky while a companion Everlasting Bouquet blooms beneath it, framing the four-stanza poem and Muhammed's handwritten signature.

---

## 4. Procedural Felt-Piano & Harp Nocturne (`src/audio.js`)

- Synthesizes an original 4-bar expressive nocturne in **Db Major / Bb Minor** (~56 BPM) using fundamental sine + detuned warm triangle oscillators + filtered felt-hammer noise transients + dynamic low-pass key-velocity filtering.
- Routes audio through a **programmatically generated 2.9-second stereo convolution chamber reverb** (`ConvolverNode`), producing warm, intimate acoustic piano resonance with zero external MP3/WAV files.
- Automatically suspends when the browser tab or iPhone lock screen is backgrounded (`visibilitychange`).
