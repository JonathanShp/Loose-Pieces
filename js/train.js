// Training pieces: puzzle picker with rating and spaced repetition, lessons, openings, endgames.
import { h, icon, S, save, route, page, row, group, sec, seg, sheet, toast, haptic, sfx, todayKey, Q } from './core.js';
import { Chess, Board, puzzleView, analyse, engineMove, uciMove, sound, boardSettings, sanOf, LEVELS, moveArrows, scanBar, moveLabel } from './board.js';
import { PZ } from './data-puzzles.js';
import { OPENINGS, PRINCIPLES, BLUNDER_CHECK } from './data-openings.js';
import { MORE_OPENINGS, OPENING_ORDER } from './data-openings2.js';
import { TACTICS, ENDINGS, SOURCES } from './data-lessons.js';
import { PLANS } from './data-plans.js';
export { TACTICS, ENDINGS, SOURCES, PRINCIPLES, BLUNDER_CHECK };

const DAY = 864e5;
export const ALL_OPENINGS = [...OPENINGS, ...MORE_OPENINGS];
export const openingById = (id) => ALL_OPENINGS.find((o) => o.id === id);

// ---------- puzzles ----------
let _pz;
export const puzzles = () => _pz ||= PZ.split('\n').map((l) => { const [id, fen, mv, r, th, op] = l.split('|'); const m = mv.split(' '); return { id, fen, pre: m[0], sol: m.slice(1), r: +r, th: th ? th.split(' ') : [], op }; });
const pz = () => S.pz;
export const THEME_NAMES = { hangingPiece: 'Hanging pieces', mateIn1: 'Mate in 1', mateIn2: 'Mate in 2', mateIn3: 'Mate in 3', backRankMate: 'Back rank', fork: 'Forks', pin: 'Pins', skewer: 'Skewers', discoveredAttack: 'Discovered attack', discoveredCheck: 'Discovered check', doubleCheck: 'Double check', capturingDefender: 'Remove the defender', deflection: 'Deflection', attraction: 'Attraction', trappedPiece: 'Trapped piece', smotheredMate: 'Smothered mate', anastasiaMate: "Anastasia's mate", arabianMate: 'Arabian mate', bodenMate: "Boden's mate", hookMate: 'Hook mate', attackingF2F7: 'f2 and f7', intermezzo: 'In-between move', xRayAttack: 'X-ray', interference: 'Interference', clearance: 'Clearance', quietMove: 'Quiet move', defensiveMove: 'Defense', promotion: 'Promotion', advancedPawn: 'Advanced pawn', pawnEndgame: 'Pawn endings', rookEndgame: 'Rook endings', queenEndgame: 'Queen endings', zugzwang: 'Zugzwang', exposedKing: 'Exposed king', kingsideAttack: 'King attack', sacrifice: 'Sacrifice', endgame: 'Endgames', opening: 'Openings', mate: 'Checkmates' };
export const themeName = (t) => THEME_NAMES[t] || t;
const TRACKED = Object.keys(THEME_NAMES);

// Pick the next puzzle. Due misses come back first (spaced repetition), then fresh puzzles near your puzzle rating.
export function nextPuzzle({ theme = null, pool = null, op = null, allowDue = true, avoid = new Set() } = {}) {
  const st = pz(); const now = Date.now(); const all = puzzles();
  if (allowDue) {
    const due = Object.entries(st.miss).filter(([id, m]) => m.due <= now && !avoid.has(id)).sort((a, b) => a[1].due - b[1].due);
    for (const [id] of due) { const P = all.find((p) => p.id === id); if (P && (!theme || P.th.includes(theme))) return { P, due: true }; }
  }
  const fits = (p) => !avoid.has(p.id) && (!theme || p.th.includes(theme)) && (!op || p.op.startsWith(op)) &&
    (!pool || (pool === 'endgame' ? p.th.includes('endgame') : pool === 'opening' ? p.th.includes('opening') : !p.th.includes('endgame')));
  const fresh = (p) => !st.seen[p.id] || now - st.seen[p.id] > 120 * DAY;
  let cand = all.filter((p) => fits(p) && fresh(p)); if (!cand.length) cand = all.filter(fits); if (!cand.length) return null;
  // weaker themes come up a bit more often in mixed practice
  const weak = !theme ? weakThemes(3).map((x) => x.t) : [];
  const target = st.r;
  const score = (p) => Math.abs(p.r - target) + Math.random() * 120 - (weak.some((w) => p.th.includes(w)) ? 60 : 0);
  let best = null, bs = 1e9; for (const p of cand) { const s = score(p); if (s < bs) { bs = s; best = p; } }
  return { P: best, due: false };
}
// Record a result. Rating: Elo against the puzzle's Lichess rating, with a step that shrinks as the rating settles.
export function recordPuzzle(P, ok, { due = false, rated = true } = {}) {
  const st = pz(); const now = Date.now();
  st.seen[P.id] = now; st.n++; st.th ||= {};
  for (const t of P.th) if (TRACKED.includes(t)) { const x = st.th[t] ||= [0, 0]; x[0]++; if (!ok) x[1]++; }
  if (rated && !due) {
    const E = 1 / (1 + 10 ** ((P.r - st.r) / 400)); const K = Math.max(16, Math.min(64, st.rd / 4));
    st.r = Math.round(Math.max(300, st.r + K * ((ok ? 1 : 0) - E))); st.rd = Math.max(60, Math.round(st.rd * .96));
    const day = todayKey(); const last = st.hist.at(-1); if (last && last.d === day) last.r = st.r; else st.hist.push({ d: day, r: st.r });
  }
  if (!ok) st.miss[P.id] = { due: now + DAY, k: 0 };
  else if (st.miss[P.id]) { const m = st.miss[P.id]; if (m.due <= now) { m.k++; if (m.k >= 4) delete st.miss[P.id]; else m.due = now + [3, 7, 21, 60][m.k - 1] * DAY; } }
  save();
}
export const dueCount = () => Object.values(S.pz.miss).filter((m) => m.due <= Date.now()).length;
export function weakThemes(n = 5) {
  const th = S.pz.th || {};
  return Object.entries(th).filter(([t, [a]]) => a >= 4 && !['mate', 'endgame', 'opening'].includes(t)).map(([t, [a, m]]) => ({ t, a, m, rate: (m + 1) / (a + 2) })).sort((x, y) => y.rate - x.rate).slice(0, n);
}

