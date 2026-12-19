import { fmtV } from './util.js';
import { peek, peekArt, bgFile, rankFile, medalFile, avatarFile, LOGO } from './assets.js';

export const TR = 0.65;
const C = { crimson: '#e11d48', crimsonHi: '#ff5c7a', violet: '#8b5cf6', violetHi: '#b794ff', text: '#f2eef7', text2: '#c4bccf', muted: '#8c8499', line: 'rgba(236,226,255,.16)' };
const DISPLAY = 'Cinzel, "Palatino Linotype", Georgia, serif';
const UI = 'Inter, "Segoe UI", system-ui, sans-serif';
const PROTECT = /ReapeR|LegioN|Reaper Souls|xGrandReapeR|Newly Claimed|Graveyard Guest|Crypt Regular|Soulbound|Warden of the Veil/;
const caps = (t) => { t = String(t); return PROTECT.test(t) ? t : t.toUpperCase(); };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (p) => 1 - Math.pow(1 - clamp(p), 3);
const rnd = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const PAL = {
  key: ['#3b0a1c', '#1e0b3d'], gates: ['#2a0a22', '#10102e'], time: ['#0c1030', '#2b0b2e'], chat: ['#1c0b36', '#3a0a1c'], souls: ['#2f0a2a', '#0e0a2e'],
  rank: ['#35091d', '#170a3a'], boss: ['#40081a', '#120a2a'], bounty: ['#2e0a1c', '#1a0a3a'], casino: ['#3a0a2c', '#0d0a30'], streak: ['#45091a', '#1a0a30'],
  achievements: ['#240a3c', '#3a0a1c'], legion: ['#1a0a3a', '#40081f'], finale: ['#3a0a2a', '#170a40'], raids: ['#3d0a14', '#0e0a2a'], rewards: ['#2c0a3a', '#3a0a18'],
};

export function slideDur(s) { return s.boards || s.heat || s.ranks || s.list || s.medals ? 8.5 : 6.5; }
export function timeline(slides, endCard) {
  const items = slides.map(s => ({ s, dur: slideDur(s) }));
  if (endCard) items.push({ s: { key: '_end', bg: 'finale' }, dur: 3 });
  let t = 0;
  for (const it of items) { it.start = t; t += it.dur; }
  return { items, total: t };
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
let MINPX = 0;
function setFont(c, px, w = 400, fam = UI, ls = 0) { px = Math.max(px, MINPX); c.font = `${w} ${Math.round(px * 10) / 10}px ${fam}`; c.letterSpacing = ls + 'px'; }
function chromeFill(c, y, size) {
  const g = c.createLinearGradient(0, y - size * .85, 0, y + size * .2);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.34, '#e4e1ec'); g.addColorStop(.58, '#9a93a8'); g.addColorStop(1, '#f3f1f7');
  return g;
}
function wrap(c, text, maxW) {
  const out = []; let cur = '';
  for (const w of String(text).split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur);
  return out;
}
function fitText(c, text, px, w, weight, fam, minPx, ls = 0) {
  let p = px; setFont(c, p, weight, fam, ls);
  while (c.measureText(text).width > w && p > minPx) { p -= 2; setFont(c, p, weight, fam, ls); }
  return p;
}
function cover(c, img, x, y, w, h, zoom = 1, dx = 0, dy = 0) {
  const r = Math.max(w / img.width, h / img.height) * zoom, sw = w / r, sh = h / r;
  c.drawImage(img, (img.width - sw) / 2 - dx / r, (img.height - sh) / 2 - dy / r, sw, sh, x, y, w, h);
}

const blurCache = new Map();
function blurred(img, key) {
  if (blurCache.has(key)) return blurCache.get(key);
  const s = document.createElement('canvas'); s.width = 96; s.height = Math.max(2, Math.round(96 * img.height / img.width));
  const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, s.width, s.height);
  const big = document.createElement('canvas'); big.width = 480; big.height = Math.round(480 * s.height / s.width);
  const b = big.getContext('2d'); b.filter = 'blur(2px)'; b.drawImage(s, 0, 0, big.width, big.height);
  blurCache.set(key, big);
  return big;
}

