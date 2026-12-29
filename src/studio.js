import { ACTIVITIES, CATEGORIES } from './activities.js';

const canvas = document.getElementById('stage-canvas');
const ctx = canvas.getContext('2d');

const elTitle = document.getElementById('current-title');
const elCategory = document.getElementById('current-category');
const elCaptionInput = document.getElementById('input-caption');
const elToggleBubble = document.getElementById('toggle-bubble');
const elToggleWatermark = document.getElementById('toggle-watermark');
const elSelectAspect = document.getElementById('select-aspect');
const elSelectTheme = document.getElementById('select-theme');
const elBtnAlive = document.getElementById('btn-alive');
const elBtnRandom = document.getElementById('btn-random');
const elBtnSnapshot = document.getElementById('btn-snapshot');
const elBtnRecord = document.getElementById('btn-record');
const elExportStatus = document.getElementById('export-status');
const elSearch = document.getElementById('search-input');
const elTabs = document.getElementById('category-tabs');
const elGrid = document.getElementById('activity-grid');
const elCount = document.getElementById('activity-count');

const ASPECTS = {
  '1:1': { w: 720, h: 720 },
  '9:16': { w: 540, h: 960 },
  '16:9': { w: 960, h: 540 },
};

const PARTICLE_GLYPHS = {
  code: ['{}', '01', '</>', 'fn', 'λ', '&&'],
  dna: ['🧬', 'A-T', 'G-C', '40×', '✦'],
  flask: ['🧪', '°', '○', '✦', 'pH'],
  bulb: ['💡', '✦', '★', '!'],
  coffee: ['☕', '~', '≈', '✦'],
  music: ['♪', '♫', '♬', '✦'],
  zzz: ['z', 'Z', 'zZ'],
  bug: ['🐞', '?!', '0x0', 'FIX'],
  confetti: ['✦', '★', '◆', '●'],
  sparkle: ['✦', '✧', '·', '★'],
  heart: ['♥', '✦', '★'],
};

let atlasImg = null;
let atlasMeta = null;

let activeCategory = 'all';
let currentActivity = ACTIVITIES[0];
let frameIndex = 0;
let frameElapsed = 0;
let activityElapsed = 0;
let aliveMode = true;
let customCaption = '';
let offsetX = 0;
let particles = [];
let lastTime = performance.now();

let mediaRecorder = null;
let recordedChunks = [];

async function init() {
  const [metaRes, img] = await Promise.all([
    fetch('./assets/atlas.json').then((r) => r.json()),
    new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = './assets/atoms404-atlas.png';
    }),
  ]);
  atlasMeta = metaRes;
  atlasImg = img;

  renderTabs();
  renderCatalog();
  selectActivity(ACTIVITIES[0], false);
  requestAnimationFrame(tick);
}

function selectActivity(act, fromUser = true) {
  currentActivity = act;
  frameIndex = 0;
  frameElapsed = 0;
  activityElapsed = 0;
  offsetX = 0;
  elTitle.textContent = act.name;
  const catObj = CATEGORIES.find((c) => c.id === act.category);
  elCategory.textContent = catObj ? catObj.label : act.category;
  if (fromUser) {
    elCaptionInput.value = act.caption;
    customCaption = act.caption;
  } else if (!elCaptionInput.value) {
    elCaptionInput.value = act.caption;
    customCaption = act.caption;
  }
  spawnBurst(act.particles, 8);
  highlightActiveCard();
}

function highlightActiveCard() {
  document.querySelectorAll('.activity-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.id === currentActivity.id);
  });
}

function renderTabs() {
  elTabs.innerHTML = '';
  for (const cat of CATEGORIES) {
    const count = cat.id === 'all'
      ? ACTIVITIES.length
      : ACTIVITIES.filter((a) => a.category === cat.id).length;
    const btn = document.createElement('button');
    btn.className = `tab-btn ${cat.id === activeCategory ? 'active' : ''}`;
    btn.textContent = `${cat.label} (${count})`;
    btn.onclick = () => {
      activeCategory = cat.id;
      renderTabs();
      renderCatalog();
    };
    elTabs.appendChild(btn);
  }
}

function renderCatalog() {
  const q = elSearch.value.trim().toLowerCase();
  const filtered = ACTIVITIES.filter((a) => {
    if (activeCategory !== 'all' && a.category !== activeCategory) return false;
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.caption.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q)
    );
  });

  elCount.textContent = `Showing ${filtered.length} of ${ACTIVITIES.length} activities`;
  elGrid.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const act of filtered) {
    const card = document.createElement('button');
    card.className = `activity-card ${act.id === currentActivity.id ? 'active' : ''}`;
    card.dataset.id = act.id;
    card.innerHTML = `
      <div class="activity-card-title">${act.name}</div>
      <div class="activity-card-sub">${act.caption}</div>
    `;
    card.onclick = () => selectActivity(act, true);
    frag.appendChild(card);
  }
  elGrid.appendChild(frag);
}

