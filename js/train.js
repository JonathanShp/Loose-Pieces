// Training pieces: puzzle picking, taught lessons on the board, vision drills, openings, playing on, endgames.
import { h, icon, S, save, route, page, sec, sheet, toast, haptic, sfx, todayKey, Q, go } from './core.js';
import { Chess, Board, puzzleView, analyse, engineMove, uciMove, sound, boardSettings, LEVELS, moveArrows, scanBar, moveLabel, tipOf, VAL } from './board.js';
import { PZ } from './data-puzzles.js';
import { OPENING_ORDER } from './data-openings2.js';
import { ALL_OPENINGS } from './openings.js';
import { TACTICS, ENDINGS, SOURCES } from './data-lessons.js';
import { DEMOS } from './data-demos.js';
import { PLANS } from './data-plans.js';
import { IDEAS } from './data-lines.js';
import { coachBox, voiceBtn, hush, L, preload } from './coach.js';
import { cause } from './analyze.js';
import * as M from './model.js';
export { TACTICS, ENDINGS, SOURCES, ALL_OPENINGS, M };

const DAY = 864e5;
const C = () => M.initCoach(S);
export const openingById = (id) => ALL_OPENINGS.find((o) => o.id === id);
export const btn = (label, onclick, primary) => h('button', { class: 'btn' + (primary ? ' primary' : ''), onclick }, label);
export const btnrow = (...k) => h('div', { class: 'btnrow' }, ...k);
// Every training screen has the same frame: coach on top, board, one tool row, one button row. Only the board changes size.
export const frame = (coach, board, tools, btns) => h('div', { class: 'tframe' }, coach.el || coach, board, tools || null, btns);

// ---------- puzzles ----------
let _pz;
export const puzzles = () => _pz ||= PZ.split('\n').map((l) => { const [id, fen, mv, r, th, op] = l.split('|'); const m = mv.split(' '); const t = th ? th.split(' ') : []; return { id, fen, pre: m[0], sol: m.slice(1), r: +r, th: t, op, sk: M.skillOf(t) }; });
export const THEME_NAMES = { hangingPiece: 'Hanging pieces', mateIn1: 'Mate in 1', mateIn2: 'Mate in 2', mateIn3: 'Mate in 3', backRankMate: 'Back rank', fork: 'Forks', pin: 'Pins', skewer: 'Skewers', discoveredAttack: 'Discovered attack', discoveredCheck: 'Discovered check', doubleCheck: 'Double check', capturingDefender: 'Remove the defender', deflection: 'Deflection', attraction: 'Attraction', trappedPiece: 'Trapped piece', smotheredMate: 'Smothered mate', anastasiaMate: "Anastasia's mate", arabianMate: 'Arabian mate', bodenMate: "Boden's mate", hookMate: 'Hook mate', attackingF2F7: 'f2 and f7', intermezzo: 'In-between move', xRayAttack: 'X-ray', interference: 'Interference', clearance: 'Clearance', quietMove: 'Quiet move', defensiveMove: 'Defense', promotion: 'Promotion', advancedPawn: 'Advanced pawn', pawnEndgame: 'Pawn endings', rookEndgame: 'Rook endings', queenEndgame: 'Queen endings', zugzwang: 'Zugzwang', exposedKing: 'Exposed king', kingsideAttack: 'King attack', sacrifice: 'Sacrifice', endgame: 'Endgames', opening: 'Openings', mate: 'Checkmates' };
export const themeName = (t) => THEME_NAMES[t] || t;

// Pick the next puzzle: due misses first, then a fresh one of the right skill where you should succeed about `p` of the time.
export function nextPuzzle({ skill = null, theme = null, pool = null, op = null, p = .8, allowDue = true, avoid = new Set() } = {}) {
  const st = S.pz, c = C(), now = Date.now(), all = puzzles();
  if (allowDue) for (const [id] of Object.entries(st.miss).filter(([id, m]) => m.due <= now && !avoid.has(id)).sort((a, b) => a[1].due - b[1].due)) { const P = all.find((x) => x.id === id); if (P && (!theme || P.th.includes(theme)) && (!skill || P.sk === skill)) return { P, due: true }; }
  const fits = (x) => !avoid.has(x.id) && (!theme || x.th.includes(theme)) && (!skill || x.sk === skill) && (!op || x.op.startsWith(op)) && (!pool || (pool === 'endgame' ? x.th.includes('endgame') : pool === 'opening' ? x.th.includes('opening') : !x.th.includes('endgame')));
  const fresh = (x) => !st.seen[x.id] || now - st.seen[x.id] > 120 * DAY;
  let cand = all.filter((x) => fits(x) && fresh(x)); if (!cand.length) cand = all.filter(fits); if (!cand.length) return null;
  const at = (x) => Math.abs(x.r - M.ratingFor(M.theta(c, x.sk), p));
  for (let w = 60; w < 2400; w += 40) { const near = cand.filter((x) => at(x) <= w); if (near.length >= Math.min(4, cand.length)) return { P: near[Math.floor(Math.random() * near.length)], due: false }; }
  return { P: cand.sort((a, b) => at(a) - at(b))[0], due: false };
}
// Record a first attempt. `label` is what the screen gave away; repeats of a missed puzzle never move the rating.
export function recordPuzzle(P, ok, { due = false, rated = true, label = null } = {}) {
  const st = S.pz, now = Date.now(), c = C(); M.ageTo(c, now); st.seen[P.id] = now; st.n++;
  if (rated && !due) { M.update(c, P.sk, P.r, ok, { w: M.weightFor(label, ok) }); st.r = Math.round(c.G); const day = todayKey(); const last = st.hist.at(-1); if (last && last.d === day) last.r = st.r; else st.hist.push({ d: day, r: st.r }); }
  if (!ok) st.miss[P.id] = { due: now + DAY, k: 0 };
  else if (st.miss[P.id]) { const m = st.miss[P.id]; if (m.due <= now) { m.k++; if (m.k >= 4) delete st.miss[P.id]; else m.due = now + [3, 7, 21][m.k - 1] * DAY; } }
  save();
}
export const dueCount = () => Object.values(S.pz.miss).filter((m) => m.due <= Date.now()).length;

