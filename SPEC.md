# Bento Box — Spec

Original tile-drafting game for the 718labs collection. Client-only PWA,
modeled on Five Dice / Five Letters / Solitaire style tokens. Mobile-first,
responsive, modern/clean/gamey. No server, no accounts; stats and saves in
localStorage. Unified Pointer Events: drag (mouse/trackpad/finger) is primary,
tap-tap secondary; board cells are persistent and drag move/up listeners live
on `window` (Chess lesson).

## Game
- 5×4 box (20 placements). Each turn draft 1 of 3 food tiles and place it.
- Tiles (original SVG art, no emoji in game art): Rice, Salmon, Egg, Pickles,
  Seaweed, Tofu, Fruit, Meatball.
- Orthogonal adjacency scoring only. Placement points = board-score delta, so
  boosting existing neighbors counts. Preview `+score` badge on every empty
  square once a tile is selected/dragged (red if negative); placement message
  explains why ("Salmon +7 — next to 1 Rice, also boosts 1 neighbor").
- Scoring: Rice 1+2/topping neighbor; Salmon 3+2/rice+1/seaweed;
  Egg 2+2/rice+1/pickles; Pickles 1+2/egg-or-tofu+1/rice;
  Seaweed 1+2/rice-or-salmon; Tofu 2+2/pickles-or-seaweed;
  Fruit 4−2/meatball-or-salmon; Meatball 3+2/rice−1/fruit.
- Royal Menu twist per full game (tile doubles, pickles worthless, salmon +5…).
- Modes: Guided first game (5 foods, no menu), Daily (date-seeded identical
  offers + menu, streak/best streak, no double-count), Solo,
  Pass & Play 2–4 (own boxes, same draft offers each round).
- One undo per game, score titles (calibrated by simulation: greedy median
  ~151, random median ~78; Bento Master ≥190), best/stats, share result,
  save/restore (stale daily discarded), WebAudio sounds with mute,
  Dark/Light/Matcha themes.

## Clarity
Plain-language "How it works" box, first-run 3-step tutorial overlay,
one-line hint on each draft tile, full How to Play + tile guide,
permanent Install-on-your-phone section.

## Platform
- `manifest.webmanifest` (standalone, 192/512/maskable), `sw.js` precache +
  network-first navigation + `skipWaiting`/`clients.claim`, old caches deleted.
- Asset/cache version `20261224-bb00001`; bump CSS/JS `?v=` and SW cache together.
- Favicons PNG/ICO/Apple-touch. Pure engine in `src/engine.js`; tests in
  `tests/` (`npm test`), syntax via `npm run check`.
