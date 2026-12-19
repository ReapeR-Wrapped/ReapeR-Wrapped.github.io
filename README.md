# ReapeR LegioN Wrapped (viewer site)

A static site: viewers pick their name and watch their own recap in the browser. No server, no accounts, nothing is sent anywhere.
Works at `https://<user>.github.io/` and at `https://<user>.github.io/<repo>/` (all paths are relative; the routes use `#/`).

- `index.json` the A-Z list, `v/<name>.json` one small file per viewer, `community.json` the community recap.
- Only viewers shown in ReapeR Wrapped are included. Bots, the broadcaster and anyone hidden or anonymous in Privacy are left out.
- No Twitch user IDs, ledger rows or file paths are in the data. Each file holds only what the recap shows.
- To remove someone: re-export from ReapeR Wrapped after setting them to Hidden, then publish the new commit.

## Third-party assets
| Asset | Use | Licence |
|---|---|---|
| Cinzel (`fonts/Cinzel.ttf`) | headings | SIL Open Font License 1.1 (`licenses/OFL-1.1.txt`) |
| Inter (`fonts/Inter.woff2`) | text | SIL Open Font License 1.1 |
| IBM Plex Mono (`fonts/IBMPlexMono-*.woff2`) | numbers | SIL Open Font License 1.1 |

Notices for the three fonts are in `licenses/FONTS.txt`.

- Artwork in `art/` and `brand/` (backgrounds, rank emblems, medals, avatars, logo): made for ReapeR LegioN with local AI image tools and the broadcaster's own logo.
- Music: generated in the browser by code (`makeMusic` in `js/video.js`, Web Audio oscillators). There is no audio file and no sample.
- `art/m/` (phone backgrounds) and `art/s/` (small avatars, emblems and medals) are resized copies of the artwork.