// One line per idea, shown when you step through a solved puzzle.
const THEME_TIPS = {
  fork: 'The idea is a fork: one piece attacks two things at once, and they can only save one.',
  pin: 'The idea is a pin: a piece cannot move without exposing something worth more behind it.',
  skewer: 'The idea is a skewer: attack a big piece, and when it moves, take what was behind it.',
  discoveredAttack: 'The idea is a discovered attack: moving one piece opens a line for another.',
  discoveredCheck: 'The idea is a discovered check: moving one piece uncovers check from another, so the moved piece can do damage.',
  doubleCheck: 'The idea is a double check: two pieces give check at once, so only a king move helps.',
  hangingPiece: 'The idea: something was left undefended. Count attackers and defenders, then take it.',
  backRankMate: 'The idea is a back-rank mate: the king is trapped behind its own pawns.',
  mateIn1: 'Mate in one: try every check first.', mateIn2: 'Mate in two: start with checks and keep their king boxed in.', mateIn3: 'Mate in three: forcing moves only, checks first.',
  smotheredMate: 'The idea is a smothered mate: the king is boxed in by its own pieces and a knight mates.',
  capturingDefender: 'The idea: remove the defender. Take the piece that guards something, then win what it guarded.',
  deflection: 'The idea is a deflection: force a defender away from the square it guards.',
  attraction: 'The idea is attraction: lure the king or a piece onto a bad square.',
  trappedPiece: 'The idea: a piece has no safe square left, so attack it.',
  intermezzo: 'The idea is an in-between move: before the expected recapture, play something stronger first.',
  xRayAttack: 'The idea is an x-ray: a piece works through another piece on the same line.',
  interference: 'The idea is interference: put a piece between a defender and what it defends.',
  clearance: 'The idea is clearance: move a piece out of the way so another can use its square or line.',
  quietMove: 'The idea is a quiet move: no check or capture, but it makes a threat they cannot meet.',
  promotion: 'The idea is promotion: getting a pawn to the last rank is worth almost a queen.',
  advancedPawn: 'The idea: a far-advanced pawn is close to becoming a queen, so it ties their pieces down.',
  sacrifice: 'The idea is a sacrifice: give up material to get something bigger.',
  attackingF2F7: 'The idea: f2 and f7 start the game guarded only by the king, so they are easy targets.',
  exposedKing: 'The idea: their king has no pawn cover, so checks come with gain.',
  kingsideAttack: 'The idea: bring more attackers near their king than it has defenders.',
  defensiveMove: 'The idea: first stop their threat. The best move here is a defensive one.',
  zugzwang: 'The idea is zugzwang: every move they have makes their position worse.',
};
const tipFor = (P) => { const t = P.th.find((x) => THEME_TIPS[x] && !['mateIn1', 'mateIn2', 'mateIn3'].includes(x)) || P.th.find((x) => THEME_TIPS[x]); return t ? THEME_TIPS[t] : null; };

// The three-step routine shown above puzzles until it is a habit (first 40 puzzles), then folded away.
function howTo() {
  const steps = [['See their move', 'The grey arrow is what they just played. What does it attack?'], ['Scan', 'Tap Checks, Captures and Threats under the board to see them as arrows.'], ['Forcing first', 'Try checks, then captures, then threats. Play the one that works.']];
  const body = h('div', { class: 'howsteps' }, steps.map(([t, s], k) => h('div', null, h('b', { class: 'num' }, String(k + 1)), h('div', null, h('b', null, t), h('span', null, s)))));
  const foot = h('p', { class: 'small dim', style: { margin: '8px 2px 0' } }, 'Missed puzzles come back tomorrow, then after 3, 7, 21 and 60 days, until you solve them each time.');
  const d = h('details', { class: 'card how' }, h('summary', null, 'How to solve a puzzle'), body, foot);
  if ((S.pz.n || 0) < 40) d.open = true;
  return d;
}

// A run of puzzles inside any screen. `plan` returns options for nextPuzzle per index.
export function puzzleRun(holder, { plan = () => ({}), onEach, label } = {}) {
  let i = 0; const avoid = new Set(); let solved = 0, tried = 0; const how = howTo();
  const statusEl = h('div', { class: 'flex', style: { justifyContent: 'space-between' } });
  const drawStatus = (P, due) => statusEl.replaceChildren(h('b', null, (label ? label(i) : 'Puzzle ' + (i + 1))), h('span', { class: 'pill' }, due ? 'Review of a miss' : 'Rating ' + P.r));
  const next = () => {
    const opts = plan(i); const got = nextPuzzle({ ...opts, avoid }) || nextPuzzle({ avoid });
    if (!got) { holder.replaceChildren(h('div', { class: 'empty' }, 'No more puzzles here.')); return; }
    const { P, due } = got; avoid.add(P.id); drawStatus(P, due); if (i > 0) how.open = false;
    let counted = false;
    const v = puzzleView(P, { tip: tipFor(P), prompt: (P.th.includes('mateIn1') ? 'Find mate in 1.' : P.th.includes('mateIn2') ? 'Find mate in 2.' : P.th.includes('mateIn3') ? 'Find mate in 3.' : P.th.includes('defensiveMove') || P.th.includes('equality') ? 'Find the best move. It may be a defensive one.' : 'Find the best move.'),
      onDone: ({ ok, first }) => { nextBtn.textContent = 'Next'; if (counted) return; counted = true; tried++; if (ok) solved++; recordPuzzle(P, ok, { due }); onEach?.({ P, ok }); } });
    // Skipping before trying is not rated (so fast skipping cannot sink the level), but the puzzle comes back tomorrow.
    const nextBtn = h('button', { class: 'btn primary', onclick: () => { if (!counted) { counted = true; tried++; recordPuzzle(P, false, { due, rated: false }); onEach?.({ P, ok: false }); } i++; next(); } }, 'Skip');
    const tags = P.th.filter((t) => THEME_NAMES[t] && !['mate', 'opening', 'endgame'].includes(t)).slice(0, 3);
    holder.replaceChildren(h('div', { class: 'stack', style: { gap: 10 } }, how, statusEl, v.board.el, v.scan, v.msg,
      h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: v.hint }, 'Hint'), h('button', { class: 'btn', onclick: v.show }, 'Show'), nextBtn),
      h('details', { class: 'small muted' }, h('summary', null, 'Theme and source'), h('p', { style: { margin: '6px 0 0' } }, (tags.map(themeName).join(', ') || 'Mixed') + '. Lichess puzzle ', h('a', { href: 'https://lichess.org/training/' + P.id, target: '_blank', rel: 'noopener' }, P.id), ' (CC0).'))));
  };
  next();
  return { get solved() { return solved; }, get tried() { return tried; } };
}

