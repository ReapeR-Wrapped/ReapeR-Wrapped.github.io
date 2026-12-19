import { S, h, download, slug, toast } from './util.js';
import { createRenderer } from './engine.js';
import { preloadSlides } from './assets.js';

export const SLIDE_SEC = 6.5;

// ---------- generated music (original ambient loop in A minor, 80 bpm, one chord per slide) ----------
export async function makeMusic(seconds) {
  const sr = 44100, ctx = new OfflineAudioContext(2, Math.ceil(sr * seconds), sr);
  const master = ctx.createGain(); master.gain.setValueAtTime(.55, 0); master.gain.setValueAtTime(.55, Math.max(0, seconds - 3)); master.gain.linearRampToValueAtTime(0, seconds);
  const dly = ctx.createDelay(1); dly.delayTime.value = .375; const fb = ctx.createGain(); fb.gain.value = .32; const wet = ctx.createGain(); wet.gain.value = .35;
  dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(master); master.connect(ctx.destination);
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const CH = [[57, 60, 64], [53, 57, 60], [48, 55, 64], [52, 56, 59]];
  const note = (m, t0, dur, type, gain, atk, rel, lp) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = lp;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + atk); g.gain.setValueAtTime(gain, t0 + Math.max(atk, dur - rel)); g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(f); f.connect(g); g.connect(master); g.connect(dly); o.start(t0); o.stop(t0 + dur + .05);
  };
  for (let bar = 0, t = 0; t < seconds; bar++, t += SLIDE_SEC) {
    const ch = CH[bar % CH.length], dur = SLIDE_SEC + 1.2;
    ch.forEach((m) => { note(m + 12, t, dur, 'triangle', .07, 1.6, 1.8, 1400); note(m, t, dur, 'sine', .05, 1.2, 1.8, 900); });
    note(ch[0] - 12, t, dur, 'sine', .16, .6, 1.6, 400);
    for (let s = 0; s < 16; s++) { const tt = t + s * .375; if (s % 2 === 0 || s % 4 === 3) note(ch[[0, 1, 2, 1, 2, 0, 1, 2][s % 8]] + 24, tt, .9, 'triangle', .045, .01, .85, 2600); }
  }
  return ctx.startRendering();
}

// ---------- recording ----------
function pickMime(withAudio) {
  const list = withAudio
    ? ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    : ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  return list.find(m => MediaRecorder.isTypeSupported(m));
}

export async function recordRecap(kind, rec, { orient = 'landscape', music = true, onProgress, signal } = {}) {
  if (!window.MediaRecorder) throw new Error('This browser cannot record video.');
  const vert = orient === 'vertical', W = vert ? 1080 : 1920, H = vert ? 1920 : 1080;
  await preloadSlides(rec.slides, vert);
  const r = createRenderer(rec.slides, W, H, { end: true });
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), stream = cv.captureStream(30);
  let actx = null, src = null;
  if (music) {
    const buf = await makeMusic(r.total);
    actx = new (window.AudioContext || window.webkitAudioContext)(); await actx.resume();
    const dest = actx.createMediaStreamDestination(); src = actx.createBufferSource(); src.buffer = buf; src.connect(dest);
    dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
  }
  const mime = pickMime(!!music);
  if (!mime) throw new Error('This browser cannot record MP4 or WebM video.');
  if (signal && signal.aborted) { stream.getTracks().forEach(t => t.stop()); if (actx) actx.close(); return null; }
  const rr = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6e6, audioBitsPerSecond: 160e3 });
  const chunks = []; rr.ondataavailable = e => e.data.size && chunks.push(e.data);
  const stopped = new Promise(res => { rr.onstop = res; });
  let cancelled = false; if (signal) signal.addEventListener('abort', () => { cancelled = true; });
  r.draw(g, 0); rr.start(500); if (src) src.start();
  const t0 = performance.now();
  await new Promise(res => {
    const tick = () => {
      const T = (performance.now() - t0) / 1000;
      if (cancelled || T >= r.total) return res();
      r.draw(g, T);
      if (onProgress) onProgress({ T, total: r.total, slide: r.indexAt(T) + 1, slides: r.count });
      setTimeout(tick, Math.max(0, 33 - (performance.now() - t0 - T * 1000)));
    };
    tick();
  });
  if (rr.state !== 'inactive') rr.stop();
  await stopped;
  stream.getTracks().forEach(t => t.stop());
  if (src) { try { src.stop(); } catch { /* already ended */ } }
  if (actx) actx.close();
  if (cancelled) return null;
  const type = mime.split(';')[0], blob = new Blob(chunks, { type });
  const who = kind === 'viewer' ? rec.profile.name : 'community';
  return { blob, type, mime, seconds: r.total, name: `reaper-wrapped-${slug(who)}-${slug(rec.range.label)}-${vert ? '1080x1920' : '1920x1080'}.${type === 'video/mp4' ? 'mp4' : 'webm'}` };
}

