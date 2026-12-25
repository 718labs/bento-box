// Bento Box — pure game engine. No DOM, no storage. Fully testable.
export const COLS = 5, ROWS = 4, CELLS = COLS * ROWS; // 20 placements

export const TILES = {
  rice:     { name: "Rice",     hint: "Loves toppings next door",        weight: 5 },
  salmon:   { name: "Salmon",   hint: "Best on rice, likes seaweed",     weight: 3 },
  egg:      { name: "Egg",      hint: "Loves rice and pickles",          weight: 3 },
  pickles:  { name: "Pickles",  hint: "Brightens egg and tofu",          weight: 3 },
  seaweed:  { name: "Seaweed",  hint: "Wraps rice and salmon",           weight: 3 },
  tofu:     { name: "Tofu",     hint: "Loves pickles and seaweed",       weight: 3 },
  fruit:    { name: "Fruit",    hint: "Dessert — keep away from meat",   weight: 2 },
  meatball: { name: "Meatball", hint: "Loves rice, crowds fruit",        weight: 3 },
};
export const GUIDED_TILES = ["rice", "salmon", "egg", "pickles", "seaweed"];

// Royal Menu twists: one per full game.
export const MENUS = [
  { id: "salmon-festival", label: "Salmon Festival", desc: "Salmon scores double.", double: "salmon" },
  { id: "rice-harvest",    label: "Rice Harvest",    desc: "Rice scores double.", double: "rice" },
  { id: "sweet-ending",    label: "Sweet Ending",    desc: "Fruit scores double.", double: "fruit" },
  { id: "pickle-party",    label: "Pickle Party",    desc: "Pickles score double.", double: "pickles" },
  { id: "meatball-day",    label: "Meatball Day",    desc: "Meatballs score double.", double: "meatball" },
  { id: "tofu-week",       label: "Tofu Week",       desc: "Tofu scores double.", double: "tofu" },
  { id: "no-pickles",      label: "No Pickles Today", desc: "Pickles score nothing.", zero: "pickles" },
  { id: "chefs-salmon",    label: "Chef's Salmon",   desc: "Each Salmon is worth +5 extra.", flat: { salmon: 5 } },
];

export function neighbors(i) {
  const r = Math.floor(i / COLS), c = i % COLS, out = [];
  if (r > 0) out.push(i - COLS);
  if (r < ROWS - 1) out.push(i + COLS);
  if (c > 0) out.push(i - 1);
  if (c < COLS - 1) out.push(i + 1);
  return out;
}

// Score of one filled cell given its orthogonal neighbors.
export function cellScore(board, i, menu = null) {
  const t = board[i];
  if (!t) return 0;
  const adj = neighbors(i).map((j) => board[j]).filter(Boolean);
  const n = (types) => adj.filter((a) => types.includes(a)).length;
  let s = 0;
  switch (t) {
    case "rice":     s = 1 + 2 * n(["salmon", "egg", "meatball", "tofu"]); break;
    case "salmon":   s = 3 + 2 * n(["rice"]) + 1 * n(["seaweed"]); break;
    case "egg":      s = 2 + 2 * n(["rice"]) + 1 * n(["pickles"]); break;
    case "pickles":  s = 1 + 2 * n(["egg", "tofu"]) + 1 * n(["rice"]); break;
    case "seaweed":  s = 1 + 2 * n(["rice", "salmon"]); break;
    case "tofu":     s = 2 + 2 * n(["pickles", "seaweed"]); break;
    case "fruit":    s = 4 - 2 * n(["meatball", "salmon"]); break;
    case "meatball": s = 3 + 2 * n(["rice"]) - 1 * n(["fruit"]); break;
    default: s = 0;
  }
  if (menu) {
    if (menu.zero === t) s = 0;
    if (menu.double === t) s *= 2;
    if (menu.flat && menu.flat[t]) s += menu.flat[t];
  }
  return s;
}

export function boardScore(board, menu = null) {
  let total = 0;
  for (let i = 0; i < CELLS; i++) total += cellScore(board, i, menu);
  return total;
}

// Points a placement would add right now (its own score + neighbor boosts).
export function previewScore(board, i, tile, menu = null) {
  if (board[i]) return null;
  const before = boardScore(board, menu);
  const next = board.slice(); next[i] = tile;
  return boardScore(next, menu) - before;
}

// Human explanation of a placement, e.g. "Salmon +7 — next to 1 Rice, also boosts 2 neighbors."
export function explainPlacement(board, i, tile, menu = null) {
  const pts = previewScore(board, i, tile, menu);
  const next = board.slice(); next[i] = tile;
  const own = cellScore(next, i, menu);
  const adj = neighbors(i).filter((j) => board[j]);
  const counts = {};
  for (const j of adj) counts[board[j]] = (counts[board[j]] || 0) + 1;
  const parts = Object.entries(counts).map(([t, c]) => `${c} ${TILES[t].name}`);
  const boosted = adj.filter((j) => cellScore(next, j, menu) > cellScore(board, j, menu)).length;
  let why = parts.length ? `next to ${parts.join(", ")}` : "no neighbors yet";
  if (boosted) why += `, also boosts ${boosted} neighbor${boosted > 1 ? "s" : ""}`;
  if (menu && menu.double === tile) why += ` (${menu.label}: doubled)`;
  if (menu && menu.zero === tile) why += ` (${menu.label}: scores nothing)`;
  return { pts, own, text: `${TILES[tile].name} ${pts >= 0 ? "+" : ""}${pts} — ${why}.` };
}

// ---- deterministic RNG (mulberry32) + string seed hash ----
export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rngFromSeed(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function dailySeed(dateStr) { return hashSeed("bento-box:" + dateStr); }

// Generate the full draft sequence: CELLS offers of 3 tiles + the Royal Menu.
export function makeGame(seed, { guided = false } = {}) {
  const rand = rngFromSeed(seed);
  const pool = guided ? GUIDED_TILES : Object.keys(TILES);
  const bag = [];
  for (const t of pool) for (let k = 0; k < TILES[t].weight; k++) bag.push(t);
  const draw = () => bag[Math.floor(rand() * bag.length)];
  const offers = [];
  for (let turn = 0; turn < CELLS; turn++) offers.push([draw(), draw(), draw()]);
  const menu = guided ? null : MENUS[Math.floor(rand() * MENUS.length)];
  return { offers, menu };
}

export function emptyBoard() { return Array(CELLS).fill(null); }
export function isFull(board) { return board.every(Boolean); }

export function scoreTitle(score) {
  if (score >= 190) return "Bento Master";
  if (score >= 160) return "Head Chef";
  if (score >= 135) return "Lunchbox Pro";
  if (score >= 110) return "Home Cook";
  if (score >= 85)  return "Snack Packer";
  return "First Bento";
}