// A run of puzzles. `plan(i)` gives nextPuzzle options plus `label` (what the user was told). `count` ends the run.
export function puzzleRun(holder, { plan = () => ({}), count = Infinity, stop = null, onEach, onEnd, name = 'Puzzle', intro = null } = {}) {
  let i = 0; const avoid = new Set(), run = []; let last = null; const coach = coachBox(); const slot = h('div', { class: 'bslot' }), tools = h('div', { class: 'tools' }), row = h('div', { class: 'btnrow' });
  holder.replaceChildren(frame(coach, slot, tools, row));
  const next = () => {
    if (i >= count || (i && stop?.())) return onEnd?.({ run, last });
    const o = plan(i); const p = M.targetP(run); const { P, due } = nextPuzzle({ p, ...o, avoid }) || nextPuzzle({ p, avoid, allowDue: false }) || nextPuzzle({ allowDue: false });
    avoid.add(P.id); let counted = false; const n = i;
    const twoMiss = run.length >= 2 && !run.at(-1) && !run.at(-2), hot = run.length >= 4 && run.slice(-4).every(Boolean) && run.length % 4 === 0;
    const mark = (ok, rated = true) => { if (counted) return; counted = true; run.push(ok); recordPuzzle(P, ok, { due, rated, label: o.label || null }); onEach?.({ P, ok }); };
    const done = () => { if (v.solved) last = { P, fen: v.fen, side: v.side }; i++; next(); };
    const solvedBtns = () => row.replaceChildren(btn('See why', () => v.replay(({ back, next: nx }) => row.replaceChildren(h('button', { class: 'btn', disabled: !back, onclick: back || (() => { }) }, 'Previous'), nx ? btn('Next move', nx, true) : btn('Continue', done, true)))), btn(i + 1 >= count ? 'Continue' : 'Next', done, true));
    const v = puzzleView(P, { coach, nudge: L.nudge[P.sk], tip: tipOf(P.th), intro: i === 0 && intro ? intro : twoMiss ? L.easier : hot ? L.harder : null, kick: `${name} ${n + 1}${count < 99 ? ' of ' + count : ''}`, right: due ? 'Again' : String(P.r), onDone: ({ ok }) => mark(ok), onSolved: solvedBtns });
    slot.replaceChildren(v.board.el); tools.replaceChildren(v.scan);
    row.replaceChildren(btn('Hint', () => v.hint()), btn('Skip', () => { mark(false, false); done(); }));
  };
  next(); return { get run() { return run; } };
}
// Unlabelled practice: the skill is chosen by the coach, never shown.
export const mixPlan = (c, pool = M.TACTICAL) => { const skill = M.pickMixed(c, pool); return { skill: skill === 'hang' ? 'free' : skill }; };
route(/^train\/puzzles$/, () => {
  const holder = h('div'); const tq = Q.get('theme'), sq = Q.get('skill'); const theme = tq && puzzles().some((p) => p.th.includes(tq)) ? tq : null; const skill = M.SKILLS[sq] ? sq : null; const c = C();
  puzzleRun(holder, { plan: (i) => (theme ? { theme, label: theme } : skill ? { skill, label: skill } : i % 6 === 5 ? { skill: M.probe(c, [...M.TACTICAL.filter((s) => s !== 'hang'), ...M.ENDSK]) } : mixPlan(c)) });
  return page({ title: theme ? themeName(theme) : skill ? M.skillName(skill) : 'Puzzles', back: 'train', large: false, right: voiceBtn() }, holder);
});

// ---------- placement ----------
// Ten puzzles that step up when you solve and down when you miss, with smaller steps each time.
export function placement(holder, onDone) {
  const steps = [200, 150, 120, 100, 80, 70, 60, 50, 40, 40]; let r = 800, k = 0; const seenR = [], avoid = new Set(); const coach = coachBox(); const slot = h('div', { class: 'bslot' }), tools = h('div', { class: 'tools' }), row = h('div', { class: 'btnrow' });
  holder.replaceChildren(frame(coach, slot, tools, row));
  const ask = () => {
    if (k >= steps.length) { const est = Math.round((seenR.slice(-4).reduce((a, b) => a + b, 0) / 4 + r) / 2 / 10) * 10; const c = C(); c.G = est; c.VG = 150 ** 2; S.pz.r = est; S.pz.hist.push({ d: todayKey(), r: est }); save(); return onDone(est); }
    const cand = puzzles().filter((p) => !p.th.includes('endgame') && p.sol.length <= 3 && !avoid.has(p.id)); let P = cand[0], bs = 1e9; for (const p of cand) { const s = Math.abs(p.r - r) + Math.random() * 40; if (s < bs) { bs = s; P = p; } }
    avoid.add(P.id); seenR.push(P.r); let done = false; const step = (ok, wait) => { if (done) return; done = true; r = Math.max(400, Math.min(2100, r + (ok ? steps[k] : -steps[k]))); k++; setTimeout(ask, wait); };
    const v = puzzleView(P, { coach, intro: k === 0 ? L.place : null, kick: `Puzzle ${k + 1} of ${steps.length}`, right: '', onDone: ({ ok }) => { S.pz.seen[P.id] = Date.now(); step(ok, 1000); } });
    slot.replaceChildren(v.board.el); tools.replaceChildren(v.scan); row.replaceChildren(btn('I do not see it', () => step(false, 0)));
  };
  ask();
}

