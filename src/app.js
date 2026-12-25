import { COLS, ROWS, CELLS, TILES, makeGame, dailySeed, emptyBoard, boardScore,
  previewScore, explainPlacement, scoreTitle } from "./engine.js?v=20261224-bb00001";
import { tileSVG } from "./tiles.js?v=20261224-bb00001";

const $ = (id) => document.getElementById(id);
const boardEl = $("board"), draftEl = $("draft"), msgEl = $("message");
const SAVE_KEY = "bento-box-save-v1", STATS_KEY = "bento-box-stats-v1", PREF_KEY = "bento-box-prefs-v1";

// ---------- sound (WebAudio, guarded so audio can never block play) ----------
let audioCtx = null, soundOn = true;
function beep(freq, dur = 0.09) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.type = "sine";
    g.gain.setValueAtTime(0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
  } catch {}
}
const sounds = { select: () => beep(520), place: (pts) => beep(440 + Math.max(0, pts) * 30, 0.14),
  bad: () => beep(180), win: () => { beep(660, .15); setTimeout(() => beep(880, .2), 130); } };

// ---------- state ----------
let mode = "guided";            // guided | daily | solo | pass
let players = 2;
let offers = [], menu = null, boards = [emptyBoard()], turn = 0, current = 0;
let selected = null;            // draft index 0..2
let undoLeft = 1, lastMove = null, finished = false, dailyDate = null, countedDaily = false;
let justPlaced = -1;

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function loadJSON(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function saveJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} }

