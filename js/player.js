import { S, h, icon } from './util.js';
import { createRenderer, slideSummary } from './engine.js';
import { preloadSlides, loadListing } from './assets.js';
import { cardDialog } from './card.js';
import { videoDialog, makeMusic } from './video.js';

export function canRecord() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios || typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return false;
  return ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].some(m => MediaRecorder.isTypeSupported(m));
}

export async function play(rec, kind, { onClose, startAt = 0, tabs = [] } = {}) {
  await loadListing();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slides = rec.slides;
  await preloadSlides(slides, innerHeight > innerWidth * 1.1);
  S.settings.orientation = innerHeight > innerWidth ? 'vertical' : 'landscape';
  const root = h('div', { class: 'pres', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Animated recap' });
  const cv = h('canvas', { class: 'stage', 'aria-hidden': 'true' });
  const live = h('div', { class: 'sr', 'aria-live': 'polite' });
  const bars = h('div', { class: 'segs', 'aria-hidden': 'true' });
  let R, W = 0, H = 0, T = 0, last = performance.now(), playing = true, raf = 0, idx = -1, closed = false, vert = false;
  let actx = null, msrc = null, mbuf = null, musicOn = false;
  const stopMusic = () => { if (msrc) { try { msrc.stop(); } catch { /* already stopped */ } msrc = null; } };
  const startMusic = () => {
    stopMusic();
    if (!musicOn || !mbuf || !playing) return;
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    msrc = actx.createBufferSource(); msrc.buffer = mbuf;
    const g = actx.createGain(); g.gain.value = .8; msrc.connect(g).connect(actx.destination);
    msrc.start(0, Math.max(0, Math.min(T, mbuf.duration - .2)));
  };
  const settle = (i) => (reduced || !playing) ? Math.min(R.items[i].dur - .05, 3.4) : 0;
  const jump = (i) => { i = Math.max(0, Math.min(R.count - 1, i)); T = R.items[i].start + settle(i); last = performance.now(); setIdx(i, true); startMusic(); };
  const setIdx = (i, force) => {
    if (i === idx && !force) return;
    idx = i;
    [...bars.children].forEach((sp, k) => { sp.className = k < i ? 'done' : k === i ? 'cur' : ''; const b = sp.firstChild; b.style.animation = 'none'; if (k === i) { void b.offsetWidth; b.style.animation = ''; b.style.animationDuration = R.items[i].dur + 's'; } });
    const s = R.items[i].s;
    live.textContent = `Slide ${i + 1} of ${R.count}. ` + (s.key === '_end' ? '' : slideSummary(s));
    root.dataset.slide = i; root.dataset.total = R.count; root.dataset.key = s.key;
    finalBar.hidden = i < R.count - 2;
    note.hidden = finalBar.hidden || canRecord();
  };
  const resize = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5), nw = Math.round(innerWidth * d), nh = Math.round(innerHeight * d);
    cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    if (nw !== W || nh !== H) {
      const rel = R && idx >= 0 ? T - R.items[idx].start : 0;
      W = nw; H = nh; cv.width = W; cv.height = H; vert = H > W * 1.1;
      R = createRenderer(slides, W, H, { reduced, end: true });
      if (!bars.children.length) R.items.forEach(() => bars.append(h('span', {}, h('i', {}))));
      if (idx >= 0) T = R.items[idx].start + rel;
    }
    paint();
  };
  const paint = () => { if (R) R.draw(cv.getContext('2d'), T); };
  const loop = (now) => {
    if (closed) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (playing && !reduced) { T += dt; if (T >= R.total - .01) { T = R.total - .01; playing = false; setPlay(); } }
    const i = R.indexAt(T); if (i !== idx) setIdx(i);
    paint();
  };
  const btn = (id, ic, label, fn) => h('button', { class: 'pbtn', id, type: 'button', 'aria-label': label, title: label, onclick: fn }, icon(ic, 22));
  const playBtn = btn('pp', 'pause', 'Pause', () => { playing = !playing; if (playing && T >= R.total - .02) jump(0); setPlay(); startMusic(); });
  const setPlay = () => { playBtn.replaceChildren(icon(playing ? 'pause' : 'play', 22)); playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play'); root.classList.toggle('paused', !playing); if (!playing) stopMusic(); };
  const musicBtn = h('button', { class: 'pbtn txt', id: 'music', type: 'button', 'aria-pressed': 'false', onclick: async () => {
    musicOn = !musicOn; musicBtn.setAttribute('aria-pressed', musicOn); musicBtn.classList.toggle('on', musicOn); musicBtn.textContent = musicOn ? 'Music on' : 'Music off';
    if (musicOn && !mbuf) { musicBtn.textContent = 'Music...'; mbuf = await makeMusic(R.total); musicBtn.textContent = 'Music on'; }
    startMusic();
  } }, 'Music off');
  const teardown = () => { if (closed) return; closed = true; cancelAnimationFrame(raf); stopMusic(); if (actx) actx.close(); removeEventListener('resize', resize); document.removeEventListener('keydown', onKey); root.remove(); document.body.style.overflow = ''; };
  const close = () => { teardown(); if (onClose) onClose(); };
  const note = h('div', { class: 'note', id: 'novideo', hidden: true }, 'Video saving works in Chrome or Edge');
  const finalBar = h('div', { class: 'final-actions', hidden: true },
    h('button', { class: 'btn primary', id: 'final-png', type: 'button', onclick: () => cardDialog(kind, rec, 'square') }, icon('download', 16), 'Download share card'),
    h('button', { class: 'btn', id: 'final-vert', type: 'button', onclick: () => cardDialog(kind, rec, 'vertical') }, icon('image', 16), 'Story card'),
    canRecord() ? h('button', { class: 'btn', id: 'final-video', type: 'button', onclick: () => videoDialog(kind, async () => rec) }, icon('film', 16), 'Save as video') : null,
    h('button', { class: 'btn', id: 'final-replay', type: 'button', onclick: () => { jump(0); playing = true; setPlay(); startMusic(); } }, icon('refresh', 16), 'Replay'),
    h('button', { class: 'btn', id: 'final-close', type: 'button', onclick: close }, icon('close', 16), 'Back'));
  const ctl = h('div', { class: 'pctl' }, btn('prev', 'prev', 'Previous slide', () => jump(idx - 1)), playBtn, btn('next', 'next', 'Next slide', () => jump(idx + 1)), musicBtn, btn('pclose', 'close', 'Close', close));
  const onKey = (e) => {
    if (e.target.closest && e.target.closest('dialog')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') jump(idx + 1);
    else if (e.key === 'ArrowLeft') jump(idx - 1);
    else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); playBtn.click(); }
  };
  const ytabs = tabs.length > 1 ? h('nav', { class: 'ytabs', 'aria-label': 'Year' }, ...tabs.map(t => h('a', { class: 'ytab' + (t.current ? ' on' : ''), href: t.href, 'aria-current': t.current ? 'page' : null }, t.label))) : null;
  root.append(cv, bars, ytabs, note, finalBar, ctl, live);
  document.body.append(root); document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', onKey); addEventListener('resize', resize);
  resize();
  const start = Math.max(0, Math.min(R.count - 1, startAt));
  idx = -1; setIdx(start, true); T = R.items[start].start + settle(start);
  setPlay(); last = performance.now(); raf = requestAnimationFrame(loop);
  window.__present = { jump, get idx() { return idx; }, get total() { return R.count; }, set playing(v) { playing = v; setPlay(); }, seek(t) { T = t; paint(); } };
  playBtn.focus();
  return teardown;
}
