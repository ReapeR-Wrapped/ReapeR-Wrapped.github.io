// Shared helpers: DOM builder (text-safe), API, formatting, icons, provenance chips.
export const S = { state: null, settings: {}, rangeOverride: null };

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v; // only ever used with trusted static markup
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    if (!kid.nodeType && PROTECT.test(String(kid))) el.classList.add('keep');
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
export const $ = (s, el = document) => el.querySelector(s);
export const PROTECT = /ReapeR|LegioN|Reaper Souls|xGrandReapeR|Newly Claimed|Graveyard Guest|Crypt Regular|Soulbound|Warden of the Veil/;

export async function api(path, opts = {}) {
  const init = { method: opts.method || 'GET', headers: {} };
  if (opts.body !== undefined) { init.body = JSON.stringify(opts.body); init.headers['Content-Type'] = 'application/json'; }
  const r = await fetch(path, init);
  const txt = await r.text();
  let data; try { data = JSON.parse(txt); } catch { data = txt; }
  if (!r.ok) throw new Error((data && data.error) || ('Request failed (' + r.status + ')'));
  return data;
}

const nfmt = new Intl.NumberFormat('en-US');
export const fmtNum = (n, d = 0) => n == null ? 'Unavailable' : (d ? Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 }) : nfmt.format(Math.round(n)));
export function fmtStat(s) {
  if (!s || s.value == null) return 'Unavailable';
  const v = s.value, u = s.unit;
  if (u === '$') return '$' + fmtNum(v, 2);
  if (u === '%') return fmtNum(v, 1) + '%';
  if (u === 'h') return fmtNum(v, 1) + ' h';
  return fmtNum(v, Number.isInteger(v) ? 0 : 1);
}
export const byKey = (stats) => Object.fromEntries(stats.map(s => [s.key, s]));

