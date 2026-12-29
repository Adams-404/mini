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
const elIconAlive = document.getElementById('icon-alive');
const elLabelAlive = document.getElementById('label-alive');
const elBtnRandom = document.getElementById('btn-random');
const elBtnSnapshot = document.getElementById('btn-snapshot');
const elBtnRecord = document.getElementById('btn-record');
const elIconRecord = document.getElementById('icon-record');
const elLabelRecord = document.getElementById('label-record');
const elExportStatus = document.getElementById('export-status');
const elSearch = document.getElementById('search-input');
const elTabs = document.getElementById('category-tabs');
const elGrid = document.getElementById('activity-grid');
const elCount = document.getElementById('activity-count');

const ASPECTS = {
  '1:1': { w: 720, h: 720, css: '1 / 1' },
  '9:16': { w: 540, h: 960, css: '9 / 16' },
  '16:9': { w: 960, h: 540, css: '16 / 9' },
};

// Pure typographic / technical glyphs (zero emojis)
const PARTICLE_GLYPHS = {
  code: ['{}', '01', '</>', 'fn', '&&', '=>'],
  dna: ['A-T', 'G-C', '40x', 'bp', 'DNA', '+'],
  flask: ['pH', 'mL', 'uL', 'O2', '+', '*'],
  bulb: ['!', 'AHA', '*', '+', '++'],
  coffee: ['~', 'caff', '90C', '+', '*'],
  music: ['BPM', 'Hz', '~', '+', '*'],
  zzz: ['z', 'Z', 'zZ'],
  bug: ['0x0', 'ERR', 'FIX', '?!'],
  confetti: ['+', '*', 'x', 'o', '#'],
  sparkle: ['+', '*', '.', 'x'],
  heart: ['<3', '+', '*'],
};

let atlasImg = null;
let atlasMeta = null;
let loadError = null;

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

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function init() {
  // Render catalog & UI immediately so page feels instant on mobile
  renderTabs();
  renderCatalog();
  selectActivity(ACTIVITIES[0], false);
  requestAnimationFrame(tick);

  try {
    const metaRes = await fetch('./assets/atlas.json').then((r) => {
      if (!r.ok) throw new Error(`atlas.json HTTP ${r.status}`);
      return r.json();
    });
    let img;
    try {
      img = await loadImage('./assets/mini-atlas.webp');
    } catch {
      img = await loadImage('./assets/mini-atlas.png');
    }
    atlasMeta = metaRes;
    atlasImg = img;
  } catch (err) {
    loadError = String(err);
    elExportStatus.textContent = 'Failed to load sprite atlas. Refresh to retry.';
  }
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
  if (fromUser || !elCaptionInput.value) {
    elCaptionInput.value = act.caption;
    customCaption = act.caption;
  }
  spawnBurst(act.particles, 7);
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

  elCount.textContent = `${filtered.length} of ${ACTIVITIES.length} activities`;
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
      x: canvas.width / 2 + offsetX + (Math.random() - 0.5) * 200,
      y: canvas.height * 0.52 + (Math.random() - 0.5) * 130,
      vx: (Math.random() - 0.5) * 24,
      vy: -26 - Math.random() * 34,
      life: 1.0,
      decay: 0.45 + Math.random() * 0.35,
      size: 14 + Math.floor(Math.random() * 8),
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
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    return;
  }
  // Pure true black (#000000)
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  if (theme === 'black-grid') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < w; x += 36) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y < h; y += 36) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  }
}

function drawSpeechBubble(text, cx, topY, theme) {
  if (!text) return;
  const isLight = theme === 'clean-light';
  const maxWidth = Math.min(canvas.width - 64, 460);
  ctx.font = '600 19px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';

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

  const lineH = 25;
  const padX = 18;
  const padY = 12;
  const boxW = Math.min(maxWidth, Math.max(...lines.map((l) => ctx.measureText(l).width)) + padX * 2);
  const boxH = lines.length * lineH + padY * 2;
  const bx = Math.max(20, Math.min(canvas.width - boxW - 20, cx - boxW / 2));
  const by = Math.max(24, topY - boxH - 16);

  ctx.save();
  ctx.fillStyle = isLight ? '#000000' : '#0f0f0f';
  ctx.strokeStyle = isLight ? '#000000' : '#2a2a2a';
  ctx.lineWidth = 2;

  roundRect(ctx, bx, by, boxW, boxH, 12);
  ctx.fill();
  ctx.stroke();

  const tx = Math.max(bx + 24, Math.min(bx + boxW - 24, cx));
  ctx.beginPath();
  ctx.moveTo(tx - 7, by + boxH);
  ctx.lineTo(tx, by + boxH + 9);
  ctx.lineTo(tx + 7, by + boxH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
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

  const w = canvas.width;
  const h = canvas.height;
  const theme = elSelectTheme.value;

  if (!atlasImg || !atlasMeta) {
    drawBackground(w, h, theme);
    ctx.save();
    ctx.fillStyle = theme === 'clean-light' ? '#666666' : '#777777';
    ctx.font = '500 18px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(loadError ? 'Unable to load sprite atlas' : 'Loading Mini...', w / 2, h / 2);
    ctx.restore();
    requestAnimationFrame(tick);
    return;
  }

  const frames = currentActivity.frames;
  const frame = frames[frameIndex % frames.length];
  frameElapsed += dt;
  activityElapsed += dt;

  if (frameElapsed >= frame.ms) {
    frameElapsed = 0;
    frameIndex = (frameIndex + 1) % frames.length;
    const next = frames[frameIndex];
    if (next.dx) {
      offsetX = Math.max(-100, Math.min(100, offsetX + next.dx));
    }
    if (Math.random() < 0.42) {
      spawnBurst(currentActivity.particles, 1);
    }
  }

  if (aliveMode && activityElapsed > 6200) {
    const nextAct = ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)];
    selectActivity(nextAct, false);
    elCaptionInput.value = nextAct.caption;
    customCaption = nextAct.caption;
  }

  renderFrame(frames[frameIndex % frames.length], dt / 1000);
  requestAnimationFrame(tick);
}

