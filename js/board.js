// Board, engine and puzzle view shared by every training screen (from Starboard's chess screen).
import { h, icon, S, save, sheet, seg, haptic, sfx, play } from './core.js';
import { Chess } from '../vendor/chess.js';
import { PIECES } from './pieces.js';
export { Chess };

// ---------- Engine (Stockfish 19 lite, single-threaded WASM in a worker) ----------
let worker, chain = Promise.resolve(), listener = null;
function eng() {
  if (!worker) { worker = new Worker('vendor/stockfish-19-lite-single.js'); worker.onmessage = (e) => listener?.(String(e.data)); worker.postMessage('uci'); worker.postMessage('isready'); }
  return worker;
}
const send = (c) => eng().postMessage(c);
function run(cmds, until) { return (chain = chain.then(() => new Promise((res) => { const lines = []; listener = (l) => { lines.push(l); if (until.test(l)) { listener = null; res(lines); } }; cmds.forEach(send); }))); }
const toScore = (l) => { const m = l.match(/score (cp|mate) (-?\d+)/); if (!m) return null; return m[1] === 'mate' ? (+m[2] > 0 ? 10000 - +m[2] : -10000 - +m[2]) : +m[2]; };
// score is from the side to move, in centipawns (mate = +-10000 minus distance)
export async function analyse(fen, depth = 10) {
  const lines = await run(['setoption name Skill Level value 20', 'position fen ' + fen, 'go depth ' + depth], /^bestmove/);
  let score = 0, pv = [];
  for (const l of lines) if (/ pv /.test(l)) { const s = toScore(l); if (s !== null) { score = s; pv = l.split(' pv ')[1].split(' '); } }
  return { score, best: (lines.at(-1).match(/bestmove (\S+)/) || [])[1], pv };
}
export const LEVELS = [
  { n: 'Beginner', elo: '~400', skill: 0, depth: 1, rnd: .35 }, { n: 'Novice', elo: '~600', skill: 0, depth: 2, rnd: .18 }, { n: 'Casual', elo: '~800', skill: 1, depth: 3, rnd: .08 },
  { n: 'Improving', elo: '~1000', skill: 3, depth: 5, rnd: 0 }, { n: 'Club', elo: '~1200', skill: 6, depth: 7, rnd: 0 }, { n: 'Strong', elo: '~1500', skill: 10, depth: 9, rnd: 0 },
  { n: 'Expert', elo: '~1900', skill: 15, depth: 12, rnd: 0 }, { n: 'Maximum', elo: '2500+', skill: 20, depth: 16, rnd: 0 },
];
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
export async function engineMove(g, lv) {
  const L = LEVELS[lv];
  if (L.rnd && Math.random() < L.rnd) { const ms = g.moves({ verbose: true }); const caps = ms.filter((m) => m.captured); await new Promise((r) => setTimeout(r, 400)); return pickOne(caps.length && Math.random() < .5 ? caps : ms).lan; }
  const lines = await run([`setoption name Skill Level value ${L.skill}`, 'position fen ' + g.fen(), `go depth ${L.depth}`], /^bestmove/);
  return lines.at(-1).match(/bestmove (\S+)/)[1];
}
export const uciMove = (g, u) => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' });
export const sanOf = (fen, u) => { try { return uciMove(new Chess(fen), u).san; } catch { return u; } };