route(/^train\/puzzles$/, () => {
  const holder = h('div'); const tq = Q.get('theme'); const theme = tq && puzzles().some((p) => p.th.includes(tq)) ? tq : null;
  const chips = h('div', { class: 'chips', style: { marginTop: '8px' } }, [[null, 'Mixed'], ...weakThemes(4).map((w) => [w.t, themeName(w.t)])].map(([t, l]) => h('a', { class: 'chip' + (theme === t ? ' on' : ''), href: '#/train/puzzles' + (t ? '?theme=' + t : '') }, l)));
  puzzleRun(holder, { plan: () => ({ theme }) });
  return page({ title: theme ? themeName(theme) : 'Puzzles', back: 'train', large: false }, h('div', { class: 'stack' }, chips, holder));
});

// ---------- placement test ----------
// A staircase: right answer steps up, wrong steps down, with smaller steps each time. About 10 puzzles.
export function placement(holder, onDone) {
  const steps = [200, 150, 120, 100, 80, 70, 60, 50, 40, 40]; let r = 800, k = 0; const seenR = []; const avoid = new Set();
  const ask = () => {
    if (k >= steps.length) { const est = Math.round((seenR.slice(-4).reduce((a, b) => a + b, 0) / 4 + r) / 2 / 10) * 10; S.pz.r = est; S.pz.rd = 150; S.pz.hist.push({ d: todayKey(), r: est }); save(); return onDone(est); }
    const cand = puzzles().filter((p) => !p.th.includes('endgame') && p.sol.length <= 3 && !avoid.has(p.id));
    let P = cand[0], bs = 1e9; for (const p of cand) { const s = Math.abs(p.r - r) + Math.random() * 40; if (s < bs) { bs = s; P = p; } }
    avoid.add(P.id); seenR.push(P.r);
    let done = false;
    const v = puzzleView(P, { prompt: 'Find the best move. Skip if you do not see it.', onDone: ({ ok }) => { if (done) return; done = true; S.pz.seen[P.id] = Date.now(); r += ok ? steps[k] : -steps[k]; r = Math.max(400, Math.min(2100, r)); k++; setTimeout(ask, ok ? 900 : 1200); } });
    holder.replaceChildren(h('div', { class: 'stack', style: { gap: 10 } },
      h('div', { class: 'flex', style: { justifyContent: 'space-between' } }, h('b', null, `Placement ${k + 1} of ${steps.length}`), h('div', { class: 'days', style: { flex: '0 0 120px', marginTop: 0 } }, steps.map((_, i) => h('b', { class: i < k ? 'on' : i === k ? 'now' : '' })))),
      v.board.el, v.msg, h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: () => { if (done) return; done = true; r -= steps[k]; r = Math.max(400, r); k++; ask(); } }, 'I do not see it'))));
  };
  ask();
}