// ---------- lessons taught on the board ----------
export const ALL_LESSONS = [...TACTICS, ...ENDINGS];
export const lessonById = (id) => ALL_LESSONS.find((l) => l.id === id);
// Which skill each lesson trains (used to pick the lesson that fits today's focus).
const BY = { t1: 'free', t2: 'threat', t3: 'free', t4: 'hang', t5: 'hang', t6: 'fork', t7: 'threat', t8: 'mate', t14: 'open', t15: 'king', t16: 'open', t17: 'threat', t48: 'calc', t49: 'calc', t50: 'calc', t51: 'calc', t52: 'calc', t54: 'hang', t55: 'threat', t56: 'calc', e1: 'conv', e2: 'conv', e3: 'conv', e12: 'conv' };
export const lessonSkill = (l) => BY[l.id] || M.IDS.find((s) => M.SKILLS[s][3].includes(l.th)) || 'calc';
export const markLesson = (l) => { S.lessons[l.id] = todayKey(); save(); };
// The first unread lesson for a skill, unless it is far ahead of where you are; then the course order; then the one seen longest ago.
export function lessonFor(skill, track = 't') {
  const all = track === 'e' ? ENDINGS : TACTICS; const un = (l) => !S.lessons[l.id]; const read = all.filter((l) => !un(l)).length; const mine = all.filter((l) => lessonSkill(l) === skill);
  const first = mine.find(un); if (first && all.indexOf(first) < 12 + read * 2) return first;
  const old = mine.filter((l) => !un(l)).sort((a, b) => String(S.lessons[a.id]).localeCompare(String(S.lessons[b.id])))[0]; const due = old && Date.now() - (Date.parse(S.lessons[old.id]) || 0) > 10 * DAY;
  return (due && old) || all.find(un) || old || all[0];
}
const ARR = (a = []) => a.map((x) => { const c = x.slice(-1), b = x.slice(0, -1); return b.length <= 2 ? [b, null, c] : [b.slice(0, 2), b.slice(2, 4), c]; });
// The coach shows an idea step by step, then hands you the board.
export function demoRun(holder, l, { onEnd, endLabel = 'Practice it' } = {}) {
  const steps = DEMOS[l.id] || []; if (!steps.length) return onEnd?.();
  const coach = coachBox(); const slot = h('div', { class: 'bslot' }), row = h('div', { class: 'btnrow' }); let k = 0; holder.replaceChildren(frame(coach, slot, null, row)); preload(steps.flatMap((s) => [s.s, s.y]).filter(Boolean));
  const show = () => {
    const s = steps[k]; let g = new Chess(s.f), done = !s.q, miss = 0; const orient = (s.q ? s : steps.slice(k).find((x) => x.q) || s).f.split(' ')[1]; const right = `${k + 1}/${steps.length}`;
    const reveal = () => { const u = s.q[0]; board.arrows([[u.slice(0, 2), u.slice(2, 4), 'g']]); };
    const nav = () => row.replaceChildren(h('button', { class: 'btn', disabled: !k, onclick: () => { k--; show(); } }, 'Previous'), done ? btn(k + 1 < steps.length ? 'Next' : endLabel, () => { if (++k < steps.length) show(); else { markLesson(l); onEnd?.(); } }, true) : btn('Show me', reveal));
    const board = Board({ game: () => g, orient, canMove: (c) => !done && c === g.turn(), onMove: (mv) => {
      const t = new Chess(g.fen()); let m; try { m = t.move(mv); } catch { return board.draw(); }
      if (s.q.some((u) => u.slice(0, 4) === m.from + m.to && (!u[4] || u[4] === m.promotion))) { g = t; board.last = m; sound(m); board.arrows([]); done = true; sfx.ok(); haptic([30, 30, 50]); coach.say(s.y || L.right, { right, tone: 'good' }); nav(); }
      else { miss++; sfx.bad(); haptic([30, 40, 30]); board.mark({ [mv.to]: 'bad' }); setTimeout(() => board.mark({}), 500); coach.say(L.again, { right, tone: 'bad' }); if (miss >= 2) setTimeout(() => !done && reveal(), 600); }
    } });
    board.last = s.l ? { from: s.l.slice(0, 2), to: s.l.slice(2, 4) } : null; board.arrows(ARR(s.a));
    slot.replaceChildren(board.el); coach.say(s.s, { kick: s.q ? 'Your turn' : l.t, right }); nav();
  };
  show();
}
const textSheet = (l) => { const src = SOURCES[l.src]; sheet(l.t, h('div', { class: 'stack' }, l.b.split('\n\n').map((p) => h('p', { style: { margin: 0 } }, p)), src ? h('p', { class: 'small dim', style: { margin: 0 } }, 'Source: ', h('a', { href: src[1], target: '_blank', rel: 'noopener' }, src[0])) : null)); };
route(/^train\/lesson\/(\w+)$/, (id) => {
  const l = lessonById(id); if (!l) return page({ title: 'Not found', back: 'train/lessons' });
  const holder = h('div'); const E = l.e && ENDGAMES.find((x) => x.id === l.e);
  demoRun(holder, l, { endLabel: E || l.th ? 'Practice it' : 'Done', onEnd: () => { if (E) holder.replaceChildren(endgameTrainer(E)); else if (l.th) puzzleRun(holder, { plan: () => ({ theme: l.th, label: l.th }), intro: L.practice }); else go('train/lessons'); } });
  return page({ title: l.t, back: 'train/lessons', large: false, right: h('button', { class: 'iconbtn', 'aria-label': 'Read the full lesson', onclick: () => textSheet(l) }, icon('book')) }, holder);
});
// Plain list row: title, optional state on the right. No decorative icons.
export const line = ({ title, sub, state, href, onclick, lead = null, cls = '' }) => h(href ? 'a' : onclick ? 'button' : 'div', { class: 'ln ' + cls, href, onclick }, lead, h('span', { class: 'lt' }, h('b', null, title), sub ? h('small', null, sub) : null), state != null ? h('span', { class: 'ls' }, state) : null, href || onclick ? icon('chev', 'chev') : null);
export const list = (...rows) => h('div', { class: 'group' }, ...rows);
export const tick = () => h('i', { class: 'tick', 'aria-label': 'Done' }, icon('check'));
route(/^train\/lessons$/, () => { const r = (l) => line({ title: l.t, state: S.lessons[l.id] ? tick() : null, href: '#/train/lesson/' + l.id }); return page({ title: 'Lessons', back: 'train' }, sec('Tactics and habits'), list(...TACTICS.map(r)), sec('Endgames'), list(...ENDINGS.map(r))); });

