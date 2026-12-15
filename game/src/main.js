// Lantern & Lens — entry point: canvas scaling, input, the frame loop,
// and staged scenes for screenshots (?shot=play|title|level2|victory).

import { VIEW, PANEL, SCENES } from './config.js';
import {
  createState, startLevel, restartRun, clickPanel, useHint,
  finishLevel, remaining, scene,
} from './state.js';
import { render, buttonsFor } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') ?? '', 10) || 20261215;
const shot = params.get('shot');
const state = createState(seed);

let hoverId = null;
let lastTickSecond = -1;

// ---- staged screenshot scenes (deterministic, mid-action) ----
function stage(name) {
  const now = 1000;
  if (name === 'play') {
    restartRun(state, now);
    state.score = 0;
    for (const id of ['moon', 'owl', 'lantern']) {
      const d = scene(state).diffs.find((x) => x.id === id);
      clickPanel(state, d.x, d.y, 1, now);
    }
    state.timeLeft = 187;
    state.elapsed = 53;
    state.message = 'Found: a lantern changed colour';
    state.messageUntil = now + 99;
  } else if (name === 'level2') {
    restartRun(state, now);
    state.levelStats.push({ name: SCENES[0].name, found: 8, total: 8, timeBonus: 210 });
    startLevel(state, 1, now);
    state.score = 1150;
    for (const id of ['sail', 'umbrella', 'sign', 'birds']) {
      const d = scene(state).diffs.find((x) => x.id === id);
      clickPanel(state, d.x, d.y, 0, now);
    }
    state.timeLeft = 164;
    state.elapsed = 128;
    state.message = 'Found: an extra bird joined';
    state.messageUntil = now + 99;
  } else if (name === 'victory') {
    restartRun(state, now);
    state.levelStats = SCENES.map((s, i) => ({
      name: s.name, found: s.diffs.length, total: s.diffs.length,
      timeBonus: [210, 168, 142][i],
    }));
    state.level = 2;
    for (const d of scene(state).diffs) state.found.add(d.id);
    state.score = 3415;
    state.bestStreak = 9;
    state.mistakes = 2;
    state.hintsUsed = 1;
    state.elapsed = 412;
    state.message = '';
    state.messageUntil = 0;
    state.screen = 'victory';
  } else if (name === 'title') {
    state.screen = 'title';
  }
  return name ? 1000.45 : null; // frozen clock for staged shots
}
const frozenAt = shot ? stage(shot) : null;

function now() {
  return frozenAt ?? performance.now() / 1000;
}

function announce() {
  if (state.screen === 'playing') {
    status.textContent =
      `${scene(state).name}: ${state.found.size} of ${scene(state).diffs.length} differences found, ` +
      `${remaining(state)} to go. Score ${state.score}.`;
  } else {
    status.textContent = `Lantern & Lens — ${state.screen}. Score ${state.score}.`;
  }
}

// ---- actions ----
function doButton(id) {
  const t = now();
  sfx.unlock();
  if (id === 'start' || id === 'again') { restartRun(state, t); sfx.click(); }
  else if (id.startsWith('level')) {
    const level = Number(id.slice(5));
    state.score = 0; state.mistakes = 0; state.hintsUsed = 0;
    state.bestStreak = 0; state.elapsed = 0;
    state.levelStats = SCENES.slice(0, level).map((s) => ({
      name: s.name, found: s.diffs.length, total: s.diffs.length, timeBonus: 0,
    }));
    startLevel(state, level, t);
    sfx.click();
  }
  else if (id === 'hint') {
    if (state.screen === 'playing' && useHint(state, t)) sfx.hint();
    else sfx.wrong();
  }
  else if (id === 'pause') {
    if (state.screen === 'playing') state.screen = 'paused';
    else if (state.screen === 'paused') state.screen = 'playing';
    sfx.click();
  }
  else if (id === 'resume') { state.screen = 'playing'; sfx.click(); }
  else if (id === 'mute') { sfx.toggleMute(); }
  else if (id === 'restart') { startLevel(state, state.level, t); sfx.click(); }
  else if (id === 'retry') { startLevel(state, state.level, t); sfx.click(); }
  else if (id === 'next') { startLevel(state, state.level + 1, t); sfx.click(); }
  else if (id === 'toTitle') { state.screen = 'title'; sfx.click(); }
  else if (id === 'closeHelp') { state.screen = 'playing'; sfx.click(); }
  announce();
}