// ---------- dialog ----------
export function videoDialog(kind, getRec) {
  const d = h('dialog', { class: 'dlg vid', id: 'vid-dlg', 'aria-labelledby': 'vid-t' });
  const body = h('div', {}), ctrl = new AbortController(); let running = false;
  const close = () => { if (running) ctrl.abort(); d.close(); d.remove(); };
  d.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  const orient = h('select', { id: 'vid-orient', 'aria-label': 'Video size' },
    h('option', { value: 'landscape', selected: S.settings.orientation !== 'vertical' }, 'Landscape 1920 x 1080'),
    h('option', { value: 'vertical', selected: S.settings.orientation === 'vertical' }, 'Vertical 1080 x 1920'));
  const music = h('input', { type: 'checkbox', id: 'vid-music', checked: true });
  body.append(
    h('p', { class: 'muted' }, 'Records every slide, with the transitions and counting numbers, as one video. It runs in real time and takes about a minute and a half. Keep this window open.'),
    h('label', { class: 'fld' }, h('span', {}, 'Size'), orient),
    h('label', { class: 'row chk' }, music, h('span', {}, 'Add original background music')),
    h('div', { class: 'row end' }, h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Close'), h('button', { class: 'btn primary', id: 'vid-go', type: 'button', onclick: () => start() }, 'Make the video')));
  async function start() {
    running = true;
    const bar = h('i', { style: 'width:0' }), status = h('p', { class: 'muted', role: 'status', id: 'vid-status' }, 'Getting ready...');
    body.replaceChildren(h('div', { class: 'pbar2', role: 'progressbar', 'aria-label': 'Video progress' }, bar), status,
      h('div', { class: 'row end' }, h('button', { class: 'btn', id: 'vid-cancel', type: 'button', onclick: () => ctrl.abort() }, 'Cancel')));
    try {
      const rec = await getRec();
      const res = await recordRecap(kind, rec, { orient: orient.value, music: music.checked, signal: ctrl.signal, onProgress: ({ T, total, slide, slides }) => {
        bar.style.width = (100 * T / total).toFixed(1) + '%'; const left = Math.max(0, Math.ceil(total - T));
        status.textContent = `Slide ${Math.min(slide, slides)} of ${slides}. About ${left >= 60 ? Math.floor(left / 60) + ' min ' + (left % 60) + ' s' : left + ' s'} left.`;
      } });
      running = false;
      if (!res) { toast('Video cancelled'); close(); return; }
      download(res.blob, res.name); window.__lastVideo = res;
      body.replaceChildren(h('p', { class: 'ok', id: 'vid-done', role: 'status' }, 'Saved ' + res.name + (res.type === 'video/mp4' ? '' : ' (WebM: this browser cannot make MP4)')),
        h('video', { class: 'vid-prev', src: URL.createObjectURL(res.blob), controls: true, playsinline: true }),
        h('div', { class: 'row end' }, h('button', { class: 'btn primary', type: 'button', onclick: () => close() }, 'Done')));
    } catch (e) {
      running = false;
      body.replaceChildren(h('p', { class: 'state-error', role: 'alert' }, e.message), h('div', { class: 'row end' }, h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Close')));
    }
  }
  d.append(h('h2', { id: 'vid-t' }, kind === 'viewer' ? 'Recap video' : 'Community recap video'), body);
  document.body.append(d); d.showModal();
  return d;
}
