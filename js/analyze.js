// Looks through your real games on the phone and works out WHY each bad move was bad.
// Every position gets a first look. Every move that could earn a special label (mistake, brilliant, great, miss) is checked again, deeper,
// and that second look decides everything: the label, the graph, the accuracy and the explanation always agree.
import { Chess, uciMove, sanOf, VAL, flipped } from './board.js';
import { winPct, lossOf } from './model.js';
import { ALL_OPENINGS } from './openings.js';

const other = (c) => (c === 'w' ? 'b' : 'w');
const val = (t) => VAL[t] || 0;
const nonPawn = (g) => g.board().flat().filter((p) => p && !'kp'.includes(p.type)).reduce((a, p) => a + val(p.type), 0);
const material = (g, c) => g.board().flat().filter((p) => p).reduce((a, p) => a + (p.color === c ? 1 : -1) * val(p.type), 0);
// Material won by the side to move after playing out up to `n` plies of a line.
function gain(fen, pv, n = 3) { const g = new Chess(fen); const me = g.turn(); const m0 = material(g, me); for (const u of pv.slice(0, n)) { try { uciMove(g, u); } catch { break; } } return material(g, me) - m0; }
const RAY = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] }; RAY.q = [...RAY.b, ...RAY.r];
const sq = (f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8 ? 'abcdefgh'[f] + (r + 1) : null);
// First two pieces along each line from a square.
function lines(g, from) { const p = g.get(from); const dirs = RAY[p?.type]; if (!dirs) return []; const f0 = from.charCodeAt(0) - 97, r0 = +from[1] - 1; return dirs.map(([df, dr]) => { const hit = []; for (let k = 1; k < 8 && hit.length < 2; k++) { const s = sq(f0 + df * k, r0 + dr * k); if (!s) break; const q = g.get(s); if (q) hit.push({ ...q, sq: s }); } return hit; }); }

// Names the idea behind a strong move from the position itself: mate, free piece, fork, pin or skewer, discovered attack, removed defender.
export function motif(fen, pv, score = 0) {
  const g = new Chess(fen); const me = g.turn(), foe = other(me); if (!pv?.[0]) return null;
  const mateIn = score >= 9000 ? 10000 - score : 0;
  if (mateIn) return mateIn <= 2 ? 'mate' : 'calc';
  let m; const pre = new Chess(fen); try { m = uciMove(g, pv[0]); } catch { return null; }
  if (m.captured) { const def = pre.attackers(m.to, foe).length; if (!def || val(m.captured) > val(m.piece)) if (gain(fen, pv, 3) >= 2) return 'free'; }
  const g3 = gain(fen, pv, 5);
  if (g3 >= 2) {
    const worth = (t) => { const p = g.get(t); return p && p.color === foe && (p.type === 'k' || val(p.type) > val(m.piece) || (val(p.type) >= 3 && !g.attackers(t, foe).length)); };
    const hits = []; for (const row of g.board()) for (const p of row) if (p && p.color === foe && g.attackers(p.square, me).includes(m.to) && worth(p.square)) hits.push(p.square);
    if (hits.length >= 2) return 'fork';
    const king = g.board().flat().find((p) => p && p.type === 'k' && p.color === foe).square; const chk = g.attackers(king, me);
    if (chk.length && !chk.includes(m.to)) return 'disc';
    for (const row of g.board()) for (const p of row) if (p && p.color === me && p.square !== m.to && RAY[p.type]) { const was = lines(pre, p.square).map((l) => l[0]?.sq), is = lines(g, p.square); for (const l of is) if (l[0]?.color === foe && !was.includes(l[0].sq) && val(l[0].type) >= 5) return 'disc'; }
    for (const l of lines(g, m.to)) if (l.length === 2 && l[0].color === foe && l[1].color === foe && (l[1].type === 'k' || val(l[1].type) > val(l[0].type) || l[0].type === 'k' || (val(l[0].type) > val(l[1].type) && val(l[1].type) >= 3)) && l[0].type !== 'p') return 'pin';
    if (pv[2] && m.captured) { const t = pv[2].slice(2, 4); if (pre.get(t)?.color === foe && pre.attackers(t, foe).includes(m.to)) return 'remove'; }
    return 'calc';
  }
  return null;
}

