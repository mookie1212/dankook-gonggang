# Assets and licenses

Every asset the page loads, where it came from, and what applies to it.
Fill in the TODOs before the site goes public.

| Asset | Source | License / terms | Status |
|---|---|---|---|
| `index.html` (app logic, data, Korean copy) | Our own artifact, "단국 공강 루틴" (claude.ai) | Ours | Content unchanged; only CSS variables, the font link, and the new intro were added |
| `campus2.jpg` (campus map photo) | Screenshot of a **NAVER Map** (the NAVER logo is visible bottom-right) | Naver's map terms limit reuse of map images. Credited under the map as "지도 © NAVER Corp." (owner's decision, 2026-12-03) | Credited |
| `assets/bear.min.glb` (3D bear, 146 KB, ~6.8k triangles) | Design: your Meshy 7.5 generation "faceted_gold_roaring_bear_3d" (free account, download is Pro-only). Mesh: rebuilt with **TRELLIS** (Microsoft, `trellis-community/TRELLIS` Space on Hugging Face) from a screenshot of that Meshy render (`reference/bear/meshy-render.png`), then optimized with gltf-transform | TRELLIS code and weights: MIT. **TODO:** the shape comes from your Meshy generation, so check what Meshy's free-tier terms say about using outputs (e.g. attribution or license requirements). | In use; the page recolors it bronze |
| `assets/bear.png` (fallback still, 1440×909) | Rendered from the GLB on this page (`__introSnap()`), bear on black, blended into the page with `mix-blend-mode: lighten` | Same as the GLB | In use |
| Intro design (shader, sparks, orbit, grid, progress dashes) | Adapted from the getlayers "Laocoön: Bronze and Time" template, free tier (`reference/laocoon-prompt.md`) | **TODO:** check getlayers' terms for the free tier. None of their hosted assets (horse GLB, `1.png`) are used or hotlinked. | Code only |
| Three.js r0.160.0 (+ GLTFLoader, DRACOLoader, RoomEnvironment) | unpkg CDN, version pinned | MIT | OK |
| Draco decoder (used only if the GLB is Draco-compressed) | unpkg CDN, three@0.160.0 | Apache-2.0 | OK |
| IBM Plex Sans KR, Noto Serif KR, Italiana | Google Fonts | SIL Open Font License 1.1 | OK |

## The campus map
`campus2.jpg` is a Naver Map screenshot. It now carries a small "지도 © NAVER Corp." credit under the map.
If you ever want a map with clearer rights, an OpenStreetMap export (ODbL, "© OpenStreetMap contributors") or the
school's own campus map (with permission) would work. The SVG route coordinates are tied to this image, so a swap
means re-aligning `MAPXY`, which is a content change.

## The bear
- A generic roaring bear on a rock, not the school's mascot.
- Rebuild steps: `raw/bear-trellis.glb` (TRELLIS output, kept out of git) →
  `npx @gltf-transform/cli optimize raw/bear-trellis.glb assets/bear.min.glb --compress false --simplify false --texture-compress webp --texture-size 256`
- The page recolors it bronze (roughness 0.42, metalness 0.92, flat shading for the facets), computes its normals,
  scales it to 3.5 units, recenters it, and sets the pivot at y = 0.2 so the plinth stays in frame.