// ---------- board vision ----------
const pieces = (g, c) => g.board().flat().filter((p) => p && p.color === c && !'pk'.includes(p.type));
const inDanger = (g, me) => { const foe = me === 'w' ? 'b' : 'w'; return pieces(g, me).filter((p) => { const at = g.attackers(p.square, foe); return at.length && (!g.attackers(p.square, me).length || at.some((s) => (VAL[g.get(s).type] || 9) < VAL[p.type])); }); };
// Rounds: loose = tap undefended enemy pieces; hit = tap your piece in danger; safe = is this move safe?
export function visionRun(holder, { rounds = ['hit', 'loose', 'safe', 'safe'], onEach, onEnd } = {}) {
  const coach = coachBox(); const slot = h('div', { class: 'bslot' }), row = h('div', { class: 'btnrow' }); let i = 0; holder.replaceChildren(frame(coach, slot, null, row));
  const G = C().G; const pool = puzzles().filter((p) => Math.abs(p.r - G) < 450 && !p.th.includes('endgame')); const used = new Set();
  const draw = (test) => { for (let k = 0; k < 400; k++) { const P = pool[Math.floor(Math.random() * pool.length)]; if (!P || used.has(P.id)) continue; const r = test(P); if (r) { used.add(P.id); return { P, ...r }; } } return null; };
  const next = async () => {
    if (i >= rounds.length) return onEnd?.(); const kind = rounds[i++]; const right = `${i}/${rounds.length}`; row.replaceChildren(btn('Skip', next));
    const finish = (sk, b, ok, guess) => { M.update(C(), sk, b, ok, { w: .5, guess }); S.pz.r = Math.round(C().G); save(); onEach?.({ ok }); row.replaceChildren(btn(i >= rounds.length ? 'Continue' : 'Next', next, true)); };
    if (kind === 'safe') {
      // The position before a real mistake: half the time that mistake is offered, half the time the engine's own move.
      const d = draw((P) => ({ g: new Chess(P.fen) })); if (!d) return next(); const { P, g } = d; const bad = Math.random() < .5; let u = P.pre; const reply = bad ? P.sol[0] : null; const at = i;
      if (!bad) { const a = await analyse(P.fen, 11); if (!holder.isConnected || at !== i) return; u = a.best; if (!u || u === P.pre) { i--; return next(); } }
      const me = g.turn(); const board = Board({ game: () => g, orient: me, canMove: () => false, onMove: () => { } }); board.arrows([[u.slice(0, 2), u.slice(2, 4), 'g']]); slot.replaceChildren(board.el); coach.say(L.safeQ, { kick: 'Safe or not', right });
      const ans = (saidSafe) => { const ok = saidSafe === !bad; ok ? sfx.ok() : sfx.bad(); haptic(ok ? 20 : [30, 40, 30]); const m = uciMove(g, u); board.last = m; board.arrows(reply ? [[reply.slice(0, 2), reply.slice(2, 4), 'r']] : []); coach.say(bad ? L.safeNo : L.safeYes, { tone: ok ? 'good' : 'bad', kick: ok ? 'Right' : 'Wrong', right }); finish(reply && g.get(reply.slice(2, 4)) && reply.slice(2, 4) !== m.to ? 'threat' : 'hang', P.r - 100, ok, .5); };
      row.replaceChildren(btn('Not safe', () => ans(false)), btn('Safe', () => ans(true))); return;
    }
    const loose = kind === 'loose';
    const d = draw((P) => { const g = new Chess(P.fen); if (loose) { try { uciMove(g, P.pre); } catch { return null; } } if (g.inCheck()) return null; const me = g.turn(), foe = me === 'w' ? 'b' : 'w'; const t = loose ? pieces(g, foe).filter((p) => !g.attackers(p.square, foe).length) : inDanger(g, me); return (loose ? t.length >= 1 && t.length <= 4 : t.length === 1) && pieces(g, 'w').length + pieces(g, 'b').length >= 6 ? { g, t: t.map((p) => p.square), me } : null; });
    if (!d) return next(); const { g, t, me, P } = d; const left = new Set(t); const found = {}; let miss = 0; const sk = loose ? 'free' : 'threat';
    const board = Board({ game: () => g, orient: me, canMove: () => false, onMove: () => { }, onTap: (s) => {
      const p = g.get(s); if (!p || !left.size || (p.color === me) === loose) return;
      if (left.has(s)) { left.delete(s); found[s] = 'hint'; sfx.ok(); haptic(15); board.mark(found); if (loose) coach.set(null, `${t.length - left.size}/${t.length}`); if (!left.size) { if (!loose) board.arrows(g.attackers(s, me === 'w' ? 'b' : 'w').slice(0, 2).map((a) => [a, s, 'r'])); coach.say(loose ? L.looseDone : L.hitDone, { tone: 'good' }); finish(sk, P.r - 250, !miss, 0); } }
      else if (!found[s] && !'pk'.includes(p.type)) { miss++; sfx.bad(); haptic([30, 40, 30]); board.mark({ ...found, [s]: 'bad' }); setTimeout(() => board.mark(found), 500); coach.say(loose ? L.looseNo : L.hitNo, { tone: 'bad' }); }
    } });
    slot.replaceChildren(board.el); coach.say(loose ? L.loose : L.hit, { kick: loose ? 'Loose pieces' : 'In danger', right: loose ? `0/${t.length}` : right });
    row.replaceChildren(btn('Show me', () => { if (!left.size) return; const n = {}; for (const s of t) n[s] = 'hint'; left.clear(); board.mark(n); finish(sk, P.r - 250, false, 0); }));
  };
  next();
}
route(/^train\/vision$/, () => { const holder = h('div'); const kinds = ['hit', 'loose', 'safe']; const start = () => visionRun(holder, { rounds: Array.from({ length: 9 }, (_, k) => kinds[k % 3]), onEnd: start }); start(); return page({ title: 'Board vision', back: 'train', large: false, right: voiceBtn() }, holder); });

