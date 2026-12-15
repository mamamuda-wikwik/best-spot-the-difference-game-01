// All drawing. Scenes are procedural: the same recipe paints both panels,
// with `variant` (0 = left, 1 = right) flipping only the listed differences.
// Decorative randomness is re-seeded per panel, so stars and fireflies land
// in identical places on both sides — the differences are the only lies.

import { VIEW, PANEL, SCENES, TOTAL_DIFFS, mulberry32 } from './config.js';
import { scene, remaining, totalFound } from './state.js';
import { sfx } from './audio.js';

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

// ---------- small drawing helpers ----------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circ(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ell(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, x1, y1, x2, y2, stroke, w = 2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function text(ctx, str, x, y, size, colour, align = 'center', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}
function sky(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL.h);
  for (const [at, c] of stops) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL.w, PANEL.h);
}
function stars(ctx, rng, n, maxY, colour = '#ffffff') {
  for (let i = 0; i < n; i++) {
    const x = rng() * PANEL.w, y = rng() * maxY, r = 0.8 + rng() * 1.7;
    ctx.globalAlpha = 0.35 + rng() * 0.65;
    circ(ctx, x, y, r, colour);
  }
  ctx.globalAlpha = 1;
}
function glow(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function lantern(ctx, x, y, colour, s = 1) {
  glow(ctx, x, y, 46 * s, colour === '#ffd97a' ? 'rgba(255,190,90,0.35)' : 'rgba(110,220,255,0.32)');
  ell(ctx, x, y, 13 * s, 16 * s, colour);
  ctx.strokeStyle = 'rgba(90,50,20,0.55)'; ctx.lineWidth = 1.4;
  for (const dx of [-8, -4, 0, 4, 8]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(dx) * s + 1, 16 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(x - 6 * s, y - 19 * s, 12 * s, 4 * s);
  ctx.fillRect(x - 6 * s, y + 15 * s, 12 * s, 4 * s);
  line(ctx, x, y + 19 * s, x, y + 27 * s, '#e8b34b', 2);
}
function pine(ctx, x, y, s, colour) {
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * s, top = y - (58 - i * 16) * s;
    poly(ctx, [[x - w / 2, top + 26 * s], [x + w / 2, top + 26 * s], [x, top]], colour);
  }
}
function bird(ctx, x, y, s, colour) {
  ctx.strokeStyle = colour; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 11 * s, y);
  ctx.quadraticCurveTo(x - 4 * s, y - 7 * s, x, y);
  ctx.quadraticCurveTo(x + 4 * s, y - 7 * s, x + 11 * s, y);
  ctx.stroke();
}