// Why did this move lose points? First cause that fits wins. Returns { skill, why }.
export function cause({ fen, played, a0, a1, prev, line, ply }) {
  const g = new Chess(fen); const me = g.turn(), foe = other(me); const before = a0.score, after = -a1.score;
  const end = nonPawn(g) <= 14; const endSkill = nonPawn(g) === 0 ? 'pawnE' : g.board().flat().some((p) => p && 'rq'.includes(p.type)) ? 'rookE' : 'pawnE';
  if (line) return { skill: 'open', why: 'line' };
  if (after <= -9000) return { skill: 'threat', why: 'mated' };
  const t = new Chess(fen); let mv; try { mv = uciMove(t, played); } catch { return { skill: 'calc', why: 'deep' }; }
  const r = a1.pv?.[0]; const won = r ? gain(t.fen(), a1.pv, 3) : 0; const target = r?.slice(2, 4); const lost = r && t.get(target)?.color === me ? t.get(target) : null;
  const better = before - after >= 150 && winPct(before) - winPct(prev ?? before) >= 10; // they had just given you a chance
  if (won >= 2 && lost && val(lost.type) >= 3 && !(better && after > -100)) {
    if (target === mv.to) return { skill: 'hang', why: 'moved' };
    const f = flipped(g); const wasHit = f && f.attackers(target, foe).length && g.get(target); let could = false;
    if (wasHit) { const at = f.attackers(target, foe); could = !g.isAttacked(target, me) || at.some((x) => val(g.get(x).type) < val(lost.type)) || at.length > g.attackers(target, me).length; }
    return could ? { skill: 'threat', why: 'ignored' } : { skill: 'hang', why: 'unguarded' };
  }
  const mine = motif(fen, a0.pv, before);
  if (before >= 9000) return { skill: mine === 'mate' ? 'mate' : 'calc', why: 'nomate' };
  if (mine === 'free') return { skill: 'free', why: 'free' };
  if (mine && mine !== 'calc') return { skill: mine, why: 'missed' };
  const theirs = r ? motif(t.fen(), a1.pv, a1.score) : null;
  if (theirs === 'fork' || theirs === 'pin' || theirs === 'disc') return { skill: theirs, why: 'allowed' };
  if (theirs === 'mate') return { skill: 'threat', why: 'mated' };
  if (end) return { skill: before > 500 ? 'conv' : endSkill, why: 'ending' };
  return { skill: 'calc', why: 'deep' };
}

const clk = (pgn) => [...pgn.matchAll(/\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/g)].map((m) => +m[1] * 3600 + +m[2] * 60 + +m[3]);
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
// The line from the app's list this game followed furthest, and the ply where YOU left it (0 = you did not).
export function openingOf(sans, me) {
  let best = null; for (const o of ALL_OPENINGS) { if (o.side !== me) continue; let k = 0; while (k < o.moves.length && k < sans.length && o.moves[k] === sans[k]) k++; if (k >= 4 && (!best || k > best.k)) best = { id: o.id, k, off: k < o.moves.length && k < sans.length && (k % 2 === 0) === (me === 'w') ? k + 1 : 0, should: o.moves[k] }; }
  return best;
}
// Bump when labels or stored fields change: older results are redone in the background.
export const AN_V = 3;
export const D1 = 11, D2 = 14, D3 = 16;
const over = (fen) => { const e = new Chess(fen); return e.isCheckmate() ? { score: -10000, pv: [], best: null } : e.isGameOver() ? { score: 0, pv: [], best: null } : null; };
const lans = (fen) => new Chess(fen).moves({ verbose: true }).map((m) => m.lan);
// How many plies from the start follow a line in the app's opening book, either side.
export function bookPlies(sans) { let n = 0; for (const o of ALL_OPENINGS) { let k = 0; while (k < o.moves.length && k < sans.length && o.moves[k] === sans[k]) k++; n = Math.max(n, k); } return n; }

