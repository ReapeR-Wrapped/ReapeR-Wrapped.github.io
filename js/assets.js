const imgs = new Map();
const ready = new Map();
export const NARROW = Math.min(innerWidth, innerHeight) <= 820 || matchMedia('(max-width: 820px)').matches;

export const bgFile = (key, vert) => `bg_${key}_${vert ? 't' : 'w'}.jpg`;
export const rankFile = (slug) => `rank_${slug}.png`;
export const medalFile = (key) => key.startsWith('rank_') ? `${key}.png` : `medal_${key}.png`;
export const avatarFile = (n) => `avatar_${String(n).padStart(2, '0')}.jpg`;
export const LOGO = 'brand/logo-512.png';
export const artUrl = (file) => (NARROW && file.startsWith('bg_') ? 'art/m/' : 'art/') + file;
export const smallUrl = (file) => 'art/s/' + file;

let listing = null;
export async function loadListing() {
  if (listing) return listing;
  try { listing = new Set(await (await fetch('art/art.json')).json()); } catch { listing = new Set(); }
  return listing;
}
export const hasArt = (f) => !!listing && listing.has(f);

export function load(url) {
  if (!url) return Promise.resolve(null);
  if (imgs.has(url)) return imgs.get(url);
  const p = new Promise((res) => { const i = new Image(); i.onload = () => { ready.set(url, i); res(i); }; i.onerror = () => res(null); i.src = url; });
  imgs.set(url, p);
  return p;
}
export const art = (file) => hasArt(file) ? load(artUrl(file)) : Promise.resolve(null);
export const peek = (url) => ready.get(url) || null;
export const peekArt = (file) => (file && hasArt(file)) ? ready.get(artUrl(file)) || null : null;

export async function preloadSlides(slides, vert) {
  await loadListing();
  await Promise.all([document.fonts.load('700 40px Cinzel'), document.fonts.load('600 20px Inter')].map(p => p.catch(() => null)));
  const jobs = [load(LOGO)];
  for (const s of slides) {
    jobs.push(art(bgFile(s.bg, vert)), art(bgFile(s.bg, !vert)));
    if (s.rank) jobs.push(art(rankFile(s.rank)));
    if (s.avatar) jobs.push(art(avatarFile(s.avatar)));
    (s.medals || []).forEach(m => jobs.push(art(medalFile(m.medal))));
    (s.ranks || []).forEach(r => jobs.push(art(rankFile(r.slug))));
  }
  await Promise.all(jobs);
}