function spawnBurst(kind, count = 4) {
  const glyphs = PARTICLE_GLYPHS[kind] || PARTICLE_GLYPHS.sparkle;
  for (let i = 0; i < count; i++) {
    particles.push({
      glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
      x: canvas.width / 2 + offsetX + (Math.random() - 0.5) * 210,
      y: canvas.height * 0.52 + (Math.random() - 0.5) * 140,
      vx: (Math.random() - 0.5) * 26,
      vy: -28 - Math.random() * 38,
      life: 1.0,
      decay: 0.45 + Math.random() * 0.35,
      size: 16 + Math.floor(Math.random() * 10),
      color: currentActivity.accent || '#2dd4bf',
    });
  }
}

function drawBackground(w, h, theme) {
  if (theme === 'chroma-green') {
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (theme === 'clean-light') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
    drawGrid(w, h, 32);
    return;
  }
  if (theme === 'github-dark') {
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (theme === 'teal-grid') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#042f2e');
    grad.addColorStop(0.55, '#0b1220');
    grad.addColorStop(1, '#111827');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.08)';
    drawGrid(w, h, 36);
    return;
  }
  // Obsidian Lab default
  const grad = ctx.createRadialGradient(w / 2, h * 0.55, 40, w / 2, h * 0.55, Math.max(w, h) * 0.72);
  grad.addColorStop(0, '#162033');
  grad.addColorStop(1, '#090c12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
  drawGrid(w, h, 36);
}

function drawGrid(w, h, step) {
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x < w; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0; y < h; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
}

function drawSpeechBubble(text, cx, topY, theme) {
  if (!text) return;
  const isLight = theme === 'clean-light';
  const maxWidth = Math.min(canvas.width - 70, 480);
  ctx.font = '600 20px Inter, -apple-system, BlinkMacSystemFont, sans-serif';

  // Word wrap
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth - 36 && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const lineH = 26;
  const padX = 20;
  const padY = 14;
  const boxW = Math.min(maxWidth, Math.max(...lines.map((l) => ctx.measureText(l).width)) + padX * 2);
  const boxH = lines.length * lineH + padY * 2;
  const bx = Math.max(20, Math.min(canvas.width - boxW - 20, cx - boxW / 2));
  const by = Math.max(24, topY - boxH - 18);

  ctx.save();
  ctx.fillStyle = isLight ? '#ffffff' : 'rgba(17, 22, 34, 0.94)';
  ctx.strokeStyle = currentActivity.accent || '#2dd4bf';
  ctx.lineWidth = 2;

  roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();
  ctx.stroke();

  // Tail
  const tx = Math.max(bx + 24, Math.min(bx + boxW - 24, cx));
  ctx.beginPath();
  ctx.moveTo(tx - 8, by + boxH);
  ctx.lineTo(tx, by + boxH + 10);
  ctx.lineTo(tx + 8, by + boxH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isLight ? '#0f172a' : '#f1f5f9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((l, idx) => {
    ctx.fillText(l, bx + boxW / 2, by + padY + idx * lineH + lineH / 2);
  });
  ctx.restore();
}

function roundRect(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function tick(now) {
  const dt = Math.min(100, now - lastTime);
  lastTime = now;

  if (atlasImg && atlasMeta) {
    const frames = currentActivity.frames;
    const frame = frames[frameIndex % frames.length];
    frameElapsed += dt;
    activityElapsed += dt;

    if (frameElapsed >= frame.ms) {
      frameElapsed = 0;
      frameIndex = (frameIndex + 1) % frames.length;
      const next = frames[frameIndex];
      if (next.dx) {
        offsetX = Math.max(-110, Math.min(110, offsetX + next.dx));
      }
      if (Math.random() < 0.45) {
        spawnBurst(currentActivity.particles, 1);
      }
    }

    // Autonomous Alive Mode switches activities every ~6 seconds
    if (aliveMode && activityElapsed > 6200) {
      const nextAct = ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)];
      selectActivity(nextAct, false);
      elCaptionInput.value = nextAct.caption;
      customCaption = nextAct.caption;
    }

    renderFrame(frames[frameIndex % frames.length], dt / 1000);
  }

  requestAnimationFrame(tick);
}