// ---------- lessons ----------
export const nextLesson = (track) => (track === 'e' ? ENDINGS : TACTICS).find((l) => !S.lessons[l.id]);
export function lessonCard(L, { onPractice } = {}) {
  const src = SOURCES[L.src];
  return h('div', { class: 'card stack lesson' },
    h('div', { class: 'small dim', style: { fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.08em' } }, 'Lesson'),
    h('h2', { style: { margin: 0, fontSize: '24px', letterSpacing: '-.02em' } }, L.t),
    L.b.split('\n\n').map((p) => h('p', { style: { margin: 0 } }, p)),
    src ? h('p', { class: 'small dim', style: { margin: 0 } }, 'Source: ', h('a', { href: src[1], target: '_blank', rel: 'noopener' }, src[0])) : null,
    onPractice ? h('button', { class: 'btn primary block', onclick: onPractice }, L.e ? 'Practice it' : L.th ? 'Practice: ' + themeName(L.th) : 'Practice with puzzles') : null);
}
export const markLesson = (L) => { S.lessons[L.id] = todayKey(); save(); };
route(/^train\/lessons$/, () => {
  const r = (L) => row({ icon: S.lessons[L.id] ? 'check' : 'book', tone: S.lessons[L.id] ? 'g' : '', title: L.t, sub: L.th ? themeName(L.th) : 'Thinking habit', href: '#/train/lesson/' + L.id });
  return page({ title: 'Lessons', sub: 'One idea each, in the order the coaching guides teach them. The daily session takes the next one.', back: 'train' },
    sec('Tactics and habits'), group(...TACTICS.map(r)), sec('Endgames'), group(...ENDINGS.map(r)),
    sec('Stop blundering'), group(...BLUNDER_CHECK.map(([t, b]) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', null, t), h('span', { style: { whiteSpace: 'normal' } }, b))))));
});
route(/^train\/lesson\/(\w+)$/, (id) => {
  const L = [...TACTICS, ...ENDINGS].find((x) => x.id === id); if (!L) return page({ title: 'Not found', back: 'train/lessons' });
  const holder = h('div');
  const practice = () => { markLesson(L); if (L.e) location.hash = '#/train/endgame/' + L.e; else { holder.replaceChildren(); puzzleRun(holder, { plan: () => ({ theme: L.th || null }) }); holder.scrollIntoView({ behavior: 'smooth' }); } };
  return page({ title: L.t, back: 'train/lessons', large: false }, h('div', { class: 'stack' }, lessonCard(L, { onPractice: practice }), holder));
});

// ---------- openings ----------
// A line counts as known after drilling it cleanly on 3 different days.
const opLog = () => (S.chess.opLog ||= {});
export const opState = (id) => { const l = opLog()[id] || []; return { n: l.length, last: l.at(-1) || null, known: l.length >= 3 }; };
export function nextOpening() {
  const learning = OPENING_ORDER.find((id) => { const s = opState(id); return s.n > 0 && !s.known && s.last !== todayKey(); });
  if (learning) return { id: learning, mode: 'drill' };
  const fresh = OPENING_ORDER.find((id) => opState(id).n === 0);
  if (fresh) return { id: fresh, mode: 'learn' };
  const due = [...OPENING_ORDER].sort((a, b) => (opState(a).last || '').localeCompare(opState(b).last || ''))[0];
  return { id: due, mode: 'drill' };
}
export function dueOpenings() { const t = todayKey(); return OPENING_ORDER.filter((id) => { const s = opState(id); if (!s.n || s.last === t) return false; const days = (Date.parse(t) - Date.parse(s.last)) / DAY; return days >= [1, 2, 4, 8, 16, 30][Math.min(5, s.n - 1)]; }); }
// ---------- opening path: Learn, Drill, Play it out, Use it ----------
const learnedLog = () => (S.chess.learned ||= {});
const OP_STEPS = [['learn', 'Learn'], ['drill', 'Drill'], ['play', 'Play it out'], ['use', 'Use it']];
const OP_WHAT = {
  learn: 'Step through the line. Arrows show what each move aims at.',
  drill: 'Play your side from memory. Three clean runs on different days and you know it.',
  play: `Keep playing from the end of the line against Stockfish, with the plan on screen.`,
  use: 'What to do with this opening in a real game.',
};
const stepDone = (o, k) => {
  const s = opState(o.id);
  if (k === 'learn') return !!(learnedLog()[o.id] || s.n);
  if (k === 'drill') return s.known;
  if (k === 'play') return playState(o.id).n > 0;
  return false;
};
const stepSub = (o, k) => { const s = opState(o.id); if (k === 'drill' && !s.known && s.n) return s.n + ' of 3'; return stepDone(o, k) ? 'Done' : ''; };
function pathBar(o, cur, pick) {
  const el = h('div', { class: 'path', role: 'tablist' }, OP_STEPS.map(([k, l], n) => h('button', { role: 'tab', 'aria-selected': String(k === cur), class: (k === cur ? 'on ' : '') + (stepDone(o, k) ? 'done' : ''), onclick: () => pick(k) },
    h('span', { class: 'num' }, stepDone(o, k) ? icon('check') : String(n + 1)), h('b', null, l), h('small', null, stepSub(o, k) || ' '))));
  return h('div', { class: 'stack', style: { gap: 6 } }, el, h('p', { class: 'small muted', style: { margin: '0 4px' } }, OP_WHAT[cur]));
}
const legend = () => h('div', { class: 'legend' }, h('span', null, h('i', { class: 'k' }), 'the move'), h('span', null, h('i', { class: 'g' }), 'yours aims at'), h('span', null, h('i', { class: 'r' }), 'theirs aims at'));
const bar = (frac) => h('div', { class: 'thinbar' }, h('i', { style: { width: Math.round(frac * 100) + '%' } }));

// Moves and squares named in a plan line, as arrows from a position. "...Ng4" is their move; "on g4" is a square to watch.
const TOK = /(\.\.\.)?\b(O-O(?:-O)?|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8]|[a-h][1-8])(?![a-z0-9])/g;
export function planArrows(fen, text, me) {
  let t; try { t = new Chess(fen); } catch { return []; }
  const out = []; let m; TOK.lastIndex = 0;
  while ((m = TOK.exec(text))) {
    const them = !!m[1]; const san = m[2]; const pre = text.slice(Math.max(0, m.index - 5), m.index).toLowerCase(); const square = /^[a-h][1-8]$/.test(san);
    if (square && !them && /(on |the |to |at |of |from )$/.test(pre)) { out.push([san, null, 'y']); continue; }
    const f = t.fen().split(' '); f[1] = them ? 'b' : 'w'; f[3] = '-';
    let tt, mv = null; try { tt = new Chess(f.join(' ')); mv = tt.move(san); } catch { }
    if (mv) { out.push([mv.from, mv.to, f[1] === me ? 'g' : 'r']); t = tt; } else if (square) out.push([san, null, 'y']);
  }
  return out.filter((x, i) => out.findIndex((y) => y[0] === x[0] && y[1] === x[1]) === i);
}
// Plan lines you can tap; each draws its moves on `board` from the position `fen()`.
function planList(o, board, fen, { pick = 0 } = {}) {
  let on = pick; const items = PLANS[o.id] || [o.idea];
  const el = h('div', { class: 'card stack plan', style: { gap: 6 } });
  const draw = () => { el.replaceChildren(h('div', { class: 'flex', style: { justifyContent: 'space-between' } }, h('b', null, 'The plan from here'), h('span', { class: 'small dim' }, 'Tap one to see it')),
    ...items.map((p, k) => h('button', { class: 'planitem' + (on === k ? ' on' : ''), onclick: () => { on = on === k ? -1 : k; show(); draw(); } }, h('span', { class: 'num' }, String(k + 1)), h('span', null, p)))); };
  const show = () => board.arrows(on >= 0 ? planArrows(fen(), items[on], o.side) : []);
  draw();
  return { el, show, clear() { on = -1; draw(); } };
}

export function openingTrainer(o, { mode: startMode = 'learn', onDrilled, title = true } = {}) {
  let mode = startMode, i = 0, fails = 0, clean = true;
  const N = o.moves.length; const mineAt = (k) => (k % 2 === 0) === (o.side === 'w');
  const g = new Chess();
  const note = h('div', { class: 'card stepcard' });
  const ctr = h('div');
  const board = Board({ game: () => g, orient: o.side, canMove: (col) => mode === 'drill' && col === o.side && i < N, onMove: (mv) => drillMove(mv) });
  const setTo = (k) => { g.reset(); for (let j = 0; j < k; j++) g.move(o.moves[j]); i = k; const m = g.history({ verbose: true }).at(-1); board.last = m; board.mark({}); board.arrows(m ? moveArrows(g, m, mineAt(k - 1)) : []); showNote(); };
  const showNote = () => {
    const k = i - 1; const mine = k >= 0 && mineAt(k);
    const text = i === 0 ? o.idea : (o.notes[k] || (mine ? 'Your move in the line.' : 'Their usual reply.'));
    const tag = i === 0 ? h('span', { class: 'pill' }, 'The idea') : h('span', { class: 'pill' + (mine ? ' g' : '') }, (mine ? 'Your move ' : 'Their move ') + moveLabel(i, o.moves[k]));
    note.replaceChildren(h('div', { class: 'stepline' }, tag, h('span', { class: 'small dim' }, i ? `${i} of ${N}` : `${N} moves`)), bar(i / N), h('p', { class: 'say' }, text), i ? legend() : null);
  };
  const endOfLine = () => {
    learnedLog()[o.id] ||= todayKey(); save(); board.arrows([]);
    const yours = o.moves.map((s, k) => [s, k]).filter(([, k]) => mineAt(k));
    note.replaceChildren(h('div', { class: 'stepline' }, h('span', { class: 'pill g' }, 'Line complete'), h('span', { class: 'small dim' }, `${N} of ${N}`)), bar(1),
      h('p', { class: 'say' }, 'Your moves in this line:'), h('div', { class: 'mvchips' }, yours.map(([s, k]) => h('span', null, moveLabel(k + 1, s)))));
    ctr.replaceChildren(h('div', { class: 'card stack nextcard', style: { gap: 6 } }, h('span', { class: 'small dim upper' }, 'Next step'), h('b', null, '2. Drill it from memory'),
      h('p', { class: 'small muted', style: { margin: 0 } }, 'You play your side, the app plays theirs. A wrong move gets a hint after two tries.'),
      h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: () => { setTo(0); learnButtons(); } }, 'Watch again'), h('button', { class: 'btn primary', onclick: () => show('drill') }, 'Start the drill'))));
  };
  const learnButtons = () => { ctr.replaceChildren(h('div', { class: 'btnrow' }, h('button', { class: 'btn', disabled: false, onclick: () => setTo(Math.max(0, i - 1)) }, 'Back'), h('button', { class: 'btn primary', onclick: () => { if (i < N) setTo(i + 1); else endOfLine(); } }, 'Next'))); };
  const yourTurn = () => ctr.replaceChildren(h('p', { class: 'small muted center', style: { margin: 0 } }, 'Your turn: play the next move of the line. After two wrong tries the piece to move lights up.'));
  const drillStart = () => { mode = 'drill'; setTo(0); fails = 0; clean = true; yourTurn(); if (o.side === 'b') setTimeout(() => { if (mode === 'drill' && i === 0) setTo(1); }, 400); };
  function drillMove(mv) {
    const exp = o.moves[i]; const t = new Chess(g.fen()); let m; try { m = t.move(mv); } catch { return board.draw(); }
    if (m.san !== exp) { fails++; clean = false; haptic([30, 40, 30]); sfx.bad(); board.mark({ [mv.to]: 'bad' }); const at = i; setTimeout(() => { if (i !== at || mode !== 'drill') return; let from = null; try { from = new Chess(g.fen()).move(exp).from; } catch { } board.mark(fails >= 2 && from ? { [from]: 'hint' } : {}); }, 500);
      note.replaceChildren(h('div', { class: 'stepline' }, h('span', { class: 'pill bad' }, 'Not this one'), h('span', { class: 'small dim' }, `${i} of ${N}`)), bar(i / N), h('p', { class: 'say' }, fails >= 2 ? 'The piece that moves is lit up.' : 'Try another move. After a second miss, the piece to move lights up.')); return; }
    fails = 0; setTo(i + 1); sound(m);
    if (i >= N) return finish();
    const at = i; setTimeout(() => { if (i !== at || mode !== 'drill') return; setTo(i + 1); if (i >= N) finish(); }, 600);
  }
  const finish = () => {
    const log = opLog(); const t = todayKey(); log[o.id] ||= []; if (clean && log[o.id].at(-1) !== t) log[o.id].push(t); learnedLog()[o.id] ||= t; save(); haptic([40, 40, 40]); sfx.win();
    const s = opState(o.id);
    ctr.replaceChildren(h('div', { class: 'card stack nextcard', style: { gap: 6 } }, h('b', null, clean ? 'Line complete' : 'Line complete, with help'),
      h('div', { class: 'runs' }, [0, 1, 2].map((k) => h('i', { class: k < s.n ? 'on' : '' })), h('span', { class: 'small muted' }, s.known ? 'Known' : `${s.n} of 3 clean runs`)),
      h('p', { class: 'small muted', style: { margin: 0 } }, s.known ? 'You know this line. It comes back now and then for review.' : clean ? 'One clean run a day. Come back tomorrow for the next.' : 'Only clean runs count. Try once more.'),
      h('span', { class: 'small dim upper', style: { marginTop: 4 } }, 'Next step'), h('b', null, '3. Play it out'),
      h('p', { class: 'small muted', style: { margin: 0 } }, 'Knowing the moves is half of it. Now play on from here with the plan.'),
      h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: drillStart }, 'Drill again'), h('button', { class: 'btn primary', onclick: () => show('play') }, 'Play it out'))));
    onDrilled?.(clean);
  };
  const learnBox = h('div', { class: 'stack', style: { gap: 10 } }, note, ctr, board.el);
  const wrap = h('div', { class: 'stack', style: { gap: 10 } });
  const pathHold = h('div');
  function show(v) {
    mode = v; pathHold.replaceChildren(pathBar(o, v, show));
    if (v === 'play') { wrap.replaceChildren(playOut(o, { title: false, onNext: () => show('use') })); return; }
    if (v === 'use') { wrap.replaceChildren(useIt(o, () => show('play'))); return; }
    wrap.replaceChildren(learnBox); if (v === 'learn') { setTo(0); learnButtons(); } else drillStart();
  }
  show(mode);
  return h('div', { class: 'stack', style: { gap: 10 } }, h('div', null, title ? h('b', { style: { fontSize: '20px' } }, o.name) : null, h('div', { class: 'small muted' }, (o.side === 'w' ? 'You play White' : 'You play Black') + ' · ' + o.tag)), pathHold, wrap);
}