const ICONS = {
  dash: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  users: 'M16 11a3 3 0 100-6 3 3 0 000 6zM8 11a3 3 0 100-6 3 3 0 000 6zM8 13c-3 0-6 1.5-6 4v2h12v-2c0-2.5-3-4-6-4zM16 13c-.5 0-1 0-1.5.1 1.5 1 2.5 2.3 2.5 3.9v2h5v-2c0-2.5-3-4-6-4z',
  globe: 'M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20M12 2c3 3 4.5 6.5 4.5 10S15 19 12 22C9 19 7.5 15.5 7.5 12S9 5 12 2z',
  play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', prev: 'M15 4l-9 8 9 8z', next: 'M9 4l9 8-9 8z',
  close: 'M5 5l14 14M19 5L5 19', download: 'M12 3v12M6 11l6 6 6-6M4 21h16', upload: 'M12 17V5M6 9l6-6 6 6M4 21h16',
  trophy: 'M7 4h10v5a5 5 0 01-10 0zM7 6H3v2a4 4 0 004 4M17 6h4v2a4 4 0 01-4 4M12 14v4M8 21h8',
  medal: 'M12 15a6 6 0 100-12 6 6 0 000 12zM8.5 14.5L7 22l5-3 5 3-1.5-7.5',
  check: 'M4 12l5 5L20 6', tilde: 'M3 12c3-5 6-5 9 0s6 5 9 0', dash2: 'M5 12h14', flask: 'M9 3h6M10 3v6l-6 10a2 2 0 002 3h12a2 2 0 002-3l-6-10V3',
  vol: 'M4 9h4l5-4v14l-5-4H4zM17 8c2 2 2 6 0 8', mute: 'M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6',
  shield: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z', plug: 'M9 2v6M15 2v6M6 8h12v4a6 6 0 01-12 0zM12 18v4',
  file: 'M6 2h8l5 5v15H6zM14 2v5h5', print: 'M6 9V2h12v7M6 18H4v-8h16v8h-2M6 14h12v8H6z', info: 'M12 2a10 10 0 100 20 10 10 0 000-20zM12 11v6M12 7v1',
  image: 'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5', layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', film: 'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4',
  refresh: 'M20 11a8 8 0 10-2 6M20 4v7h-7', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5', db: 'M4 6c0-2 4-3 8-3s8 1 8 3-4 3-8 3-8-1-8-3zM4 6v12c0 2 4 3 8 3s8-1 8-3V6M4 12c0 2 4 3 8 3s8-1 8-3',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2', skull: 'M12 3a8 8 0 00-8 8c0 3 1.5 5 3 6v3h10v-3c1.5-1 3-3 3-6a8 8 0 00-8-8zM9 12h.01M15 12h.01M10 17v3M14 17v3',
  coin: 'M12 3a9 9 0 100 18 9 9 0 000-18zM9 12h6M12 8v8', dice: 'M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01',
  moon: 'M20 14A8 8 0 0110 4a8 8 0 1010 10z', gift: 'M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9c-2-4-6-4-6-1s5 1 6 1zM12 9c2-4 6-4 6-1s-5 1-6 1z',
  flag: 'M5 21V4M5 4h13l-2 4 2 4H5', flame: 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z',
  sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4', link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
};
export function icon(name, size = 20) {
  const d = ICONS[name] || ICONS.info;
  return h('span', { class: 'ico', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>` });
}
export const fmtN = (n) => n == null ? 'Unavailable' : nfmt.format(Math.round(n));
export const fmtH = (n) => n == null ? 'Unavailable' : Number(n).toLocaleString('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 0 });
export function fmtV(fmt, v) {
  if (v == null) return 'Unavailable';
  if (fmt === 'h' || fmt === 'n1') return fmtH(v);
  if (fmt === 'sn') return (v > 0 ? '+' : v < 0 ? '-' : '') + nfmt.format(Math.abs(Math.round(v)));
  if (fmt === 'pos') return '#' + nfmt.format(Math.round(v));
  if (fmt === 'text') return String(v);
  return nfmt.format(Math.round(v));
}
export const initials = (n) => String(n || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
export const timeAgo = (iso) => { const d = new Date(iso); return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };

const PROV = {
  verified: ['check', 'Verified', 'Taken from real recorded data'],
  estimate: ['tilde', 'Estimate', 'Derived or approximated from other data'],
  sample: ['flask', 'Sample', 'Fictional sample data'],
  unavailable: ['dash2', 'Unavailable', 'Not recorded - never shown as 0'],
};
export function chip(level) {
  if (level === 'verified' || level === 'sample') return null; // only numbers that differ from their surroundings get a badge
  const p = PROV[level] || PROV.unavailable;
  return h('span', { class: 'chip chip-' + (PROV[level] ? level : 'unavailable'), title: p[2] }, icon(p[0], 12), p[1]);
}
export function toast(msg, bad, undo) {
  const t = h('div', { class: 'toast' + (bad ? ' bad' : ''), role: 'status' }, h('span', {}, msg));
  if (undo) t.append(h('button', { class: 'btn sm', type: 'button', onclick: async () => { t.remove(); try { await undo(); } catch (e) { toast(e.message, true); } } }, 'Undo'));
  document.body.append(t);
  setTimeout(() => t.remove(), undo ? 8000 : 3800);
}
// Styled replacement for confirm(). Resolves true or false.
export function confirmDialog({ title, body, ok = 'OK', cancel = 'Cancel', danger = false }) {
  return new Promise(res => {
    const d = h('dialog', { class: 'dlg', 'aria-labelledby': 'dlg-t' });
    const done = (v) => { d.close(); d.remove(); res(v); };
    d.append(h('h2', { id: 'dlg-t' }, title), body ? h('p', { class: 'muted' }, body) : null,
      h('div', { class: 'row end' }, h('button', { class: 'btn', type: 'button', onclick: () => done(false) }, cancel),
        h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), type: 'button', id: 'dlg-ok', onclick: () => done(true) }, ok)));
    d.addEventListener('cancel', (e) => { e.preventDefault(); done(false); });
    document.body.append(d); d.showModal(); d.querySelector('#dlg-ok').focus();
  });
}
export function choiceDialog({ title, body, choices }) {
  return new Promise(res => {
    const d = h('dialog', { class: 'dlg', 'aria-labelledby': 'cdlg-t' });
    const done = (v) => { d.close(); d.remove(); res(v); };
    d.append(h('h2', { id: 'cdlg-t' }, title), body ? h('p', { class: 'muted' }, body) : null,
      h('div', { class: 'row end wrap' }, ...choices.map(c => h('button', { class: 'btn ' + (c.primary ? 'primary' : ''), type: 'button', 'data-v': c.value, onclick: () => done(c.value) }, c.label))));
    d.addEventListener('cancel', (e) => { e.preventDefault(); done(null); });
    document.body.append(d); d.showModal();
  });
}
export const busy = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (e) { toast(e.message, true); } finally { btn.disabled = false; } };
export function rangeQS() {
  const s = S.settings;
  const k = s.range_kind || 'year';
  let q = 'kind=' + encodeURIComponent(k);
  if (k === 'custom') q += '&start=' + encodeURIComponent(s.range_start || '') + '&end=' + encodeURIComponent(s.range_end || '');
  else if (k !== 'all' && s.range_key) q += '&key=' + encodeURIComponent(s.range_key);
  return q;
}
export function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'recap'; }
export function reducedMotion() {
  const m = S.settings.motion;
  if (m === 'reduce') return true;
  if (m === 'full') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
export function download(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