function panelClick(px, py) {
  const t = now();
  for (const [variant, panelX] of [[0, PANEL.leftX], [1, PANEL.rightX]]) {
    if (px >= panelX && px <= panelX + PANEL.w && py >= PANEL.y && py <= PANEL.y + PANEL.h) {
      const result = clickPanel(state, px - panelX, py - PANEL.y, variant, t);
      if (result === 'found') {
        sfx.found(state.streak);
        if (remaining(state) === 0) {
          finishLevel(state);
          if (state.screen === 'victory') sfx.victory(); else sfx.levelDone();
        }
      } else if (result === 'wrong') {
        sfx.wrong();
        if (state.timeLeft <= 0) state.screen = 'timeUp';
      } else {
        sfx.click();
      }
      announce();
      return true;
    }
  }
  return false;
}

// ---- input ----
function toView(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.w, rect.height / VIEW.h);
  const ox = (rect.width - VIEW.w * scale) / 2;
  const oy = (rect.height - VIEW.h * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = toView(event);
  const btn = buttonsFor(state).find(
    (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  hoverId = btn ? btn.id : null;
  canvas.style.cursor = btn || state.screen === 'playing' ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  sfx.unlock();
  const p = toView(event);
  const btn = buttonsFor(state).find(
    (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { doButton(btn.id); return; }
  if (state.screen === 'playing') panelClick(p.x, p.y);
});

window.addEventListener('keydown', (event) => {
  const k = event.key.toLowerCase();
  sfx.unlock();
  if (k === 'm') { sfx.toggleMute(); return; }
  if (k === 'h') {
    if (state.screen === 'playing') state.screen = 'help';
    else if (state.screen === 'help') state.screen = 'playing';
    return;
  }
  if (k === 'p' || k === 'escape') {
    if (state.screen === 'playing') state.screen = 'paused';
    else if (state.screen === 'paused' || state.screen === 'help') state.screen = 'playing';
    return;
  }
  if (k === 'r' && ['playing', 'paused', 'timeUp'].includes(state.screen)) {
    startLevel(state, state.level, now());
    announce();
    return;
  }
  if (['1', '2', '3'].includes(k) && state.screen !== 'victory') {
    doButton(`level${Number(k) - 1}`);
    return;
  }
  if (k === ' ' || k === 'enter') {
    event.preventDefault();
    if (state.screen === 'title') doButton('start');
    else if (state.screen === 'levelComplete') doButton('next');
    else if (state.screen === 'victory') doButton('again');
    else if (state.screen === 'timeUp') doButton('retry');
    else if (state.screen === 'paused') doButton('resume');
    else if (state.screen === 'help') doButton('closeHelp');
  }
});

// ---- frame loop ----
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(ts) {
  const dt = Math.min(0.1, (ts - last) / 1000);
  last = ts;
  if (!frozenAt && state.screen === 'playing') {
    state.timeLeft -= dt;
    state.elapsed += dt;
    const whole = Math.ceil(state.timeLeft);
    if (whole !== lastTickSecond) {
      lastTickSecond = whole;
      if (whole <= 10 && whole > 0) sfx.tick();
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.screen = 'timeUp';
      sfx.wrong();
      announce();
    }
  }
  const scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d1022';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - VIEW.w * scale) / 2, (canvas.height - VIEW.h * scale) / 2);
  render(ctx, state, now(), hoverId);
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);
