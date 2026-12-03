# 단국 공강 루틴: handoff for editing

This file is for a teammate's Claude (Claude Code reads `CLAUDE.md` automatically; on claude.ai, upload the zip
or this file and say "read CLAUDE.md first"). It explains how to open the project and where everything lives.

## What this is

A one-page web app for Dankook University (Jukjeon campus) students. You enter a timetable. The app finds the gaps
between classes (공강), plans what to do in each gap (meal, study, café, rest, play), and draws the route on a
campus map. A second tab, 학식 추천, picks cafeteria and nearby restaurant meals by price, time and taste.
It opens with a scroll-driven 3D bronze bear intro.

- Live site: https://mookie1212.github.io/dankook-gonggang/ (GitHub Pages, served from `main`, root folder)
- Repo: https://github.com/mookie1212/dankook-gonggang
- No build step, no framework, no package.json. Plain HTML, CSS and JavaScript. All UI text is Korean.

## Open and run it

The page uses ES modules and loads a 3D model, so it must be served over http. Opening `index.html` straight
from disk (`file://`) shows the app but not the 3D intro.

From the project folder:

```powershell
npx --yes http-server -p 5173 -c-1
```

or `python -m http.server 5173`, then open http://localhost:5173. Reload after each edit (`-c-1` turns off caching).
Needs internet: Three.js and the fonts load from unpkg.com and Google Fonts.

## Files

| Path | What it is |
|---|---|
| `index.html` | The whole app (~1830 lines): markup, both style blocks, app data and logic, intro controller |
| `assets/intro3d.js` | The 3D intro (Three.js r0.160.0, ~310 lines). Loaded lazily after the page loads |
| `assets/bear.min.glb` | Bear model (TRELLIS mesh, 146 KB). The code recolors it bronze |
| `assets/bear.png` | Still bear image, used when 3D is off |
| `campus2.jpg` | Campus map image (NAVER map screenshot, credited under the map) |
| `share/qr.png`, `share/qr.svg` | QR code for the live site |
| `ASSETS.md` | Source and license of every asset, and how to rebuild the bear |
| `DEBUG.md` | Testing checklist, console helpers, saved-data keys, bug report template |
| `reference/` | Design reference only (intro template prompt, bear render). Not loaded by the page |

## Map of `index.html`

Line numbers are approximate; search for the names.

| Lines | Part |
|---|---|
| 7–356 | **Base styles.** Colors are CSS variables in `:root` (`--bg`, `--acc`, `--gold`, `--wool`, `--c-class`, `--c-study`…), using `light-dark()` for both themes |
| 357–450 | **Redesign styles** (bronze/sapphire look, header, hero, map frame, `.mapcredit`) and **all intro CSS** (`.intro`, `.islide`, `.intro-still`) |
| 454–470 | **Intro section** `#intro`: 4 slides (`.islide`, Korean copy), skip link "바로 시작하기 ↓" |
| 472–560 | **App markup**: header with tabs (`#routine` / `#food`), routine screen (`#hero`, wants, timetable, result + map `#map`), food screen |
| 561–1760 | **App script** (see below) |
| 1763–1827 | **Intro**: import map for Three.js, then the intro controller (scroll progress, slide timing `RANGES`, skip link, fallback rules, lazy `import('./assets/intro3d.js')`) |

### App script, by name

- **Data:** `BLD`, `ZONE`, `STORE` (buildings and cafeteria locations), `MENU` (all cafeteria/restaurant menus with prices),
  `CAFE`, `PLAY`, `CAFES`, `SPOTS` (places), `TASTES`, `KINDS`, `SPEED`, `STORE_ORDER`, `TIMES`, `WHERE`, `DAYS`.
- **Sample timetable:** `SAMPLE` (shown until the user enters their own).
- **Map geometry:** `MAPXY` (building pixel positions on `campus2.jpg`), `RNODE` + `REDGE` (walking path graph), `ROUTES`.
  These are tied to the map image. If you swap the image, every coordinate must be re-measured.
- **Planning logic:** `ruleRead()` (reads times and wishes from typed Korean), `plan()` (builds a gap's schedule),
  `planAI()` (applies AI-box requests), `INFO` (place descriptions).
- **Rendering:** `renderHero()`, `renderReqs()`, `renderRoutine()`, `renderFood()`, `route()` (switches tabs on the URL hash).
- **AI box:** near line 1698, `window.claude.use(...)`. That only exists when the page runs inside claude.ai.
  Everywhere else (GitHub Pages, localhost) it falls back to `ruleRead()`. This is expected.
- **Saved data:** `load()` / `keep()` wrap localStorage. Keys: `gongang-tt2` (timetable), `gongang-food2` (food filters),
  `gongang-hist` (recently eaten), `gongang-want` (activity toggles), `gongang-req` (AI requests), `gongang-ai` (AI plans).
  If you change the shape of saved data, bump the key name (e.g. `gongang-tt3`) so old saved data doesn't break the page.

## Common edits

| To change… | Edit |
|---|---|
| Intro slide text | The 4 `.islide` blocks in `#intro` (~line 454). Keep the `<br>` line breaks short; titles are split into letters by the controller |
| When each slide shows | `RANGES` in the intro controller (pairs of scroll progress 0–1) |
| Colors | `:root` variables in the first `<style>`, and overrides in the second |
| Menus, prices, places | `MENU`, `CAFE`, `CAFES`, `SPOTS`, `PLAY` in the app script |
| Bear material, camera, sparks | `assets/intro3d.js` (`place()` for material and size, the orbit code for camera) |
| Replace the bear | Swap `assets/bear.min.glb` (keep it small, under ~500 KB), then re-snapshot `bear.png` with `__introSnap()` in the console |

## Rules for edits

1. Test on a phone-sized window and a desktop, in light and dark mode, before pushing.
2. Keep the intro's fallback working: reduced motion, no WebGL, or `?intro=static` must show `bear.png` and the slides.
3. Keep the "지도 © NAVER Corp." credit under the map (`.mapcredit`).
4. Keep `ASSETS.md` up to date when you add or replace an image, model, font or library.
5. Don't hotlink assets from other sites. Put them in `assets/`.

## Publishing changes

The live site updates when files are pushed to `main` on the GitHub repo (rebuild takes about a minute; browsers
may cache the old version for ~10 minutes). Only collaborators on the repo can push. Otherwise send the edited
files to the repo owner.
