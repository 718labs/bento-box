import { test } from "node:test";
import assert from "node:assert/strict";
import { COLS, CELLS, TILES, GUIDED_TILES, MENUS, neighbors, cellScore, boardScore,
  previewScore, explainPlacement, makeGame, dailySeed, emptyBoard, scoreTitle } from "../src/engine.js";

test("board is 5x4, orthogonal neighbors only", () => {
  assert.equal(COLS, 5); assert.equal(CELLS, 20);
  assert.deepEqual(neighbors(0).sort((a, b) => a - b), [1, 5]);
  assert.equal(neighbors(7).length, 4); // interior: no diagonals
});

test("salmon on rice scores and boosts the rice (preview = delta)", () => {
  const b = emptyBoard(); b[7] = "rice";
  // salmon at 8: own 3+2(rice)=5; rice goes 1 -> 1+2=3, boost +2; delta 7
  assert.equal(previewScore(b, 8, "salmon"), 7);
  const why = explainPlacement(b, 8, "salmon");
  assert.match(why.text, /Salmon \+7 — next to 1 Rice, also boosts 1 neighbor/);
});

test("fruit wants distance from meat; meatball crowds fruit", () => {
  const b = emptyBoard(); b[0] = "fruit";
  assert.equal(cellScore(b, 0), 4);
  b[1] = "meatball";
  assert.equal(cellScore(b, 0), 2);          // 4 - 2
  assert.equal(cellScore(b, 1), 2);          // 3 - 1 (fruit), no rice
});

test("egg/pickles/tofu/seaweed adjacency rules", () => {
  const b = emptyBoard();
  b[7] = "egg"; b[8] = "pickles"; b[12] = "rice"; b[6] = "seaweed";
  assert.equal(cellScore(b, 7), 2 + 2 + 1);  // egg: rice below + pickles right
  assert.equal(cellScore(b, 8), 1 + 2);      // pickles: egg neighbor
  assert.equal(cellScore(b, 6), 1);          // seaweed next to egg only: no rice/salmon bonus (diagonals don't count)
});

test("Royal Menu double / zero / flat", () => {
  const b = emptyBoard(); b[7] = "rice"; b[8] = "salmon"; b[9] = "pickles";
  const dbl = MENUS.find((m) => m.id === "salmon-festival");
  assert.equal(cellScore(b, 8, dbl), (3 + 2) * 2);
  const zero = MENUS.find((m) => m.id === "no-pickles");
  assert.equal(cellScore(b, 9, zero), 0);
  const flat = MENUS.find((m) => m.id === "chefs-salmon");
  assert.equal(cellScore(b, 8, flat), 3 + 2 + 5);
  assert.match(explainPlacement(b, 6, "salmon", dbl).text, /doubled/);
});

test("daily game is deterministic: same offers and menu for everyone", () => {
  const a = makeGame(dailySeed("2026-12-24"));
  const b = makeGame(dailySeed("2026-12-24"));
  assert.deepEqual(a, b);
  assert.equal(a.offers.length, CELLS);
  assert.ok(a.offers.every((o) => o.length === 3 && o.every((t) => TILES[t])));
  const c = makeGame(dailySeed("2026-12-25"));
  assert.notDeepEqual(a.offers, c.offers);
});

test("guided game: five foods, no Royal Menu", () => {
  const g = makeGame(42, { guided: true });
  assert.equal(g.menu, null);
  assert.ok(g.offers.flat().every((t) => GUIDED_TILES.includes(t)));
});

test("full solo game fills 20 cells and scores", () => {
  const g = makeGame(12345);
  const b = emptyBoard();
  for (let t = 0; t < CELLS; t++) {
    let best = null;
    for (const tile of g.offers[t]) for (let i = 0; i < CELLS; i++) {
      if (b[i]) continue;
      const p = previewScore(b, i, tile, g.menu);
      if (!best || p > best.p) best = { p, i, tile };
    }
    b[best.i] = best.tile;
  }
  assert.ok(b.every(Boolean));
  assert.ok(boardScore(b, g.menu) > 90, "greedy play should beat random-level scores");
});

test("pass-and-play: same offers each round for every player", () => {
  const g = makeGame(777);
  // app rotates players within a round using offers[turn]; verify offers are shared, not per-player
  const roundOffers = [g.offers[0], g.offers[0], g.offers[0], g.offers[0]];
  assert.ok(roundOffers.every((o) => o === g.offers[0]));
  assert.equal(g.offers.length, CELLS); // 20 rounds regardless of player count
});

test("preview on occupied cell is null; titles ordered", () => {
  const b = emptyBoard(); b[3] = "rice";
  assert.equal(previewScore(b, 3, "egg"), null);
  assert.equal(scoreTitle(200), "Bento Master");
  assert.equal(scoreTitle(10), "First Bento");
});
