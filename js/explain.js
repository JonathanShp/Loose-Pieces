// Turns the engine's lines into plain words about THIS position: what went wrong, what was better, why a move is brilliant.
import { Chess, uciMove, VAL, flipped } from './board.js';
import { motif } from './analyze.js';
import { winPct } from './model.js';

const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const other = (c) => (c === 'w' ? 'b' : 'w'); const val = (t) => VAL[t] || 0;
const mat = (g, c) => g.board().flat().filter(Boolean).reduce((a, p) => a + (p.color === c ? 1 : -1) * val(p.type), 0);
const list = (a) => (a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
// Plays a line and returns every step: { fen, move }.
export function walk(fen, pv, n = 5) { const g = new Chess(fen), out = []; for (const u of (pv || []).slice(0, n)) { let m; try { m = uciMove(g, u); } catch { break; } out.push({ move: m, fen: g.fen() }); } return out; }
// Big targets a piece on `sq` hits: the king, or anything worth winning.
export function targets(g, sq) { const p = g.get(sq); if (!p) return []; const foe = other(p.color);
  return g.board().flat().filter((x) => x && x.color === foe && g.attackers(x.square, p.color).includes(sq) && (x.type === 'k' || val(x.type) > val(p.type) || (val(x.type) >= 3 && !g.attackers(x.square, foe).length))).sort((a, b) => (val(b.type) || 10) - (val(a.type) || 10)); }
const mateIn = (score) => (score >= 9000 ? Math.max(1, 10000 - score) : 0);
// What a strong move does, as the end of a sentence that starts with the move. `mine`: from the reader's side.
function does(fen, pv, score, mine) {
  const st = walk(fen, pv); if (!st.length) return ''; const m = st[0].move, g = new Chess(st[0].fen), me = m.color, foe = other(me); const your = mine ? 'their' : 'your';
  if (m.san.includes('#')) return 'is checkmate'; const mt = mateIn(score); if (mt && mt <= 5) return `forces checkmate in ${mt}`;
  const idea = motif(fen, pv, score); const m0 = mat(new Chess(fen), me); const won = st.length >= 3 ? mat(new Chess(st[2].fen), me) - m0 : m.captured ? val(m.captured) : 0;
  if (idea === 'free') return `wins ${your} ${NAME[m.captured]}${new Chess(fen).attackers(m.to, foe).length ? '' : ', which nobody guards'}`;
  const hit = targets(g, m.to);
  if (idea === 'fork' && hit.length > 1) return `attacks ${your} ${list(hit.slice(0, 2).map((x) => NAME[x.type]))} at once`;
  if (idea === 'pin') return `lines up two of ${your} pieces, so one falls`;
  if (idea === 'disc') return `opens an attack from the piece behind it`;
  if (idea === 'remove') return `takes the piece that was guarding ${st[2]?.move.captured ? `the ${NAME[st[2].move.captured]}` : 'the rest'}`;
  if (won >= 2) return `wins material by force`;
  // Quiet moves: does it rescue something?
  const f = flipped(new Chess(fen));
  if (f && mine) for (const p of f.board().flat()) if (p && p.color === me && val(p.type) >= 3) { const at = f.attackers(p.square, foe); const loose = (gg, s) => { const a = gg.attackers(s, foe); return a.length && (!gg.attackers(s, me).length || a.some((x) => val(gg.get(x)?.type) < val(p.type) && gg.get(x)?.type !== 'k')); };
    if (at.length && loose(f, p.square)) { const now = m.from === p.square ? m.to : p.square; if (!loose(g, now)) return m.from === p.square ? `moves your ${NAME[p.type]} out of danger` : `protects your ${NAME[p.type]} on ${p.square}`; } }
  if (m.flags.includes('k') || m.flags.includes('q')) return mine ? 'gets your king safe' : 'gets their king safe';
  if (m.san.includes('+')) return 'is a check that has to be answered'; if (m.promotion) return 'makes a new queen';
  if (m.captured) return `takes the ${NAME[m.captured]}`;
  if (hit.length) return `attacks ${your} ${NAME[hit[0].type]}`;
  if (m.piece === 'p') return ['c', 'd', 'e', 'f'].includes(m.to[0]) && '3456'.includes(m.to[1]) ? 'fights for the center' : 'gains space';
  if ('nb'.includes(m.piece) && (me === 'w' ? '1' : '8') === m.from[1]) return `brings the ${NAME[m.piece]} into the game`;
  if (m.piece === 'r') return 'puts the rook on a better line'; if (m.piece === 'k') return 'keeps the king safer'; return `puts the ${NAME[m.piece]} on a better square`;
}
export const chance = (cp) => (cp >= 9000 ? 'winning by force' : cp <= -9000 ? 'getting mated' : Math.round(winPct(cp)) + '%');
// { bad, good, cost } for one of your mistakes.
export function whyWrong(e, fen) {
  const g = new Chess(fen); let mv; try { mv = uciMove(g, e.uci); } catch { return null; } const after = g.fen(); const st = walk(after, e.theirs || [e.reply]); let bad = '';
  if (st.length) { const r = st[0].move, score = -e.cp[1]; const own = r.captured && r.captured !== 'p' ? NAME[r.captured] : null; const net = st.length >= 3 ? mat(new Chess(st[2].fen), r.color) - mat(new Chess(after), r.color) : 0;
    if (own && !mateIn(score) && (net >= 2 || st.length < 3)) bad = `${r.san} takes your ${own}${r.to === mv.to ? '' : ` on ${r.to}`}.`;
    else { const d = does(after, e.theirs || [e.reply], score, false); bad = /better|space|center|into the game|safe/.test(d) || !d ? `They answer ${r.san} and ${e.cp[1] < -250 ? 'take over' : e.cp[1] < -60 ? 'stand better' : 'are back in the game'}.` : `${r.san} ${d}.`; } }
  if (e.why === 'nomate') bad = 'You had a forced checkmate and it got away.'; else if (e.why === 'free' || e.why === 'missed') bad = bad && e.cp[1] < -50 ? bad : `${e.san} lets the chance go.`;
  const d = does(fen, e.line?.length ? e.line : [e.best], e.cp[0], true); const good = `${e.bestSan} ${d || 'keeps you in the game'}.`;
  return { bad, good, cost: `Your chances went from ${chance(e.cp[0])} to ${chance(e.cp[1])}.`, theirs: st, better: walk(fen, e.line?.length ? e.line : [e.best]) };
}
// Why a move of yours was brilliant: what you offered and what happens if they take it.
export function whyBrilliant(w, fenAfter) {
  const g = new Chess(fenAfter); const p = g.get(w.sq); const st = walk(fenAfter, [w.take, ...(w.line || [])], 6); if (!p || !st.length) return null; const ans = st[1]?.move;
  return { say: `You left your ${NAME[p.type]} on ${w.sq} for them to take.`, then: w.mate ? (ans?.san.includes('#') ? `If ${st[0].move.san}, ${ans.san} is checkmate.` : `If ${st[0].move.san}, ${ans?.san} and it is mate in ${w.mate}.`) : ans ? `If ${st[0].move.san}, you have ${ans.san}.` : '', steps: st };
}
// One reason for an ordinary developing move. Every line is recorded, so the coach can say it.
export const WHY = {
  castle: 'Castle. The king is safe and the rook joins in.', center: 'A pawn in the center. It takes space and opens lines.', knight: 'A knight comes out, toward the center.', bishop: 'The bishop comes out and gets a long line.', hits: 'It comes out and attacks something at once.', check: 'Check. They have to answer it.',
  back: 'It takes back, so the count stays even.', takes: 'It takes, and now somebody has to take back.', guard: 'It guards a piece that needed help.', kick: 'A small pawn move that chases a piece away.', retreat: 'It steps back to safety and keeps its line.', support: 'This pawn supports the center.', luft: 'A small useful pawn move. It takes a square away from them.', rook: 'The rook goes to a line where it can work.', queen: 'The queen finds a useful square.', move: 'The piece goes to a better square.', king: 'The king has to move.',
};
export function whyMove(fen, m, prev) {
  const g = new Chess(fen), foe = other(m.color); if (m.flags.includes('k') || m.flags.includes('q')) return WHY.castle; if (m.captured && prev?.captured && prev.to === m.to) return WHY.back; if (m.san.includes('+')) return WHY.check; if (m.captured) return WHY.takes; if (m.piece === 'k') return WHY.king;
  const hit = g.board().flat().filter((x) => x && x.color === foe && val(x.type) >= (m.piece === 'p' ? 3 : 1) && g.attackers(x.square, m.color).includes(m.to)); const home = m.color === 'w' ? '1' : '8';
  if (m.piece === 'p') return hit.length ? WHY.kick : 'de'.includes(m.to[0]) && '45'.includes(m.to[1]) ? WHY.center : 'cdef'.includes(m.to[0]) ? WHY.support : WHY.luft;
  if (new Chess(m.before).attackers(m.from, foe).some((s) => val(new Chess(m.before).get(s).type) <= val(m.piece)) && m.from[1] !== home) return WHY.retreat;
  if ('nb'.includes(m.piece) && m.from[1] === home) return hit.length ? WHY.hits : m.piece === 'n' ? WHY.knight : WHY.bishop;
  return m.piece === 'r' ? WHY.rook : m.piece === 'q' ? WHY.queen : WHY.move;
}