function startGame(newMode = mode) {
  mode = newMode;
  players = mode === "pass" ? Number($("players").value) : 1;
  dailyDate = mode === "daily" ? todayStr() : null;
  const seed = mode === "daily" ? dailySeed(dailyDate)
    : (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  const g = makeGame(seed, { guided: mode === "guided" });
  offers = g.offers; menu = g.menu;
  boards = Array.from({ length: players }, emptyBoard);
  turn = 0; current = 0; selected = null; undoLeft = 1; lastMove = null;
  finished = false; countedDaily = false; justPlaced = -1;
  $("resultCard").hidden = true;
  msgEl.textContent = mode === "guided"
    ? "Guided game: five foods, no twist. Pick a tile, then tap a square — or drag it in."
    : "Pick a tile below, then tap a square — or drag it in. Numbers preview your points.";
  render(); persist();
}

function currentBoard() { return boards[current]; }
function currentOffer() { return offers[Math.min(turn, CELLS - 1)]; }

function place(cell) {
  if (finished || selected === null) return;
  const board = currentBoard();
  if (board[cell]) { sounds.bad(); return; }
  const tile = currentOffer()[selected];
  const why = explainPlacement(board, cell, tile, menu);
  lastMove = { player: current, cell, tile, turn, prevSelected: selected };
  board[cell] = tile;
  justPlaced = cell; selected = null;
  render();                       // render before sound: audio errors never block advance
  sounds.place(why.pts);
  msgEl.textContent = why.text;
  // advance: pass-and-play rotates players within the same round's offer
  if (mode === "pass" && current < players - 1) {
    current++;
    msgEl.textContent += ` Player ${current + 1}, your draft.`;
  } else {
    current = 0; turn++;
  }
  if (turn >= CELLS) finish();
  render(); persist();
}

function finish() {
  finished = true;
  const scores = boards.map((b) => boardScore(b, menu));
  const best = Math.max(...scores);
  let title, text;
  if (mode === "pass") {
    const winners = scores.map((s, i) => s === best ? i + 1 : null).filter(Boolean);
    title = winners.length > 1 ? `Tie — Players ${winners.join(" & ")}!` : `Player ${winners[0]} wins!`;
    text = scores.map((s, i) => `Player ${i + 1}: ${s} (${scoreTitle(s)})`).join(" · ");
  } else {
    title = `${scoreTitle(scores[0])} — ${scores[0]} points`;
    text = menu ? `Royal Menu: ${menu.label}. ${menu.desc}` : "Guided game complete. Try Daily or Solo for the full menu.";
  }
  $("resultTitle").textContent = title;
  $("resultText").textContent = text;
  $("resultCard").hidden = false;
  msgEl.textContent = "Box full. " + title;
  sounds.win();
  recordStats(scores);
}

function recordStats(scores) {
  const st = loadJSON(STATS_KEY, { games: 0, best: 0, dailyStreak: 0, dailyBestStreak: 0, lastDaily: null });
  st.games++;
  st.best = Math.max(st.best, ...scores);
  if (mode === "daily" && !countedDaily) {
    countedDaily = true;
    const y = new Date(); y.setDate(y.getDate() - 1);
    const yStr = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
    st.dailyStreak = st.lastDaily === yStr ? st.dailyStreak + 1
      : st.lastDaily === dailyDate ? st.dailyStreak : 1;
    st.lastDaily = dailyDate;
    st.dailyBestStreak = Math.max(st.dailyBestStreak, st.dailyStreak);
  }
  saveJSON(STATS_KEY, st); renderStats();
}
function renderStats() {
  const st = loadJSON(STATS_KEY, null);
  $("stats").textContent = !st || !st.games ? "No games yet."
    : `${st.games} game${st.games > 1 ? "s" : ""} · Best score ${st.best} · Daily streak ${st.dailyStreak} (best ${st.dailyBestStreak})`;
}

// ---------- rendering (cells built once, updated in place — Chess lesson) ----------
const cellEls = [];
for (let i = 0; i < CELLS; i++) {
  const b = document.createElement("button");
  b.className = "cell empty"; b.dataset.cell = i;
  b.setAttribute("aria-label", `Square ${i + 1}`);
  boardEl.appendChild(b); cellEls.push(b);
}
function render() {
  const board = currentBoard();
  const offer = finished ? [] : currentOffer();
  for (let i = 0; i < CELLS; i++) {
    const el = cellEls[i], t = board[i];
    el.className = "cell " + (t ? "filled" : "empty") + (i === justPlaced ? " justPlaced" : "");
    let html = t ? tileSVG(t) : "";
    if (!t && selected !== null && !finished) {
      const p = previewScore(board, i, offer[selected], menu);
      html += `<span class="preview${p < 0 ? " neg" : ""}">${p >= 0 ? "+" : ""}${p}</span>`;
    }
    if (el._html !== html) { el.innerHTML = html; el._html = html; }
    el.setAttribute("aria-label", t ? `${TILES[t].name}` : `Empty square ${i + 1}`);
  }
  draftEl.innerHTML = "";
  offer.forEach((tile, idx) => {
    const d = document.createElement("div");
    d.className = "draftTile" + (selected === idx ? " selected" : "");
    d.dataset.idx = idx; d.setAttribute("role", "button"); d.tabIndex = 0;
    d.setAttribute("aria-label", `Draft ${TILES[tile].name}. ${TILES[tile].hint}`);
    d.innerHTML = `${tileSVG(tile)}<span class="name">${TILES[tile].name}</span><span class="hint">${TILES[tile].hint}</span>`;
    draftEl.appendChild(d);
  });
  $("draftLabel").textContent = finished ? "Draft: box full"
    : mode === "pass" ? `Player ${current + 1} — draft: choose one tile` : "Draft: choose one tile";
  $("turnLabel").textContent = `Turn ${Math.min(turn + 1, CELLS)}/${CELLS}`;
  $("playerLabel").textContent = mode === "pass" ? `Player ${current + 1} of ${players}`
    : mode === "daily" ? `Daily ${dailyDate}` : mode[0].toUpperCase() + mode.slice(1);
  $("scoreLabel").textContent = mode === "pass"
    ? boards.map((b, i) => `P${i + 1} ${boardScore(b, menu)}`).join(" · ")
    : `Score ${boardScore(board, menu)}`;
  $("menuLabel").textContent = menu ? `👑 Royal Menu: ${menu.label} — ${menu.desc}` : "";
  $("undo").textContent = `Undo (${undoLeft})`;
  $("undo").disabled = !undoLeft || !lastMove || finished;
  document.querySelectorAll(".modes button").forEach((b) =>
    b.classList.toggle("active", b.dataset.mode === mode));
  $("playersWrap").hidden = mode !== "pass";
}

// ---------- input: drag primary, tap-tap secondary, window move/up ----------
let drag = null; // {idx, pointerId, startX, startY, active, ghost, over}
function cellFromPoint(x, y) {
  const r = boardEl.getBoundingClientRect();
  const c = Math.floor(((x - r.left) / r.width) * COLS);
  const row = Math.floor(((y - r.top) / r.height) * ROWS);
  if (c < 0 || c >= COLS || row < 0 || row >= ROWS) return -1;
  return row * COLS + c;
}
function clearDrop() { cellEls.forEach((el) => el.classList.remove("dropOk", "dropBad")); }
function endDrag() { drag?.ghost?.remove(); drag = null; clearDrop(); }

draftEl.addEventListener("pointerdown", (e) => {
  if (finished || (e.button !== undefined && e.button !== 0)) return;
  const el = e.target.closest(".draftTile");
  if (!el) return;
  e.preventDefault();
  const idx = Number(el.dataset.idx);
  selected = idx; sounds.select(); render();
  const tile = currentOffer()[idx];
  const ghost = document.createElement("div");
  ghost.className = "ghost"; ghost.innerHTML = tileSVG(tile);
  const size = boardEl.getBoundingClientRect().width / COLS;
  ghost.style.width = ghost.style.height = size + "px";
  ghost.hidden = true;
  ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%) scale(1.08)`;
  document.body.appendChild(ghost);
  drag = { idx, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, active: false, ghost, over: -1 };
});
window.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  if (!drag.active && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 8) return;
  drag.active = true; drag.ghost.hidden = false; e.preventDefault();
  drag.ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%) scale(1.08)`;
  const over = cellFromPoint(e.clientX, e.clientY);
  if (over !== drag.over) {
    drag.over = over; clearDrop();
    if (over >= 0) cellEls[over].classList.add(currentBoard()[over] ? "dropBad" : "dropOk");
  }
});
window.addEventListener("pointerup", (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const { active } = drag;
  const cell = cellFromPoint(e.clientX, e.clientY);
  endDrag();
  if (active && cell >= 0) place(cell);   // tap (not active) just keeps selection for tap-tap
});
window.addEventListener("pointercancel", () => endDrag());

