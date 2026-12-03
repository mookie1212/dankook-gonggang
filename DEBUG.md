# 단국 공강 루틴: testing and debugging guide

For teammates testing the site. Read the test checklist, try the site on your own phone and laptop,
and report anything odd as a GitHub issue (see the last section).

- **Live site:** https://mookie1212.github.io/dankook-gonggang/
- **QR code:** [`share/qr.png`](share/qr.png) (for slides and print) and [`share/qr.svg`](share/qr.svg) (scales cleanly).
  It opens the live site.
- **Repo:** https://github.com/mookie1212/dankook-gonggang

![QR code for the live site](share/qr.png)

## What's in the repo

| Path | What it is |
|---|---|
| `index.html` | The whole app: content, styles, app logic, plus the intro section and its small controller at the end |
| `assets/intro3d.js` | The 3D bear intro (Three.js). It only loads after the page has loaded |
| `assets/bear.min.glb` | The bear model (146 KB) |
| `assets/bear.png` | Still image used when 3D is off |
| `campus2.jpg` | Campus map image (NAVER map, credited under the map) |
| `share/` | QR code for the live site |
| `ASSETS.md` | Where every asset came from, licenses, and how to rebuild the bear |
| `reference/` | The intro template prompt and the bear reference render |

## Run it locally

ES modules don't load from `file://`, so double-clicking `index.html` won't show the 3D intro. Serve the folder instead:

```powershell
npx --yes http-server -p 5173 -c-1
```

or, with Python:

```powershell
python -m http.server 5173
```

Then open http://localhost:5173. To test on your phone, use your laptop's local IP (same Wi-Fi), e.g. `http://192.168.0.12:5173`.

## Debug switches

| What | How |
|---|---|
| Force the still image instead of 3D | Add `?intro=static` to the URL: https://mookie1212.github.io/dankook-gonggang/?intro=static |
| Same, the way real users get it | DevTools → Rendering → "Emulate CSS prefers-reduced-motion: reduce", then reload. Or turn on "Reduce motion" in your phone's settings |
| Intro scroll progress | In the console: `__intro.p` (0 at the top of the intro, 1 at its end) |
| Snapshot the bear | In the console: `__introSnap()` returns a PNG data URL of the bear on black (3D mode only) |
| Was 3D used? | `document.getElementById('intro').classList` contains `static` when the still image is used instead of 3D |

If the 3D intro fails to load, the page falls back to the still image and logs `intro 3D off: …` as a console warning. Send that line with your bug report.

When 3D is off on purpose: reduced motion is on, the browser has no WebGL, `?intro=static` is set, or the module failed to load (e.g. unpkg.com blocked).

## Saved data (localStorage)

The app keeps everything in the browser, nothing on a server. Keys:

| Key | Holds |
|---|---|
| `gongang-tt2` | Timetable (a sample timetable is shown until you change it) |
| `gongang-food2` | 학식 filters: budget, time, tastes, where |
| `gongang-hist` | Recently eaten menus (used to rank repeats lower) |
| `gongang-want` | The 식사 / 공부 / 카페 / 휴식 / 놀기 toggles |
| `gongang-req` | Requests typed into the AI box, per weekday |
| `gongang-ai` | Plans the AI box made for each gap |

Reset to a fresh first visit (run in the console, then reload):

```js
Object.keys(localStorage).filter(k => k.startsWith('gongang-')).forEach(k => localStorage.removeItem(k));
```

Or just open the site in a private/incognito window.

## The AI box

On claude.ai the box calls Claude. On GitHub Pages it can't, so it uses a built-in rule parser that reads
times and keywords from what you type. This is expected, not a bug. Do report it if the parser
misreads a reasonable sentence. Include the exact sentence.

## Test checklist

Try each on **a phone** and **a laptop**, in **light** and **dark** mode.

- [ ] Intro: the bear loads and turns as you scroll. The 4 slides fade in and out in order. No text overlaps the bear
- [ ] "바로 시작하기 ↓" jumps straight to the app
- [ ] `?intro=static` shows the still bear, and the slides still work
- [ ] Timetable: enter classes, the gaps (공강) show up correctly, and the data survives a reload
- [ ] Routine: each gap gets places in order. The numbered route appears on the campus map
- [ ] Map ↔ timeline: tapping one highlights the other
- [ ] 학식 tab (`#food`): filters for price, time, and taste work. Recently eaten menus drop in rank
- [ ] AI box: type something like "3시부터 공강인데 조용히 공부하고 싶어" and check the answer makes sense
- [ ] No sideways scrolling on a phone
- [ ] Text is readable everywhere (contrast), in light and dark
- [ ] Speed: first screen appears quickly, even on mobile data

## Known limits

- The bear was rebuilt from one front image (TRELLIS), so its back side is the model's guess.
- Licensing TODOs (Meshy free-tier terms, getlayers template terms) are listed in `ASSETS.md`.
- The campus map is a NAVER map screenshot, credited "지도 © NAVER Corp." under the map.
- Three.js and the Draco decoder load from unpkg.com. If that's blocked (some school networks), the still image is shown.

## Reporting a bug

Open an issue at https://github.com/mookie1212/dankook-gonggang/issues with:

1. Device, OS, and browser (e.g. iPhone 13, iOS 18, Safari)
2. Light or dark mode
3. What you did, what you expected, what happened
4. A screenshot or screen recording
5. Any red errors or `intro 3D off` lines from the console (on a laptop: F12 → Console)