// ---------- openings ----------
// A line counts as known after drilling it cleanly on 3 different days.
const opLog = () => (S.chess.opLog ||= {}); const learnedLog = () => (S.chess.learned ||= {}); const playLog = () => (S.chess.playLog ||= {});
export const opState = (id) => { const l = opLog()[id] || []; return { n: l.length, last: l.at(-1) || null, known: l.length >= 3 }; };
export const playState = (id) => ({ n: (playLog()[id] || []).length });
export const dueOpenings = () => { const t = todayKey(); return OPENING_ORDER.filter((id) => { const s = opState(id); if (!s.n || s.last === t) return false; return (Date.parse(t) - Date.parse(s.last)) / DAY >= [1, 2, 4, 8, 16, 30][Math.min(5, s.n - 1)]; }); };
// Which opening today: the one that costs you points in your own games, then a line you are half way through, then a due one, then a new one.
export function nextOpening() {
  const t = todayKey(); const need = M.openingNeed(C()).find((x) => { const s = opState(x.id); return s.last !== t && (!s.known || dueOpenings().includes(x.id)); });
  if (need) return { id: need.id, mode: opState(need.id).n ? 'drill' : 'learn', games: need.n };
  const half = OPENING_ORDER.find((id) => { const s = opState(id); return s.n > 0 && !s.known && s.last !== t; }); if (half) return { id: half, mode: 'drill' };
  const due = dueOpenings()[0]; if (due) return { id: due, mode: 'drill' };
  const fresh = OPENING_ORDER.find((id) => opState(id).n === 0); if (fresh) return { id: fresh, mode: 'learn' };
  return { id: [...OPENING_ORDER].sort((a, b) => (opState(a).last || '').localeCompare(opState(b).last || ''))[0], mode: 'drill' };
}
const OP_STEPS = [['learn', 'Learn'], ['drill', 'Drill'], ['play', 'Play'], ['use', 'Plan']];
const stepDone = (o, k) => { const s = opState(o.id); return k === 'learn' ? !!(learnedLog()[o.id] || s.n) : k === 'drill' ? s.known : k === 'play' ? playState(o.id).n > 0 : false; };
const pathBar = (o, cur, pick) => h('div', { class: 'path', role: 'tablist' }, OP_STEPS.map(([k, l]) => h('button', { role: 'tab', 'aria-selected': String(k === cur), class: (k === cur ? 'on ' : '') + (stepDone(o, k) ? 'done' : ''), onclick: () => pick(k) }, stepDone(o, k) ? icon('check') : null, l)));

// Moves and squares named in a plan line, as arrows from a position. "...Ng4" is a Black move; "on g4" is a square to watch.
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
  // The moves, which the board plays one at a time. Squares only when the plan names no move.
  const uniq = out.filter((x, i) => out.findIndex((y) => y[0] === x[0] && y[1] === x[1]) === i);
  const moves = uniq.filter((x) => x[1]); return moves.length ? moves : uniq.slice(0, 2);
}
// Plan buttons 1, 2, 3: each draws its moves on the board and the coach says it.
function planRow(o, board, fen, onSay) {
  let on = -1; const items = PLANS[o.id] || [o.idea]; const el = h('div', { class: 'scan plan', role: 'group', 'aria-label': 'The plan' });
  const draw = () => el.replaceChildren(...items.map((p, k) => h('button', { class: on === k ? 'on' : '', 'aria-pressed': String(on === k), onclick: () => { on = on === k ? -1 : k; show(); draw(); } }, 'Plan ' + (k + 1))));
  const show = () => { board.arrows(on >= 0 ? planArrows(fen(), items[on], o.side) : []); onSay(on >= 0 ? items[on] : null, on); };
  draw(); return { el, pick(k) { on = k; show(); draw(); }, clear() { on = -1; draw(); } };
}
// `only`: no step bar, just this one step (inside a daily session); onNext fires when it is finished.
export function openingTrainer(o, { mode: start = 'learn', only = false, onNext } = {}) {
  let mode = start, i = 0, fails = 0, clean = true; const N = o.moves.length; const mineAt = (k) => (k % 2 === 0) === (o.side === 'w'); const g = new Chess();
  const coach = coachBox(); const row = h('div', { class: 'btnrow' }); const wrap = h('div', { class: 'opwrap' }); const bar = h('div');
  const board = Board({ game: () => g, orient: o.side, canMove: (c) => mode === 'drill' && c === o.side && i < N, onMove: (mv) => drillMove(mv) });
  const body = frame(coach, h('div', { class: 'bslot' }, board.el), null, row); preload([IDEAS[o.id], ...Object.values(o.notes)].filter(Boolean));
  const setTo = (k, quiet) => { g.reset(); for (let j = 0; j < k; j++) g.move(o.moves[j]); i = k; const m = g.history({ verbose: true }).at(-1); board.last = m; board.mark({}); board.arrows(m && mode === 'learn' ? moveArrows(g, m, mineAt(k - 1)) : []); tell(quiet); };
  const tell = (quiet) => { const k = i - 1; const mine = k >= 0 && mineAt(k); const right = `${i}/${N}`;
    if (!i) return coach.say(mode === 'drill' ? L.drill : IDEAS[o.id] || o.idea, { kick: o.name, right });
    const note = o.notes[k]; coach.say(note || (mine ? 'Your move.' : 'Their reply.'), { kick: (mine ? 'You: ' : 'They: ') + moveLabel(i, o.moves[k]), right, quiet: quiet || !note }); };
  const learnBtns = () => row.replaceChildren(h('button', { class: 'btn', disabled: !i, onclick: () => { setTo(i - 1); learnBtns(); } }, 'Previous'), btn('Next', () => { if (i < N) { setTo(i + 1); sound(board.last); learnBtns(); } else endLearn(); }, true));
  const endLearn = () => { learnedLog()[o.id] ||= todayKey(); save(); board.arrows([]); coach.say(L.lineDone, { kick: o.name, right: `${N}/${N}`, tone: 'good' }); row.replaceChildren(btn('Again', () => { setTo(0); learnBtns(); }), btn('Drill it', () => show('drill'), true)); };
  const help = () => { let f; try { f = new Chess(g.fen()).move(o.moves[i]).from; } catch { return; } board.mark({ [f]: 'hint' }); coach.say(L.drillHelp); };
  const drillStart = () => { mode = 'drill'; fails = 0; clean = true; setTo(0); row.replaceChildren(btn('Hint', () => { if (i >= N) return; clean = false; help(); })); if (o.side === 'b') setTimeout(() => { if (mode === 'drill' && i === 0) setTo(1, true); }, 500); };
  function drillMove(mv) {
    const exp = o.moves[i]; const t = new Chess(g.fen()); let m; try { m = t.move(mv); } catch { return board.draw(); }
    if (m.san !== exp) { fails++; clean = false; haptic([30, 40, 30]); sfx.bad(); board.mark({ [mv.to]: 'bad' }); const at = i; coach.say(L.drillNo, { tone: 'bad' }); setTimeout(() => { if (i !== at || mode !== 'drill') return; board.mark({}); if (fails >= 2) help(); }, 700); return; }
    fails = 0; setTo(i + 1, true); sound(m); if (i >= N) return finish(); const at = i; setTimeout(() => { if (i !== at || mode !== 'drill') return; setTo(i + 1, true); sound(board.last); if (i >= N) finish(); }, 600);
  }
  const runs = (n) => h('span', { class: 'runs' }, [0, 1, 2].map((k) => h('i', { class: k < n ? 'on' : '' })));
  const finish = () => { const log = opLog(), t = todayKey(); log[o.id] ||= []; if (clean && log[o.id].at(-1) !== t) log[o.id].push(t); learnedLog()[o.id] ||= t; M.update(C(), 'open', 1000, clean, { w: .5 }); save(); haptic([40, 40, 40]); sfx.win(); const s = opState(o.id);
    coach.say(!clean ? L.drillDone : s.known ? L.drillKnown : L.drillClean, { kick: clean ? 'Clean run' : 'With help', right: runs(s.n), tone: clean ? 'good' : '' });
    row.replaceChildren(btn('Again', drillStart), btn(only ? 'Continue' : 'Play it', () => (only ? onNext?.() : show('play')), true)); if (!only) bar.replaceChildren(pathBar(o, mode, show)); };
  function show(v) {
    mode = v; hush(); if (!only) bar.replaceChildren(pathBar(o, v, show));
    if (v === 'play') return wrap.replaceChildren(playOut(o, { onNext: () => show('use'), nextLabel: 'The plan' }));
    if (v === 'use') return wrap.replaceChildren(useIt(o, () => show('play')));
    wrap.replaceChildren(body); if (v === 'learn') { setTo(0); learnBtns(); } else drillStart();
  }
  show(mode); return h('div', { class: 'opbox' }, only ? null : bar, wrap);
}
function useIt(o, onPlay) {
  const g = new Chess(); for (const m of o.moves) g.move(m); const coach = coachBox();
  const board = Board({ game: () => g, orient: o.side, canMove: () => false, onMove: () => { } }); board.last = g.history({ verbose: true }).at(-1);
  const pl = planRow(o, board, () => g.fen(), (t, k) => coach.say(t || L.use, { kick: t ? 'Plan ' + (k + 1) : 'In a game' })); pl.pick(0);
  return frame(coach, h('div', { class: 'bslot' }, board.el), pl.el, btnrow(btn('Play it out', onPlay, true)));
}