// Step 4: the end position with the plan drawn on it, and four short steps for a real game.
function useIt(o, onPlay) {
  const g = new Chess(); for (const m of o.moves) g.move(m);
  const board = Board({ game: () => g, orient: o.side, canMove: () => false, onMove: () => { } });
  board.last = g.history({ verbose: true }).at(-1);
  const pl = planList(o, board, () => g.fen()); pl.show();
  const steps = [['Play the line', 'Play these moves for as long as your opponent does too.'],
    ['When they leave it', 'Stop. Ask what their new move attacks, the same scan as in puzzles.'],
    ['Then use the plan', 'Aim for the ideas above. Develop, castle, and leave nothing loose.'],
    ['Come back for reviews', 'The line returns after 1, 2, 4, 8, 16 and 30 days. The daily session brings it up.']];
  return h('div', { class: 'stack', style: { gap: 10 } }, h('p', { class: 'small muted', style: { margin: '0 4px' } }, 'Where the line ends. Tap a plan to see it on the board.'), pl.el, board.el,
    h('div', { class: 'card' }, h('b', null, 'In your next game'), h('div', { class: 'howsteps', style: { marginTop: 8 } }, steps.map(([t, s], k) => h('div', null, h('b', { class: 'num' }, String(k + 1)), h('div', null, h('b', null, t), h('span', null, s)))))),
    h('button', { class: 'btn block', onclick: onPlay }, 'Practice: play it out again'));
}

