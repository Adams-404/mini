<img align="right" src="./assets/gifs/full-showcase.gif" width="125" alt="Atoms-404 Companion" />

### atoms404

**Interactive Pixel-Art Scientist & Software Engineer Companion**

`atoms404` is the signature animated companion of **[@Adams-404](https://github.com/Adams-404)** — built with a 20-pose pixel-art sprite atlas, **160 curated coding, computational biology, AI/ML, and daily-vibe activities**, and a built-in **Companion Studio** for recording Instagram Reels, Stories, Posts, and CapCut chroma-key overlays.

<br clear="right" />

---

### Pre-Exported Transparent GIFs

Ready to drop into GitHub profiles, docs, Notion, or social posts (clean transparency in both light and dark mode):

| Coding & Eureka | Lab & Research | Daily Vibes | Full Showcase |
| :---: | :---: | :---: | :---: |
| <img src="./assets/gifs/coding-eureka.gif" width="100" alt="Coding and Eureka" /> | <img src="./assets/gifs/lab-scientist.gif" width="100" alt="Lab Scientist" /> | <img src="./assets/gifs/vibes.gif" width="100" alt="Vibes" /> | <img src="./assets/gifs/full-showcase.gif" width="100" alt="Full Showcase" /> |
| `assets/gifs/coding-eureka.gif` | `assets/gifs/lab-scientist.gif` | `assets/gifs/vibes.gif` | `assets/gifs/full-showcase.gif` |

---

### Features

- **20 Canonical Pixel-Art Poses** (`assets/atoms404-atlas.png` + `assets/atlas.json`): idle, waving, laptop coding, cyan-glow flow, Eureka lightbulb, glowing lab flask, magnifying glass, reading research papers, deep thinking, presenting, coffee break, headphones/music, late-night sleepy, victory jump, and walking.
- **160 Curated Activities & Reactions** (`src/activities.js`):
  - **40** Coding & Systems Engineering
  - **35** Biology & Digital Lab Research
  - **30** AI/ML & Genius Breakthroughs
  - **30** Daily Life & Vibes
  - **25** Interactive Reactions (tap/click directly on the stage)
- **Instagram & Social Export Studio** (`index.html`):
  - Live **1:1 (IG Post)**, **9:16 (IG Reels / Story)**, and **16:9 (Wide)** canvas presets
  - **Chroma Green (`#00FF00`)** backdrop mode for clean CapCut / Premiere overlays
  - Editable **speech bubble** captions & toggleable `@Adams-404` watermark
  - One-click **Save PNG** and **Record Clip (WebM)** directly from the browser
  - Autonomous **Alive Mode** where the companion walks and cycles activities on its own

---

### Quick Start

#### 1. Launch the Interactive Studio Locally

```bash
git clone https://github.com/Adams-404/atoms404.git
cd atoms404
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser (or enable **GitHub Pages** on `main` to use the Studio straight from your phone!).

#### 2. Export a Custom Transparent GIF via CLI

```bash
python3 scripts/export_gif.py \
  --poses "wave_up,wave_hi,laptop_type,laptop_flow,eureka,victory" \
  --ms 260 \
  --out my-custom-loop.gif
```

---

### Repository Structure

```text
atoms404/
├── index.html              # Interactive Companion Studio UI
├── styles.css              # Studio dark theme & responsive layout
├── src/
│   ├── activities.js       # 160 curated activities & interactions
│   └── studio.js           # Canvas animation, particle & WebM recorder engine
├── assets/
│   ├── atoms404-atlas.png  # 4×5 transparent pixel-art sprite atlas (20 poses)
│   ├── atlas.json          # Pose coordinates & cell dimensions
│   └── gifs/               # Pre-exported transparent GIFs
└── scripts/
    └── export_gif.py       # CLI tool to generate custom transparent GIFs
```