function renderFrame(frame, dtSec) {
  const w = canvas.width;
  const h = canvas.height;
  const theme = elSelectTheme.value;
  const isLight = theme === 'clean-light';
  const isChroma = theme === 'chroma-green';

  drawBackground(w, h, theme);

  const scale = Math.min(w, h) / 410;
  const drawW = atlasMeta.cellWidth * scale;
  const drawH = atlasMeta.cellHeight * scale;
  const cx = w / 2 + offsetX;
  const footY = h * 0.79;
  const dy = (frame.dy || 0) * scale;

  if (!isChroma) {
    ctx.save();
    ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.ellipse(cx, footY - 4, drawW * 0.34, drawW * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const poseInfo = atlasMeta.poses[frame.pose] || atlasMeta.poses.idle;
  const sx = poseInfo.col * atlasMeta.cellWidth;
  const sy = poseInfo.row * atlasMeta.cellHeight;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(cx, footY - drawH + dy);
  if (frame.flip) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(
    atlasImg,
    sx, sy, atlasMeta.cellWidth, atlasMeta.cellHeight,
    -drawW / 2, 0, drawW, drawH
  );
  ctx.restore();

  if (!isChroma) {
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.life -= p.decay * dtSec;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.font = `600 ${p.size}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillStyle = isLight ? '#111111' : p.color;
      ctx.textAlign = 'center';
      ctx.fillText(p.glyph, p.x, p.y);
      ctx.restore();
    }
  }

  if (elToggleBubble.checked) {
    const text = (customCaption || currentActivity.caption || '').trim();
    drawSpeechBubble(text, cx, footY - drawH + 14, theme);
  }

  if (elToggleWatermark.checked && !isChroma) {
    ctx.save();
    ctx.font = '500 14px "Inter", -apple-system, sans-serif';
    ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.45)' : 'rgba(255, 255, 255, 0.42)';
    ctx.textAlign = 'left';
    ctx.fillText('@Adams-404 / mini', 22, h - 22);
    ctx.textAlign = 'right';
    ctx.fillStyle = isLight ? '#111111' : (currentActivity.accent || '#2dd4bf');
    ctx.fillText(currentActivity.name, w - 22, h - 22);
    ctx.restore();
  }
}

// Event listeners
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
  canvas.style.aspectRatio = dim.css;
});

elBtnAlive.addEventListener('click', () => {
  aliveMode = !aliveMode;
  elBtnAlive.classList.toggle('active', aliveMode);
  elIconAlive.textContent = aliveMode ? 'play_circle' : 'pause_circle';
  elLabelAlive.textContent = aliveMode ? 'Alive' : 'Paused';
});

elBtnRandom.addEventListener('click', () => {
  const pick = ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)];
  selectActivity(pick, true);
});

elSearch.addEventListener('input', renderCatalog);

elBtnSnapshot.addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = `mini-${currentActivity.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  elExportStatus.textContent = `Saved mini-${currentActivity.id}.png`;
});

elBtnRecord.addEventListener('click', () => {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    return;
  }
  if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
    elExportStatus.textContent = 'Video recording is not supported in this browser. Use Save PNG or scripts/export_gif.py.';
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
    a.download = `mini-${currentActivity.id}.webm`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    elBtnRecord.classList.remove('recording');
    elIconRecord.textContent = 'videocam';
    elLabelRecord.textContent = 'Record Clip';
    elExportStatus.textContent = `Saved mini-${currentActivity.id}.webm`;
  };
  mediaRecorder.start();
  elBtnRecord.classList.add('recording');
  elIconRecord.textContent = 'stop_circle';
  elLabelRecord.textContent = 'Stop';
  elExportStatus.textContent = 'Recording live canvas at 30fps. Tap Stop when done.';
});

init();