// ---------- play it out ----------
// Continue from the end of an opening line against Stockfish at about your strength, with the plan on screen.
// After each of your moves Stockfish checks it; if it drops 1.5 pawns or more you see the better move and can take it back.
const playLog = () => (S.chess.playLog ||= {});
export const playState = (id) => { const l = playLog()[id] || []; return { n: l.length, last: l.at(-1) || null }; };
const myRating = () => S.ccom?.rapid ?? S.ccom?.hist?.at(-1)?.r ?? S.pz?.r ?? 800;
export const playLevel = () => { const r = myRating(); return r < 700 ? 2 : r < 950 ? 3 : r < 1250 ? 4 : r < 1550 ? 5 : 6; };
const pawns = (cp) => Math.abs(cp) >= 9000 ? (cp > 0 ? 'mate coming for you' : 'mate coming against you') : (cp >= 0 ? '+' : '') + (cp / 100).toFixed(1);
const verdict = (cp) => cp >= 9000 ? 'You have a forced mate.' : cp <= -9000 ? 'You are getting mated.' : cp >= 150 ? 'You are clearly better.' : cp >= 50 ? 'You are a little better.' : cp > -50 ? 'About equal.' : cp > -150 ? 'You are a little worse.' : 'You are clearly worse.';
export const PLAY_MOVES = 12;
export function playOut(o, { onDone, onNext, title = true } = {}) {
  const me = o.side; const lv = playLevel();
  let g, over, thinking, board, mine, mistakes, takebacks, before, hist, hintT, scanB, pl;
  const holder = h('div'); const scanHold = h('div'); const planHold = h('div');
  const status = h('div', { class: 'card', style: { minHeight: 88 }, role: 'status', 'aria-live': 'polite' });
  const btns = h('div', { class: 'btnrow' });
  const say = (head, body, color, extra) => status.replaceChildren(h('b', color ? { style: { color } } : null, head), body ? h('div', { class: 'muted', style: { marginTop: 4 } }, body) : null, extra || null);
  const turnText = () => say(`Your move ${mine + 1} of ${PLAY_MOVES}`, board.arrowList.some((a) => a[2] === 'r') ? 'Red arrows: what their last move aims at. Deal with that first, then follow the plan.' : 'Nothing new is attacked. Follow the plan below.', null, mine === 0 ? legend() : null);
  const evalMine = async () => { const a = await analyse(g.fen(), 10); return { best: a.best, score: g.turn() === me ? a.score : -a.score }; };
  const finish = async (why) => {
    over = true; thinking = true; say(why, 'Checking the final position...');
    let sc = 0; try { sc = g.isCheckmate() ? (g.turn() === me ? -10000 : 10000) : g.isDraw() ? 0 : (await evalMine()).score; } catch { }
    if (!holder.isConnected) return;
    thinking = false; const log = playLog(); log[o.id] ||= []; log[o.id].push(todayKey()); save(); sc > -50 ? sfx.win() : sfx.ok();
    say(why, `${verdict(sc)} Evaluation ${pawns(sc)} for you. ${mistakes ? `${mistakes} mistake${mistakes > 1 ? 's' : ''} flagged${takebacks ? `, ${takebacks} taken back` : ''}.` : 'No big mistakes.'}`, sc > -50 ? 'var(--good)' : null);
    btns.replaceChildren(h('button', { class: 'btn', onclick: reset }, 'Play it again'), onNext ? h('button', { class: 'btn primary', onclick: onNext }, 'Next: use it in a game') : null);
    onDone?.({ score: sc, mistakes });
  };
  const ended = () => { if (g.isCheckmate()) return g.turn() === me ? 'You got mated' : 'Checkmate. You won'; if (g.isDraw() || g.isStalemate()) return 'Draw'; if (mine >= PLAY_MOVES) return `${PLAY_MOVES} moves played`; return null; };
  const engine = async () => {
    thinking = true; say('Stockfish is thinking...', null); const game = g;
    let u; try { u = await engineMove(game, lv); } catch { u = null; }
    await new Promise((r) => setTimeout(r, 250));
    if (!holder.isConnected || g !== game || over) return;
    let m = null; try { m = u && uciMove(g, u); } catch { }
    if (!m) { thinking = false; return finish('Stockfish could not move'); }
    board.last = m; sound(m); board.arrows(moveArrows(g, m, false)); hist.push(g.fen()); scanB.refresh(); pl.clear();
    const e = ended(); if (e) { thinking = false; return finish(e); }
    try { before = await evalMine(); } catch { before = null; }
    if (g !== game) return; thinking = false; turnText();
  };
  async function onMove(mv) {
    if (over || thinking) return board.draw();
    let m; try { m = g.move(mv); } catch { return board.draw(); }
    clearTimeout(hintT); board.mark({}); board.last = m; sound(m); board.arrows([]); mine++; hist.push(g.fen()); scanB.refresh(); pl.clear();
    const e = ended(); if (e) return finish(e);
    thinking = true; say('Checking your move...', null); const game = g;
    let after = null; try { after = await evalMine(); } catch { }
    if (!holder.isConnected || g !== game) return;
    const drop = before && after ? before.score - after.score : 0;
    if (before && after && drop >= 150 && before.score > -600 && before.score < 9000) {
      mistakes++; sfx.bad(); haptic([30, 40, 30]); thinking = false;
      const b = before.best; if (b) board.arrows([[m.from, m.to, 'r'], [b.slice(0, 2), b.slice(2, 4), 'g']]);
      const prev = hist.at(-2); const better = sanOf(prev, before.best);
      say('That move costs about ' + (drop >= 9000 ? 'the game' : (drop / 100).toFixed(1) + ' pawns'), `Red: your move. Green: ${better}, what Stockfish wanted. Look at what your move left loose or allowed.`, 'var(--bad)');
      btns.replaceChildren(h('button', { class: 'btn primary', onclick: () => { hist.pop(); g.undo(); mine--; takebacks++; board.last = g.history({ verbose: true }).at(-1); board.mark({}); board.arrows([]); scanB.refresh(); turnText(); setButtons(); } }, 'Take it back'),
        h('button', { class: 'btn', onclick: () => { board.arrows([]); setButtons(); engine(); } }, 'Play on'));
      return;
    }
    thinking = false; engine();
  }
  const setButtons = () => btns.replaceChildren(
    h('button', { class: 'btn', onclick: async () => { if (over || thinking || g.turn() !== me) return; const b = before || await evalMine(); if (!b?.best) return; clearTimeout(hintT); const bd = board; const keep = bd.arrowList; bd.arrows([[b.best.slice(0, 2), b.best.slice(2, 4), 'g']]); hintT = setTimeout(() => bd.arrows(keep), 3000); } }, 'Hint'),
    h('button', { class: 'btn', onclick: reset }, 'Restart'));
  function reset() {
    g = new Chess(); for (const m of o.moves) g.move(m);
    over = false; thinking = false; mine = 0; mistakes = 0; takebacks = 0; before = null; hist = [g.fen()];
    board = Board({ game: () => g, orient: me, canMove: (col) => !over && !thinking && col === me, onMove });
    const lastM = g.history({ verbose: true }).at(-1); board.last = lastM; board.arrows(lastM && lastM.color !== me ? moveArrows(g, lastM, false) : []);
    scanB = scanBar(board, () => g); pl = planList(o, board, () => g.fen(), { pick: -1 });
    holder.replaceChildren(board.el); scanHold.replaceChildren(scanB.el); planHold.replaceChildren(pl.el); setButtons();
    if (g.turn() !== me) engine(); else { thinking = true; say('Getting ready...', null); evalMine().then((b) => { if (g.history().length !== o.moves.length || mine) return; before = b; thinking = false; turnText(); }).catch(() => { thinking = false; turnText(); }); }
  }
  reset();
  return h('div', { class: 'stack', style: { gap: 10 } },
    h('div', null, title ? h('b', { style: { fontSize: '20px' } }, o.name + ': play it out') : null, h('div', { class: 'small muted' }, `The line is done. Keep playing for ${PLAY_MOVES} moves against Stockfish ${LEVELS[lv].n} (${LEVELS[lv].elo}).`)),
    status, holder, scanHold, btns, planHold);
}

