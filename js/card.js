import { h, icon, download, slug, toast } from './util.js';
import { drawCard } from './engine.js';
import { preloadSlides } from './assets.js';

export const SIZES = { square: [1080, 1080], vertical: [1080, 1920], landscape: [1920, 1080] };

export function cardModel(kind, rec) {
  const lab = rec.range.label;
  if (kind === 'viewer') {
    const p = rec.profile, t = rec.time, s = rec.souls, a = rec.achievements, b = rec.boss, bo = rec.bounties;
    const tiles = [];
    if (t.hours) tiles.push({ label: 'Hours watched', value: t.hours, fmt: 'h' });
    if (s.lifetime) tiles.push({ label: 'Souls collected', value: s.lifetime, fmt: 'n' });
    if (b.damage) tiles.push({ label: 'Overlord damage', value: b.damage, fmt: 'n' });
    if (bo.completed) tiles.push({ label: 'Bounties', value: bo.completed, fmt: 'n' });
    if (rec.streak.current) tiles.push({ label: 'Streak', value: rec.streak.current, fmt: 'n' });
    if (a.count) tiles.push({ label: 'Medals', value: a.count, fmt: 'n' });
    if (rec.casino.games && tiles.length < 6) tiles.push({ label: 'Casino games', value: rec.casino.games, fmt: 'n' });
    return { bg: 'finale', range: 'All-time totals · ' + lab, title: p.name, name: p.name, avatar: p.avatar, picture: p.picture, rank: p.rank.slug, rank_name: p.rank.name, sub: t.position === 1 ? 'Ahead of everyone in the LegioN by watch time' : (t.top_pct && t.top_pct <= 50) ? `Top ${t.top_pct}% of the LegioN by watch time` : p.first_seen ? (p.first_src === 'activity' ? 'First seen in the data ' : 'In the LegioN since ') + p.first_seen : null, tiles: tiles.slice(0, 6), medals: a.medals.slice(0, 4) };
  }
  const st = rec.stats;
  const tiles = [{ label: 'Viewers', value: st.viewers, fmt: 'n' }, { label: 'Hours watched', value: st.hours, fmt: 'n' }, { label: 'Souls minted', value: st.minted, fmt: 'n' },
    { label: 'Overlord damage', value: st.boss_damage, fmt: 'n' }, { label: 'Raids received', value: st.raids, fmt: 'n' }, { label: 'Hype trains', value: st.hype_trains, fmt: 'n' }].filter(t => t.value);
  const tops = (rec.slides.find(s => s.key === 'tops') || {}).boards || [];
  const w = tops.find(b => b.label === 'Watch time');
  return { bg: 'legion', range: lab, title: 'The LegioN', name: 'LegioN', logo: true, tiles: tiles.slice(0, 6), medals: [], top: w ? { label: 'Top watchers', rows: w.rows.slice(0, 3).map(r => ({ name: r.name, value: Math.round(r.value).toLocaleString('en-US') + ' h' })) } : null, sub: 'xGrandReapeR’s community recap' };
}

export async function renderCard(kind, rec, orient = 'square') {
  const [W, H] = SIZES[orient] || SIZES.square;
  const model = cardModel(kind, rec);
  await preloadSlides([{ bg: model.bg, rank: model.rank, avatar: model.avatar, picture: model.picture, medals: model.medals }], H > W * 1.1);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  drawCard(cv.getContext('2d'), W, H, model);
  return cv;
}
export const canvasBlob = (cv) => new Promise(res => cv.toBlob(res, 'image/png'));
export async function downloadCard(kind, rec, orient) {
  const blob = await canvasBlob(await renderCard(kind, rec, orient));
  const who = kind === 'viewer' ? rec.profile.name : 'community';
  const [W, H] = SIZES[orient] || SIZES.square;
  const name = `reaper-wrapped-${slug(who)}-${W}x${H}.png`;
  download(blob, name);
  return name;
}

export function cardDialog(kind, rec, orient = 'square') {
  const d = h('dialog', { class: 'dlg card-dlg', id: 'card-dlg', 'aria-labelledby': 'card-t' });
  const stage = h('div', {});
  let cur = orient;
  const close = () => { d.close(); d.remove(); };
  d.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  const show = async (o) => {
    cur = o; stage.replaceChildren(h('p', { class: 'muted' }, 'Drawing the card...'));
    const cv = await renderCard(kind, rec, o); stage.replaceChildren(cv);
    [...bar.querySelectorAll('[data-o]')].forEach(b => b.classList.toggle('primary', b.dataset.o === o));
  };
  const bar = h('div', { class: 'row' }, ...[['square', '1080x1080'], ['vertical', 'Story 1080x1920'], ['landscape', 'Wide 1920x1080']].map(([o, l]) => h('button', { class: 'btn sm', type: 'button', 'data-o': o, onclick: () => show(o) }, l)));
  const save = h('button', { class: 'btn primary', id: 'card-save', type: 'button', onclick: async () => { toast('Saved ' + await downloadCard(kind, rec, cur)); } }, icon('download', 16), 'Download PNG');
  d.append(h('h2', { id: 'card-t' }, 'Share card preview'), bar, stage, h('div', { class: 'row' }, save, h('button', { class: 'btn', id: 'card-close', type: 'button', onclick: close }, 'Close')));
  document.body.append(d); d.showModal(); show(orient);
  return d;
}
