# EDA — A Bouquet That Never Dies

A handcrafted, interactive procedural botanical artwork created as a timeless romantic gift **for Eda, from Muhammed**.

Every petal, stem, leaf, ribbon fold, golden butterfly wing, star constellation, and piano note is generated programmatically in real time — with zero external APIs, zero backend requirements, and zero third-party asset dependencies.

---

## Quick Start

- **Instant Viewing (Single File):** Open `index.html` directly in any browser on iPhone, iPad, Mac, or Windows. It is **100% self-contained** — every style, procedural botanical renderer, choreography engine, and Web Audio instrumental synthesizer lives inside `index.html`.
- **Deploy Forever (GitHub Pages or Vercel):** Upload this folder (or simply `index.html` + `vercel.json` + `.nojekyll`) to GitHub Pages or Vercel for an instant permanent HTTPS link Eda can keep on her iPhone Home Screen. See `docs/DEPLOYMENT_GUIDE.md` for step-by-step instructions.

---

## Folder Structure

```text
bouquet/
├── index.html                              # Complete, self-contained single-file experience (ready to open or deploy)
├── README.md                               # Project overview and folder guide
├── vercel.json                             # Zero-build Vercel deployment configuration
├── .nojekyll                               # GitHub Pages static serving marker
├── src/                                    # Modular source code architecture
│   ├── template.html                       # Semantic mobile-first HTML & sculpted SVG golden-heart envelope
│   ├── styles.css                          # Luxury obsidian & champagne-gold visual design system
│   ├── audio.js                            # Procedural Web Audio felt-piano & harp nocturne with chamber reverb
│   ├── botanical.js                        # Procedural Canvas 2D botanical engine (roses, tulips, gardenias, ribbon, butterfly, ∞)
│   ├── scene.js                            # Starfield, heart constellation, particle system & bouquet-to-EDA choreography
│   └── app.js                              # Story pacing, interactive letter meanings, haptics & accessibility controller
├── scripts/
│   └── bundle.js                           # Node.js bundler that compiles src/ into the standalone index.html
├── docs/
│   ├── ARTISTIC_AND_TECHNICAL_DETAILS.md   # Deep dive into visual direction, procedural algorithms & choreography
│   ├── SECRETS_GUIDE_FOR_MUHAMMED.md       # Complete map of every interactive element & hidden romantic detail for Eda
│   ├── DEPLOYMENT_GUIDE.md                 # GitHub Pages, Vercel & iPhone Home Screen Web App setup guide
│   └── ORIGINAL_PROMPT.md                  # Original creative specification
└── preview/                                # Verified high-resolution screenshots across iPhone & desktop stages
    ├── 01-opening-sealed-envelope.png
    ├── 02-everlasting-bouquet-and-star-heart.png
    ├── 03-floral-eda-and-golden-infinity.png
    ├── 04-hidden-butterfly-heart-trail.png
    ├── 05-golden-rose-secret-message.png
    ├── 06-final-romantic-reveal-iphone.png
    └── 07-final-romantic-reveal-desktop.png
```

---

## Rebuilding `index.html` After Editing `src/`

If you ever customize any file inside `src/`, regenerate the standalone `index.html` with:

```bash
node scripts/bundle.js
```
