{
const $ = id => document.getElementById(id);
const COLORS = ["#ff8a5c", "#7ee0b5", "#ff9ecb", "#c9f25b", "#8fd6ff", "#f7f1e1", "#ff6f6f", "#d3a6ff", "#ffb347", "#4fd1c5", "#e8b48a", "#b8c4ff"];
const HAIR = [ // little tufts, so players don't all look alike
  '<path d="M20 6q4-9 7 0q5-7 5 2z"/>', '<path d="M7 17Q8 2 24 3T41 17Q32 9 24 11T7 17z"/>',
  '<circle cx="24" cy="2" r="6"/>', '<path d="M8 14L10 1l8 5 6-8 6 8 8-5 2 13Q24 3 8 14z"/>',
  '<circle cx="6" cy="12" r="6"/><circle cx="42" cy="12" r="6"/>'];
const BANK = Object.entries(WORDS).flatMap(([cat, s]) => s.split(", ").map(e => {
  const [word, hint] = e.split(":"); return { cat, word, hint };
}));
const CATS = Object.keys(WORDS), MIN = 3, MAX = 12, KEY = "imposter-game-1";

// ---------- state, kept in the browser so a locked phone or refresh doesn't lose the round ----------
let S = { phase: "setup", players: [], imps: 1, laps: 2, see: "hint", cats: [...CATS], used: [], round: null, next: 1 };
try {
  const old = JSON.parse(localStorage.getItem(KEY));
  if (old?.players?.length >= MIN) {
    S = { ...S, ...old };
    S.cats = S.cats.filter(c => CATS.includes(c));
    if (!S.cats.length) S.cats = [...CATS];
  }
} catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const rand = n => { // fair random whole number below n
  const a = new Uint32Array(1), top = Math.floor(2 ** 32 / n) * n;
  do crypto.getRandomValues(a); while (a[0] >= top);
  return a[0] % n;
};
const addPlayer = () => {
  let n = 1; while (S.players.some(p => p.name === `Player ${n}`)) n++;
  let c = 0; while (S.players.some(p => p.c === c)) c++;
  S.players.push({ id: S.next++, name: `Player ${n}`, c, score: 0 });
};
while (S.players.length < MIN) { for (let i = 0; i < 5; i++) addPlayer(); }
const maxImps = () => Math.min(3, Math.floor((S.players.length - 1) / 2));
const at = i => S.players[i % S.players.length];
const byId = id => S.players.find(p => p.id === id);
const names = ids => ids.map(id => byId(id).name).join(" and ");

// ---------- the circle ----------
// Seat 0 is at the bottom and seats run clockwise. During a round the table turns
// so whoever is up sits at the bottom, holding the phone.
const seats = new Map(), angles = new Map();
function drawSeats() {
  const n = S.players.length, step = 360 / n, r = S.round;
  const live = S.phase === "deal" || S.phase === "clue";
  const up = live ? r.turn % n : 0;
  for (const [id, el] of seats) if (!byId(id)) { el.remove(); seats.delete(id); angles.delete(id); }
  S.players.forEach((p, i) => {
    let el = seats.get(p.id);
    if (!el) {
      el = document.createElement("button"); el.type = "button";
      el.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="#141b4d">${HAIR[p.c % HAIR.length]}</g><path d="M24 4C38 4 44 14 44 27S37 46 24 46 4 40 4 27 10 4 24 4z" fill="${COLORS[p.c]}"/><path class="mask" d="M2 17Q24 10 46 17L43 30Q33 35 24 28 15 35 5 30z" fill="#141b4d"/><g fill="#fff"><circle cx="16" cy="23" r="5.5"/><circle cx="32" cy="23" r="5.5"/></g><g class="eyes" fill="#141b4d"><circle cx="16" cy="23" r="2.8"/><circle cx="32" cy="23" r="2.8"/></g><path d="M18 36q6 5 12 0" fill="none" stroke="#141b4d" stroke-width="2.5" stroke-linecap="round"/></svg><span class="n"></span><span class="p"></span>`;
      el.dataset.id = p.id; seats.set(p.id, el); $("seats").append(el);
    }
    const goal = (i - up) * step, was = angles.get(p.id) ?? goal;
    const a = goal + 360 * Math.round((was - goal) / 360); // turn the short way
    angles.set(p.id, a);
    el.style.setProperty("--a", a + "deg");
    const picked = S.phase === "vote" && r.votes.includes(p.id);
    const out = S.phase === "result" || S.phase === "guess";
    const guilty = out && r.imps.includes(p.id);
    el.className = "seat" + (live && i === up || guilty ? " on" : "") + (picked ? " pick" : "") + (out && !guilty ? " dim" : "") + (el === held ? " held" : "");
    el.querySelector(".mask").style.display = guilty ? "" : "none";
    el.querySelector(".n").textContent = p.name;
    const pts = el.querySelector(".p"); pts.textContent = p.score; pts.hidden = !S.players.some(q => q.score);
    // everyone looks at whoever is up, or at the middle of the table
    const t = a * Math.PI / 180, x = Math.sin(t), y = -Math.cos(t);
    let dx = x, dy = y; if (live) dy = y + 1; const len = Math.hypot(dx, dy) || 1;
    el.querySelector(".eyes").setAttribute("transform", `translate(${dx / len * 2.4} ${dy / len * 2.4})`);
    el.disabled = S.phase !== "setup" && S.phase !== "vote";
    if (S.phase === "vote") el.setAttribute("aria-pressed", picked); else el.removeAttribute("aria-pressed");
  });
}

let held = null, moved = false;
$("seats").addEventListener("pointerdown", e => {
  const el = e.target.closest(".seat"); moved = false;
  if (!el || S.phase !== "setup") return;
  held = el; el.setPointerCapture(e.pointerId);
});
$("seats").addEventListener("pointermove", e => {
  if (!held) return;
  const b = $("stage").getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
  if (Math.hypot(x, y) < b.width * .15) return;
  const n = S.players.length, deg = (Math.atan2(-x, y) * 180 / Math.PI + 360) % 360;
  const to = Math.round(deg / (360 / n)) % n, from = S.players.findIndex(p => p.id === +held.dataset.id);
  if (to !== from) { moved = true; shift(from, to); }
});
const letGo = () => { if (held) { held.classList.remove("held"); held = null; } };
$("seats").addEventListener("pointerup", letGo);
$("seats").addEventListener("pointercancel", letGo);
function shift(from, to) {
  const n = S.players.length, d = ((to - from) % n + n) % n;
  // Passing over the bottom of the circle is still just one seat over.
  if (from !== to && (d === 1 || d === n - 1)) [S.players[from], S.players[to]] = [S.players[to], S.players[from]];
  else S.players.splice(to, 0, S.players.splice(from, 1)[0]);
  save(); drawSeats();
}
$("seats").addEventListener("click", e => {
  const el = e.target.closest(".seat"); if (!el || moved) return;
  const id = +el.dataset.id;
  if (S.phase === "setup") openEdit(id);
  if (S.phase === "vote") {
    const v = S.round.votes, i = v.indexOf(id);
    if (i >= 0) v.splice(i, 1); else { if (v.length >= S.round.imps.length) v.shift(); v.push(id); }
    draw();
  }
});

// ---------- naming players ----------
let editing = null;
function openEdit(id) {
  editing = id; $("name").value = byId(id).name; $("drop").disabled = S.players.length <= MIN;
  $("edit").showModal(); $("name").select();
}
$("name").oninput = () => { byId(editing).name = $("name").value.trim() || "Player"; save(); drawSeats(); };
const nudge = d => { const n = S.players.length, i = S.players.findIndex(p => p.id === editing); shift(i, (i + d + n) % n); };
$("fwd").onclick = () => nudge(1);
$("back").onclick = () => nudge(-1);
$("drop").onclick = () => { S.players = S.players.filter(p => p.id !== editing); $("edit").close(); draw(); };
$("more").onclick = () => { addPlayer(); draw(); };
$("less").onclick = () => { S.players.pop(); draw(); };

// ---------- a round ----------
function deal() {
  const pool = BANK.filter(w => S.cats.includes(w.cat));
  let fresh = pool.filter(w => !S.used.includes(w.word));
  if (!fresh.length) { const all = new Set(pool.map(w => w.word)); S.used = S.used.filter(w => !all.has(w)); fresh = pool; }
  const pick = fresh[rand(fresh.length)]; S.used.push(pick.word);
  const ids = S.players.map(p => p.id), imps = [];
  while (imps.length < S.imps) imps.push(ids.splice(rand(ids.length), 1)[0]);
  S.round = { ...pick, imps, turn: 0, start: rand(S.players.length), votes: [], won: null, laps: S.laps };
  S.phase = "deal"; draw(); scrollTo(0, 0);
}
function showCard() {
  const r = S.round, p = at(r.turn), bad = r.imps.includes(p.id), last = r.turn === S.players.length - 1;
  $("who").textContent = p.name;
  // Both cards look the same from across the table.
  $("lead").textContent = bad ? "You don't get the word" : "The secret word is";
  $("word").textContent = bad ? "Imposter" : r.word;
  $("extra").textContent = !bad ? `Category: ${r.cat}` : S.see === "hint" ? `Your hint: ${r.hint}` : S.see === "cat" ? `Category: ${r.cat}` : "No hints. Good luck.";
  $("hide").textContent = last ? "Hide my card" : `Hide and pass to ${at(r.turn + 1).name}`;
  $("card").showModal();
}
$("hide").onclick = () => {
  const r = S.round; r.turn++;
  if (r.turn >= S.players.length) { S.phase = "clue"; r.turn = r.start; }
  $("card").close(); $("word").textContent = ""; draw();
};
$("card").addEventListener("cancel", () => { $("word").textContent = ""; }); // closing early keeps your turn
function finish(won) {
  const r = S.round; r.won = won; S.phase = "result";
  for (const p of S.players) { const bad = r.imps.includes(p.id); if (won === "imps" && bad) p.score += 2; if (won === "group" && !bad) p.score++; }
  draw();
}
$("quit").onclick = () => { S.phase = "setup"; S.round = null; draw(); };

const ACTS = {
  start: ["Deal the cards", deal],
  look: ["Show my card", showCard],
  skip: ["Someone doesn't know it? New word", deal, "quiet"],
  next: ["Next player", () => { S.round.turn++; if (S.round.turn >= S.round.start + S.round.laps * S.players.length) S.phase = "vote"; draw(); }],
  undo: ["Go back one", () => { S.round.turn--; draw(); }, "quiet"],
  early: ["Vote now", () => { S.phase = "vote"; draw(); }, "quiet"],
  lap: ["Tied? Go around again", () => { const r = S.round, n = S.players.length; r.start = r.turn = r.turn % n; r.laps = 1; r.votes = []; S.phase = "clue"; draw(); }, "quiet"],
  lock: ["Vote them out", () => { const r = S.round; if (r.imps.every(i => r.votes.includes(i))) { S.phase = "guess"; draw(); } else finish("imps"); }],
  right: ["Got it right", () => finish("imps"), "half"],
  wrong: ["Got it wrong", () => finish("group"), "half"],
  again: ["Deal another word", deal],
  setup: ["Change players or settings", () => $("quit").click(), "quiet"],
};

// ---------- drawing ----------
function draw() {
  S.imps = Math.min(S.imps, maxImps()); save();
  const { phase, round: r, players } = S, n = players.length, setup = phase === "setup";
  document.body.className = phase;
  $("setup").hidden = $("count").hidden = !setup; $("quit").hidden = setup || phase === "result";
  drawSeats();
  let big, small = "", note = "", acts;
  if (setup) { big = `${n} players`; acts = ["start"]; }
  if (phase === "deal") {
    big = at(r.turn).name; small = "take the phone";
    note = r.turn ? "Passing clockwise, to the left." : "Only look at your own card."; acts = ["look", "skip"];
  }
  if (phase === "clue") {
    const k = r.turn - r.start; big = at(r.turn).name; small = k ? "say one word" : "goes first: say one word";
    note = r.laps > 1 ? `Lap ${Math.floor(k / n) + 1} of ${r.laps}. ${at(r.turn + 1).name} is next.` : `Last lap. ${at(r.turn + 1).name} is next.`;
    if (k === r.laps * n - 1) note = "Last clue, then vote.";
    acts = k ? ["next", "undo", "early"] : ["next", "early"];
  }
  if (phase === "vote") {
    const k = r.imps.length; big = "Who's faking?"; small = k > 1 ? `tap ${k} players` : "tap a player";
    note = "Talk it out, then point on three."; acts = ["lock", "lap"];
  }
  if (phase === "guess") {
    big = "Caught!"; small = names(r.imps);
    note = "One last guess: say the secret word out loud. The group knows if it's right."; acts = ["right", "wrong"];
  }
  if (phase === "result") {
    big = r.word; small = r.imps.length > 1 ? `Imposters: ${names(r.imps)}` : `Imposter: ${names(r.imps)}`;
    note = r.won === "imps" ? (r.imps.length > 1 ? "The imposters win. 2 points each." : "The imposter wins. 2 points.") : "The group wins. 1 point each.";
    acts = ["again", "setup"];
  }
  const b = document.createElement("b"), s = document.createElement("span");
  b.textContent = big; s.textContent = small; $("say").replaceChildren(b, s);
  const box = $("acts"); box.replaceChildren();
  if (note) { const p = document.createElement("p"); p.textContent = note; box.append(p); }
  let row = null;
  for (const id of acts) {
    const [label, fn, kind] = ACTS[id], el = document.createElement("button");
    el.type = "button"; el.id = "act-" + id; el.textContent = label; el.onclick = fn; el.className = kind === "quiet" ? "quiet" : "go";
    if (id === "lock") { el.disabled = r.votes.length < r.imps.length; if (!el.disabled) el.textContent = `Vote out ${names(r.votes)}`; }
    if (kind === "half" || id === "undo" || (id === "early" && row)) { if (!row) { row = document.createElement("div"); row.className = "row"; box.append(row); } row.append(el); }
    else box.append(el);
  }
  if (setup) drawOptions();
}
function seg(id, list, key) {
  $(id).querySelector(".seg").replaceChildren(...list.map(([v, label, off]) => {
    const el = document.createElement("button"); el.type = "button"; el.textContent = label; el.disabled = !!off;
    el.setAttribute("aria-pressed", S[key] === v);
    el.onclick = () => { S[key] = v; draw(); [...$(id).querySelectorAll("button")].find(b => b.textContent === label)?.focus(); };
    return el;
  }));
}
function drawOptions() {
  $("less").disabled = S.players.length <= MIN; $("more").disabled = S.players.length >= MAX;
  seg("imps", [1, 2, 3].map(v => [v, v, v > maxImps()]), "imps");
  seg("laps", [1, 2, 3].map(v => [v, v]), "laps");
  seg("see", [["hint", "A hint"], ["cat", "The category"], ["none", "Nothing"]], "see");
  const every = S.cats.length === CATS.length;
  $("all").textContent = every ? "Pick just one" : "Turn all on";
  $("all").onclick = () => { S.cats = every ? [CATS[0]] : [...CATS]; draw(); };
  $("cats").querySelector(".chips").replaceChildren(...CATS.map(c => {
    const el = document.createElement("button"), on = S.cats.includes(c); el.type = "button"; el.textContent = c; el.setAttribute("aria-pressed", on);
    el.onclick = () => {
      if (on && S.cats.length === 1) return; // at least one stays on
      S.cats = on ? S.cats.filter(x => x !== c) : [...S.cats, c]; draw();
      [...$("cats").querySelectorAll(".chips button")].find(b => b.textContent === c).focus();
    };
    return el;
  }));
  $("clear").hidden = !S.players.some(p => p.score);
}
$("clear").onclick = () => { S.players.forEach(p => p.score = 0); draw(); };
draw();
}