boardEl.addEventListener("pointerdown", (e) => {
  if (finished || (e.button !== undefined && e.button !== 0)) return;
  const el = e.target.closest(".cell");
  if (!el) return;
  const cell = Number(el.dataset.cell);
  if (selected === null) { msgEl.textContent = "Pick a tile below first, then tap a square."; return; }
  place(cell);
});
draftEl.addEventListener("keydown", (e) => {
  const el = e.target.closest(".draftTile");
  if (el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); selected = Number(el.dataset.idx); render(); }
});

// ---------- controls ----------
document.querySelectorAll(".modes button").forEach((b) =>
  b.addEventListener("click", () => startGame(b.dataset.mode)));
$("players").addEventListener("change", () => { if (mode === "pass") startGame("pass"); });
$("newGame").addEventListener("click", () => startGame(mode));
$("again").addEventListener("click", () => startGame(mode));
$("undo").addEventListener("click", () => {
  if (!undoLeft || !lastMove || finished) return;
  boards[lastMove.player][lastMove.cell] = null;
  turn = lastMove.turn; current = lastMove.player; selected = lastMove.prevSelected;
  undoLeft--; lastMove = null; justPlaced = -1;
  msgEl.textContent = "Undone. Place that tile again — previews are back on.";
  render(); persist();
});
$("sound").addEventListener("click", () => {
  soundOn = !soundOn;
  $("sound").textContent = soundOn ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", String(soundOn));
  savePrefs();
});
const THEMES = ["", "light", "matcha"];
let themeIdx = 0;
$("theme").addEventListener("click", () => {
  themeIdx = (themeIdx + 1) % THEMES.length;
  document.body.className = THEMES[themeIdx]; savePrefs();
});
$("share").addEventListener("click", async () => {
  const scores = boards.map((b) => boardScore(b, menu));
  const text = mode === "pass"
    ? `🍱 Bento Box — ${scores.map((s, i) => `P${i + 1} ${s}`).join(" · ")}`
    : `🍱 Bento Box${mode === "daily" ? " Daily " + dailyDate : ""} — ${scores[0]} (${scoreTitle(scores[0])})`;
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); msgEl.textContent = "Result copied."; }
  } catch {}
});
function savePrefs() { saveJSON(PREF_KEY, { soundOn, themeIdx }); }

