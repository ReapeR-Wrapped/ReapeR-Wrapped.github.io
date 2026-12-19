import { h } from './util.js';
import { loadListing, hasArt, bgFile, smallUrl, avatarFile, rankFile, NARROW, artUrl } from './assets.js';

const app = document.getElementById('app');
let teardown = null, indexData = null, curYear = null;
const ylabel = (y) => (y.label || String(y.year)).replace(', updated', ' \u00b7 updated');
const getJSON = async (p) => { const r = await fetch(p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); };
const footer = () => h('footer', {}, h('span', {}, 'Want your recap removed? Ask xGrandReapeR on stream.'), h('span', {}, 'Made with ReapeR Wrapped'));

async function home() {
  indexData = indexData || await getJSON('index.json');
  await loadListing();
  const d = indexData;
  curYear = curYear && d.years.some(y => y.year === curYear) ? curYear : d.latest;
  const bg = hasArt(bgFile('key', false)) ? artUrl(bgFile('key', false)) : null;
  const input = h('input', { type: 'search', id: 'q', placeholder: 'Find your name', 'aria-label': 'Find your name', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' });
  const count = h('p', { class: 'count', id: 'count', role: 'status' });
  const list = h('div', { id: 'list' });
  const empty = h('p', { class: 'empty', hidden: true }, 'No one by that name. Check the spelling, or ask on stream if you were left out.');
  const nodes = [];
  const comm = h('a', { class: 'btn', href: '#/community', id: 'to-community' }, 'The LegioN recap');
  const ysw = h('div', { class: 'ysw', role: 'tablist', 'aria-label': 'Year' }, ...d.years.map(y => h('button', { type: 'button', role: 'tab', 'data-y': y.year, onclick: () => { curYear = y.year; filter(); } }, ylabel(y))));
  let letter = '';
  for (const v of d.viewers) {
    const L = (v.n[0] || '#').toUpperCase().replace(/[^A-Z]/, '#');
    let head = null;
    if (L !== letter) { letter = L; head = h('div', { class: 'letter' }, L); list.append(head); }
    const a = h('a', { class: 'row', href: '#/v/' + encodeURIComponent(v.s) + '/' + curYear, 'data-n': v.n.toLowerCase() },
      hasArt(avatarFile(v.a)) ? h('img', { class: 'av', src: smallUrl(avatarFile(v.a)), alt: '', loading: 'lazy', width: 40, height: 40 }) : h('span', { class: 'av' }),
      h('b', {}, v.n), hasArt(rankFile(v.r)) ? h('img', { class: 'rk', src: smallUrl(rankFile(v.r)), alt: '', loading: 'lazy', width: 36, height: 36 }) : null);
    list.append(a); nodes.push([a, head, v.n.toLowerCase(), v]);
  }
  const filter = () => {
    const q = input.value.trim().toLowerCase(); let shown = 0, curHead = null, headShown = new Map(), inYear = 0;
    for (const [a, head, n, v] of nodes) { if (head) curHead = head; const y = v.y.includes(curYear); if (y) inYear++; const ok = y && (!q || n.includes(q)); a.hidden = !ok; if (ok) { shown++; headShown.set(curHead, true); } a.href = '#/v/' + encodeURIComponent(v.s) + '/' + curYear; }
    for (const [, head] of nodes) if (head) head.hidden = !headShown.get(head);
    count.textContent = q ? `${shown} of ${inYear} viewers` : `${inYear} viewers`; empty.hidden = shown > 0;
    comm.href = '#/community/' + curYear; comm.textContent = 'The LegioN recap ' + curYear;
    [...ysw.children].forEach(b => b.classList.toggle('on', +b.dataset.y === curYear));
  };
  input.addEventListener('input', filter); filter();
  return h('div', {},
    h('section', { class: 'hero' }, bg ? h('div', { class: 'hero-bg', style: `background-image:url(${bg})` }) : null, h('img', { class: 'logo', src: 'brand/logo-128.png', alt: '', width: 84, height: 84 }),
      h('h1', {}, 'ReapeR LegioN Wrapped ' + d.year), h('p', {}, 'Find your name and watch your own recap.'),
      h('div', { class: 'cta' }, comm)),
    d.years.length > 1 ? ysw : null, h('div', { class: 'search' }, input), count, list, empty, footer());
}

async function recap(kind, slug, year) {
  const rec = await getJSON(kind === 'viewer' ? `y/${year}/v/${encodeURIComponent(slug)}.json` : `y/${year}/community.json`);
  const { play } = await import('./player.js');
  const entry = kind === 'viewer' ? indexData.viewers.find(v => v.s === slug) : null;
  const ylist = kind === 'viewer' ? entry.y.map(y => indexData.years.find(z => z.year === y)) : indexData.years;
  const tabs = ylist.map(y => ({ label: ylabel(y), href: (kind === 'viewer' ? '#/v/' + encodeURIComponent(slug) + '/' : '#/community/') + y.year, current: y.year === +year }));
  curYear = +year;
  teardown = await play(rec, kind, { onClose: () => { location.hash = '#/'; }, tabs });
  document.title = (kind === 'viewer' ? rec.name + ' - ' : '') + 'ReapeR LegioN Wrapped';
}

async function route() {
  if (teardown) { teardown(); teardown = null; }
  const path = location.hash.replace(/^#\/?/, '');
  document.title = 'ReapeR LegioN Wrapped';
  try {
    const m = /^v\/([^/]+)(?:\/(\d{4}))?$/.exec(path);
    if (m) {
      const slug = decodeURIComponent(m[1]).toLowerCase();
      indexData = indexData || await getJSON('index.json');
      const entry = indexData.viewers.find(v => v.s === slug);
      if (entry && !m[2]) { location.replace('#/v/' + encodeURIComponent(slug) + '/' + entry.y[0]); return; }
      if (!entry || !entry.y.includes(+m[2])) { app.replaceChildren(h('div', { class: 'empty' }, h('h1', {}, 'No recap found'), h('p', {}, 'That name is not on the list.'), h('a', { class: 'btn primary', href: '#/' }, 'Back to the list'), footer())); return; }
      app.replaceChildren(h('p', { class: 'muted center' }, 'Loading your recap...'));
      await recap('viewer', slug, m[2]);
    } else if (/^community(\/\d{4})?$/.test(path)) {
      indexData = indexData || await getJSON('index.json');
      const yy = (/\/(\d{4})$/.exec(path) || [])[1] || indexData.latest;
      if (!indexData.years.some(z => z.year === +yy)) { app.replaceChildren(h('div', { class: 'empty' }, h('h1', {}, 'No recap found'), h('a', { class: 'btn primary', href: '#/' }, 'Back to the list'), footer())); return; }
      app.replaceChildren(h('p', { class: 'muted center' }, 'Loading...'));
      await recap('community', null, yy);
    } else app.replaceChildren(await home());
  } catch (e) {
    app.replaceChildren(h('div', { class: 'empty' }, h('h1', {}, 'Something went wrong'), h('p', {}, e.message), h('a', { class: 'btn primary', href: '#/' }, 'Back to the list')));
  }
}
addEventListener('hashchange', route);
route();
