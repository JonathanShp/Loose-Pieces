// Training pieces: puzzle picker with rating and spaced repetition, lessons, openings, endgames.
import { h, icon, S, save, route, page, row, group, sec, seg, sheet, toast, haptic, sfx, todayKey, Q } from './core.js';
import { Chess, Board, puzzleView, analyse, engineMove, uciMove, sound, boardSettings, sanOf, LEVELS } from './board.js';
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

// A run of puzzles inside any screen. `plan` returns options for nextPuzzle per index.
export function puzzleRun(holder, { plan = () => ({}), onEach, label } = {}) {
  let i = 0; const avoid = new Set(); let solved = 0, tried = 0;
  const statusEl = h('div', { class: 'flex', style: { justifyContent: 'space-between' } });
  const drawStatus = (P, due) => statusEl.replaceChildren(h('b', null, (label ? label(i) : 'Puzzle ' + (i + 1))), h('span', { class: 'pill' }, due ? 'Review of a miss' : 'Rating ' + P.r));
  const next = () => {
    const opts = plan(i); const got = nextPuzzle({ ...opts, avoid }) || nextPuzzle({ avoid });
    if (!got) { holder.replaceChildren(h('div', { class: 'empty' }, 'No more puzzles here.')); return; }
    const { P, due } = got; avoid.add(P.id); drawStatus(P, due);
    let counted = false;
    const v = puzzleView(P, { prompt: (P.th.includes('mateIn1') ? 'Find mate in 1.' : P.th.includes('mateIn2') ? 'Find mate in 2.' : P.th.includes('mateIn3') ? 'Find mate in 3.' : P.th.includes('defensiveMove') || P.th.includes('equality') ? 'Find the best move. It may be a defensive one.' : 'Find the best move.'),
      onDone: ({ ok, first }) => { nextBtn.textContent = 'Next'; if (counted) return; counted = true; tried++; if (ok) solved++; recordPuzzle(P, ok, { due }); onEach?.({ P, ok }); } });
    // Skipping before trying is not rated (so fast skipping cannot sink the level), but the puzzle comes back tomorrow.
    const nextBtn = h('button', { class: 'btn primary', onclick: () => { if (!counted) { counted = true; tried++; recordPuzzle(P, false, { due, rated: false }); onEach?.({ P, ok: false }); } i++; next(); } }, 'Skip');
    const tags = P.th.filter((t) => THEME_NAMES[t] && !['mate', 'opening', 'endgame'].includes(t)).slice(0, 3);
    holder.replaceChildren(h('div', { class: 'stack', style: { gap: 10 } }, statusEl, v.board.el, v.msg,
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
// Learn steps through the line with notes; Drill asks you to play your side from memory.
export function openingTrainer(o, { mode: startMode = 'learn', onDrilled, title = true } = {}) {
  let mode = startMode, i = 0, fails = 0, clean = true, playNow = () => { };
  const g = new Chess();
  const note = h('div', { class: 'card', style: { minHeight: 96 } });
  const ctr = h('div');
  const board = Board({ game: () => g, orient: o.side, canMove: (col) => mode === 'drill' && col === o.side && i < o.moves.length, onMove: (mv) => drillMove(mv) });
  const setTo = (k) => { g.reset(); for (let j = 0; j < k; j++) g.move(o.moves[j]); i = k; board.last = g.history({ verbose: true }).at(-1); board.mark({}); board.draw(); showNote(); };
  const showNote = () => { const k = i - 1; note.replaceChildren(h('div', { class: 'small dim' }, i ? `${Math.ceil(i / 2)}${i % 2 ? '.' : '...'} ${o.moves[k]}` : 'Start'), h('div', { style: { marginTop: 4 } }, i === 0 ? o.idea : (o.notes[k] || ((k % 2 === 0) === (o.side === 'w') ? 'Your move in the line.' : 'Opponent move.')))); };
  const learnButtons = () => { ctr.replaceChildren(h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: () => setTo(Math.max(0, i - 1)) }, 'Back'), h('button', { class: 'btn primary', onclick: () => { if (i < o.moves.length) setTo(i + 1); else { segEl.querySelectorAll('button')[1]?.click(); } } }, 'Next'))); };
  const drillStart = () => { mode = 'drill'; setTo(0); fails = 0; clean = true; if (o.side === 'b') setTimeout(() => { if (mode === 'drill' && i === 0) setTo(1); }, 400); ctr.replaceChildren(h('p', { class: 'small muted center', style: { margin: 0 } }, 'Play your side from memory. After two wrong tries the piece to move lights up.')); };
  function drillMove(mv) {
    const exp = o.moves[i]; const t = new Chess(g.fen()); let m; try { m = t.move(mv); } catch { return board.draw(); }
    if (m.san !== exp) { fails++; clean = false; haptic([30, 40, 30]); sfx.bad(); board.mark({ [mv.to]: 'bad' }); const at = i; setTimeout(() => { if (i !== at || mode !== 'drill') return; let from = null; try { from = new Chess(g.fen()).move(exp).from; } catch { } board.mark(fails >= 2 && from ? { [from]: 'hint' } : {}); }, 500); note.replaceChildren(h('b', null, 'Not the move in this line'), h('div', { class: 'muted' }, fails >= 2 ? 'Hint: the highlighted piece moves.' : 'Think about the idea of the opening.')); return; }
    fails = 0; setTo(i + 1); sound(m);
    if (i >= o.moves.length) return finish();
    const at = i; setTimeout(() => { if (i !== at || mode !== 'drill') return; setTo(i + 1); if (i >= o.moves.length) finish(); }, 500);
  }
  const finish = () => {
    const log = opLog(); const t = todayKey(); log[o.id] ||= []; if (clean && log[o.id].at(-1) !== t) log[o.id].push(t); save(); haptic([40, 40, 40]); sfx.win();
    const s = opState(o.id);
    ctr.replaceChildren(h('div', { class: 'card center stack', style: { gap: 8 } }, h('b', null, clean ? 'Line complete' : 'Line complete, with help'),
      h('p', { class: 'muted small', style: { margin: 0 } }, s.known ? 'You know this line. It will come back now and then for review.' : clean ? `Clean run ${s.n} of 3. Do it on different days to lock it in.` : 'Only clean runs count toward learning it. Try once more.'),
      h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: drillStart }, 'Drill again'), h('button', { class: 'btn primary', onclick: () => playNow() }, 'Play it out'))));
    onDrilled?.(clean);
  };
  const learnBox = h('div', { class: 'stack', style: { gap: 10 } }, board.el, note, ctr);
  const wrap = h('div', { class: 'stack', style: { gap: 10 } }, learnBox);
  const show = (v) => { mode = v; if (v === 'play') { wrap.replaceChildren(playOut(o, { title: false })); return; } wrap.replaceChildren(learnBox); if (v === 'learn') { setTo(0); learnButtons(); } else drillStart(); };
  const segEl = seg([['learn', 'Learn'], ['drill', 'Drill'], ['play', 'Play it out']], mode, show);
  playNow = () => { segEl.querySelectorAll('button')[2]?.click(); };
  if (mode === 'learn') { setTo(0); learnButtons(); } else if (mode === 'play') show('play'); else drillStart();
  return h('div', { class: 'stack', style: { gap: 10 } }, h('div', null, title ? h('b', { style: { fontSize: '20px' } }, o.name) : null, h('div', { class: 'small muted' }, (o.side === 'w' ? 'You play White' : 'You play Black') + ' · ' + o.tag)), segEl, wrap);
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
export function playOut(o, { onDone, title = true } = {}) {
  const me = o.side; const lv = playLevel();
  let g, over, thinking, board, mine, mistakes, takebacks, before, hist, hintT;
  const holder = h('div');
  const status = h('div', { class: 'card', style: { minHeight: 88 }, role: 'status', 'aria-live': 'polite' });
  const plan = h('div', { class: 'card stack', style: { gap: 6 } }, h('b', null, 'The plan from here'), ...(PLANS[o.id] || [o.idea]).map((p) => h('div', { class: 'small', style: { display: 'flex', gap: 8 } }, h('span', { 'aria-hidden': 'true', style: { color: 'var(--good)', fontWeight: 900 } }, '>'), h('span', null, p))));
  const btns = h('div', { class: 'btnrow' });
  const say = (head, body, color) => status.replaceChildren(h('b', color ? { style: { color } } : null, head), body ? h('div', { class: 'muted', style: { marginTop: 4 } }, body) : null);
  const turnText = () => say(`Your move ${mine + 1} of ${PLAY_MOVES}`, 'Before you move: what does their last move attack? What checks, captures and threats do they have after yours?');
  const evalMine = async () => { const a = await analyse(g.fen(), 10); return { best: a.best, score: g.turn() === me ? a.score : -a.score }; };
  const finish = async (why) => {
    over = true; thinking = true; say(why, 'Checking the final position...');
    let sc = 0; try { sc = g.isCheckmate() ? (g.turn() === me ? -10000 : 10000) : g.isDraw() ? 0 : (await evalMine()).score; } catch { }
    if (!holder.isConnected) return;
    thinking = false; const log = playLog(); log[o.id] ||= []; log[o.id].push(todayKey()); save(); sc > -50 ? sfx.win() : sfx.ok();
    say(why, `${verdict(sc)} Evaluation ${pawns(sc)} for you. ${mistakes ? `${mistakes} mistake${mistakes > 1 ? 's' : ''} flagged${takebacks ? `, ${takebacks} taken back` : ''}.` : 'No big mistakes.'}`, sc > -50 ? 'var(--good)' : null);
    btns.replaceChildren(h('button', { class: 'btn', onclick: reset }, 'Play it again'));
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
    board.last = m; sound(m); board.draw(); hist.push(g.fen());
    const e = ended(); if (e) { thinking = false; return finish(e); }
    try { before = await evalMine(); } catch { before = null; }
    if (g !== game) return; thinking = false; turnText();
  };
  async function onMove(mv) {
    if (over || thinking) return board.draw();
    let m; try { m = g.move(mv); } catch { return board.draw(); }
    clearTimeout(hintT); board.marks = null; board.mark({}); board.last = m; sound(m); board.draw(); mine++; hist.push(g.fen());
    const e = ended(); if (e) return finish(e);
    thinking = true; say('Checking your move...', null); const game = g;
    let after = null; try { after = await evalMine(); } catch { }
    if (!holder.isConnected || g !== game) return;
    const drop = before && after ? before.score - after.score : 0;
    if (before && after && drop >= 150 && before.score > -600 && before.score < 9000) {
      mistakes++; sfx.bad(); haptic([30, 40, 30]); thinking = false; if (before.best) board.mark({ [before.best.slice(0, 2)]: 'hint', [before.best.slice(2, 4)]: 'hint' });
      const prev = hist.at(-2); const better = sanOf(prev, before.best);
      say('That move costs about ' + (drop >= 9000 ? 'the game' : (drop / 100).toFixed(1) + ' pawns'), `Stockfish preferred ${better} (lit up on the board). Look at what your move left loose, or what it allowed. Take it back and try again, or play on.`, 'var(--bad)');
      btns.replaceChildren(h('button', { class: 'btn primary', onclick: () => { hist.pop(); g.undo(); mine--; takebacks++; board.last = g.history({ verbose: true }).at(-1); board.mark({}); board.draw(); turnText(); setButtons(); } }, 'Take it back'),
        h('button', { class: 'btn', onclick: () => { board.mark({}); setButtons(); engine(); } }, 'Play on'));
      return;
    }
    thinking = false; engine();
  }
  const setButtons = () => btns.replaceChildren(
    h('button', { class: 'btn', onclick: async () => { if (over || thinking || g.turn() !== me) return; const b = before || await evalMine(); if (!b?.best) return; clearTimeout(hintT); const bd = board; bd.mark({ [b.best.slice(0, 2)]: 'hint', [b.best.slice(2, 4)]: 'hint' }); hintT = setTimeout(() => bd.mark({}), 2500); } }, 'Hint'),
    h('button', { class: 'btn', onclick: reset }, 'Restart'));
  function reset() {
    g = new Chess(); for (const m of o.moves) g.move(m);
    over = false; thinking = false; mine = 0; mistakes = 0; takebacks = 0; before = null; hist = [g.fen()];
    board = Board({ game: () => g, orient: me, canMove: (col) => !over && !thinking && col === me, onMove });
    board.last = g.history({ verbose: true }).at(-1); board.draw(); holder.replaceChildren(board.el); setButtons();
    if (g.turn() !== me) engine(); else { thinking = true; say('Getting ready...', null); evalMine().then((b) => { if (g.history().length !== o.moves.length || mine) return; before = b; thinking = false; turnText(); }).catch(() => { thinking = false; turnText(); }); }
  }
  reset();
  return h('div', { class: 'stack', style: { gap: 10 } },
    h('div', null, title ? h('b', { style: { fontSize: '20px' } }, o.name + ': play it out') : null, h('div', { class: 'small muted' }, `The line is done. Keep playing for ${PLAY_MOVES} moves against Stockfish ${LEVELS[lv].n} (${LEVELS[lv].elo}).`)),
    status, holder, btns, plan);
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
