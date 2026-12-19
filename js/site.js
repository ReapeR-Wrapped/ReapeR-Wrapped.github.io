import { h } from './util.js';
import { loadListing, hasArt, bgFile, smallUrl, avatarFile, rankFile, NARROW, artUrl } from './assets.js';

const app = document.getElementById('app');
let teardown = null, indexData = null;
const getJSON = async (p) => { const r = await fetch(p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); };
const footer = () => h('footer', {}, h('span', {}, 'Want your recap removed? Ask xGrandReapeR on stream.'), h('span', {}, 'Made with ReapeR Wrapped'));

async function home() {
  indexData = indexData || await getJSON('index.json');
  await loadListing();
  const d = indexData;
  const bg = hasArt(bgFile('key', false)) ? artUrl(bgFile('key', false)) : null;
  const input = h('input', { type: 'search', id: 'q', placeholder: 'Find your name', 'aria-label': 'Find your name', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' });
  const count = h('p', { class: 'count', id: 'count', role: 'status' });
  const list = h('div', { id: 'list' });
  const empty = h('p', { class: 'empty', hidden: true }, 'No one by that name. Check the spelling, or ask on stream if you were left out.');
  const nodes = [];
  let letter = '';
  for (const v of d.viewers) {
    const L = (v.n[0] || '#').toUpperCase().replace(/[^A-Z]/, '#');
    let head = null;
    if (L !== letter) { letter = L; head = h('div', { class: 'letter' }, L); list.append(head); }
    const a = h('a', { class: 'row', href: '#/v/' + encodeURIComponent(v.s), 'data-n': v.n.toLowerCase() },
      hasArt(avatarFile(v.a)) ? h('img', { class: 'av', src: smallUrl(avatarFile(v.a)), alt: '', loading: 'lazy', width: 40, height: 40 }) : h('span', { class: 'av' }),
      h('b', {}, v.n), hasArt(rankFile(v.r)) ? h('img', { class: 'rk', src: smallUrl(rankFile(v.r)), alt: '', loading: 'lazy', width: 36, height: 36 }) : null);
    list.append(a); nodes.push([a, head, v.n.toLowerCase()]);
  }
  const filter = () => {
    const q = input.value.trim().toLowerCase(); let shown = 0, curHead = null, headShown = new Map();
    for (const [a, head, n] of nodes) { if (head) curHead = head; const ok = !q || n.includes(q); a.hidden = !ok; if (ok) { shown++; headShown.set(curHead, true); } }
    for (const [, head] of nodes) if (head) head.hidden = !headShown.get(head);
    count.textContent = q ? `${shown} of ${d.count} viewers` : `${d.count} viewers`; empty.hidden = shown > 0;
  };
  input.addEventListener('input', filter); filter();
  return h('div', {},
    h('section', { class: 'hero' }, bg ? h('div', { class: 'hero-bg', style: `background-image:url(${bg})` }) : null, h('img', { class: 'logo', src: 'brand/logo-128.png', alt: '', width: 84, height: 84 }),
      h('h1', {}, 'ReapeR LegioN Wrapped ' + d.year), h('p', {}, 'Find your name and watch your own recap.'),
      h('div', { class: 'cta' }, h('a', { class: 'btn', href: '#/community', id: 'to-community' }, 'The LegioN recap'))),
    h('div', { class: 'search' }, input), count, list, empty, footer());
}

async function recap(kind, slug) {
  const rec = await getJSON(kind === 'viewer' ? `v/${encodeURIComponent(slug)}.json` : 'community.json');
  const { play } = await import('./player.js');
  teardown = await play(rec, kind, { onClose: () => { location.hash = '#/'; } });
  document.title = (kind === 'viewer' ? rec.name + ' - ' : '') + 'ReapeR LegioN Wrapped';
}

async function route() {
  if (teardown) { teardown(); teardown = null; }
  const path = location.hash.replace(/^#\/?/, '');
  document.title = 'ReapeR LegioN Wrapped';
  try {
    const m = /^v\/(.+)$/.exec(path);
    if (m) {
      const slug = decodeURIComponent(m[1]).toLowerCase();
      indexData = indexData || await getJSON('index.json');
      if (!indexData.viewers.some(v => v.s === slug)) { app.replaceChildren(h('div', { class: 'empty' }, h('h1', {}, 'No recap found'), h('p', {}, 'That name is not on the list.'), h('a', { class: 'btn primary', href: '#/' }, 'Back to the list'), footer())); return; }
      app.replaceChildren(h('p', { class: 'muted center' }, 'Loading your recap...'));
      await recap('viewer', slug);
    } else if (path === 'community') {
      app.replaceChildren(h('p', { class: 'muted center' }, 'Loading...'));
      await recap('community');
    } else app.replaceChildren(await home());
  } catch (e) {
    app.replaceChildren(h('div', { class: 'empty' }, h('h1', {}, 'Something went wrong'), h('p', {}, e.message), h('a', { class: 'btn primary', href: '#/' }, 'Back to the list')));
  }
}
addEventListener('hashchange', route);
route();
