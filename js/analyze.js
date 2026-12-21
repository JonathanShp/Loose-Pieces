// Looks through your real games on the phone and works out WHY each bad move was bad.
// Every own move is screened at depth 10. Anything that looks like a mistake is checked again at depth 13 before it counts.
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
  const mateIn = score >= 9000 ? Math.ceil((10000 - score) / 2) : 0;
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
// Runs one game. `analyse(fen, depth)` is the engine, `alive()` lets the caller stop it. Returns null when stopped.
export async function scanGame(gm, analyse, { onProgress, alive = () => true } = {}) {
  const g = new Chess(); try { g.loadPgn(gm.pgn); } catch { return { errors: [], ev: [], moves: 0 }; }
  const hist = g.history({ verbose: true }); if (!hist.length) return { errors: [], ev: [], moves: 0 };
  const fens = [hist[0].before, ...hist.map((m) => m.after)]; const cl = clk(gm.pgn); const [base = 600, inc = 0] = String(gm.tc || '').split('+').map(Number);
  const spent = hist.map((m, i) => (cl.length === hist.length ? Math.max(0, (i >= 2 ? cl[i - 2] : base) - cl[i] + inc) : null)); const med = median(spent.filter((s, i) => s != null && hist[i].color === gm.me));
  const sans = hist.map((m) => m.san); const op = openingOf(sans, gm.me); const A = [];
  const score = (x, i) => { const e = new Chess(fens[i]); if (e.isCheckmate()) return { score: -10000, pv: [], best: null }; if (e.isGameOver()) return { score: 0, pv: [], best: null }; return x; };
  const total = fens.length + Math.ceil(hist.length / 2);
  const evalAt = async (i, d) => { const s = score(null, i); if (s) return s; const x = await analyse(fens[i], d);
    // If the engine's choice is the move that was played, and the position after it turned out clearly worse, trust the later look and score the other moves instead.
    const nx = A[i + 1]; if (!nx || x.best !== hist[i]?.lan || lossOf(x.score, -nx.score) <= 5) return x;
    const rest = new Chess(fens[i]).moves({ verbose: true }).map((m) => m.lan).filter((l) => l !== x.best); const y = rest.length ? await analyse(fens[i], d, rest) : null;
    return y && y.score > -nx.score ? y : { ...x, score: -nx.score }; };
  // From the last position back to the first: the engine keeps what it found, so a mate seen later in the game also corrects the moves before it.
  for (let i = fens.length - 1; i >= 0; i--) { if (!alive()) return null; A[i] = await evalAt(i, 10); onProgress?.(fens.length - i, total); }
  const mineScore = (i) => (fens[i].split(' ')[1] === gm.me ? A[i].score : -A[i].score);
  const errors = []; let moves = 0;
  for (let i = 0; i < hist.length; i++) {
    if (hist[i].color !== gm.me) continue; moves++; const before = A[i].score, after = -A[i + 1].score;
    if (lossOf(before, after) < 8 || hist[i].lan === A[i].best) continue;
    if (!alive()) return null;
    const a0 = await evalAt(i, 13), a1 = await evalAt(i + 1, 12); if (hist[i].lan === a0.best) continue; const loss = lossOf(a0.score, -a1.score); if (loss < 5) continue;
    const prev = i >= 1 ? -A[i - 1].score : null; const c = cause({ fen: fens[i], played: hist[i].lan, a0, a1, prev, line: op?.off === i + 1 && loss >= 10, ply: i + 1 });
    const left = cl.length === hist.length ? cl[i] : null; const recap = i > 0 && hist[i - 1].captured && hist[i].to === hist[i - 1].to;
    errors.push({ ply: i + 1, fen: fens[i], san: hist[i].san, uci: hist[i].lan, best: a0.best, bestSan: sanOf(fens[i], a0.best), reply: a1.pv?.[0] || null, cp: [Math.round(a0.score), Math.round(-a1.score)], loss: Math.round(loss * 10) / 10, ...c,
      rushed: loss >= 10 && spent[i] != null && i > 12 && !recap && spent[i] < Math.max(3, med * .25) && left > base * .4 || false, low: loss >= 10 && left != null && left < base * .1, thrown: loss >= 15 && a0.score > 300 && a0.score < 9000 && -a1.score < 50 });
  }
  let cls = ''; for (let i = 0; i < hist.length; i++) { if (!alive()) return null; cls += await classify(i, hist, fens, A, analyse, evalAt); onProgress?.(Math.min(total, fens.length + Math.ceil((i + 1) / 2)), total); }
  return { errors, cls, best: A.map((x) => x.best || ''), ev: fens.map((_, i) => Math.round(winPct(mineScore(i)))), moves, line: op?.id || null, off: op?.off || 0 };
}
// ---------- naming every move, for the review ----------
// Class ids: b brilliant, g great, t best, e excellent, o good, i inaccuracy, m mistake, x blunder.
// Brilliant = a sound piece sacrifice, great = the only good move, as Chess.com describes them (support.chess.com 8572705).
// Chess.com does not publish every detail, so its labels can differ from these.
export const CLS = { b: ['Brilliant', '!!'], g: ['Great', '!'], t: ['Best', ''], e: ['Excellent', ''], o: ['Good', ''], i: ['Inaccuracy', '?!'], m: ['Mistake', '?'], x: ['Blunder', '??'] };
// Material the side to move wins by capturing on one square, both sides taking back with the cheapest piece.
function see(g, sq) {
  const c = g.moves({ verbose: true }).filter((m) => m.to === sq && m.captured).sort((a, b) => (val(a.piece) || 10) - (val(b.piece) || 10))[0]; if (!c) return 0;
  const n = new Chess(g.fen()); n.move(c.san); return Math.max(0, val(c.captured) - see(n, sq));
}
// The most material a move gives up: what they can now take, minus what the move took.
export function sacrifice(fen, uci) {
  const g = new Chess(fen); const me = g.turn(); let m; try { m = uciMove(g, uci); } catch { return 0; } if (g.isGameOver() || m.promotion) return 0; const got = m.captured ? val(m.captured) : 0; let top = 0;
  for (const p of g.board().flat()) if (p && p.color === me && val(p.type) >= 3 && g.attackers(p.square, other(me)).length) top = Math.max(top, see(g, p.square) - got);
  return top;
}
// Score of the best move other than the one played.
const altScore = async (fen, uci, analyse, d) => { const ms = new Chess(fen).moves({ verbose: true }).map((m) => m.lan).filter((l) => l !== uci); return ms.length ? (await analyse(fen, d, ms)).score : null; };
async function classify(i, hist, fens, A, analyse, evalAt) {
  const m = hist[i], b = A[i].score, a = -A[i + 1].score; let loss = lossOf(b, a); const isBest = m.lan === A[i].best || new Chess(fens[i + 1]).isCheckmate(); if (isBest) loss = 0;
  if (loss <= 2.5 && winPct(a) >= 45) {
    if (sacrifice(fens[i], m.lan) >= 2) {
      const a0 = await evalAt(i, 14), a1 = await evalAt(i + 1, 13); const ok = m.lan === a0.best || lossOf(a0.score, -a1.score) <= 4;
      if (ok && -a1.score > -60) { const alt = await altScore(fens[i], m.lan, analyse, 12); if (alt != null && alt < 700) return 'b'; }
    }
    const recap = i > 0 && hist[i - 1].captured && m.to === hist[i - 1].to;
    if (isBest && !recap && i > 9 && Math.abs(b) < 1500 && !(m.captured && val(m.captured) > val(m.piece))) { const alt = await altScore(fens[i], m.lan, analyse, 10); if (alt != null && lossOf(b, alt) >= 15) return 'g'; }
  }
  // A harsh label gets a second, deeper look before it is shown.
  if (!isBest && loss > 10) { const a0 = await evalAt(i, 14); if (m.lan === a0.best) return 't'; loss = lossOf(a0.score, -(await evalAt(i + 1, 14)).score); }
  return isBest ? 't' : loss <= 2 ? 'e' : loss <= 5 ? 'o' : loss <= 10 ? 'i' : loss <= 20 ? 'm' : 'x';
}
// Accuracy per move, Lichess formula (lila AccuracyPercent.scala), averaged over your moves. A quick gauge, not a rating.
export function accuracy(ev, me) { let s = 0, n = 0; for (let i = 0; i + 1 < ev.length; i++) if ((i % 2 === 0) === (me === 'w')) { const d = Math.max(0, ev[i] - ev[i + 1]); s += Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * d) - 3.1669)); n++; } return n ? Math.round(s / n) : null; }