// Runs one game. `analyse(fen, depth, only)` is the engine, `alive()` lets the caller stop it. Returns null when stopped.
export async function scanGame(gm, analyse, { onProgress, alive = () => true } = {}) {
  const none = { v: AN_V, errors: [], ev: [], cls: '-', best: [], cp: [], why: {}, moves: 0 };
  const g = new Chess(); try { g.loadPgn(gm.pgn); } catch { return none; }
  const hist = g.history({ verbose: true }); if (!hist.length) return none;
  const N = hist.length, fens = [hist[0].before, ...hist.map((m) => m.after)]; const cl = clk(gm.pgn), timed = cl.length === N; const [base = 600, inc = 0] = String(gm.tc || '').split('+').map(Number);
  const spent = hist.map((m, i) => (timed ? Math.max(0, (i >= 2 ? cl[i - 2] : base) - cl[i] + inc) : null)); const med = median(spent.filter((s, i) => s != null && hist[i].color === gm.me));
  const sans = hist.map((m) => m.san); const op = openingOf(sans, gm.me), book = bookPlies(sans); const A = [], depth = []; const total = fens.length + N;
  // Look at position i at least this deep. If the engine's choice is the move that was played and the position after it
  // turned out clearly worse, trust the later look and score the other moves instead.
  const at = async (i, d) => {
    if (depth[i] >= d) return A[i]; const end = over(fens[i]); if (end) { depth[i] = 99; return (A[i] = end); }
    let x = await analyse(fens[i], d); const nx = A[i + 1];
    if (nx && x.best === hist[i]?.lan && lossOf(x.score, -nx.score) > 4) { const rest = lans(fens[i]).filter((l) => l !== x.best); const y = rest.length ? await analyse(fens[i], d, rest) : null; x = y && y.score > -nx.score ? y : { ...x, score: -nx.score }; }
    depth[i] = d; return (A[i] = x);
  };
  // From the last position back to the first: the engine keeps what it found, so a mate seen later also corrects the moves before it.
  for (let i = N; i >= 0; i--) { if (!alive()) return null; await at(i, D1); onProgress?.(fens.length - i, total); }
  const S = { hist, fens, at, analyse, book, rating: gm.my || 0, mine: (i) => hist[i].color === gm.me };
  const errors = [], why = {}; let cls = '', moves = 0; const lost = [];
  for (let i = N - 1; i >= 0; i--) {
    if (!alive()) return null; const r = await judge(i, S); cls = r.c + cls; lost[i] = r.loss; if (r.why) why[i + 1] = r.why; onProgress?.(fens.length + N - i, total);
  }
  // Deeper looks can change a neighbour's score: settle the plain labels on the final numbers.
  cls = [...cls];
  for (let r = 0, again = true; again && r < 3; r++) { again = false;
    for (let i = N - 1; i >= 0; i--) { if ('bg'.includes(cls[i]) || over(fens[i + 1])) continue; const l = hist[i].lan === A[i].best ? 0 : lossOf(A[i].score, -A[i + 1].score); if (cls[i] === 'k' && l < 8) continue;
      if (l > 5 && Math.min(depth[i], depth[i + 1]) < D2) { if (!alive()) return null; await at(i + 1, D2); await at(i, D2); again = true; i++; continue; }
      lost[i] = l; const c = hist[i].lan === A[i].best ? 't' : grade(l); if (c !== cls[i]) cls[i] = c; } }
  cls = cls.map((c, i) => (c === 'm' || c === 'x' ? missed(i) : c)).join('');
  // A miss: they had just slipped (or a mate was there), the win was yours to take, and now it is level again.
  function missed(i) { const b = winPct(A[i].score), a = winPct(-A[i + 1].score); return b >= 70 && a >= 35 && a <= 70 && (A[i].score >= 9000 || (i > 0 && lost[i - 1] >= 10)) ? 's' : cls[i]; }
  for (let i = 0; i < N; i++) {
    if (!S.mine(i)) continue; moves++; const loss = lost[i]; if (!'imxs'.includes(cls[i])) continue; const a0 = A[i], a1 = A[i + 1];
    const prev = i >= 1 ? -A[i - 1].score : null; const c = cause({ fen: fens[i], played: hist[i].lan, a0, a1, prev, line: op?.off === i + 1 && loss >= 10, ply: i + 1 });
    const left = timed ? cl[i] : null; const recap = i > 0 && hist[i - 1].captured && hist[i].to === hist[i - 1].to;
    errors.push({ ply: i + 1, fen: fens[i], san: hist[i].san, uci: hist[i].lan, best: a0.best, bestSan: sanOf(fens[i], a0.best), reply: a1.pv?.[0] || null, line: (a0.pv || []).slice(0, 5), theirs: (a1.pv || []).slice(0, 5), cp: [Math.round(a0.score), Math.round(-a1.score)], loss: Math.round(loss * 10) / 10, ...c,
      rushed: loss >= 10 && spent[i] != null && i > 12 && !recap && spent[i] < Math.max(3, med * .25) && left > base * .4 || false, low: loss >= 10 && left != null && left < base * .1, thrown: loss >= 15 && a0.score > 300 && a0.score < 9000 && -a1.score < 50 });
  }
  const white = fens.map((f, i) => Math.round(f.split(' ')[1] === 'w' ? A[i].score : -A[i].score)); const mineScore = (i) => (gm.me === 'w' ? white[i] : -white[i]);
  return { v: AN_V, errors, cls, why, best: A.map((x) => x.best || ''), cp: white, ev: fens.map((_, i) => Math.round(winPct(mineScore(i)))), moves, line: op?.id || null, off: op?.off || 0 };
}
// ---------- naming every move, for the review ----------
// Class ids: k book, b brilliant, g great, t best, e excellent, o good, i inaccuracy, m mistake, s miss, x blunder.
// The limits (2, 5, 10, 20 points of winning chances) and the rules for brilliant, great and miss follow what Chess.com publishes
// (support.chess.com 8572705). It does not publish every detail, so a label can still differ from theirs now and then.
export const CLS = { k: ['Book', ''], b: ['Brilliant', '!!'], g: ['Great', '!'], t: ['Best', ''], e: ['Excellent', ''], o: ['Good', ''], i: ['Inaccuracy', '?!'], m: ['Mistake', '?'], s: ['Miss', '✕'], x: ['Blunder', '??'] };
// Material the side to move wins by capturing on one square, both sides taking back with the cheapest piece.
function see(g, sq) {
  const c = g.moves({ verbose: true }).filter((m) => m.to === sq && m.captured).sort((a, b) => (val(a.piece) || 10) - (val(b.piece) || 10))[0]; if (!c) return 0;
  const n = new Chess(g.fen()); n.move(c.san); return Math.max(0, val(c.captured) - see(n, sq));
}
// The most material a move leaves for them to take, minus what the move itself took: { v, sq, take }.
export function offer(fen, uci) {
  const g = new Chess(fen); const me = g.turn(); let m; try { m = uciMove(g, uci); } catch { return null; } if (g.isGameOver() || m.promotion) return null; const got = m.captured ? val(m.captured) : 0; let top = null;
  for (const p of g.board().flat()) if (p && p.color === me && val(p.type) >= 3 && g.attackers(p.square, other(me)).length) { const v = see(g, p.square) - got; if (v >= 2 && (!top || v > top.v)) top = { v, sq: p.square }; }
  if (top) top.take = g.moves({ verbose: true }).filter((x) => x.to === top.sq && x.captured).sort((a, b) => (val(a.piece) || 10) - (val(b.piece) || 10))[0].lan;
  return top;
}
const bal = (fen, c) => material(new Chess(fen), c);
// Brilliant: a piece really given up, by the best (or nearly best) move, from a game that was not already won, and it holds up.
async function brilliant(i, S) {
  const { fens, hist, at, analyse } = S; const m = hist[i], me = m.color; const o = offer(fens[i], m.lan); if (!o) return null;
  if (winPct(-(await at(i + 1, D1)).score) < 35 || lans(fens[i]).length < 2) return null; // the first look can undervalue a sacrifice, but not by this much
  const a1 = await at(i + 1, D3), a0 = await at(i, D3), after = -a1.score; const best = m.lan === a0.best;
  if (after < -50 || (!best && lossOf(a0.score, after) > (S.rating && S.rating < 1200 ? 4 : 2))) return null;
  const alt = await analyse(fens[i], D2, lans(fens[i]).filter((l) => l !== m.lan)); if (alt.score >= 400) return null; // already winning anyway
  // What happens if they take it?
  const t = new Chess(fens[i + 1]); uciMove(t, o.take); const took = t.fen(); if (t.isCheckmate()) return null; const down = bal(took, me), start = bal(fens[i], me);
  if (after < 9000 && after / 100 < down + 1.5) return null; // the piece was simply lost
  const f = t.isGameOver() ? { pv: [], score: 0 } : await analyse(took, D2); const mate = f.score >= 9000; let net = down - start; const later = []; const line = new Chess(took);
  for (const [k, u] of f.pv.slice(0, 5).entries()) { try { uciMove(line, u); } catch { break; } const d = material(line, me) - start; if (!k) net = d; if (k === 2 || k === 3) later.push(d); }
  const back = later.length ? Math.min(...later) : net;
  if (!mate && (net > -1 || (net > -3 && back >= 0 && after < 250))) return null; // a trade, or a pawn-sized trick that wins it straight back
  return { sq: o.sq, take: o.take, line: f.pv.slice(0, 5), mate: mate ? 10000 - f.score : 0 };
}
// Great: the only move that keeps the win or the balance, when finding it was not automatic.
async function great(i, S) {
  const { fens, hist, at, analyse } = S; const m = hist[i], g = new Chess(fens[i]), ms = lans(fens[i]); if (ms.length < 4 || (g.inCheck() && ms.length < 6)) return false;
  if (i && hist[i - 1].captured && m.to === hist[i - 1].to) return false; // taking back
  if (m.captured && (val(m.captured) > val(m.piece) || !g.attackers(m.to, other(m.color)).length)) return false; // taking something loose
  const a = await at(i, D1); if (Math.abs(a.score) > 1500 && a.score < 9000) return false; const quick = await analyse(fens[i], D1 - 1, ms.filter((l) => l !== m.lan)); if (lossOf(a.score, quick.score) < 12) return false;
  const a1 = await at(i + 1, D2), a0 = await at(i, D2); if (m.lan !== a0.best) return false; const alt = await analyse(fens[i], D2, ms.filter((l) => l !== m.lan)); const w = winPct(-a1.score), x = winPct(alt.score);
  return w - x >= 15 && ((w >= 65 && x < 60) || (w >= 42 && x < 32));
}
const grade = (l) => (l <= 2 ? 'e' : l <= 5 ? 'o' : l <= 10 ? 'i' : l <= 20 ? 'm' : 'x');
async function judge(i, S) {
  const { fens, hist, at, book } = S; const m = hist[i]; const mate = !!over(fens[i + 1]) && new Chess(fens[i + 1]).isCheckmate(); if (mate) return { c: 't', loss: 0 };
  const why = await brilliant(i, S); if (why) return { c: 'b', loss: 0, why };
  let a0 = await at(i, D1), a1 = await at(i + 1, D1), loss = lossOf(a0.score, -a1.score);
  if (i < book && loss < 8) return { c: 'k', loss: 0 };
  if (m.lan !== a0.best && loss > 4) { a1 = await at(i + 1, D2); a0 = await at(i, D2); loss = lossOf(a0.score, -a1.score); }
  if (m.lan === a0.best) return { c: winPct(-a1.score) >= 42 && await great(i, S) ? 'g' : 't', loss: 0 };
  return { c: grade(loss), loss };
}
// Accuracy on the scale Chess.com shows. Each move scores by the winning chances it lost (Lichess curve, lila AccuracyPercent.scala),
// and the average is then put on Chess.com's scale. The two numbers of that last step were fitted on 120 public games that carry
// Chess.com's own accuracy: on games not used for the fit, this lands 5 points away on average (the plain average was 18 too high).
// `cp` is White's score after every move.
export function accuracy(cp, me) {
  if (!cp || cp.length < 3) return null; let s = 0, n = 0; const w = (x) => { const p = winPct(x); return me === 'w' ? p : 100 - p; };
  for (let i = 0; i + 1 < cp.length; i++) if ((i % 2 === 0) === (me === 'w')) { s += 100 * Math.exp(-0.0435 * Math.max(0, w(cp[i]) - w(cp[i + 1]))); n++; }
  return n ? Math.round(Math.max(1, Math.min(100, 67.9 + 2.05 * (s / n - 85)))) : null;
}