// ---------- Board ----------
const FILES = 'abcdefgh';
export const THEMES = [['ocean', 'Ocean', '#EEF3F2', '#4FA39A'], ['classic', 'Classic', '#F0D9B5', '#B58863'], ['green', 'Tournament', '#EEEED2', '#769656'], ['blue', 'Ice', '#DEE3E6', '#8CA2AD'], ['purple', 'Grape', '#ECE6FA', '#9C86D6'], ['coral', 'Coral', '#FFF1EC', '#F07A62'], ['night', 'Night', '#A7B0BE', '#4B5563']];
export const opt = (k, d = true) => S.chess[k] ?? d;
export function Board({ game, orient = 'w', canMove = () => true, onMove, coords = opt('coords'), dots = opt('dots') }) {
  const th = THEMES.find((t) => t[0] === (S.chess.theme || 'green')) || THEMES[0];
  const el = h('div', { class: 'board', role: 'grid', 'aria-label': 'Chess board', style: { '--l': th[2], '--d': th[3] } });
  let sel = null, last = null, marks = {}, ghost = null, dragFrom = null;
  const sqName = (r, f) => orient === 'w' ? FILES[f] + (8 - r) : FILES[7 - f] + (r + 1);
  const draw = () => {
    const g = game(); const legal = sel ? g.moves({ square: sel, verbose: true }) : [];
    const kingSq = g.inCheck() ? g.board().flat().find((p) => p && p.type === 'k' && p.color === g.turn())?.square : null;
    el.replaceChildren(...Array.from({ length: 64 }, (_, i) => {
      const r = Math.floor(i / 8), f = i % 8, sq = sqName(r, f), p = g.get(sq), light = (r + f) % 2 === 0;
      const lm = dots ? legal.find((m) => m.to === sq) : null;
      const cls = ['sq', light ? 'l' : 'd', last && (last.from === sq || last.to === sq) ? 'last' : '', sel === sq ? 'sel' : '', kingSq === sq ? 'chk' : '', marks[sq] || ''].join(' ');
      return h('div', { class: cls, 'data-sq': sq, 'aria-label': sq + (p ? ' ' + p.color + p.type : '') },
        p && dragFrom !== sq ? h('div', { class: 'pc', style: { backgroundImage: `url("${PIECES[p.color + p.type]}")` } }) : null,
        lm ? h('div', { class: lm.captured ? 'ring' : 'dot' }) : null,
        coords && r === 7 ? h('span', { class: 'co f' }, sq[0]) : null, coords && f === 0 ? h('span', { class: 'co r' }, sq[1]) : null);
    }));
  };
  const tryMove = async (from, to) => {
    const g = game(); const ms = g.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    if (!ms.length) return false;
    let promo = 'q';
    if (ms[0].promotion) promo = await new Promise((res) => { const close = sheet('Promote to', h('div', { class: 'promo' }, ['q', 'r', 'b', 'n'].map((t) => h('button', { 'aria-label': t, style: { backgroundImage: `url("${PIECES[g.turn() + t]}")` }, onclick: () => { res(t); close(); } }))), { onClose: () => res('q') }); });
    sel = null; onMove({ from, to, promotion: promo }); return true;
  };
  const sqAt = (x, y) => document.elementFromPoint(x, y)?.closest('.sq')?.dataset.sq;
  el.onpointerdown = (e) => {
    const sq = e.target.closest('.sq')?.dataset.sq; if (!sq) return; const g = game(); const p = g.get(sq);
    if (sel && sel !== sq && g.moves({ square: sel, verbose: true }).some((m) => m.to === sq)) { tryMove(sel, sq); return; }
    if (p && p.color === g.turn() && canMove(p.color)) {
      e.preventDefault(); sel = sq; haptic(4); draw(); dragFrom = null;
      const size = el.getBoundingClientRect().width / 8;
      const start = [e.clientX, e.clientY];
      const place = (ev) => { ghost.style.left = ev.clientX - size * .6 + 'px'; ghost.style.top = ev.clientY - size * .9 + 'px'; };
      const mv = (ev) => { if (!ghost && Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) > 8) { dragFrom = sq; ghost = h('div', { class: 'drag', style: { width: size * 1.2 + 'px', height: size * 1.2 + 'px', backgroundImage: `url("${PIECES[p.color + p.type]}")` } }); document.body.append(ghost); draw(); } if (ghost) place(ev); };
      const up = async (ev) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (ghost) { ghost.remove(); ghost = null; const to = sqAt(ev.clientX, ev.clientY); dragFrom = null; if (!(to && to !== sq && await tryMove(sq, to))) draw(); } };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    } else { sel = null; draw(); }
  };
  draw();
  return { el, draw, set last(v) { last = v; }, get last() { return last; }, set orient(v) { orient = v; draw(); }, get orient() { return orient; }, mark(m) { marks = m || {}; draw(); }, clearSel() { sel = null; } };
}
export const sound = (m) => { if (!m || !opt('sound')) return; m.captured ? play('chip', { vol: 1.2 }) : play('step'); };
export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export function capturedRow(g, side) {
  const took = g.history({ verbose: true }).filter((m) => m.color === side && m.captured).map((m) => m.captured).sort((a, b) => VAL[b] - VAL[a]);
  const score = (c) => g.board().flat().filter((p) => p && p.color === c).reduce((s, p) => s + VAL[p.type], 0);
  const lead = score(side) - score(side === 'w' ? 'b' : 'w');
  const opp = side === 'w' ? 'b' : 'w';
  return h('div', { class: 'caps' }, took.map((t) => h('i', { style: { backgroundImage: `url("${PIECES[opp + t]}")` } })), lead > 0 ? h('b', null, '+' + lead) : null);
}
export function boardSettings(onClose) {
  const c = S.chess;
  const themes = h('div', { class: 'themes' });
  const drawT = () => themes.replaceChildren(...THEMES.map(([id, n, l, d]) => h('button', { class: (c.theme || 'green') === id ? 'on' : '', onclick: () => { c.theme = id; save(); drawT(); }, 'aria-label': n },
    h('div', { class: 'sw' }, h('i', { style: { background: l } }), h('i', { style: { background: d } }), h('i', { style: { background: d } }), h('i', { style: { background: l } })), h('span', null, n))));
  drawT();
  const tog = (k, label, sub) => h('div', { class: 'rowi' }, h('div', { class: 't' }, h('b', null, label), sub ? h('span', null, sub) : null), seg([[true, 'On'], [false, 'Off']], opt(k), (v) => { c[k] = v; save(); }));
  sheet('Board and sound', h('div', { class: 'stack' }, h('b', null, 'Board theme'), themes,
    h('div', { class: 'group' }, tog('dots', 'Show legal moves'), tog('coords', 'Coordinates'), tog('sound', 'Move sounds'))), { onClose });
}
export const fmtClock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : (ms < 10000 ? (Math.max(0, ms) / 1000).toFixed(1) : '0:' + String(s).padStart(2, '0')); };
export const moveLabel = (ply, san) => `${Math.ceil(ply / 2)}${ply % 2 ? '.' : '...'} ${san}`;

