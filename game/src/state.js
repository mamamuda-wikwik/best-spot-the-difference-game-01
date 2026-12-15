// Game state machine: title -> playing -> levelComplete -> ... -> victory,
// with pause and help as overlays on top of play.

import { SCENES, LEVEL_TIME, HINTS_PER_LEVEL, TOTAL_DIFFS } from './config.js';

export function createState(seed) {
  return {
    seed,
    screen: 'title', // title | playing | paused | help | levelComplete | victory | timeUp
    level: 0,
    found: new Set(),       // diff ids found in the current scene
    foundAt: new Map(),     // id -> timestamp, drives the marker pop-in
    score: 0,
    streak: 0,
    bestStreak: 0,
    mistakes: 0,
    hintsLeft: HINTS_PER_LEVEL,
    hintsUsed: 0,
    timeLeft: LEVEL_TIME,
    elapsed: 0,             // seconds spent playing, all scenes
    hintPulse: null,        // { id, until }
    ripples: [],            // { x, y, panel, t, kind }
    floaters: [],           // { x, y, panel, t, text, colour }
    message: '',
    messageUntil: 0,
    levelStats: [],         // per-scene summary for the victory screen
    startedAt: 0,
  };
}

export function scene(state) {
  return SCENES[state.level];
}

export function remaining(state) {
  return scene(state).diffs.length - state.found.size;
}

export function totalFound(state) {
  return state.levelStats.reduce((n, s) => n + s.found, 0) + state.found.size;
}

export function startLevel(state, level, now) {
  state.level = level;
  state.found = new Set();
  state.foundAt = new Map();
  state.streak = 0;
  state.hintsLeft = HINTS_PER_LEVEL;
  state.timeLeft = LEVEL_TIME;
  state.hintPulse = null;
  state.ripples = [];
  state.floaters = [];
  state.screen = 'playing';
  state.startedAt = now;
  state.message = `${SCENES[level].name} — find ${SCENES[level].diffs.length} differences`;
  state.messageUntil = now + 2.6;
}

export function restartRun(state, now) {
  state.score = 0;
  state.mistakes = 0;
  state.hintsUsed = 0;
  state.bestStreak = 0;
  state.elapsed = 0;
  state.levelStats = [];
  startLevel(state, 0, now);
}

// A click inside a panel, in panel coordinates. Returns what happened so
// main.js can play the right sound: 'found' | 'already' | 'wrong'.
export function clickPanel(state, x, y, panel, now) {
  const diffs = scene(state).diffs;
  let nearest = null;
  let nearestDist = Infinity;
  for (const d of diffs) {
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist < nearestDist) { nearestDist = dist; nearest = d; }
  }
  if (nearest && nearestDist <= nearest.r) {
    if (state.found.has(nearest.id)) {
      state.ripples.push({ x, y, panel, t: now, kind: 'already' });
      return 'already';
    }
    state.found.add(nearest.id);
    state.foundAt.set(nearest.id, now);
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gained = 100 + (state.streak - 1) * 25;
    state.score += gained;
    state.floaters.push({
      x: nearest.x, y: nearest.y - nearest.r - 6, panel, t: now,
      text: `+${gained}`, colour: '#ffe9a8',
    });
    state.message = `Found: ${nearest.label}`;
    state.messageUntil = now + 2.2;
    if (state.hintPulse && state.hintPulse.id === nearest.id) state.hintPulse = null;
    return 'found';
  }
  state.streak = 0;
  state.mistakes += 1;
  state.score = Math.max(0, state.score - 50);
  state.timeLeft = Math.max(0, state.timeLeft - 5);
  state.ripples.push({ x, y, panel, t: now, kind: 'wrong' });
  state.floaters.push({ x, y: y - 18, panel, t: now, text: '-50 · -5s', colour: '#ff9d9d' });
  return 'wrong';
}

export function useHint(state, now) {
  if (state.hintsLeft <= 0) return null;
  const open = scene(state).diffs.filter((d) => !state.found.has(d.id));
  if (!open.length) return null;
  // Hint the difference nearest the centre of the panel — the one the eye
  // keeps sliding past.
  open.sort((a, b) =>
    Math.hypot(a.x - 300, a.y - 270) - Math.hypot(b.x - 300, b.y - 270));
  const target = open[0];
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - 30);
  state.hintPulse = { id: target.id, until: now + 2.4 };
  return target;
}

export function finishLevel(state) {
  const timeBonus = Math.round(state.timeLeft) * 2;
  state.score += timeBonus;
  state.levelStats.push({
    name: scene(state).name,
    found: state.found.size,
    total: scene(state).diffs.length,
    timeBonus,
  });
  state.screen = state.level >= SCENES.length - 1 ? 'victory' : 'levelComplete';
  return timeBonus;
}

export { TOTAL_DIFFS };
