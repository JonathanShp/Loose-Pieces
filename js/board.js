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
  let sel = null, last = null, marks = {}, ghost = null, dragFrom = null, arrows = [];
  const sqName = (r, f) => orient === 'w' ? FILES[f] + (8 - r) : FILES[7 - f] + (r + 1);
  const xy = (sq) => { const f = FILES.indexOf(sq[0]), r = +sq[1]; return orient === 'w' ? [f + .5, 8.5 - r] : [7.5 - f, r - .5]; };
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
    if (arrows.length) el.append(arrowSvg(arrows, xy));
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
  return { el, draw, set last(v) { last = v; }, get last() { return last; }, set orient(v) { orient = v; draw(); }, get orient() { return orient; }, mark(m) { marks = m || {}; draw(); }, arrows(a) { arrows = a || []; draw(); }, get arrowList() { return arrows; }, clearSel() { sel = null; } };
}

// ---------- Arrows ----------
// Each arrow is [from, to, colour]; to = null draws a ring on one square.
// Colours: g = yours, r = theirs, k = the move just played, y = a square to watch.
const ACOL = { g: '#12A058', r: '#E5372A', k: '#1E2630', y: '#E8A400' };
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
function arrowSvg(list, xy) {
  const svg = sv('svg', { viewBox: '0 0 8 8', class: 'arrows', 'aria-hidden': 'true' });
  for (const [a, b, c = 'g'] of list) {
    const col = ACOL[c] || c; const op = c === 'k' ? .45 : .8; const [x1, y1] = xy(a);
    if (!b || a === b) { svg.append(sv('circle', { cx: x1, cy: y1, r: .43, fill: 'none', stroke: col, 'stroke-width': .1, opacity: op })); continue; }
    const [x2, y2] = xy(b); const dx = x2 - x1, dy = y2 - y1;
    const pts = [[x1, y1]]; if (Math.abs(dx * dy) === 2) pts.push(Math.abs(dx) > Math.abs(dy) ? [x2, y1] : [x1, y2]); pts.push([x2, y2]);
    const unit = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; };
    const u0 = unit(pts[0], pts[1]); pts[0] = [x1 + u0[0] * .22, y1 + u0[1] * .22];
    const u = unit(pts.at(-2), pts.at(-1)); const tip = [x2 - u[0] * .08, y2 - u[1] * .08]; const base = [tip[0] - u[0] * .42, tip[1] - u[1] * .42];
    pts[pts.length - 1] = base; const n = [-u[1] * .27, u[0] * .27];
    svg.append(sv('polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: col, 'stroke-width': .18, 'stroke-linejoin': 'round', opacity: op }),
      sv('polygon', { points: [tip, [base[0] + n[0], base[1] + n[1]], [base[0] - n[0], base[1] - n[1]]].map((p) => p.join(',')).join(' '), fill: col, opacity: op }));
  }
  return svg;
}
const ALL_SQ = [...FILES].flatMap((f) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => f + r));
const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
// A copy of the position with the other side to move (to ask "what could they do now?").
export function flipped(g) { const f = g.fen().split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-'; try { return new Chess(f.join(' ')); } catch { return null; } }
// What the piece on `sq` attacks: enemy pieces first (most valuable first), then f7/f2, then the four center squares.
export function aims(g, sq, max = 3) {
  const p = g.get(sq); if (!p) return [];
  const hit = ALL_SQ.filter((t) => t !== sq && g.attackers(t, p.color).includes(sq));
  const foe = hit.filter((t) => g.get(t)?.color && g.get(t).color !== p.color).sort((a, b) => (VAL[g.get(b).type] || 10) - (VAL[g.get(a).type] || 10));
  const weak = hit.filter((t) => t === (p.color === 'w' ? 'f7' : 'f2') && !foe.includes(t));
  const center = hit.filter((t) => ['d4', 'e4', 'd5', 'e5'].includes(t) && !g.get(t));
  return [...foe, ...weak, ...center].slice(0, max);
}
// Arrows for a move just played: the move itself, then what the moved piece now aims at.
export function moveArrows(g, m, mine) {
  if (!m) return [];
  const out = [[m.from, m.to, 'k']];
  if (m.flags.includes('k') || m.flags.includes('q')) { const r = m.color === 'w' ? '1' : '8'; out.push(m.flags.includes('k') ? ['h' + r, 'f' + r, 'k'] : ['a' + r, 'd' + r, 'k']); return out; }
  for (const t of aims(g, m.to)) out.push([m.to, t, mine ? 'g' : 'r']);
  return out;
}
// Checks, captures and threats, as arrows. Threats are the other side's captures that win something, and their checks.
export function scan(g) {
  const ms = g.moves({ verbose: true });
  const checks = ms.filter((m) => /[+#]/.test(m.san)).map((m) => [m.from, m.to, 'g']);
  const caps = ms.filter((m) => m.captured).map((m) => [m.from, m.to, 'g']);
  const f = flipped(g); let threats = [];
  if (f && !g.inCheck()) {
    const me = g.turn();
    threats = f.moves({ verbose: true }).filter((m) => /[+#]/.test(m.san) || (m.captured && (VAL[m.captured] > VAL[m.piece] || !g.isAttacked(m.to, me) || f.attackers(m.to, me === 'w' ? 'b' : 'w').length > g.attackers(m.to, me).length)))
      .map((m) => [m.from, m.to, 'r']);
  }
  const uniq = (a) => a.filter((x, i) => a.findIndex((y) => y[0] === x[0] && y[1] === x[1]) === i);
  return { checks: uniq(checks), caps: uniq(caps), threats: uniq(threats) };
}
// One plain sentence about a move, from the move itself.
export function describeMove(g, m, mine) {
  if (!m) return '';
  const who = mine ? '' : 'They ';
  if (m.san.includes('#')) return mine ? 'Checkmate.' : 'They give checkmate.';
  const bits = [];
  if (m.captured) bits.push((mine ? 'Takes' : 'take') + ' the ' + NAME[m.captured]);
  if (m.promotion) bits.push((mine ? 'Makes' : 'make') + ' a new ' + NAME[m.promotion]);
  if (m.san.includes('+')) bits.push(bits.length ? 'with check' : (mine ? 'Check: they have to answer it' : 'give check'));
  const two = aims(g, m.to, 6).filter((t) => g.get(t) && g.get(t).color !== m.color && (g.get(t).type === 'k' || VAL[g.get(t).type] >= 3));
  let s = bits.length ? (mine ? '' : who) + bits.join(' ') + '.' : (mine ? 'A quiet move. Look at what it threatens.' : 'Their reply.');
  if (mine && two.length >= 2) s += ' It hits two things at once: the ' + two.slice(0, 2).map((t) => NAME[g.get(t).type]).join(' and the ') + '.';
  return s.charAt(0).toUpperCase() + s.slice(1);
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
// The Scan row: tap Checks, Captures or Threats to draw them all as arrows. Tap again to clear.
export function scanBar(board, getG, { base = () => [] } = {}) {
  let on = null;
  const el = h('div', { class: 'scan' });
  const kinds = [['checks', 'Checks'], ['caps', 'Captures'], ['threats', 'Threats']];
  const draw = () => { const s = scan(getG());
    el.replaceChildren(h('span', { class: 'lbl' }, 'Scan'), ...kinds.map(([k, l]) => h('button', { class: 'chip sm' + (on === k ? ' on' : '') + (k === 'threats' ? ' them' : ''), 'aria-pressed': String(on === k),
      onclick: () => { on = on === k ? null : k; board.arrows(on ? (s[k].length ? s[k] : []) : base()); draw(); } }, l, h('i', null, String(s[k].length))))); };
  draw();
  return { el, refresh() { on = null; draw(); }, get on() { return on; } };
}

export function puzzleView(P, { onDone, prompt, tip } = {}) {
  let g = new Chess(P.fen); let lastPre = null;
  if (P.pre) { try { lastPre = uciMove(g, P.pre); } catch { } }
  const startFen = g.fen();
  const side = g.turn(); let step = 0, failed = false, solved = false, hinted = false, replaying = false;
  const head = () => h('b', null, (side === 'w' ? 'White' : 'Black') + ' to move');
  const msg = h('div', { class: 'card pzmsg' }, head(), h('div', { class: 'muted' }, prompt || 'Find the best move.'));
  const preArrow = () => lastPre ? [[lastPre.from, lastPre.to, 'k']] : [];
  const sols = () => { const t = new Chess(startFen); const out = []; for (const u of P.sol) { let m; try { m = uciMove(t, u); } catch { break; } out.push(m); } return out; };
  const line = () => sols().map((m) => m.san).join(' ');
  const finish = () => { solved = true; haptic([40, 40, 80]); sfx.win(); onDone?.({ ok: !failed, hinted }); bar.refresh();
    msg.replaceChildren(h('b', { style: { color: failed ? 'var(--warn)' : 'var(--good)' } }, failed ? 'Solved, after a miss' : 'Solved'), h('div', { class: 'muted' }, 'Line: ' + line()),
      h('button', { class: 'btn sm', style: { marginTop: 8 }, onclick: replay }, 'See why it works')); };
  // Step through the solution with arrows and one sentence per move.
  function replay() {
    replaying = true; const ms = sols(); let k = 0;
    const draw = () => {
      g = new Chess(startFen); for (let j = 0; j < k; j++) g.move(ms[j].san);
      const m = ms[k - 1]; const mine = m ? m.color === side : false;
      board.last = m || lastPre; board.mark({}); board.arrows(m ? moveArrows(g, m, mine).map((a, j) => (j === 0 ? [a[0], a[1], mine ? 'g' : 'r'] : a)) : preArrow());
      msg.replaceChildren(h('div', { class: 'stepline' }, h('span', { class: 'pill' + (m ? (mine ? ' g' : '') : '') }, m ? (mine ? 'Your move' : 'Their reply') : 'Start'), h('span', { class: 'small dim' }, `${k} of ${ms.length}`)),
        h('div', { style: { marginTop: 6, fontWeight: 700 } }, m ? m.san + ': ' + describeMove(g, m, mine) : (tip || 'This is the position before your first move. Their last move is the grey arrow.')),
        h('div', { class: 'btnrow', style: { marginTop: 8 } }, h('button', { class: 'btn sm', disabled: k === 0, onclick: () => { k--; draw(); } }, 'Back'),
          h('button', { class: 'btn sm primary', onclick: () => { if (k < ms.length) { k++; draw(); } else { k = 0; draw(); } } }, k < ms.length ? 'Next move' : 'From the start')));
    };
    draw();
  }
  const board = Board({ game: () => g, orient: side, canMove: (c) => !solved && !replaying && c === side, onMove: (mv) => {
    const t = new Chess(g.fen()); let m; try { m = t.move(mv); } catch { return board.draw(); }
    const want = P.sol[step]; const isWant = m.from + m.to === want.slice(0, 4) && (!m.promotion || m.promotion === (want[4] || 'q'));
    if (isWant || t.isCheckmate()) {
      g.move(mv); board.last = m; sound(m); board.mark({}); board.arrows([]); step++;
      if (t.isCheckmate() || step >= P.sol.length) return finish();
      msg.replaceChildren(h('b', { style: { color: 'var(--good)' } }, 'Right. Keep going'), h('div', { class: 'muted' }, 'They will answer, then it is your move again.'));
      setTimeout(() => { const r = uciMove(g, P.sol[step]); board.last = r; sound(r); board.arrows([[r.from, r.to, 'k']]); bar.refresh(); step++; if (step >= P.sol.length) finish(); }, 450);
    } else {
      if (!failed) { failed = true; onDone?.({ ok: false, first: true }); }
      haptic([30, 40, 30]); sfx.bad(); board.mark({ [mv.to]: 'bad' }); setTimeout(() => board.mark({}), 600);
      msg.replaceChildren(h('b', { style: { color: 'var(--bad)' } }, 'Not this one'), h('div', { class: 'muted' }, 'Tap Scan below: look at every check, then every capture, then what they threaten.'));
    }
  } });
  const bar = scanBar(board, () => g, { base: () => (step === 0 ? preArrow() : []) });
  board.last = lastPre; board.arrows(preArrow());
  const api = {
    board, msg, scan: bar.el, get solved() { return solved; }, get failed() { return failed; }, replay,
    hint: () => { if (solved) return; hinted = true; if (!failed) { failed = true; onDone?.({ ok: false, first: true }); } board.mark({ [P.sol[step].slice(0, 2)]: 'hint' }); },
    show: () => { if (solved) return; hinted = true; if (!failed) { failed = true; onDone?.({ ok: false, first: true }); } const u = P.sol[step]; board.mark({ [u.slice(0, 2)]: 'hint', [u.slice(2, 4)]: 'hint' }); board.arrows([[u.slice(0, 2), u.slice(2, 4), 'g']]); },
  };
  return api;
}
export const icn = icon;