route(/^train\/openings$/, () => {
  const r = (o) => { const s = opState(o.id); return row({ icon: s.known ? 'check' : 'book', tone: s.known ? 'g' : o.side === 'w' ? '' : 'n', title: o.name, sub: s.known ? 'Known' : s.n ? `Learning: ${s.n} of 3 clean runs` : o.idea, detail: o.tag, href: '#/train/opening/' + o.id }); };
  const order = OPENING_ORDER.map(openingById);
  return page({ title: 'Openings', sub: 'Learn the moves and the reason for each one, drill them from memory, then play on from the end of the line.', back: 'train' },
    sec('As White'), group(...order.filter((o) => o.side === 'w').map(r)), sec('As Black'), group(...order.filter((o) => o.side === 'b').map(r)),
    sec('Principles'), group(...PRINCIPLES.map(([t, b]) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', null, t), h('span', { style: { whiteSpace: 'normal' } }, b))))));
});
route(/^train\/opening\/(\w+)$/, (id) => {
  const o = openingById(id); if (!o) return page({ title: 'Not found', back: 'train/openings' });
  return page({ title: o.name, back: 'train/openings', large: false }, openingTrainer(o, { mode: opState(id).n ? 'drill' : 'learn', title: false }));
});

// ---------- endgames ----------
// Every position checked with the Lichess tablebase (win or draw as stated) before shipping.
export const ENDGAMES = [
  { id: 'kq', n: 'Queen checkmate', s: 'King and queen against king', fen: '8/8/8/4k3/8/8/8/KQ6 w - - 0 1', goal: 'mate', limit: 50 },
  { id: 'rr', n: 'Two-rook ladder', s: 'Two rooks against king', fen: '8/8/3k4/8/8/8/8/R3K2R w - - 0 1', goal: 'mate', limit: 50 },
  { id: 'kr', n: 'Rook checkmate', s: 'King and rook against king', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', goal: 'mate', limit: 50 },
  { id: 'sq', n: 'Rule of the square', s: 'Catch the pawn, then queen yours', fen: 'k7/8/8/8/p7/8/4K2P/8 w - - 0 1', goal: 'promote', limit: 40 },
  { id: 'kp1', n: 'Opposition', s: 'King and pawn against king', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal: 'promote', limit: 30 },
  { id: 'kp2', n: 'Key squares', s: 'King and pawn, king behind', fen: '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1', goal: 'promote', limit: 40 },
  { id: 'kpd', n: 'Hold the draw', s: 'You defend with Black', fen: '4k3/8/8/4P3/4K3/8/8/8 b - - 0 1', goal: 'hold', limit: 25 },
  { id: 'qp', n: 'Queen against pawn', s: 'Stop the pawn on the 7th', fen: 'K7/8/8/8/8/8/3kp3/7Q w - - 0 1', goal: 'mate', limit: 60 },
  { id: 'luc', n: 'Lucena position', s: 'Rook and pawn: build a bridge', fen: '3K4/3P2k1/8/8/8/8/2r5/4R3 w - - 0 1', goal: 'promoteSafe', limit: 40 },
  { id: 'phil', n: 'Philidor position', s: 'Rook endgame: you defend', fen: '4k3/8/r7/4PK2/8/8/8/1R6 b - - 0 1', goal: 'hold', limit: 30 },
];
const endLog = () => (S.ends ||= {});
export const endState = (id) => { const l = endLog()[id] || []; return { n: l.length, last: l.at(-1) || null, reliable: new Set(l).size >= 3 }; };
const GOALS = { mate: 'Checkmate', promote: 'Make a new queen', promoteSafe: 'Make a queen and keep it', hold: 'Do not lose: reach a draw or survive' };
export function endgameTrainer(E, { onWin, title = true } = {}) {
  let g, over, thinking, board, plies = 0;
  const me = E.fen.split(' ')[1];
  const msg = h('div', { class: 'card', style: { minHeight: 70 } });
  const holder = h('div');
  const tip = () => { const L = ENDINGS.find((x) => x.e === E.id); msg.replaceChildren(h('b', null, GOALS[E.goal] + (E.goal === 'hold' ? ` for ${E.limit} moves` : ` within ${E.limit} moves`)), L ? h('div', { class: 'muted', style: { marginTop: 4 } }, L.b.split('\n\n')[0]) : null); };
  const done = (won, why) => { over = true; if (won) { const l = endLog(); l[E.id] ||= []; l[E.id].push(todayKey()); save(); haptic([40, 40, 80]); sfx.win(); onWin?.(); } else sfx.bad();
    const st = endState(E.id);
    msg.replaceChildren(h('b', { style: { color: won ? 'var(--good)' : 'var(--bad)' } }, why), h('div', { class: 'muted' }, won ? (st.reliable ? 'Reliable: won on 3 different days.' : `Won ${st.n} time${st.n > 1 ? 's' : ''}. Win it on 3 different days to make it reliable.`) : 'Try again. Use Hint if you are stuck.'), h('div', { class: 'gap8' }), h('button', { class: 'btn primary', onclick: reset }, 'Again')); };
  const myMoves = () => Math.floor((plies + (me === 'w' ? 1 : 0)) / 2);
  const check = (m, byMe) => {
    if (g.isCheckmate()) return done(g.turn() !== me, g.turn() !== me ? 'Checkmate' : 'You got mated');
    if (m?.promotion && byMe && E.goal === 'promote') return done(true, 'Promoted');
    if (m?.promotion && !byMe) return done(false, 'The other side made a queen');
    if (g.isDraw() || g.isStalemate()) return done(E.goal === 'hold', E.goal === 'hold' ? 'Draw: you held it' : g.isStalemate() ? 'Stalemate: that is a draw' : g.isInsufficientMaterial() ? 'Draw: not enough pieces left to mate' : 'Draw');
    if (E.goal === 'hold' && myMoves() >= E.limit) return done(true, `Held for ${E.limit} moves`);
    if (E.goal !== 'hold' && myMoves() >= E.limit) return done(false, 'Out of moves for this try');
    return false;
  };
  const reset = () => { g = new Chess(E.fen); over = false; thinking = false; plies = 0; board = Board({ game: () => g, orient: me, canMove: (col) => !over && !thinking && col === me, onMove }); holder.replaceChildren(board.el); tip(); };
  async function onMove(mv) {
    let m; try { m = g.move(mv); } catch { return board.draw(); }
    plies++; board.last = m; sound(m); board.draw(); if (check(m, true)) return;
    thinking = true; const game = g; const u = await engineMove(game, 7); await new Promise((r) => setTimeout(r, 250));
    if (!holder.isConnected || over || g !== game) return; let r; try { r = uciMove(g, u); } catch { thinking = false; return; } plies++; thinking = false; board.last = r; sound(r); board.draw();
    if (E.goal === 'promoteSafe' && g.history({ verbose: true }).at(-2)?.promotion) { const q = g.history({ verbose: true }).at(-2); if (r.to !== q.to) return done(true, 'Promoted and kept the queen'); return done(false, 'The new queen was taken'); }
    check(r, false);
  }
  reset();
  return h('div', { class: 'stack', style: { gap: 10 } }, h('div', null, title ? h('b', { style: { fontSize: '20px' } }, E.n) : null, h('div', { class: 'small muted' }, E.s)), holder, msg,
    h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: async () => { if (over || thinking) return; const a = await analyse(g.fen(), 16); board.mark({ [a.best.slice(0, 2)]: 'hint', [a.best.slice(2, 4)]: 'hint' }); setTimeout(() => board.mark({}), 2500); } }, 'Hint'), h('button', { class: 'btn', onclick: reset }, 'Restart')));
}
export const nextEndgame = () => ENDGAMES.find((e) => !endState(e.id).reliable) || ENDGAMES[Math.floor(Math.random() * ENDGAMES.length)];
route(/^train\/endgames$/, () => page({ title: 'Endgames', sub: 'Win these against Stockfish until they are reliable: won on three different days.', back: 'train' },
  group(...ENDGAMES.map((e) => { const s = endState(e.id); return row({ icon: s.reliable ? 'check' : 'flag', tone: s.reliable ? 'g' : 's', title: e.n, sub: e.s, detail: s.reliable ? 'Reliable' : s.n ? s.n + ' won' : '', href: '#/train/endgame/' + e.id }); })),
  sec('Endgame puzzles'), group(row({ icon: 'target', title: 'Pawn endings', href: '#/train/puzzles?theme=pawnEndgame' }), row({ icon: 'target', title: 'Rook endings', href: '#/train/puzzles?theme=rookEndgame' }), row({ icon: 'target', title: 'All endgames', href: '#/train/puzzles?theme=endgame' }))));
route(/^train\/endgame\/(\w+)$/, (id) => {
  const E = ENDGAMES.find((x) => x.id === id); if (!E) return page({ title: 'Not found', back: 'train/endgames' });
  return page({ title: E.n, back: 'train/endgames', large: false, right: h('button', { class: 'iconbtn', onclick: () => boardSettings(), 'aria-label': 'Board settings' }, icon('gear')) }, endgameTrainer(E, { title: false }));
});
export { sheet, toast };