// ---------- playing against the computer, with the coach watching ----------
// Used three ways: from the end of an opening (o.moves), from any position (o.fen), and as a full game (moves = Infinity).
const myRating = () => S.ccom?.rapid ?? S.ccom?.hist?.at(-1)?.r ?? Math.round((S.pz?.r ?? 1000) - 250);
export const playLevel = () => { const r = myRating() + (S.coach?.play || 0); return r < 550 ? 1 : r < 750 ? 2 : r < 950 ? 3 : r < 1250 ? 4 : r < 1550 ? 5 : 6; };
export const PLAY_MOVES = 12;
export function playOut(o, { onDone, onNext, nextLabel = 'Continue', moves = PLAY_MOVES, intro, quit = null } = {}) {
  const lv = playLevel(); const start = () => { if (o.fen) return new Chess(o.fen); const g = new Chess(); for (const m of o.moves || []) g.move(m); return g; };
  const me = o.side || start().turn(); const full = moves === Infinity; let g, over, busy, board, mine, mistakes, before, hintT, scanB, pl;
  const coach = coachBox(); const slot = h('div', { class: 'bslot' }), tools = h('div', { class: 'tools' }), row = h('div', { class: 'btnrow' }); const holder = frame(coach, slot, tools, row);
  const count = () => (full ? `Move ${mine + 1}` : `${Math.min(mine + 1, moves)}/${moves}`);
  const say = (t, x = {}) => coach.say(t, { kick: `Level ${LEVELS[lv].elo.replace('~', '')}`, right: count(), ...x });
  const evalMine = async () => { const a = await analyse(g.fen(), 10); return { best: a.best, pv: a.pv, raw: a, score: g.turn() === me ? a.score : -a.score }; };
  const alive = (game) => holder.isConnected && g === game && !over;
  const lastMove = () => g.history({ verbose: true }).at(-1) || null;
  const finish = async () => {
    over = true; busy = true; let sc = 0; const mate = g.isCheckmate(), draw = !mate && g.isGameOver();
    try { sc = mate ? (g.turn() === me ? -10000 : 10000) : draw ? 0 : (await evalMine()).score; } catch { }
    if (!holder.isConnected) return; if (o.id && o.moves) (playLog()[o.id] ||= []).push(todayKey());
    if (full && mate) S.coach.play = Math.max(-300, Math.min(400, (S.coach.play || 0) + (sc > 0 ? 60 : -40)));
    save(); sc > -50 ? sfx.win() : sfx.ok();
    say(mate ? (sc > 0 ? L.playWon : L.playLost) : draw ? L.playDraw : sc > 100 ? L.playBetter : sc < -100 ? L.playWorse : L.playEven, { kick: mistakes ? `${mistakes} slip${mistakes > 1 ? 's' : ''}` : 'No slips', right: '', tone: sc > -50 ? 'good' : '' });
    row.replaceChildren(btn('Again', reset), onNext ? btn(nextLabel, () => onNext({ score: sc, mistakes }), true) : null); onDone?.({ score: sc, mistakes });
  };
  const ended = () => g.isGameOver() || mine >= moves;
  const engine = async (slow) => {
    busy = true; const game = g; let u; try { u = await engineMove(game, lv); } catch { u = null; } await new Promise((r) => setTimeout(r, slow ? 900 : 250)); if (!alive(game)) return;
    let m = null; try { m = u && uciMove(g, u); } catch { } if (!m) return finish();
    board.last = m; sound(m); board.arrows(moveArrows(g, m, false).filter((a) => g.get(a[1])?.color === me)); scanB.refresh(); pl?.clear();
    if (ended()) return finish(); try { before = await evalMine(); } catch { before = null; } if (!alive(game)) return; busy = false; coach.set(null, count());
  };
  async function onMove(mv) {
    if (over || busy) return board.draw(); const fen0 = g.fen(); let m; try { m = g.move(mv); } catch { return board.draw(); }
    clearTimeout(hintT); board.mark({}); board.last = m; sound(m); board.arrows([]); mine++; scanB.refresh(); pl?.clear(); if (ended()) return finish();
    busy = true; const game = g; let after = null; try { after = await evalMine(); } catch { } if (!alive(game)) return;
    const loss = before && after ? M.lossOf(before.score, after.score) : 0;
    if (loss >= 12 && before.score > -700) {
      mistakes++; sfx.bad(); haptic([30, 40, 30]); const b = before.best, r = after.raw.best; const why = cause({ fen: fen0, played: m.lan, a0: { score: before.score, pv: before.pv }, a1: { score: after.raw.score, pv: after.raw.pv }, prev: null });
      if (r) board.arrows([[r.slice(0, 2), r.slice(2, 4), 'r']]); say(L.game[why.skill + ':' + why.why] || L.playOops, { kick: 'Careful', tone: 'bad' });
      row.replaceChildren(btn('Play on', () => { board.arrows([]); buttons(); engine(); }), btn('Take it back', () => { g.undo(); mine--; busy = false; board.last = lastMove(); board.arrows(b ? [[b.slice(0, 2), b.slice(2, 4), 'g']] : []); scanB.refresh(); say(L.better); buttons(); }, true)); return;
    }
    const top = before && m.lan === before.best && !'pk'.includes(m.piece) && Math.random() < .5; if (top) say(L.playBest, { tone: 'good' }); engine(top);
  }
  const hint = () => { if (over || busy || g.turn() !== me || !before?.best) return; const b = before.best; clearTimeout(hintT); const bd = board, keep = bd.arrowList; bd.arrows([[b.slice(0, 2), b.slice(2, 4), 'g']]); hintT = setTimeout(() => bd.arrows(keep), 2500); };
  const buttons = () => row.replaceChildren(btn('Hint', hint), quit ? btn('Resign', () => { over = true; quit(); }) : btn('Restart', reset), onNext && !full ? btn('Skip', () => { over = true; onNext({ skipped: true }); }) : null);
  function reset() {
    g = start(); over = false; busy = false; mine = 0; mistakes = 0; before = null; const game = g;
    board = Board({ game: () => g, orient: me, canMove: (c) => !over && !busy && c === me, onMove }); board.last = lastMove(); board.draw(); scanB = scanBar(board, () => g);
    pl = o.id && PLANS[o.id] && o.moves ? planRow(o, board, () => g.fen(), (t, k) => { if (!over && t) say(t, { kick: 'Plan ' + (k + 1) }); }) : null;
    slot.replaceChildren(board.el); tools.replaceChildren(pl ? pl.el : scanB.el); buttons(); say(intro || (full ? L.playStart : L.sparEven));
    if (g.turn() !== me) engine(); else { busy = true; evalMine().then((b) => { if (g !== game || mine) return; before = b; busy = false; }).catch(() => { busy = false; }); }
  }
  reset(); return holder;
}
route(/^play$/, () => { const holder = h('div'); const begin = (side) => { C().side = side; save(); holder.replaceChildren(playOut({ side }, { moves: Infinity, quit: () => go('train'), onNext: () => begin(side === 'w' ? 'b' : 'w'), nextLabel: 'Switch sides' })); }; begin(C().side === 'w' ? 'b' : 'w'); return page({ title: 'Play the coach', back: 'train', large: false, right: voiceBtn() }, holder); });