// ---------- Scene 1: Moonlit Garden ----------
function drawGarden(ctx, v, seed, t) {
  const rng = mulberry32(seed * 7919 + 11);
  sky(ctx, [[0, '#141b3d'], [0.55, '#27356b'], [1, '#3d4a7a']]);
  stars(ctx, rng, 90, 300);
  // moon (diff)
  glow(ctx, 492, 84, 90, 'rgba(255,240,190,0.28)');
  circ(ctx, 492, 84, 34, '#f7ead0');
  circ(ctx, 480, 72, 6, '#e6d5b0'); circ(ctx, 504, 96, 4.5, '#e6d5b0'); circ(ctx, 498, 66, 3.5, '#e6d5b0');
  if (v === 1) circ(ctx, 512, 74, 30, '#1b2450'); // crescent bite
  // comet (diff: right panel only)
  if (v === 1) {
    const g = ctx.createLinearGradient(96, 96, 176, 48);
    g.addColorStop(0, 'rgba(160,220,255,0)');
    g.addColorStop(1, 'rgba(200,240,255,0.95)');
    ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(98, 94); ctx.lineTo(172, 50); ctx.stroke();
    glow(ctx, 176, 48, 26, 'rgba(180,230,255,0.7)');
    circ(ctx, 176, 48, 5, '#eaf7ff');
  }
  // distant hills + pines
  ell(ctx, 90, 420, 260, 130, '#22355c');
  ell(ctx, 540, 430, 280, 140, '#1d2f52');
  pine(ctx, 210, 372, 1.1, '#1c3a3a'); pine(ctx, 548, 380, 1.25, '#1c3a3a');
  pine(ctx, 36, 396, 0.9, '#22443f');
  // ground
  const gg = ctx.createLinearGradient(0, 380, 0, 540);
  gg.addColorStop(0, '#2c5a44'); gg.addColorStop(1, '#1d4232');
  ctx.fillStyle = gg; ctx.fillRect(0, 392, 600, 148);
  ell(ctx, 300, 398, 330, 26, '#2c5a44');
  // winding path
  ctx.fillStyle = '#8a7a5c';
  ctx.beginPath();
  ctx.moveTo(272, 540); ctx.quadraticCurveTo(292, 470, 300, 424);
  ctx.lineTo(322, 424); ctx.quadraticCurveTo(330, 478, 356, 540);
  ctx.closePath(); ctx.fill();
  // big tree, left
  ctx.strokeStyle = '#4a3220'; ctx.lineCap = 'round';
  ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(84, 420); ctx.quadraticCurveTo(88, 320, 96, 238); ctx.stroke();
  ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(94, 268); ctx.quadraticCurveTo(140, 238, 176, 240); ctx.stroke();
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(92, 300); ctx.quadraticCurveTo(48, 272, 26, 250); ctx.stroke();
  for (const [x, y, r] of [[70, 190, 56], [130, 168, 48], [34, 226, 40], [108, 216, 44], [164, 206, 34]]) {
    circ(ctx, x, y, r, '#24503c');
  }
  for (const [x, y, r] of [[62, 176, 34], [128, 156, 28], [104, 204, 26]]) circ(ctx, x, y, r, '#2e6249');
  // owl on the branch (diff: eyes)
  ell(ctx, 96, 206, 17, 21, '#8a6a48');
  circ(ctx, 96, 188, 14, '#9a7a54');
  poly(ctx, [[84, 178], [88, 166], [94, 176]], '#8a6a48');
  poly(ctx, [[108, 178], [104, 166], [98, 176]], '#8a6a48');
  ell(ctx, 96, 212, 10, 13, '#c9ab7e');
  if (v === 0) {
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(90, 188, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(102, 188, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else {
    circ(ctx, 90, 188, 5.5, '#fff6dd'); circ(ctx, 102, 188, 5.5, '#fff6dd');
    circ(ctx, 90, 188, 2.8, '#2a1c0e'); circ(ctx, 102, 188, 2.8, '#2a1c0e');
  }
  poly(ctx, [[92, 194], [100, 194], [96, 199]], '#e8a33d');
  // string of lanterns (diff: middle lantern colour)
  ctx.strokeStyle = 'rgba(20,16,30,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(150, 176); ctx.quadraticCurveTo(330, 226, 540, 160); ctx.stroke();
  const sway = Math.sin(t * 1.3) * 2;
  lantern(ctx, 216, 200 + sway, '#ffd97a', 0.85);
  lantern(ctx, 300, 210 - sway, v === 0 ? '#ffd97a' : '#7ae0d4', 1);
  lantern(ctx, 392, 202 + sway, '#ffb37a', 0.85);
  lantern(ctx, 478, 182 - sway, '#ffd97a', 0.8);
  // fountain (diff: spray shape)
  ell(ctx, 300, 438, 74, 17, '#5a6b8a');
  ell(ctx, 300, 432, 66, 13, '#7fb6d9');
  ctx.fillStyle = '#6b7d9e'; ctx.fillRect(291, 392, 18, 40);
  ell(ctx, 300, 394, 30, 8, '#7d90b4');
  ell(ctx, 300, 392, 24, 6, '#9fd0ea');
  circ(ctx, 300, 378, 7, '#7d90b4');
  ctx.strokeStyle = 'rgba(190,230,255,0.9)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  const arcs = v === 0 ? [-52, -30, 30, 52] : [-38, 38];
  for (const dx of arcs) {
    ctx.beginPath();
    ctx.moveTo(300, 374);
    ctx.quadraticCurveTo(300 + dx * 0.7, 340, 300 + dx, 428);
    ctx.stroke();
  }
  if (v === 1) {
    line(ctx, 300, 374, 300, 330, 'rgba(210,240,255,0.95)', 3.4);
    circ(ctx, 300, 326, 4, '#dff4ff');
  }
  for (let i = 0; i < 9; i++) {
    circ(ctx, 252 + rng() * 96, 420 + rng() * 14, 1.8, 'rgba(220,245,255,0.85)');
  }
  // cat on the path (diff: scarf)
  ell(ctx, 430, 446, 26, 20, '#2b2b38');
  circ(ctx, 430, 416, 17, '#33333f');
  poly(ctx, [[417, 406], [419, 390], [428, 401]], '#33333f');
  poly(ctx, [[443, 406], [441, 390], [432, 401]], '#33333f');
  ctx.strokeStyle = '#2b2b38'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(452, 452); ctx.quadraticCurveTo(482, 446, 478, 416); ctx.stroke();
  circ(ctx, 424, 415, 2.6, '#ffd97a'); circ(ctx, 436, 415, 2.6, '#ffd97a');
  if (v === 0) {
    ctx.strokeStyle = '#d94f5c'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(430, 430, 14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    line(ctx, 442, 436, 450, 456, '#d94f5c', 7);
  }
  // mushrooms (diff: spots)
  for (const [x, y, s] of [[128, 486, 1], [162, 494, 0.75], [104, 498, 0.6]]) {
    ctx.fillStyle = '#e8dcc4'; ctx.fillRect(x - 5 * s, y - 14 * s, 10 * s, 16 * s);
    ctx.beginPath(); ctx.arc(x, y - 12 * s, 19 * s, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = '#c94f5e'; ctx.fill();
  }
  const spots = v === 0
    ? [[118, 462], [136, 456], [128, 470], [156, 478], [168, 484]]
    : [[108, 468], [146, 464], [124, 474], [170, 476], [98, 490]];
  for (const [x, y] of spots) circ(ctx, x, y, 3.4, '#ffe9d9');
  // flower patch (diff: colour)
  const petal = v === 0 ? '#8ab6ff' : '#ff8ac2';
  for (let i = 0; i < 16; i++) {
    const x = 468 + rng() * 108, y = 462 + rng() * 62;
    line(ctx, x, y + 10, x, y, '#2e6249', 2);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      circ(ctx, x + Math.cos(a) * 4.5, y + Math.sin(a) * 4.5, 3.6, petal);
    }
    circ(ctx, x, y, 2.6, '#ffe9a8');
  }
  // grass tufts + fireflies (seeded, identical both panels)
  ctx.strokeStyle = '#35704f'; ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const x = rng() * 600, y = 412 + rng() * 120;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 9);
    ctx.moveTo(x + 4, y); ctx.lineTo(x + 6, y - 10); ctx.stroke();
  }
  for (let i = 0; i < 14; i++) {
    const x = 40 + rng() * 520, y = 280 + rng() * 200;
    const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
    ctx.globalAlpha = 0.35 + tw * 0.65;
    glow(ctx, x, y, 12, 'rgba(255,230,150,0.5)');
    circ(ctx, x, y, 2.2, '#ffeeb0');
  }
  ctx.globalAlpha = 1;
}

// ---------- Scene 2: Floating Market ----------
function drawMarket(ctx, v, seed, t) {
  const rng = mulberry32(seed * 104729 + 23);
  sky(ctx, [[0, '#f7c98b'], [0.45, '#f2a56b'], [0.72, '#d97b5f'], [1, '#8a5a6b']]);
  glow(ctx, 96, 92, 110, 'rgba(255,220,150,0.55)');
  circ(ctx, 96, 92, 36, '#ffe3a3');
  circ(ctx, 96, 92, 30, '#fff0c0');
  bird(ctx, 300, 70, 1, '#6b4250'); bird(ctx, 348, 92, 0.8, '#6b4250');
  // birds (diff: extra bird)
  bird(ctx, 492, 78, 1, '#5a3644'); bird(ctx, 536, 98, 0.85, '#5a3644');
  if (v === 1) bird(ctx, 518, 62, 0.9, '#5a3644');
  // far shore rooftops
  ctx.fillStyle = '#7a4a5e';
  for (const [x, w, h] of [[0, 90, 66], [96, 70, 50], [420, 84, 58], [512, 88, 72]]) {
    ctx.fillRect(x, 300 - h, w, h);
    poly(ctx, [[x - 6, 300 - h], [x + w + 6, 300 - h], [x + w / 2, 300 - h - 26]], '#5e3648');
  }
  // string bulbs (diff: one bulb out)
  ctx.strokeStyle = 'rgba(70,40,40,0.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(30, 120); ctx.quadraticCurveTo(300, 168, 580, 104); ctx.stroke();
  const bulbXs = [92, 168, 244, 318, 392, 462, 528];
  bulbXs.forEach((x, i) => {
    const y = 128 + Math.sin((x / 600) * Math.PI) * 22 - (x > 400 ? (x - 400) / 9 : 0);
    const yy = i === 4 ? 108 : y;
    line(ctx, x, yy - 12, x, yy - 4, 'rgba(70,40,40,0.8)', 2);
    if (i === 4 && v === 1) {
      circ(ctx, x, yy + 3, 7, '#8a7a72');
    } else {
      glow(ctx, x, yy + 3, 24, 'rgba(255,200,110,0.5)');
      circ(ctx, x, yy + 3, 7, '#ffe2a0');
    }
  });
  // canal
  const wg = ctx.createLinearGradient(0, 392, 0, 540);
  wg.addColorStop(0, '#7a6a8a'); wg.addColorStop(0.3, '#5e5a84'); wg.addColorStop(1, '#3d3a63');
  ctx.fillStyle = wg; ctx.fillRect(0, 392, 600, 148);
  ctx.strokeStyle = 'rgba(255,210,160,0.4)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = rng() * 580, y = 404 + rng() * 124, w = 14 + rng() * 34;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
  // sun reflection (diff: column shifts)
  const rx = v === 0 ? 420 : 372;
  for (let i = 0; i < 7; i++) {
    const y = 452 + i * 12, w = 58 - i * 4 + Math.sin(t * 2 + i) * 5;
    ctx.strokeStyle = `rgba(255,205,130,${0.75 - i * 0.09})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(rx - w / 2, y); ctx.lineTo(rx + w / 2, y); ctx.stroke();
  }
  // dock
  ctx.fillStyle = '#6b4a34'; ctx.fillRect(0, 384, 600, 16);
  ctx.fillStyle = '#7d583c';
  for (let x = 6; x < 600; x += 46) ctx.fillRect(x, 386, 38, 5);
  // left boat with sail (diff: stripe colour)
  line(ctx, 150, 128, 150, 330, '#5a3d28', 5);
  const stripe = v === 0 ? '#d94f5c' : '#2a9d8f';
  for (let i = 0; i < 5; i++) {
    const y0 = 140 + i * 34;
    poly(ctx, [[156, y0], [156 + 74 - i * 9, y0 + 30], [156, y0 + 32]],
      i % 2 === 0 ? stripe : '#fdf3e0');
  }
  poly(ctx, [[144, 156], [96, 286], [144, 292]], '#f6e3c2');
  poly(ctx, [[66, 330], [238, 330], [208, 372], [92, 372]], '#8a4a3a');
  ctx.fillStyle = '#a85a44'; ctx.fillRect(66, 322, 172, 12);
  ell(ctx, 152, 384, 92, 9, 'rgba(40,30,60,0.35)');
  // shop sign (diff: symbol)
  line(ctx, 84, 288, 84, 306, '#4a3220', 4);
  rr(ctx, 52, 306, 64, 48, 8); ctx.fillStyle = '#fdf0d8'; ctx.fill();
  ctx.strokeStyle = '#a86a3a'; ctx.lineWidth = 3; ctx.stroke();
  if (v === 0) {
    ell(ctx, 80, 330, 17, 9, '#2a9d8f');
    poly(ctx, [[94, 330], [108, 320], [108, 340]], '#2a9d8f');
    circ(ctx, 70, 327, 2.6, '#fdf0d8');
  } else {
    ctx.fillStyle = '#e8a33d';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? 17 : 7.5;
      const px = 84 + Math.cos(a) * rad, py = 330 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  // middle stall: fruit crate (diff: fruit)
  ctx.fillStyle = '#7d583c'; ctx.fillRect(272, 356, 116, 30);
  ctx.strokeStyle = '#5a3d28'; ctx.lineWidth = 3;
  for (let x = 292; x < 388; x += 24) line(ctx, x, 356, x, 386, '#5a3d28', 3);
  const fruitCols = v === 0 ? ['#f28c38', '#f6a54a', '#e87e2e'] : ['#c94f5e', '#d95f6e', '#b83f4f'];
  for (let i = 0; i < 8; i++) {
    const x = 288 + (i % 4) * 28, y = 348 - Math.floor(i / 4) * 20;
    circ(ctx, x, y, 13, fruitCols[i % 3]);
    ell(ctx, x + 5, y - 12, 6, 3.4, '#4a7a4a', -0.6);
  }
  line(ctx, 330, 356, 330, 292, '#5a3d28', 5);
  // umbrella over the fruit (diff: colour) — drawn at the right stall
  line(ctx, 470, 356, 470, 252, '#5a3d28', 5);
  const umb = v === 0 ? '#f28c38' : '#8a5ac9';
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI + (i * Math.PI) / 6, a1 = Math.PI + ((i + 1) * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(470, 252);
    ctx.arc(470, 252, 76, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? umb : '#fdf3e0';
    ctx.fill();
  }
  circ(ctx, 470, 246, 5, '#5a3d28');
  // right stall awning (diff: stripe order)
  for (let i = 0; i < 6; i++) {
    const x = 404 + i * 24;
    const c = (i % 2 === 0) === (v === 0) ? '#2a9d8f' : '#fdf3e0';
    poly(ctx, [[x, 316], [x + 24, 316], [x + 20, 348], [x + 4, 348]], c);
  }
  ctx.fillStyle = '#6b4a34'; ctx.fillRect(408, 348, 132, 38);
  for (let i = 0; i < 5; i++) {
    circ(ctx, 430 + i * 24, 366, 9, ['#f6d365', '#f28c38', '#c94f5e'][i % 3]);
  }
  // barrel on the dock (diff: appears)
  if (v === 1) {
    rr(ctx, 170, 332, 42, 54, 10); ctx.fillStyle = '#8a5f3d'; ctx.fill();
    ctx.strokeStyle = '#5a3d28'; ctx.lineWidth = 3;
    line(ctx, 170, 348, 212, 348, '#5a3d28', 3);
    line(ctx, 170, 370, 212, 370, '#5a3d28', 3);
    ell(ctx, 191, 334, 20, 6, '#a8764a');
  }
  // small boat, right foreground
  poly(ctx, [[452, 492], [578, 492], [548, 522], [478, 522]], '#5e7a8a');
  ctx.fillStyle = '#74909e'; ctx.fillRect(452, 484, 126, 11);
  lantern(ctx, 515, 458, '#ffd97a', 0.8);
  line(ctx, 515, 484, 515, 472, '#4a3220', 3);
  // crates + pots on the dock
  ctx.fillStyle = '#8a6544'; ctx.fillRect(24, 348, 40, 36);
  ctx.strokeStyle = '#5a3d28'; ctx.lineWidth = 2.6; ctx.strokeRect(24, 348, 40, 36);
  line(ctx, 24, 348, 64, 384, '#5a3d28', 2.6);
  ell(ctx, 252, 372, 13, 15, '#b85c48');
  ell(ctx, 252, 356, 9, 4, '#8a4232');
}

// ---------- Scene 3: Observatory Hill ----------
function drawObservatory(ctx, v, seed, t) {
  const rng = mulberry32(seed * 15485863 + 37);
  sky(ctx, [[0, '#0d1230'], [0.6, '#1d2a5e'], [1, '#33477e']]);
  stars(ctx, rng, 130, 380);
  // planet (diff: ring)
  glow(ctx, 500, 92, 76, 'rgba(150,200,255,0.3)');
  circ(ctx, 500, 92, 30, '#c9a0d9');
  ctx.save();
  ctx.beginPath(); ctx.arc(500, 92, 30, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#b889cc'; ctx.fillRect(470, 78, 60, 9);
  ctx.fillStyle = '#dcbde8'; ctx.fillRect(470, 96, 60, 7);
  ctx.restore();
  if (v === 1) {
    ctx.strokeStyle = '#e8d9a8'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(500, 96, 52, 14, -0.32, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,217,168,0.5)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(500, 96, 62, 17, -0.32, 0, Math.PI * 2); ctx.stroke();
  }
  // constellation (diff: extra star + line)
  const cons = [[66, 140], [98, 104], [134, 126], [162, 88], [196, 116]];
  ctx.strokeStyle = 'rgba(170,215,255,0.55)'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  cons.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  if (v === 1) ctx.lineTo(120, 162);
  ctx.stroke();
  for (const [x, y] of cons) {
    glow(ctx, x, y, 16, 'rgba(180,225,255,0.55)');
    circ(ctx, x, y, 3.6, '#eaf6ff');
  }
  if (v === 1) {
    glow(ctx, 120, 162, 20, 'rgba(255,230,170,0.6)');
    circ(ctx, 120, 162, 4.6, '#fff2cf');
  }
  // comet (diff: right only)
  if (v === 1) {
    const g = ctx.createLinearGradient(120, 262, 204, 204);
    g.addColorStop(0, 'rgba(160,220,255,0)');
    g.addColorStop(1, 'rgba(200,240,255,0.95)');
    ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(122, 260); ctx.lineTo(200, 206); ctx.stroke();
    glow(ctx, 204, 204, 24, 'rgba(180,230,255,0.7)');
    circ(ctx, 204, 204, 5, '#eaf7ff');
  }
  // satellite (diff: drifted)
  const sx = v === 0 ? 428 : 478, sy = v === 0 ? 316 : 282;
  ctx.save();
  ctx.translate(sx, sy); ctx.rotate(-0.4);
  ctx.fillStyle = '#3d5a9e';
  ctx.fillRect(-38, -8, 26, 16); ctx.fillRect(12, -8, 26, 16);
  ctx.strokeStyle = '#9ad7ff'; ctx.lineWidth = 1.6;
  ctx.strokeRect(-38, -8, 26, 16); ctx.strokeRect(12, -8, 26, 16);
  rr(ctx, -11, -11, 22, 22, 5); ctx.fillStyle = '#c8d4e8'; ctx.fill();
  circ(ctx, 0, 0, 4.5, '#e8a33d');
  ctx.restore();
  if (Math.sin(t * 3) > 0.4) circ(ctx, sx + 14, sy - 14, 2.6, '#ff8a8a');
  // hill + ground
  ell(ctx, 300, 560, 420, 190, '#23403a');
  ell(ctx, 90, 540, 240, 130, '#1c352f');
  const gg = ctx.createLinearGradient(0, 400, 0, 540);
  gg.addColorStop(0, 'rgba(44,90,68,0)'); gg.addColorStop(1, '#1d4232');
  ctx.fillStyle = gg; ctx.fillRect(0, 400, 600, 140);
  pine(ctx, 44, 452, 1.3, '#17352e'); pine(ctx, 556, 446, 1.15, '#17352e');
  pine(ctx, 150, 420, 0.85, '#1c4038'); pine(ctx, 470, 414, 0.8, '#1c4038');
  // observatory building
  ctx.fillStyle = '#4a5578'; ctx.fillRect(196, 252, 208, 152);
  ctx.fillStyle = '#3d4767'; ctx.fillRect(196, 252, 208, 14);
  ctx.fillStyle = '#55638c';
  for (let x = 206; x < 396; x += 26) ctx.fillRect(x, 272, 16, 126);
  // dome (diff: slit)
  ctx.beginPath(); ctx.arc(300, 254, 92, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = '#8fa3c9'; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(300, 254, 92, Math.PI, 0); ctx.closePath(); ctx.clip();
  ctx.fillStyle = '#7d92ba';
  for (const dx of [-62, -32, 32, 62]) ctx.fillRect(300 + dx - 3, 158, 6, 98);
  if (v === 1) {
    ctx.fillStyle = '#141b3d';
    ctx.fillRect(284, 156, 32, 100);
    const beam = ctx.createLinearGradient(300, 160, 392, 60);
    beam.addColorStop(0, 'rgba(255,240,190,0.5)');
    beam.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = beam;
    poly(ctx, [[288, 168], [312, 168], [404, 44], [372, 36]], beam);
  } else {
    ctx.fillStyle = '#a9bce0'; ctx.fillRect(284, 156, 32, 100);
    ctx.strokeStyle = '#7d92ba'; ctx.lineWidth = 3;
    ctx.strokeRect(284, 156, 32, 100);
  }
  ctx.restore();
  circ(ctx, 300, 160, 7, '#c8d4e8');
  // windows (diff: one dark)
  const wins = [[238, 300], [300, 300], [362, 300], [238, 356], [362, 356]];
  wins.forEach(([x, y], i) => {
    const lit = !(i === 0 && v === 1);
    rr(ctx, x - 13, y - 17, 26, 34, 12);
    ctx.fillStyle = lit ? '#ffd97a' : '#232c4a'; ctx.fill();
    ctx.strokeStyle = '#2c3554'; ctx.lineWidth = 3; ctx.stroke();
    line(ctx, x, y - 17, x, y + 17, '#2c3554', 2.4);
    if (lit) glow(ctx, x, y, 30, 'rgba(255,200,110,0.35)');
  });
  // door
  rr(ctx, 282, 348, 36, 56, 16); ctx.fillStyle = '#5a3d28'; ctx.fill();
  circ(ctx, 310, 378, 3, '#e8b34b');
  // terrace telescope (diff: tilt)
  ctx.fillStyle = '#3d4767'; ctx.fillRect(384, 268, 66, 10);
  line(ctx, 404, 268, 392, 292, '#2c3554', 5);
  line(ctx, 432, 268, 444, 292, '#2c3554', 5);
  ctx.save();
  ctx.translate(417, 252);
  ctx.rotate(v === 0 ? -0.62 : -1.02);
  rr(ctx, -12, -52, 24, 66, 9); ctx.fillStyle = '#c94f5e'; ctx.fill();
  ctx.fillStyle = '#a83f4f'; ctx.fillRect(-12, -30, 24, 8);
  rr(ctx, -15, -64, 30, 15, 6); ctx.fillStyle = '#e8b34b'; ctx.fill();
  circ(ctx, 0, -57, 8, '#9ad7ff');
  ctx.restore();
  circ(ctx, 417, 252, 8, '#2c3554');
  // path + lantern (diff: colour)
  ctx.fillStyle = '#7a6c52';
  ctx.beginPath();
  ctx.moveTo(284, 540); ctx.quadraticCurveTo(296, 470, 300, 406);
  ctx.lineTo(320, 406); ctx.quadraticCurveTo(326, 476, 350, 540);
  ctx.closePath(); ctx.fill();
  line(ctx, 330, 496, 330, 462, '#3a2c1c', 5);
  lantern(ctx, 330, 452, v === 0 ? '#ffd97a' : '#7ab8ff', 0.9);
  line(ctx, 252, 500, 252, 470, '#3a2c1c', 5);
  lantern(ctx, 252, 460, '#ffd97a', 0.8);
  // signpost (diff: arrow direction)
  line(ctx, 96, 500, 96, 428, '#5a3d28', 7);
  const dir = v === 0 ? 1 : -1;
  poly(ctx, [
    [96 - 34 * dir, 436], [96 + 26 * dir, 436], [96 + 44 * dir, 448],
    [96 + 26 * dir, 460], [96 - 34 * dir, 460],
  ], '#8a6544');
  text(ctx, '★', 96 - 6 * dir, 449, 17, '#ffe9a8');
  poly(ctx, [[70, 472], [122, 472], [122, 488], [70, 488]], '#7d583c');
  text(ctx, 'HILL', 96, 481, 12, '#f2e2c4');
  // fence (diff: missing post)
  ctx.strokeStyle = '#6b4a34'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  line(ctx, 428, 466, 584, 456, '#6b4a34', 5);
  line(ctx, 428, 486, 584, 476, '#6b4a34', 5);
  [436, 472, 508, 544, 578].forEach((x, i) => {
    if (v === 1 && i === 2) return;
    const top = 448 - (x - 428) / 16;
    ctx.fillStyle = '#7d583c';
    ctx.fillRect(x - 4, top, 9, 52);
    poly(ctx, [[x - 5, top], [x + 6, top], [x, top - 8]], '#8a6544');
  });
  // grass + fireflies
  ctx.strokeStyle = '#35704f'; ctx.lineWidth = 2;
  for (let i = 0; i < 36; i++) {
    const x = rng() * 600, y = 430 + rng() * 104;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 9);
    ctx.moveTo(x + 4, y); ctx.lineTo(x + 6, y - 10); ctx.stroke();
  }
  for (let i = 0; i < 10; i++) {
    const x = 40 + rng() * 520, y = 360 + rng() * 150;
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.8 + i * 2.1));
    circ(ctx, x, y, 2.1, '#ffeeb0');
  }
  ctx.globalAlpha = 1;
}

const PAINTERS = { garden: drawGarden, market: drawMarket, observatory: drawObservatory };

export function drawScene(ctx, sceneId, variant, seed, t) {
  PAINTERS[sceneId](ctx, variant, seed, t);
}

// ---------- chrome: HUD, panels, screens ----------
export function buttonsFor(state) {
  const b = [];
  if (state.screen === 'title') {
    b.push({ id: 'start', x: 490, y: 512, w: 300, h: 58, label: '▶  Start the hunt' });
    SCENES.forEach((s, i) => {
      b.push({ id: `level${i}`, x: 140 + i * 348, y: 238, w: 312, h: 238, label: s.name });
    });
  } else if (state.screen === 'playing' || state.screen === 'paused' || state.screen === 'help') {
    b.push({ id: 'hint', x: 928, y: 14, w: 104, h: 40, label: `Hint · ${state.hintsLeft}` });
    b.push({ id: 'pause', x: 1044, y: 14, w: 64, h: 40, label: state.screen === 'paused' ? '▶' : '❚❚' });
    b.push({ id: 'mute', x: 1120, y: 14, w: 64, h: 40, label: sfx.muted ? 'Muted' : 'Sound' });
    b.push({ id: 'restart', x: 1196, y: 14, w: 64, h: 40, label: 'Restart' });
    if (state.screen === 'paused') {
      b.push({ id: 'resume', x: 490, y: 330, w: 300, h: 54, label: 'Resume' });
      b.push({ id: 'toTitle', x: 490, y: 398, w: 300, h: 54, label: 'Back to title' });
    }
    if (state.screen === 'help') {
      b.push({ id: 'closeHelp', x: 490, y: 520, w: 300, h: 54, label: 'Got it' });
    }
  } else if (state.screen === 'levelComplete') {
    b.push({ id: 'next', x: 490, y: 452, w: 300, h: 58, label: 'Next scene  →' });
  } else if (state.screen === 'victory') {
    b.push({ id: 'again', x: 490, y: 560, w: 300, h: 58, label: 'Play again' });
  } else if (state.screen === 'timeUp') {
    b.push({ id: 'retry', x: 490, y: 452, w: 300, h: 58, label: 'Try this scene again' });
  }
  return b;
}

function drawButton(ctx, btn, accent, hover) {
  const big = btn.h > 50;
  rr(ctx, btn.x, btn.y, btn.w, btn.h, big ? 16 : 11);
  ctx.fillStyle = hover ? accent : 'rgba(24,28,52,0.88)';
  ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1,
    big ? 23 : 15, hover ? '#1c2138' : '#f2ecd9');
}

function fmtTime(s) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function drawPanel(ctx, state, variant, px, t) {
  const sc = scene(state);
  ctx.save();
  rr(ctx, px, PANEL.y, PANEL.w, PANEL.h, 18);
  ctx.clip();
  ctx.translate(px, PANEL.y);
  drawScene(ctx, sc.id, variant, state.seed, t);
  // found markers on both panels
  for (const d of sc.diffs) {
    if (!state.found.has(d.id)) continue;
    const age = Math.min(1, (t - (state.foundAt.get(d.id) ?? t)) * 3.2);
    const pop = 1 + Math.sin(age * Math.PI) * 0.22;
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.92 * pop, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.92 * pop + 4, 0, Math.PI * 2); ctx.stroke();
    circ(ctx, d.x + d.r * 0.66, d.y - d.r * 0.66, 11, '#ffd94d');
    text(ctx, '✓', d.x + d.r * 0.66, d.y - d.r * 0.66 + 1, 14, '#3a2c08');
  }
  // hint pulse
  if (state.hintPulse && t < state.hintPulse.until) {
    const d = sc.diffs.find((x) => x.id === state.hintPulse.id);
    if (d) {
      const phase = (t * 1.6) % 1;
      ctx.strokeStyle = `rgba(122,224,212,${0.95 - phase * 0.6})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (0.7 + phase * 0.7), 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(122,224,212,0.9)';
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.92, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // ripples + floaters belonging to this panel
  for (const r of state.ripples) {
    if (r.panel !== variant) continue;
    const age = t - r.t;
    if (age > 0.7) continue;
    const a = 1 - age / 0.7;
    if (r.kind === 'wrong') {
      ctx.strokeStyle = `rgba(255,110,110,${a})`; ctx.lineWidth = 4; ctx.lineCap = 'round';
      const s = 11 + age * 14;
      line(ctx, r.x - s, r.y - s, r.x + s, r.y + s, `rgba(255,110,110,${a})`, 4);
      line(ctx, r.x + s, r.y - s, r.x - s, r.y + s, `rgba(255,110,110,${a})`, 4);
    } else {
      ctx.strokeStyle = `rgba(255,255,255,${a * 0.8})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(r.x, r.y, 12 + age * 34, 0, Math.PI * 2); ctx.stroke();
    }
  }
  for (const f of state.floaters) {
    if (f.panel !== variant) continue;
    const age = t - f.t;
    if (age > 1.15) continue;
    ctx.globalAlpha = 1 - age / 1.15;
    text(ctx, f.text, f.x, f.y - age * 34, 21, f.colour);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  rr(ctx, px, PANEL.y, PANEL.w, PANEL.h, 18);
  ctx.strokeStyle = 'rgba(255,240,210,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, variant === 0 ? 'ORIGINAL' : 'ALTERED', px + 64, PANEL.y + 22, 13,
    'rgba(255,246,224,0.92)', 'center', 700);
}

function drawHud(ctx, state, t, hoverId) {
  const sc = scene(state);
  text(ctx, 'Lantern & Lens', 24, 26, 24, '#ffe9a8', 'left', 800);
  text(ctx, `${sc.sub}`, 24, 50, 14, 'rgba(230,235,255,0.75)', 'left', 500);
  // centre cluster: remaining counter is the star
  const left = remaining(state);
  rr(ctx, 470, 10, 340, 54, 14);
  ctx.fillStyle = 'rgba(24,28,52,0.88)'; ctx.fill();
  ctx.strokeStyle = sc.accent; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `${state.found.size} / ${sc.diffs.length} found`, 556, 37, 20, '#f2ecd9');
  circ(ctx, 668, 37, 21, left === 0 ? '#7ae0a0' : sc.accent);
  text(ctx, String(left), 668, 38, 22, '#1c2138', 'center', 800);
  text(ctx, left === 1 ? 'to go' : 'to go', 724, 37, 16, 'rgba(230,235,255,0.85)');
  // score / timer / streak
  const urgent = state.timeLeft <= 30 && state.screen === 'playing';
  text(ctx, `⏱ ${fmtTime(Math.max(0, state.timeLeft))}`, 914, 24, 19,
    urgent && Math.sin(t * 6) > 0 ? '#ff9d9d' : '#f2ecd9', 'right', 700);
  text(ctx, `Score ${state.score}`, 914, 48, 15, 'rgba(230,235,255,0.85)', 'right', 600);
  if (state.streak >= 2) {
    text(ctx, `🔥 streak ×${state.streak}`, 330, 37, 18, '#ffb37a', 'left', 700);
  }
  for (const btn of buttonsFor(state)) {
    if (btn.y < 70) drawButton(ctx, btn, sc.accent, btn.id === hoverId);
  }
  // overall progress bar
  const done = totalFound(state);
  rr(ctx, 24, 72, 1232, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  if (done > 0) {
    rr(ctx, 24, 72, Math.max(12, (1232 * done) / TOTAL_DIFFS), 10, 5);
    ctx.fillStyle = sc.accent; ctx.fill();
  }
  text(ctx, `${done}/${TOTAL_DIFFS}`, 1256, 77, 12, 'rgba(230,235,255,0.8)', 'right', 700);
}

function drawFooter(ctx, state, t) {
  const msg = t < state.messageUntil ? state.message : '';
  if (msg) text(ctx, msg, 640, 656, 19, '#ffe9a8');
  text(ctx,
    'Click either picture where they differ  ·  wrong click −50 pts, −5s  ·  H help · M mute · R restart · 1–3 scenes',
    640, 690, 15, 'rgba(220,228,255,0.72)', 'center', 500);
}

function overlayCard(ctx, w, h) {
  ctx.fillStyle = 'rgba(10,12,28,0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = (VIEW.w - w) / 2, y = (VIEW.h - h) / 2;
  rr(ctx, x, y, w, h, 24);
  ctx.fillStyle = 'rgba(26,31,58,0.97)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.65)'; ctx.lineWidth = 2.4; ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, state, t, hoverId) {
  // backdrop: a quiet night sky over low hills; the cards carry the scenes
  const rng = mulberry32(state.seed * 97 + 5);
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, '#141b3d'); bg.addColorStop(0.7, '#27356b'); bg.addColorStop(1, '#1d4232');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  for (let i = 0; i < 150; i++) {
    ctx.globalAlpha = 0.3 + rng() * 0.7;
    circ(ctx, rng() * VIEW.w, rng() * 520, 0.8 + rng() * 1.8, '#ffffff');
  }
  ctx.globalAlpha = 1;
  glow(ctx, 1152, 84, 90, 'rgba(255,240,190,0.25)');
  circ(ctx, 1152, 84, 30, '#f7ead0');
  circ(ctx, 1168, 74, 26, '#1a2250');
  ell(ctx, 180, 790, 520, 190, '#1c352f');
  ell(ctx, 1120, 810, 560, 210, '#17302a');
  pine(ctx, 70, 700, 1.6, '#14291f'); pine(ctx, 1216, 706, 1.5, '#14291f');
  pine(ctx, 150, 716, 1.1, '#17352e'); pine(ctx, 1140, 720, 1.05, '#17352e');
  lantern(ctx, 140, 104 + Math.sin(t * 1.4) * 4, '#ffd97a', 1.15);
  lantern(ctx, 212, 150 - Math.sin(t * 1.4) * 3, '#7ae0d4', 0.8);
  text(ctx, 'LANTERN & LENS', 640, 92, 64, '#ffe9a8', 'center', 800);
  text(ctx, 'a spot-the-difference hunt in three painted scenes', 640, 140, 21, '#dfe6ff', 'center', 500);
  text(ctx, 'Two pictures, a handful of quiet lies. Click every place they disagree — in either panel.',
    640, 176, 17, 'rgba(220,228,255,0.85)', 'center', 500);
  SCENES.forEach((s, i) => {
    const x = 140 + i * 348, y = 238, w = 312, h = 238;
    const hover = hoverId === `level${i}`;
    ctx.save();
    rr(ctx, x, y, w, h - 52, 16); ctx.clip();
    ctx.translate(x, y); ctx.scale(w / PANEL.w, (h - 52) / PANEL.h);
    drawScene(ctx, s.id, 0, state.seed, t);
    ctx.restore();
    rr(ctx, x, y, w, h, 16);
    ctx.strokeStyle = hover ? s.accent : 'rgba(255,240,210,0.4)';
    ctx.lineWidth = hover ? 3.4 : 2; ctx.stroke();
    ctx.fillStyle = 'rgba(20,24,48,0.92)';
    ctx.fillRect(x + 2, y + h - 52, w - 4, 50);
    text(ctx, `${i + 1}. ${s.name}`, x + w / 2, y + h - 36, 19, '#f2ecd9');
    text(ctx, `${s.diffs.length} differences`, x + w / 2, y + h - 15, 14, s.accent);
  });
  for (const btn of buttonsFor(state)) {
    if (btn.id === 'start') drawButton(ctx, btn, '#ffd97a', btn.id === hoverId);
  }
  text(ctx, 'Enter to start · 1–3 jump to a scene · H help · M mute', 640, 606, 16,
    'rgba(220,228,255,0.8)', 'center', 500);
  text(ctx, 'Wrong clicks cost 50 points and 5 seconds. Three hints per scene. Streaks pay extra.',
    640, 636, 15, 'rgba(220,228,255,0.65)', 'center', 500);
}

function drawHelp(ctx, state, hoverId) {
  const { x, y } = overlayCard(ctx, 720, 520);
  text(ctx, 'How to play', 640, y + 52, 36, '#ffe9a8', 'center', 800);
  const lines = [
    ['👀  Compare', 'The left picture is the original; the right one has been altered.'],
    ['🖱  Click', 'Click a difference in EITHER panel. A gold ring marks it on both.'],
    ['🔥  Streaks', 'Finds in a row pay +25 more each time. A wrong click breaks the streak.'],
    ['⏱  Clock', 'Four minutes per scene. Wrong clicks also steal 5 seconds.'],
    ['💡  Hints', 'Three per scene (−30 pts): a teal pulse rings one remaining difference.'],
    ['⌨  Keys', 'H help · M mute · R restart scene · Space/Enter continue · 1–3 scenes'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 116 + i * 56;
    text(ctx, head, x + 56, ly, 19, '#ffd97a', 'left', 700);
    text(ctx, body, x + 200, ly, 16.5, '#e6ebff', 'left', 500);
  });
  for (const btn of buttonsFor(state)) {
    if (btn.id === 'closeHelp') drawButton(ctx, btn, '#ffd97a', btn.id === hoverId);
  }
}

function drawEndCard(ctx, state, hoverId, t) {
  const sc = scene(state);
  if (state.screen === 'levelComplete') {
    const { y } = overlayCard(ctx, 620, 420);
    const stat = state.levelStats[state.levelStats.length - 1];
    text(ctx, 'Scene complete!', 640, y + 66, 42, '#ffe9a8', 'center', 800);
    text(ctx, `${sc.name} — every lie found.`, 640, y + 116, 19, '#dfe6ff');
    text(ctx, `Time bonus  +${stat ? stat.timeBonus : 0}`, 640, y + 168, 21, '#7ae0a0');
    text(ctx, `Score  ${state.score}`, 640, y + 208, 26, '#f2ecd9', 'center', 700);
    text(ctx, `Next: ${SCENES[state.level + 1].name} · ${SCENES[state.level + 1].diffs.length} differences`,
      640, y + 252, 17, 'rgba(220,228,255,0.85)');
    for (const btn of buttonsFor(state)) drawButton(ctx, btn, sc.accent, btn.id === hoverId);
  } else if (state.screen === 'timeUp') {
    const { y } = overlayCard(ctx, 620, 420);
    text(ctx, 'The lanterns dim…', 640, y + 66, 42, '#ffb37a', 'center', 800);
    text(ctx, `Time ran out in ${sc.name} with ${remaining(state)} still hiding.`,
      640, y + 122, 19, '#dfe6ff');
    text(ctx, `Score  ${state.score}`, 640, y + 180, 26, '#f2ecd9', 'center', 700);
    text(ctx, 'The scene resets; your score and earlier scenes stay.', 640, y + 228, 16,
      'rgba(220,228,255,0.8)');
    for (const btn of buttonsFor(state)) drawButton(ctx, btn, sc.accent, btn.id === hoverId);
  } else if (state.screen === 'victory') {
    const rng = mulberry32(state.seed * 31 + 7);
    for (let i = 0; i < 90; i++) {
      const x = rng() * VIEW.w, yy = rng() * VIEW.h;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i));
      circ(ctx, x, yy, 1.6 + rng() * 2.4, ['#ffd97a', '#7ae0d4', '#ff8ac2', '#9ad7ff'][i % 4]);
    }
    ctx.globalAlpha = 1;
    const { y } = overlayCard(ctx, 700, 540);
    text(ctx, '🏆  Master of the Lens', 640, y + 62, 44, '#ffe9a8', 'center', 800);
    text(ctx, `All ${TOTAL_DIFFS} differences found across three scenes.`, 640, y + 112, 19, '#dfe6ff');
    state.levelStats.forEach((s, i) => {
      text(ctx, `${s.name}`, 470, y + 168 + i * 42, 19, '#f2ecd9', 'left', 600);
      text(ctx, `${s.found}/${s.total} · bonus +${s.timeBonus}`, 810, y + 168 + i * 42, 18,
        '#7ae0a0', 'right', 600);
    });
    const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
    text(ctx, `Final score  ${state.score}`, 640, y + 322, 32, '#ffe9a8', 'center', 800);
    text(ctx, `Best streak ×${state.bestStreak} · mistakes ${state.mistakes} · hints used ${state.hintsUsed} · time ${mins}:${String(secs).padStart(2, '0')}`,
      640, y + 366, 17, 'rgba(220,228,255,0.9)');
    const grade = state.mistakes === 0 && state.hintsUsed === 0 ? 'Flawless eye — not one wrong click.'
      : state.score >= 3200 ? 'A truly sharp eye.'
      : state.score >= 2600 ? 'Keen and careful.'
      : 'Every lie found — that is what counts.';
    text(ctx, grade, 640, y + 404, 18, '#ffd97a');
    for (const btn of buttonsFor(state)) drawButton(ctx, btn, '#ffd97a', btn.id === hoverId);
  }
}

export function render(ctx, state, t, hoverId) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#171c38'); g.addColorStop(1, '#10142a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  if (state.screen === 'title') {
    drawTitle(ctx, state, t, hoverId);
    return;
  }
  drawHud(ctx, state, t, hoverId);
  drawPanel(ctx, state, 0, PANEL.leftX, t);
  drawPanel(ctx, state, 1, PANEL.rightX, t);
  drawFooter(ctx, state, t);
  if (state.screen === 'paused') {
    const { y } = overlayCard(ctx, 520, 380);
    text(ctx, 'Paused', 640, y + 72, 44, '#ffe9a8', 'center', 800);
    text(ctx, 'The pictures wait, patiently.', 640, y + 122, 18, '#dfe6ff');
    for (const btn of buttonsFor(state)) {
      if (btn.y > 70) drawButton(ctx, btn, '#ffd97a', btn.id === hoverId);
    }
  } else if (state.screen === 'help') {
    drawHelp(ctx, state, hoverId);
  } else if (['levelComplete', 'victory', 'timeUp'].includes(state.screen)) {
    drawEndCard(ctx, state, hoverId, t);
  }
}
