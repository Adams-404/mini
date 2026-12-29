<img align="right" src="./assets/gifs/full-showcase.gif" width="125" alt="Atoms-404" />

### atoms404

Pixel-art alter ego of **[@Adams-404](https://github.com/Adams-404)**.

Scientist in a lab coat. Engineer at the terminal. Built from a 20-pose custom sprite atlas with 160 activities across code, biology, AI, and late-night vibes, plus an interactive browser studio to stage scenes and record clips.

<br clear="right" />

---

### Loops

| Coding & Eureka | Lab Mode | Off the Clock | Full Cycle |
| :---: | :---: | :---: | :---: |
| <img src="./assets/gifs/coding-eureka.gif" width="100" alt="Coding and Eureka" /> | <img src="./assets/gifs/lab-scientist.gif" width="100" alt="Lab Mode" /> | <img src="./assets/gifs/vibes.gif" width="100" alt="Off the Clock" /> | <img src="./assets/gifs/full-showcase.gif" width="100" alt="Full Cycle" /> |

---

### What's Inside

- **20 Pixel-Art Poses** (`assets/atoms404-atlas.png`, `assets/atlas.json`): idle, waving, laptop coding, cyan-glow flow state, Eureka lightbulb, glowing lab flask, magnifying glass, reading papers, deep thinking, presenting, coffee break, headphones, late-night yawn, victory jump, and walking.
- **160 Activities & Reactions** (`src/activities.js`): 40 coding & systems, 35 biology & lab, 30 AI & ML, 30 daily vibes, and 25 interactive reactions.
- **Companion Studio** (`index.html`): live canvas stage with 1:1, 9:16, and 16:9 framing, chroma-green backdrop, editable speech bubbles, autonomous Alive Mode, PNG snapshots, and 30fps WebM clip recording.
- **GIF Builder CLI** (`scripts/export_gif.py`): assemble any custom pose loop into a transparent GIF from the terminal.

---

### Run the Studio

```bash
git clone https://github.com/Adams-404/atoms404.git
cd atoms404
python3 -m http.server 8080
```

Open `http://localhost:8080` in your browser.

### Build a Custom GIF

```bash
python3 scripts/export_gif.py \
  --poses "wave_up,wave_hi,laptop_type,laptop_flow,eureka,victory" \
  --ms 260 \
  --out loop.gif
```