function renderFrame(frame, dtSec) {
  const w = canvas.width;
  const h = canvas.height;
  const theme = elSelectTheme.value;
  const isLight = theme === 'clean-light';
  const isChroma = theme === 'chroma-green';

  drawBackground(w, h, theme);

  // Subtle ground shadow (skip on chroma-green for clean video keying)
  const scale = Math.min(w, h) / 420;
  const drawW = atlasMeta.cellWidth * scale;
  const drawH = atlasMeta.cellHeight * scale;
  const cx = w / 2 + offsetX;
  const footY = h * 0.78;
  const dy = (frame.dy || 0) * scale;

  if (!isChroma) {
    ctx.save();
    ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, footY - 4, drawW * 0.34, drawW * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw sprite from atlas
  const poseInfo = atlasMeta.poses[frame.pose] || atlasMeta.poses.idle;
  const sx = poseInfo.col * atlasMeta.cellWidth;
  const sy = poseInfo.row * atlasMeta.cellHeight;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(cx, footY - drawH + dy);
  if (frame.flip) {
    ctx.scale(-1, 1);
    ctx.drawImage(
      atlasImg,
      sx, sy, atlasMeta.cellWidth, atlasMeta.cellHeight,
      -drawW / 2, 0, drawW, drawH
    );
  } else {
    ctx.drawImage(
      atlasImg,
      sx, sy, atlasMeta.cellWidth, atlasMeta.cellHeight,
      -drawW / 2, 0, drawW, drawH
    );
  }
  ctx.restore();

  // Floating particles
  if (!isChroma) {
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.life -= p.decay * dtSec;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.font = `700 ${p.size}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillStyle = p.color;
      ctx.textAlign = 'center';
      ctx.fillText(p.glyph, p.x, p.y);
      ctx.restore();
    }
  }

  // Speech bubble
  if (elToggleBubble.checked) {
    const text = (customCaption || currentActivity.caption || '').trim();
    drawSpeechBubble(text, cx, footY - drawH + 14, theme);
  }

  // Activity badge & watermark
  if (elToggleWatermark.checked && !isChroma) {
    ctx.save();
    ctx.font = '600 15px Inter, -apple-system, sans-serif';
    ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.55)' : 'rgba(226, 232, 240, 0.55)';
    ctx.textAlign = 'left';
    ctx.fillText(`@Adams-404 · atoms404`, 24, h - 24);
    ctx.textAlign = 'right';
    ctx.fillStyle = currentActivity.accent || '#2dd4bf';
    ctx.fillText(currentActivity.name, w - 24, h - 24);
    ctx.restore();
  }
}

// Event bindings
canvas.addEventListener('click', () => {
  const reactions = ACTIVITIES.filter((a) => a.category === 'reactions');
  const pick = reactions[Math.floor(Math.random() * reactions.length)];
  selectActivity(pick, true);
});

document.querySelectorAll('[data-react]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const act = ACTIVITIES.find((a) => a.id === btn.dataset.react);
    if (act) selectActivity(act, true);
  });
});

elCaptionInput.addEventListener('input', (e) => {
  customCaption = e.target.value;
});

elSelectAspect.addEventListener('change', () => {
  const dim = ASPECTS[elSelectAspect.value] || ASPECTS['1:1'];
  canvas.width = dim.w;
  canvas.height = dim.h;
});

elBtnAlive.addEventListener('click', () => {
  aliveMode = !aliveMode;
  elBtnAlive.classList.toggle('active', aliveMode);
  elBtnAlive.textContent = `Alive Mode: ${aliveMode ? 'ON' : 'OFF'}`;
});

elBtnRandom.addEventListener('click', () => {
  const pick = ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)];
  selectActivity(pick, true);
});

elSearch.addEventListener('input', renderCatalog);

elBtnSnapshot.addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = `atoms404-${currentActivity.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  elExportStatus.textContent = `Saved atoms404-${currentActivity.id}.png`;
});

elBtnRecord.addEventListener('click', () => {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    return;
  }
  if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
    elExportStatus.textContent = 'Video recording is not supported in this browser — use Save PNG or scripts/export_gif.py.';
    return;
  }
  const stream = canvas.captureStream(30);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  recordedChunks = [];
  mediaRecorder = new MediaRecorder(stream, { mimeType: mime });
  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) recordedChunks.push(e.data);
  };
  mediaRecorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atoms404-${currentActivity.id}.webm`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    elBtnRecord.classList.remove('recording');
    elBtnRecord.textContent = 'Record Clip (WebM)';
    elExportStatus.textContent = `Saved atoms404-${currentActivity.id}.webm — ready for Instagram Reels / CapCut!`;
  };
  mediaRecorder.start();
  elBtnRecord.classList.add('recording');
  elBtnRecord.textContent = 'Stop Recording';
  elExportStatus.textContent = 'Recording live canvas at 30fps... click Stop Recording when done.';
});

init();