route(/^train\/openings$/, () => {
  const r = (o) => { const s = opState(o.id); return line({ title: o.name, state: s.known ? tick() : s.n ? s.n + '/3' : null, href: '#/train/opening/' + o.id }); }; const order = OPENING_ORDER.map(openingById);
  return page({ title: 'Openings', back: 'train' }, sec('As White'), list(...order.filter((o) => o.side === 'w').map(r)), sec('As Black'), list(...order.filter((o) => o.side === 'b').map(r)));
});
route(/^train\/opening\/(\w+)$/, (id) => { const o = openingById(id); if (!o) return page({ title: 'Not found', back: 'train/openings' }); return page({ title: o.name, back: 'train/openings', large: false, right: voiceBtn() }, openingTrainer(o, { mode: opState(id).n ? 'drill' : 'learn' })); });

// ---------- endgames ----------
// Every position checked with the Lichess tablebase (win or draw as stated) before shipping.
export const ENDGAMES = [
  { id: 'kq', n: 'Queen checkmate', fen: '8/8/8/4k3/8/8/8/KQ6 w - - 0 1', goal: 'mate', limit: 50, sk: 'conv', b: 700 },
  { id: 'rr', n: 'Two-rook ladder', fen: '8/8/3k4/8/8/8/8/R3K2R w - - 0 1', goal: 'mate', limit: 50, sk: 'conv', b: 600 },
  { id: 'kr', n: 'Rook checkmate', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', goal: 'mate', limit: 50, sk: 'conv', b: 900 },
  { id: 'sq', n: 'Rule of the square', fen: 'k7/8/8/8/p7/8/4K2P/8 w - - 0 1', goal: 'promote', limit: 40, sk: 'pawnE', b: 900 },
  { id: 'kp1', n: 'Opposition', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal: 'promote', limit: 30, sk: 'pawnE', b: 1000 },
  { id: 'kp2', n: 'Key squares', fen: '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1', goal: 'promote', limit: 40, sk: 'pawnE', b: 1200 },
  { id: 'kpd', n: 'Hold the draw', fen: '4k3/8/8/4P3/4K3/8/8/8 b - - 0 1', goal: 'hold', limit: 25, sk: 'pawnE', b: 1200 },
  { id: 'qp', n: 'Queen against pawn', fen: 'K7/8/8/8/8/8/3kp3/7Q w - - 0 1', goal: 'mate', limit: 60, sk: 'rookE', b: 1300 },
  { id: 'luc', n: 'Lucena position', fen: '3K4/3P2k1/8/8/8/8/2r5/4R3 w - - 0 1', goal: 'promoteSafe', limit: 40, sk: 'rookE', b: 1600 },
  { id: 'phil', n: 'Philidor position', fen: '4k3/8/r7/4PK2/8/8/8/1R6 b - - 0 1', goal: 'hold', limit: 30, sk: 'rookE', b: 1600 },
];
const endLog = () => (S.ends ||= {});
export const endState = (id) => { const l = endLog()[id] || []; const d = new Set(l).size; return { n: l.length, days: d, last: l.at(-1) || null, reliable: d >= 3 }; };
export function endgameTrainer(E, { onWin, onNext } = {}) {
  let g, over, busy, board, plies = 0, hinted; const me = E.fen.split(' ')[1]; const coach = coachBox(); const slot = h('div', { class: 'bslot' }), row = h('div', { class: 'btnrow' }); const holder = frame(coach, slot, null, row);
  const myMoves = () => Math.floor((plies + (me === 'w' ? 1 : 0)) / 2); const count = () => `${myMoves()}/${E.limit}`;
  const done = (won, why) => { over = true; M.update(C(), E.sk, E.b, won && !hinted, { w: .7 }); if (won) { (endLog()[E.id] ||= []).push(todayKey()); haptic([40, 40, 80]); sfx.win(); onWin?.(); } else sfx.bad(); save(); const st = endState(E.id);
    coach.say(won ? L.endWon : L.endLost, { kick: why, right: h('span', { class: 'runs' }, [0, 1, 2].map((k) => h('i', { class: k < st.days ? 'on' : '' }))), tone: won ? 'good' : 'bad' }); row.replaceChildren(btn('Again', reset, !won || !onNext), onNext ? btn('Continue', onNext, won) : null); return true; };
  const check = (m, byMe) => {
    if (g.isCheckmate()) return done(g.turn() !== me, 'Checkmate'); if (m?.promotion && byMe && E.goal === 'promote') return done(true, 'New queen'); if (m?.promotion && !byMe) return done(false, 'They queened');
    if (g.isDraw() || g.isStalemate()) return done(E.goal === 'hold', g.isStalemate() ? 'Stalemate' : 'Draw'); if (myMoves() >= E.limit) return done(E.goal === 'hold', E.goal === 'hold' ? 'Held' : 'Out of moves'); return false;
  };
  function reset() {
    g = new Chess(E.fen); over = busy = hinted = false; plies = 0; board = Board({ game: () => g, orient: me, canMove: (c) => !over && !busy && c === me, onMove }); slot.replaceChildren(board.el); coach.say(L.goal[E.goal], { kick: E.n, right: `0/${E.limit}` });
    row.replaceChildren(btn('Hint', async () => { if (over || busy) return; hinted = true; const a = await analyse(g.fen(), 16); if (a.best) board.arrows([[a.best.slice(0, 2), a.best.slice(2, 4), 'g']]); }), btn('Restart', reset), onNext ? btn('Skip', onNext) : null);
  }
  async function onMove(mv) {
    let m; try { m = g.move(mv); } catch { return board.draw(); } plies++; board.last = m; sound(m); board.arrows([]); if (check(m, true)) return; busy = true; const game = g; const u = await engineMove(game, 7); await new Promise((r) => setTimeout(r, 250));
    if (!holder.isConnected || over || g !== game) return; let r; try { r = uciMove(g, u); } catch { busy = false; return; } plies++; busy = false; board.last = r; sound(r); board.draw(); coach.set(null, count());
    if (E.goal === 'promoteSafe') { const q = g.history({ verbose: true }).at(-2); if (q?.promotion) return r.to !== q.to ? done(true, 'Queen is safe') : done(false, 'Queen was taken'); } check(r, false);
  }
  reset(); return holder;
}
export const nextEndgame = (sk) => { const t = todayKey(); const open = ENDGAMES.filter((e) => !endState(e.id).reliable && endState(e.id).last !== t); return open.find((e) => e.sk === sk) || open[0] || [...ENDGAMES].sort((a, b) => (endState(a.id).last || '').localeCompare(endState(b.id).last || ''))[0]; };
route(/^train\/endgames$/, () => page({ title: 'Endgames', back: 'train' }, sec('Win these on three days'), list(...ENDGAMES.map((e) => { const s = endState(e.id); return line({ title: e.n, state: s.reliable ? tick() : s.days ? s.days + '/3' : null, href: '#/train/endgame/' + e.id }); })), sec('Endgame puzzles'), list(...['pawnEndgame', 'rookEndgame', 'queenEndgame'].map((t) => line({ title: themeName(t), href: '#/train/puzzles?theme=' + t })))));
route(/^train\/endgame\/(\w+)$/, (id) => { const E = ENDGAMES.find((x) => x.id === id); if (!E) return page({ title: 'Not found', back: 'train/endgames' }); return page({ title: E.n, back: 'train/endgames', large: false, right: voiceBtn() }, endgameTrainer(E)); });
export { sheet, toast, boardSettings };