function background(c, W, H, key, vert, local, dur, reduced) {
  const img = peekArt(bgFile(key, vert)) || peekArt(bgFile(key, !vert));
  const p = reduced ? 0.5 : clamp(local / dur);
  if (img) cover(c, img, 0, 0, W, H, 1 + .08 * p, (p - .5) * W * .015, 0);
  else {
    const [a, b] = PAL[key] || PAL.key;
    c.fillStyle = '#060509'; c.fillRect(0, 0, W, H);
    const k = [...key].reduce((s, ch) => s + ch.charCodeAt(0), 0);
    const x1 = W * (.2 + (k % 5) * .12), x2 = W * (.8 - (k % 3) * .15);
    let g = c.createRadialGradient(x1 + (p - .5) * W * .04, H * .75, 0, x1, H * .75, Math.max(W, H) * .75); g.addColorStop(0, a); g.addColorStop(1, 'rgba(6,5,9,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(x2, H * .2, 0, x2, H * .2, Math.max(W, H) * .7); g.addColorStop(0, b); g.addColorStop(1, 'rgba(6,5,9,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  return img;
}
function scrim(c, W, H, vert, strong) {
  const g = vert ? c.createLinearGradient(0, H, 0, 0) : c.createLinearGradient(0, 0, W, 0);
  const a = strong ? .86 : .74;
  g.addColorStop(0, `rgba(6,5,9,${a})`); g.addColorStop(.5, `rgba(6,5,9,${a * .55})`); g.addColorStop(1, 'rgba(6,5,9,.12)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.62)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}
function fog(c, W, H, t, reduced) {
  c.save(); c.globalCompositeOperation = 'screen';
  for (let i = 0; i < 3; i++) {
    const x = W * (.15 + i * .32) + (reduced ? 0 : Math.sin(t * .11 + i * 2.1) * W * .12), y = H * (.62 + i * .1) + (reduced ? 0 : Math.cos(t * .09 + i) * H * .03), r = Math.max(W, H) * (.5 + i * .08);
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i === 1 ? 'rgba(139,92,246,.13)' : 'rgba(225,29,72,.10)'); g.addColorStop(.6, 'rgba(120,90,180,.04)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  c.restore();
}
function embers(c, W, H, t, u, reduced, count = 46) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const sp = (18 + rnd(i, 1) * 46) * u, off = rnd(i, 2) * H * 1.2, span = H * 1.15;
    const y = H + 20 * u - ((reduced ? 0 : t * sp) + off) % span, x = rnd(i, 3) * W + (reduced ? 0 : Math.sin(t * (.4 + rnd(i, 4)) + i) * 28 * u);
    const sz = (1.2 + rnd(i, 5) * 3) * u, fl = reduced ? .8 : .55 + .45 * Math.sin(t * (2 + rnd(i, 6) * 3) + i);
    const col = rnd(i, 7) > .45 ? '255,61,94' : '183,148,255';
    const g = c.createRadialGradient(x, y, 0, x, y, sz * 5); g.addColorStop(0, `rgba(${col},${.9 * fl})`); g.addColorStop(.3, `rgba(${col},${.25 * fl})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(x - sz * 5, y - sz * 5, sz * 10, sz * 10);
  }
  c.restore();
}
function glass(c, x, y, w, h, bgImg, key, W, H, u, a = 1) {
  c.save(); c.globalAlpha = a; roundRect(c, x, y, w, h, 28 * u); c.save(); c.clip();
  if (bgImg) { const b = blurred(bgImg, key + W); c.drawImage(b, 0, 0, W, H); }
  c.fillStyle = 'rgba(9,6,15,.72)'; c.fillRect(x, y, w, h);
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(.25, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, y, w, h);
  c.restore();
  roundRect(c, x, y, w, h, 28 * u); c.strokeStyle = C.line; c.lineWidth = 1.5 * u; c.stroke();
  c.fillStyle = C.crimson; c.shadowColor = C.crimson; c.shadowBlur = 16 * u; roundRect(c, x + 26 * u, y - 1.5 * u, 120 * u, 3 * u, 2 * u); c.fill();
  c.restore();
}
function ring(c, cx, cy, r, u) {
  const g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, '#8f889c'); g.addColorStop(.7, C.crimson); g.addColorStop(1, C.violet);
  c.save(); c.lineWidth = 5 * u; c.strokeStyle = g; c.shadowColor = 'rgba(225,29,72,.6)'; c.shadowBlur = 24 * u; c.beginPath(); c.arc(cx, cy, r + 3 * u, 0, Math.PI * 2); c.stroke(); c.restore();
}
function portrait(c, o, cx, cy, r, u) {
  c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
  const img = o.logo ? peek(LOGO) : (o.picture && peek(o.picture)) || peekArt(o.avatar ? avatarFile(o.avatar) : null);
  if (img) cover(c, img, cx - r, cy - r, r * 2, r * 2);
  else {
    const g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, '#3a1230'); g.addColorStop(1, '#1b1040'); c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2);
    setFont(c, r * .8, 700, DISPLAY); c.fillStyle = C.violetHi; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(o.name || o.title || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?', cx, cy + r * .04);
  }
  c.restore();
  ring(c, cx, cy, r, u);
}
function emblem(c, file, cx, cy, size, t, glowCol = C.crimson, u = 1, spin = false) {
  const img = peekArt(file);
  c.save();
  const g = c.createRadialGradient(cx, cy, size * .1, cx, cy, size * .75); g.addColorStop(0, glowCol === C.crimson ? 'rgba(225,29,72,.35)' : 'rgba(139,92,246,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(cx - size, cy - size, size * 2, size * 2);
  if (img) {
    c.globalCompositeOperation = 'screen'; const bob = spin ? Math.sin(t * 1.1) * size * .012 : 0;
    c.drawImage(img, cx - size / 2, cy - size / 2 + bob, size, size);
  } else {
    c.strokeStyle = C.line; c.lineWidth = 3 * u; c.beginPath(); c.arc(cx, cy, size * .32, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(cx, cy, size * .22, 0, Math.PI * 2); c.stroke();
  }
  c.restore();
}

function valText(fmt, v, p, text) {
  if (fmt === 'text') return String(v);
  if (fmt === 'pos') return fmtV('pos', v);
  const shown = fmt === 'sn' || fmt === 'n' || fmt === 'h' || fmt === 'n1' ? v * p : v;
  if (fmt === 'h' || fmt === 'n1') return fmtV('h', p >= 1 ? v : Math.round(shown * 10) / 10);
  return fmtV(fmt, p >= 1 ? v : Math.round(shown));
}

function makeBlocks(c, s, w, u, f, vert, local, W) {
  const B = [];
  const pad = (px) => px * u * f;
  if (s.kicker) B.push({ h: pad(46), draw(x, y) { c.fillStyle = C.crimson; c.fillRect(x, y + pad(13), pad(34), pad(3)); setFont(c, pad(18), 600, UI, pad(5)); c.fillStyle = C.crimsonHi; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(caps(s.kicker), x + pad(48), y + pad(21)); } });
  if (s.title) {
    const px0 = (s.hero || s.stats && !s.rank ? 46 : 58) * u * f; const px = fitText(c, s.title, px0, w, 700, DISPLAY, 26 * u * f, pad(1.5));
    const lines = (setFont(c, px, 700, DISPLAY, pad(1.5)), wrap(c, s.title, w)).slice(0, 2);
    B.push({ h: lines.length * px * 1.14 + pad(10), draw(x, y) { setFont(c, px, 700, DISPLAY, pad(1.5)); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; lines.forEach((l, i) => { const yy = y + px * (.95 + i * 1.14); c.fillStyle = chromeFill(c, yy, px); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = pad(14); c.fillText(l, x, yy); c.shadowBlur = 0; }); } });
  }
  if (s.hero) {
    const hv = s.hero, ls = pad(2); let px = (vert ? 170 : 156) * u * f; const maxTxt = valText(hv.fmt, hv.value, 1); px = fitText(c, maxTxt, px, w, 800, DISPLAY, 40 * u, ls);
    B.push({ h: px * 1.05 + (hv.unit ? pad(40) : 0), draw(x, y, tl) {
      const p = ease((tl - .3) / 1.7); setFont(c, px, 800, DISPLAY, ls); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      const yy = y + px * .88; c.save(); c.shadowColor = 'rgba(225,29,72,.55)'; c.shadowBlur = pad(46); c.fillStyle = chromeFill(c, yy, px); c.fillText(valText(hv.fmt, hv.value, p), x, yy); c.restore();
      if (hv.unit) { setFont(c, pad(21), 600, UI, pad(4)); c.fillStyle = C.text2; c.fillText(caps(String(hv.unit)), x + pad(4), y + px * 1.05 + pad(26)); }
    } });
  }
  if (s.sub) {
    const px = pad(27); setFont(c, px, 400, UI); const lines = wrap(c, s.sub, w).slice(0, 3);
    B.push({ h: lines.length * px * 1.4 + pad(8), draw(x, y) { setFont(c, px, 400, UI); c.fillStyle = C.text2; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; lines.forEach((l, i) => c.fillText(l, x, y + px * (1 + i * 1.4))); } });
  }
  if (s.flags) B.push({ h: pad(46), draw(x, y) { let xx = x; setFont(c, pad(15), 600, UI, pad(2)); s.flags.forEach(fl => { const tw = c.measureText(caps(fl)).width + pad(28); c.strokeStyle = C.line; c.lineWidth = pad(1.5); roundRect(c, xx, y + pad(4), tw, pad(32), pad(16)); c.stroke(); c.fillStyle = C.violetHi; c.textBaseline = 'middle'; c.fillText(caps(fl), xx + pad(14), y + pad(21)); xx += tw + pad(10); }); } });
  if (s.stats && s.stats.length) {
    const n = s.stats.length, cols = (n <= 3 && w / u > 440) ? n : 2, rows = Math.ceil(n / cols), gap = pad(14), cw = (w - gap * (cols - 1)) / cols, ch = pad(92);
    B.push({ h: rows * ch + (rows - 1) * gap + pad(10), draw(x, y, tl) {
      s.stats.forEach((st, i) => {
        const cx = x + (i % cols) * (cw + gap), cy = y + Math.floor(i / cols) * (ch + gap), p = ease((tl - .5 - i * .1) / 1.2);
        roundRect(c, cx, cy, cw, ch, pad(14)); c.fillStyle = 'rgba(255,255,255,.045)'; c.fill(); c.strokeStyle = C.line; c.lineWidth = pad(1.2); c.stroke();
        setFont(c, pad(15), 600, UI, pad(2.2)); c.fillStyle = '#a79fb5'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(caps(String(st.label) + (st.fmt === 'text' && st.note ? '  ' + st.note : '')), cx + pad(18), cy + pad(28), cw - pad(30));
        const txt = st.fmt === 'text' ? String(st.value) : valText(st.fmt, st.value, p) + (st.fmt === 'pos' && st.of ? '' : '');
        const note = st.fmt === 'text' ? null : (st.note || (st.fmt === 'pos' && st.of ? `of ${st.of}` : st.text));
        const px = fitText(c, txt, pad(st.fmt === 'text' ? 30 : 38), cw - pad(36) - (note ? pad(64) : 0), 700, DISPLAY, 16 * u, pad(.5));
        c.fillStyle = chromeFill(c, cy + pad(70), px); c.fillText(txt, cx + pad(18), cy + pad(70), cw - pad(36) - (note ? pad(64) : 0));
        if (note) { setFont(c, pad(16), 500, UI); c.fillStyle = C.text2; c.textAlign = 'right'; c.fillText(String(note), cx + cw - pad(16), cy + pad(70), pad(60)); c.textAlign = 'left'; }
      });
    } });
  }
  if (s.medals && s.medals.length) {
    const list = s.medals.slice(0, 6), cols = 3, gap = pad(14), cw = (w - gap * 2) / 3, ms = pad(104), rh = ms + pad(74), rows = Math.ceil(list.length / cols);
    B.push({ h: rows * rh, draw(x, y, tl) {
      list.forEach((m, i) => {
        const cx = x + (i % cols) * (cw + gap) + cw / 2, cy = y + Math.floor(i / cols) * rh, p = ease((tl - .5 - i * .14) / .8);
        c.save(); c.globalAlpha *= p; const img = peekArt(medalFile(m.medal));
        if (img) { c.globalCompositeOperation = 'screen'; c.drawImage(img, cx - ms / 2, cy + (1 - p) * pad(14), ms, ms); } else { c.fillStyle = C.violet; c.globalAlpha *= .3; c.beginPath(); c.arc(cx, cy + ms / 2, ms * .38, 0, Math.PI * 2); c.fill(); }
        c.restore(); c.save(); c.globalAlpha *= p; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; setFont(c, pad(16.5), 600, UI); c.fillStyle = C.text;
        const lines = wrap(c, m.title, cw - pad(8)).slice(0, 2); lines.forEach((l, k) => c.fillText(l, cx, cy + ms + pad(24) + k * pad(20)));
        if (m.rarity != null) { setFont(c, pad(13.5), 500, UI); c.fillStyle = C.violetHi; c.fillText(`${m.rarity}% own it`, cx, cy + ms + pad(24) + lines.length * pad(20) + pad(4)); }
        c.restore();
      });
    } });
  }
  if (s.list && s.list.length) {
    const rows = s.list.slice(0, 5), rh = pad(62), max = Math.max(...rows.map(r => r.value), 1);
    B.push({ h: (s.list_label ? pad(34) : 0) + rows.length * rh, draw(x, y, tl) {
      let yy = y; if (s.list_label) { setFont(c, pad(14), 600, UI, pad(3)); c.fillStyle = C.muted; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(caps(s.list_label), x, yy + pad(20)); yy += pad(34); }
      rows.forEach((r, i) => {
        const p = ease((tl - .5 - i * .13) / .7), ry = yy + i * rh;
        c.save(); c.globalAlpha *= p; c.translate((1 - p) * -pad(24), 0);
        roundRect(c, x, ry + pad(4), w, rh - pad(10), pad(12)); c.fillStyle = 'rgba(255,255,255,.04)'; c.fill();
        const bw = (w - pad(2)) * clamp(r.value / max) * p; if (bw > 0) { roundRect(c, x, ry + pad(4), Math.max(bw, pad(12)), rh - pad(10), pad(12)); const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(225,29,72,.38)'); g.addColorStop(1, 'rgba(139,92,246,.18)'); c.fillStyle = g; c.fill(); }
        setFont(c, pad(20), 700, DISPLAY); c.fillStyle = C.muted; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), x + pad(26), ry + rh / 2);
        let nx = x + pad(56);
        if (r.avatar || r.picture) { portrait(c, r, x + pad(68), ry + rh / 2, pad(19), u * f * .45); nx = x + pad(100); }
        setFont(c, pad(24), 700, DISPLAY); const vw = c.measureText(fmtV('n', r.value)).width; setFont(c, pad(24), 600, UI); c.fillStyle = C.text; c.textAlign = 'left'; c.fillText(r.name, nx, ry + rh / 2, w - (nx - x) - vw - pad(40));
        setFont(c, pad(24), 700, DISPLAY); c.fillStyle = C.text; c.textAlign = 'right'; c.fillText(fmtV('n', r.value), x + w - pad(18), ry + rh / 2);
        c.restore();
      });
    } });
  }
  if (s.heat) {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], mx = Math.max(1, ...s.heat.flat()), lw = pad(48), cw = (w - lw) / 24, chh = pad(30);
    B.push({ h: 7 * chh + pad(40), draw(x, y, tl) {
      const p = ease((tl - .4) / 1.2); setFont(c, pad(13), 500, UI); c.fillStyle = C.muted; c.textBaseline = 'middle';
      for (let d = 0; d < 7; d++) { c.textAlign = 'left'; c.fillStyle = C.muted; setFont(c, pad(13), 500, UI); c.fillText(days[d], x, y + d * chh + chh / 2); for (let hh = 0; hh < 24; hh++) { const v = s.heat[d][hh] / mx * p; roundRect(c, x + lw + hh * cw + 1, y + d * chh + 1.5, cw - 2.5, chh - 3, pad(4)); c.fillStyle = v < .02 ? 'rgba(255,255,255,.04)' : `rgba(${Math.round(139 + (225 - 139) * v)},${Math.round(92 - 63 * v)},${Math.round(246 - 174 * v)},${.25 + .75 * v})`; c.fill(); } }
      c.textAlign = 'center'; c.fillStyle = C.muted; setFont(c, pad(13), 500, UI); [0, 6, 12, 18, 23].forEach(hh => c.fillText(hh === 0 ? '12a' : hh === 12 ? '12p' : hh < 12 ? hh + 'a' : (hh - 12) + 'p', x + lw + hh * cw + cw / 2, y + 7 * chh + pad(18)));
    } });
  }
  if (s.boards) {
    const cols = vert ? 2 : 3, n = s.boards.length, gap = pad(vert ? 18 : 24), cw = (w - gap * (cols - 1)) / cols, bh = pad(vert ? 232 : 240), rowsN = Math.ceil(n / cols);
    B.push({ h: rowsN * bh, draw(x, y, tl) {
      s.boards.forEach((bd, i) => {
        const col = i % cols, row = Math.floor(i / cols), bx = x + col * (cw + gap), by = y + row * bh + pad(18), p = ease((tl - .4 - i * .12) / .7);
        c.save(); c.globalAlpha *= p; c.translate(0, (1 - p) * pad(14));
        setFont(c, pad(14), 600, UI, pad(3)); c.fillStyle = C.crimsonHi; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(caps(bd.label), bx, by);
        c.fillStyle = C.line; c.fillRect(bx, by + pad(10), cw, pad(1.5));
        bd.rows.slice(0, 5).forEach((r, k) => { const ry = by + pad(40) + k * pad(34); setFont(c, pad(15), 700, DISPLAY); c.fillStyle = C.muted; c.textAlign = 'left'; c.fillText(String(k + 1), bx, ry);
          setFont(c, pad(vert ? 17 : 19), 600, UI); c.fillStyle = C.text; c.fillText(r.name, bx + pad(24), ry, cw - pad(vert ? 92 : 130));
          setFont(c, pad(vert ? 15 : 18), 700, DISPLAY); c.fillStyle = C.text2; c.textAlign = 'right'; c.fillText(bd.unit === 'h' ? fmtV('h', r.value) + ' h' : fmtV('n', r.value), bx + cw, ry); });
        c.restore();
      });
    } });
  }
  if (s.ranks) {
    const n = s.ranks.length, cols = vert ? 4 : 8, rows = Math.ceil(n / cols), gap = pad(12), cw = (w - gap * (cols - 1)) / cols, ch = pad(vert ? 262 : 280);
    B.push({ h: rows * ch, draw(x, y, tl) {
      s.ranks.forEach((r, i) => { const col = i % cols, row = Math.floor(i / cols), rx = x + col * (cw + gap), ry = y + row * ch, p = ease((tl - .4 - i * .1) / .7), q = ease((tl - .6 - i * .1) / 1.2);
        c.save(); c.globalAlpha *= p; c.translate(0, (1 - p) * pad(18));
        const es = Math.min(cw * .95, pad(150)), img = peekArt(rankFile(r.slug));
        if (img) { c.save(); c.globalCompositeOperation = 'screen'; c.drawImage(img, rx + (cw - es) / 2, ry, es, es); c.restore(); } else { c.fillStyle = 'rgba(139,92,246,.18)'; c.beginPath(); c.arc(rx + cw / 2, ry + es / 2, es * .36, 0, Math.PI * 2); c.fill(); }
        c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const txt = fmtV('n', Math.round(r.count * q)), vp = fitText(c, txt, pad(46), cw, 800, DISPLAY, 20 * u); c.fillStyle = chromeFill(c, ry + es + pad(48), vp); c.fillText(txt, rx + cw / 2, ry + es + pad(48));
        setFont(c, pad(14.5), 600, UI); c.fillStyle = C.text2; const nl = wrap(c, r.name, cw).slice(0, 2); nl.forEach((l, k) => c.fillText(l, rx + cw / 2, ry + es + pad(74) + k * pad(18)));
        setFont(c, pad(12.5), 500, UI); c.fillStyle = C.muted; c.fillText((r.min_hours || 0) + '+ h', rx + cw / 2, ry + es + pad(74) + nl.length * pad(18) + pad(4));
        c.restore(); });
    } });
  }
  return B;
}

function layoutPanel(c, s, W, H, u, vert, local, bgImg, key) {
  const wide = !!(s.boards || s.ranks);
  const narrow = vert && W < 600, inner = (narrow ? 30 : 48) * u, px = wide ? (narrow ? 28 : 70) * u : (vert ? (narrow ? 28 : 56) * u : 92 * u), pw = wide || vert ? W - 2 * px : Math.min(W * .52, 900 * u);
  const top = vert ? (s.rank ? H * .36 : 150 * u) : 120 * u, bottom = vert ? H - 200 * u : H - 130 * u, avail = bottom - top, innerW = pw - 2 * inner;
  const build = (f) => makeBlocks(c, s, innerW, u, f, vert, local, W);
  let f = 1, B = build(f), gap = 14 * u * f;
  let total = B.reduce((a, b) => a + b.h + gap, -gap) + 96 * u;
  if (total > avail) { f = Math.max(.55, avail / total); B = build(f); gap = 14 * u * f; total = B.reduce((a, b) => a + b.h + gap, -gap) + 96 * u; }
  const py = wide ? top + (avail - total) / 2 : (vert ? bottom - total : top + (avail - total) / 2);
  const pa = ease(local / .55);
  c.save(); c.translate(0, (1 - pa) * 20 * u); glass(c, px, py, pw, total, bgImg, key, W, H, u, pa);
  let y = py + 48 * u;
  B.forEach((b, k) => { const tl = local - .2 - k * .12, p = ease(tl / .6); c.save(); c.globalAlpha = p; c.translate(0, (1 - p) * 22 * u); b.draw(px + inner, y, Math.max(0, local - .2)); c.restore(); y += b.h + gap; });
  c.restore();
  return { px, py, pw, total };
}

function boards(c, s, W, H, u, vert, local) {
  const x0 = 70 * u + 48 * u, w = W - 140 * u - 96 * u, cols = vert ? 1 : 3, n = s.boards.length, gap = 24 * u, cw = (w - gap * (cols - 1)) / cols;
  const rowsN = Math.ceil(n / cols), bh = vert ? 200 * u : 238 * u;
  return { cols, cw, gap, bh, x0, rowsN, h: rowsN * bh + (rowsN - 1) * 10 * u };
}

function centerSlide(c, s, W, H, u, vert, local, t, reduced) {
  const cx = W / 2; let y = vert ? (W < 600 ? H * .09 : H * .2) : H * .17;
  const pa = ease(local / .7);
  const cr = (vert ? 118 : 96) * u;
  c.save(); c.globalAlpha = pa; c.translate(0, (1 - pa) * 24 * u);
  portrait(c, (s.avatar || s.picture) ? s : { logo: true }, cx, y + cr, cr, u); y += cr * 2 + 38 * u;
  const nameW = W - (vert ? 120 : 400) * u, np = fitText(c, s.title, (vert ? 100 : 108) * u, nameW, 800, DISPLAY, 36 * u, 3 * u);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; setFont(c, np, 800, DISPLAY, 3 * u);
  const k = ease((local - .25) / .7); c.save(); c.globalAlpha = k; c.shadowColor = 'rgba(225,29,72,.55)'; c.shadowBlur = 38 * u; c.fillStyle = chromeFill(c, y + np, np); c.fillText(s.title, cx, y + np * .86); c.restore();
  y += np * 1.08 + 12 * u;
  const k2 = ease((local - .45) / .7); c.save(); c.globalAlpha = k2;
  if (s.rank_name) {
    const es = (vert ? 150 : 120) * u, img = peekArt(rankFile(s.rank));
    if (img) { c.save(); c.globalCompositeOperation = 'screen'; c.drawImage(img, cx - es / 2, y, es, es); c.restore(); }
    y += img ? es : 0;
    setFont(c, 34 * u, 700, DISPLAY, 3 * u); c.fillStyle = C.crimsonHi; c.fillText(s.rank_name, cx, y + 36 * u); y += 56 * u;
  }
  if (s.sub) { setFont(c, 26 * u, 400, UI); c.fillStyle = C.text2; c.fillText(s.sub, cx, y + 26 * u, W - 160 * u); y += 46 * u; }
  c.restore();
  if (s.stats && s.stats.length) {
    const n = s.stats.length, gap = 18 * u, cw = Math.min(240 * u, (W - 160 * u - gap * (n - 1)) / n), tw = n * cw + (n - 1) * gap; let x = cx - tw / 2;
    s.stats.forEach((st, i) => { const p = ease((local - .8 - i * .12) / .8); c.save(); c.globalAlpha = p; c.translate(0, (1 - p) * 16 * u);
      roundRect(c, x, y + 14 * u, cw, 96 * u, 16 * u); c.fillStyle = 'rgba(8,6,14,.6)'; c.fill(); c.strokeStyle = C.line; c.lineWidth = 1.5 * u; c.stroke();
      setFont(c, 13.5 * u, 600, UI, 2.4 * u); c.fillStyle = C.muted; c.textAlign = 'center'; c.fillText(caps(st.label), x + cw / 2, y + 42 * u);
      const txt = valText(st.fmt, st.value, ease((local - 1 - i * .1) / 1.2)); const px = fitText(c, txt, 40 * u, cw - 24 * u, 700, DISPLAY, 20 * u); c.fillStyle = chromeFill(c, y + 92 * u, px); c.fillText(txt, x + cw / 2, y + 92 * u); c.restore(); x += cw + gap; });
  }
  if (s.hero) {
    const hv = s.hero, px = fitText(c, valText(hv.fmt, hv.value, 1), (vert ? 200 : 150) * u, W - 160 * u, 800, DISPLAY, 50 * u, 2 * u), p = ease((local - .4) / 1.7);
    c.save(); c.globalAlpha = ease((local - .3) / .6); setFont(c, px, 800, DISPLAY, 2 * u); c.textAlign = 'center'; c.shadowColor = 'rgba(225,29,72,.55)'; c.shadowBlur = 46 * u; c.fillStyle = chromeFill(c, y + px, px); c.fillText(valText(hv.fmt, hv.value, p), cx, y + px * .92);
    if (hv.unit) { c.shadowBlur = 0; setFont(c, 22 * u, 600, UI, 5 * u); c.fillStyle = C.text2; c.fillText(caps(String(hv.unit)), cx, y + px * 1.1 + 22 * u); } c.restore();
  }
  c.restore();
}

function endCard(c, W, H, u, local) {
  const logo = peek(LOGO), cx = W / 2, cy = H * .42, p = ease(local / .8), s = Math.min(W, H) * .3;
  c.save(); c.globalAlpha = p;
  if (logo) { c.shadowColor = 'rgba(225,29,72,.6)'; c.shadowBlur = 60 * u; c.save(); c.beginPath(); c.arc(cx, cy, s / 2, 0, Math.PI * 2); c.clip(); c.drawImage(logo, cx - s / 2, cy - s / 2, s, s); c.restore(); }
  c.shadowBlur = 0; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const px = fitText(c, 'ReapeR LegioN', 84 * u, W - 160 * u, 800, DISPLAY, 36 * u, 4 * u); c.fillStyle = chromeFill(c, cy + s / 2 + 90 * u, px); c.fillText('ReapeR LegioN', cx, cy + s / 2 + 90 * u);
  setFont(c, 24 * u, 500, UI, 6 * u); c.fillStyle = C.text2; c.fillText('xGrandReapeR', cx, cy + s / 2 + 140 * u);
  c.restore();
}

export function drawSlide(c, W, H, s, local, dur, T, reduced) {
  const vert = H > W * 1.1, u = vert ? W / (W < 600 ? 480 : W < 900 ? 720 : 1080) : Math.min(W / 1920, H / 1080);
  MINPX = vert ? (W < 900 ? 12 : 0) : Math.min(W, H * 1.6) * .0072;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.textAlign = 'left';
  const bg = background(c, W, H, s.bg || 'key', vert, local, dur, reduced);
  scrim(c, W, H, vert, !!s.boards || !!s.ranks || s.key === 'intro' || s.key === 'finale');
  fog(c, W, H, T, reduced); embers(c, W, H, T, u, reduced);
  if (s.key === '_end') { endCard(c, W, H, u, reduced ? 9 : local); c.restore(); return; }
  const lt = reduced ? 99 : local;
  if (s.key === 'intro' || s.key === 'finale') centerSlide(c, s, W, H, u, vert, lt, T, reduced);
  else {
    if (s.rank && !s.hero) { const es = (vert ? 520 : 620) * u; emblem(c, rankFile(s.rank), vert ? W / 2 : W * .73, vert ? H * .2 : H * .5, es, T, C.crimson, u, !reduced); }
    const info = layoutPanel(c, s, W, H, u, vert, lt, bg, s.bg || 'key');
  }
  c.restore();
}

function smoke(c, W, H, p) {
  const e = 1 - Math.abs(p * 2 - 1);
  c.save(); c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 5; i++) {
    const x = W * (-.2 + 1.4 * (p + i * .06 - .15) ), y = H * (.2 + i * .17), r = Math.max(W, H) * .34;
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(10,4,16,${.55 * e})`); g.addColorStop(.6, `rgba(30,8,40,${.25 * e})`); g.addColorStop(1, 'rgba(10,4,16,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  c.restore();
}

export function createRenderer(slides, W, H, { reduced = false, end = false } = {}) {
  const tl = timeline(slides, end);
  const prev = document.createElement('canvas'); prev.width = W; prev.height = H;
  const pc = prev.getContext('2d');
  const at = (T) => { T = clamp(T, 0, tl.total - .001); let i = 0; while (i < tl.items.length - 1 && T >= tl.items[i + 1].start) i++; return i; };
  return {
    total: tl.total, count: tl.items.length, items: tl.items, indexAt: at,
    draw(c, T) {
      const i = at(T), it = tl.items[i], local = T - it.start;
      drawSlide(c, W, H, it.s, local, it.dur, T, reduced);
      if (i > 0 && local < TR && !reduced) {
        const p = local / TR, pv = tl.items[i - 1];
        drawSlide(pc, W, H, pv.s, pv.dur, pv.dur, T, false);
        c.save(); c.globalAlpha = 1 - ease(p); const z = 1 + .05 * ease(p); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2); c.drawImage(prev, 0, 0); c.restore();
        smoke(c, W, H, p);
      }
    },
  };
}

export function slideSummary(s) {
  const parts = [s.kicker, s.title, s.hero ? `${fmtV(s.hero.fmt, s.hero.value)} ${s.hero.unit || ''}` : null, s.sub, ...(s.stats || []).map(x => `${x.label} ${fmtV(x.fmt, x.value)}`), ...(s.list || []).map(x => `${x.name} ${fmtV('n', x.value)}`), ...(s.medals || []).map(m => m.title)];
  return parts.filter(Boolean).join('. ');
}

export function drawCard(c, W, H, m) {
  const vert = H > W * 1.1, land = W > H * 1.1;
  MINPX = land ? 24 : 27;
  const u = vert ? W / 1080 : land ? Math.min(W / 1920, H / 1080) : W / 1080, T = 3.2;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  const bg = background(c, W, H, m.bg || 'finale', vert, 4, 6.5, true);
  const sc = c.createLinearGradient(0, 0, 0, H); sc.addColorStop(0, 'rgba(6,5,9,.55)'); sc.addColorStop(.5, 'rgba(6,5,9,.78)'); sc.addColorStop(1, 'rgba(6,5,9,.9)'); c.fillStyle = sc; c.fillRect(0, 0, W, H);
  fog(c, W, H, T, true); embers(c, W, H, T, u, true, 40);
  c.strokeStyle = 'rgba(236,226,255,.22)'; c.lineWidth = 2 * u; roundRect(c, 26 * u, 26 * u, W - 52 * u, H - 52 * u, 26 * u); c.stroke();
  const logo = peek(LOGO); if (logo) { c.save(); c.beginPath(); c.arc(78 * u, 78 * u, 28 * u, 0, Math.PI * 2); c.clip(); c.drawImage(logo, 50 * u, 50 * u, 56 * u, 56 * u); c.restore(); }
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; setFont(c, 19 * u, 700, DISPLAY, 3 * u); c.fillStyle = C.crimsonHi; c.fillText('ReapeR LegioN Wrapped', 124 * u, 70 * u); setFont(c, 17 * u, 500, UI, 2 * u); c.fillStyle = C.muted; c.fillText(m.range, 124 * u, 70 * u + Math.max(26 * u, MINPX * 1.3));
  const tiles = (cx, y, w, cols) => { const gap = 14 * u, cw = (w - gap * (cols - 1)) / cols, ch = (land ? 140 : vert ? 168 : 106) * u; m.tiles.forEach((t, i) => { const x = cx + (i % cols) * (cw + gap), yy = y + Math.floor(i / cols) * (ch + gap);
    roundRect(c, x, yy, cw, ch, 16 * u); c.fillStyle = 'rgba(10,7,16,.66)'; c.fill(); c.strokeStyle = C.line; c.lineWidth = 1.5 * u; c.stroke();
    setFont(c, (vert ? 17 : 14) * u, 600, UI, 2.4 * u); c.fillStyle = C.muted; c.textAlign = 'left'; c.fillText(caps(t.label), x + 20 * u, yy + (vert ? 42 : 34) * u, cw - 30 * u);
    const txt = fmtV(t.fmt, t.value), px = fitText(c, txt, (vert ? 62 : 48) * u, cw - 40 * u, 700, DISPLAY, 20 * u); c.fillStyle = chromeFill(c, yy + ch - 28 * u, px); c.fillText(txt, x + 20 * u, yy + ch - 28 * u); });
    return Math.ceil(m.tiles.length / cols) * (ch + gap); };
  const medals = (cx, y, w) => { const list = (m.medals || []).slice(0, 4); if (!list.length) return 0; const cw = w / 4, ms = (vert ? 130 : 96) * u; list.forEach((md, i) => { const x = cx + cw * i + cw / 2, img = peekArt(medalFile(md.medal));
    if (img) { c.save(); c.globalCompositeOperation = 'screen'; c.drawImage(img, x - ms / 2, y, ms, ms); c.restore(); } else { c.fillStyle = 'rgba(139,92,246,.25)'; c.beginPath(); c.arc(x, y + ms / 2, ms * .36, 0, Math.PI * 2); c.fill(); }
    setFont(c, 15 * u, 600, UI); c.fillStyle = C.text2; c.textAlign = 'center'; wrap(c, md.title, cw - 14 * u).slice(0, 2).forEach((l, k) => c.fillText(l, x, y + ms + 30 * u + k * Math.max(18 * u, MINPX * 1.25))); c.textAlign = 'left'; }); return ms + 30 * u + 2 * Math.max(18 * u, MINPX * 1.25) + 20 * u; };
  const identity = (cx, y, align) => {
    const r = (land ? 130 : vert ? 135 : 74) * u; if (m.name) { portrait(c, m, align === 'center' ? cx : cx + r, y + r, r, u); }
    const nx = align === 'center' ? cx : cx + r * 2 + 36 * u; let ny = y + (align === 'center' ? r * 2 + 40 * u : r * .7);
    c.textAlign = align === 'center' ? 'center' : 'left'; const maxW = align === 'center' ? W - 140 * u : (land ? W * .4 : W - nx - 60 * u);
    const np = fitText(c, m.title, (land ? 88 : vert ? 104 : 64) * u, maxW, 800, DISPLAY, 34 * u, 2 * u); c.save(); c.shadowColor = 'rgba(225,29,72,.5)'; c.shadowBlur = 30 * u; c.fillStyle = chromeFill(c, ny + np, np); c.fillText(m.title, nx, ny + np * .85); c.restore();
    ny += np * 1.05 + 14 * u;
    if (m.rank_name) { const es = 64 * u, img = peekArt(rankFile(m.rank)); const rx = align === 'center' ? cx - c.measureText(m.rank_name).width / 2 : nx; setFont(c, 28 * u, 700, DISPLAY, 3 * u);
      const tw = c.measureText(caps(m.rank_name)).width, start = align === 'center' ? cx - (tw + (img ? es + 10 * u : 0)) / 2 : nx;
      if (img) { c.save(); c.globalCompositeOperation = 'screen'; c.drawImage(img, start, ny - 10 * u, es, es); c.restore(); }
      c.fillStyle = C.crimsonHi; c.textAlign = 'left'; c.fillText(caps(m.rank_name), start + (img ? es + 10 * u : 0), ny + 34 * u); c.textAlign = align === 'center' ? 'center' : 'left'; ny += es + 8 * u; }
    if (m.sub) { setFont(c, 24 * u, 400, UI); c.fillStyle = C.text2; c.fillText(m.sub, nx, ny + 24 * u, maxW); ny += 40 * u; }
    if (!vert && !land) ny -= 0;
    return Math.max(ny, y + (align === 'center' ? 0 : r * 2)) ;
  };
  const topList = (cx, y, w) => { if (!m.top) return 0; const rh = Math.max(54 * u, MINPX * 1.9); setFont(c, 20 * u, 600, UI, 4 * u); c.fillStyle = C.crimsonHi; c.textAlign = 'left'; c.fillText(caps(m.top.label), cx, y + 24 * u);
    m.top.rows.slice(0, 3).forEach((r, i) => { const ry = y + 44 * u + i * rh; roundRect(c, cx, ry, w, rh - 8 * u, 14 * u); c.fillStyle = 'rgba(10,7,16,.6)'; c.fill(); setFont(c, 24 * u, 700, DISPLAY); c.fillStyle = C.muted; c.textAlign = 'left'; c.fillText(String(i + 1), cx + 20 * u, ry + (rh - 8 * u) / 2 + 8 * u);
      setFont(c, 28 * u, 600, UI); c.fillStyle = C.text; c.fillText(r.name, cx + 62 * u, ry + (rh - 8 * u) / 2 + 9 * u, w - 260 * u); setFont(c, 28 * u, 700, DISPLAY); c.fillStyle = C.text2; c.textAlign = 'right'; c.fillText(r.value, cx + w - 20 * u, ry + (rh - 8 * u) / 2 + 9 * u); c.textAlign = 'left'; });
    return 44 * u + 3 * rh; };
  if (land) {
    const y1 = identity(110 * u, 250 * u, 'left');
    const rx = W * .5 + 30 * u, rw = W - rx - 90 * u, th = tiles(rx, 190 * u, rw, 2); medals(rx, 190 * u + th + 24 * u, rw);
    if (m.medals && m.medals.length) { c.textAlign = 'left'; }
  } else {
    let y = vert ? 330 * u : 140 * u; y = identity(W / 2, y, 'center') + (vert ? 40 : 30) * u;
    const margin = 70 * u; const th = tiles(margin, y, W - margin * 2, vert ? 2 : 3); y += th + 20 * u; const mh = medals(margin, y, W - margin * 2); if (!m.medals.length || !mh) topList(margin, y, W - margin * 2);
  }
  c.textAlign = 'center'; setFont(c, 19 * u, 600, DISPLAY, 3 * u); c.fillStyle = C.muted; c.fillText('xGrandReapeR  \u00b7  ReapeR LegioN', W / 2, H - 52 * u);
  c.restore();
}