// ---------- persistence ----------
function persist() {
  saveJSON(SAVE_KEY, { mode, players, offers, menu, boards, turn, current, undoLeft, finished, dailyDate, countedDaily });
}
function restore() {
  const s = loadJSON(SAVE_KEY, null);
  if (!s || !Array.isArray(s.offers) || s.offers.length !== CELLS) return false;
  if (s.mode === "daily" && s.dailyDate !== todayStr()) return false; // stale daily
  ({ mode, players, offers, menu, boards, turn, current, undoLeft, finished, dailyDate, countedDaily } = s);
  if (mode === "pass") $("players").value = String(players);
  if (finished) { render(); finishRestore(); return true; }
  msgEl.textContent = "Welcome back — your box is right where you left it.";
  render(); return true;
}
function finishRestore() {
  const scores = boards.map((b) => boardScore(b, menu));
  $("resultTitle").textContent = mode === "pass" ? "Game complete" : `${scoreTitle(scores[0])} — ${scores[0]} points`;
  $("resultText").textContent = scores.map((s, i) => `Player ${i + 1}: ${s}`).join(" · ");
  $("resultCard").hidden = false;
}

// ---------- tile guide + tutorial ----------
$("tileGuide").innerHTML = Object.entries(TILES).map(([k, t]) =>
  `<div class="g">${tileSVG(k)}<div><strong>${t.name}</strong><span class="hint">${t.hint}</span></div></div>`).join("");

const TUT = [
  ["1. Draft a tile", "Each turn, choose 1 of the 3 foods offered. The hint under each tile tells you what it loves."],
  ["2. Place it — previews help", "Drag the tile into the box, or tap it then tap a square. Numbers on empty squares show exactly how many points that spot adds, including boosts to neighbors."],
  ["3. Fill the box", "20 placements fill the 5×4 box. Tasty neighbors score; fruit far from meat scores best. Beat your best, keep the daily streak, or pass and play with family."],
];
let tutIdx = 0;
function showTut() {
  $("tutStep").textContent = `Step ${tutIdx + 1} of ${TUT.length}`;
  $("tutTitle").textContent = TUT[tutIdx][0];
  $("tutText").textContent = TUT[tutIdx][1];
  $("tutNext").textContent = tutIdx === TUT.length - 1 ? "Start packing" : "Next";
  $("tutorial").hidden = false;
}
function hideTut() { $("tutorial").hidden = true; saveJSON("bento-box-tutorial-seen", true); }
$("tutNext").addEventListener("click", () => { tutIdx++; tutIdx >= TUT.length ? hideTut() : showTut(); });
$("tutSkip").addEventListener("click", hideTut);

// ---------- boot ----------
const prefs = loadJSON(PREF_KEY, {});
soundOn = prefs.soundOn !== false;
$("sound").textContent = soundOn ? "Sound on" : "Sound off";
$("sound").setAttribute("aria-pressed", String(soundOn));
themeIdx = prefs.themeIdx || 0;
document.body.className = THEMES[themeIdx] || "";
renderStats();
if (!restore()) startGame("guided");
if (!loadJSON("bento-box-tutorial-seen", false)) showTut();