// ---------- Puzzle view ----------
// P = { fen, sol: [uci...] (solver moves at even indexes, replies at odd), pre: optional uci played first by the opponent, prompt }
// Any checkmating move counts, even if it is not the stored one.
export function puzzleView(P, { onDone, prompt } = {}) {
  const g = new Chess(P.fen); let lastPre = null;
  if (P.pre) { try { lastPre = uciMove(g, P.pre); } catch { } }
  const side = g.turn(); let step = 0, failed = false, solved = false, hinted = false;
  const head = () => h('b', null, (side === 'w' ? 'White' : 'Black') + ' to move');
  const msg = h('div', { class: 'card pzmsg' }, head(), h('div', { class: 'muted' }, prompt || 'Find the best move.'));
  const finish = () => { solved = true; haptic([40, 40, 80]); sfx.win(); onDone?.({ ok: !failed, hinted });
    msg.replaceChildren(h('b', { style: { color: failed ? 'var(--warn)' : 'var(--good)' } }, failed ? 'Solved, after a miss' : 'Solved'), h('div', { class: 'muted' }, 'Line: ' + line())); };
  const line = () => { const t = new Chess(P.fen); if (P.pre) uciMove(t, P.pre); return P.sol.map((u) => { try { return uciMove(t, u).san; } catch { return u; } }).join(' '); };
  const board = Board({ game: () => g, orient: side, canMove: (c) => !solved && c === side, onMove: (mv) => {
    const t = new Chess(g.fen()); let m; try { m = t.move(mv); } catch { return board.draw(); }
    const want = P.sol[step]; const isWant = m.from + m.to === want.slice(0, 4) && (!m.promotion || m.promotion === (want[4] || 'q'));
    if (isWant || t.isCheckmate()) {
      g.move(mv); board.last = m; sound(m); board.draw(); board.mark({}); step++;
      if (t.isCheckmate() || step >= P.sol.length) return finish();
      setTimeout(() => { const r = uciMove(g, P.sol[step]); board.last = r; sound(r); board.draw(); step++; if (step >= P.sol.length) finish(); }, 450);
    } else {
      if (!failed) { failed = true; onDone?.({ ok: false, first: true }); }
      haptic([30, 40, 30]); sfx.bad(); board.mark({ [mv.to]: 'bad' }); setTimeout(() => board.mark({}), 600);
      msg.replaceChildren(h('b', { style: { color: 'var(--bad)' } }, 'Not this one'), h('div', { class: 'muted' }, 'Look at checks, captures and threats, for both sides.'));
    }
  } });
  board.last = lastPre;
  board.draw();
  const api = {
    board, msg, get solved() { return solved; }, get failed() { return failed; },
    hint: () => { if (solved) return; hinted = true; if (!failed) { failed = true; onDone?.({ ok: false, first: true }); } board.mark({ [P.sol[step].slice(0, 2)]: 'hint' }); },
    show: () => { if (solved) return; hinted = true; if (!failed) { failed = true; onDone?.({ ok: false, first: true }); } const u = P.sol[step]; board.mark({ [u.slice(0, 2)]: 'hint', [u.slice(2, 4)]: 'hint' }); },
  };
  return api;
}
export const icn = icon;
