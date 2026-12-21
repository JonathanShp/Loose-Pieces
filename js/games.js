// My games: the list, the move-by-move review with the coach, and your mistakes as positions to solve.
import { h, S, save, route, page, sheet, toast, go, onLeave, icon, sec, Q } from './core.js';
import { Chess, Board, moveArrows, describeMove, moveLabel, sound, live, evalBar, sanOf } from './board.js';
import { whyWrong, whyBrilliant, whyMove, chance } from './explain.js';
import * as M from './model.js';
import { lossOf } from './model.js';
import { CLS, accuracy } from './analyze.js';
import { coachBox, voiceBtn, L, preload } from './coach.js';
import { frame, btn, btnrow, line, list, playOut, pager, puzzleRun, visionRun } from './train.js';
import { sync, netError, reviewDue, reviewView, ensure, waiting, isScanning, clsOf, readPgn, addPgn, gameKey, gameByKey, fresh } from './ccom.js';

const DAY = 864e5; const cap = (s) => s[0].toUpperCase() + s.slice(1);
const day = (t) => new Date(t * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const reviewed = (gm) => fresh(gm) && gm.an.cls && gm.an.cls !== '-';
// Chess.com's own number when it has one, else worked out here.
const accOf = (gm, c) => (gm.acc?.[c === 'w' ? 0 : 1] != null ? Math.round(gm.acc[c === 'w' ? 0 : 1]) : reviewed(gm) ? accuracy(gm.an.cp, c) : null);
export const myAcc = (gm) => accOf(gm, gm.me); export const theirAcc = (gm) => accOf(gm, gm.me === 'w' ? 'b' : 'w');
// How many of your moves got this label.
export const countOf = (gm, c) => (reviewed(gm) ? [...gm.an.cls].filter((x, i) => x === c && (i % 2 === 0) === (gm.me === 'w')).length : 0);
export const badge = (c, n) => h('i', { class: 'mb in ' + c }, CLS[c][1], n != null ? h('b', null, String(n)) : null);
export const gameRow = (gm) => { const b = countOf(gm, 'b'), a = myAcc(gm); return line({ lead: h('i', { class: 'wld ' + gm.res, 'aria-label': { W: 'Win', L: 'Loss', D: 'Draw' }[gm.res] }, gm.res), title: gm.oppName, sub: [day(gm.t), cap(clsOf(gm)), a != null ? a + '% accuracy' : null].filter(Boolean).join(' · '), state: b ? badge('b', b > 1 ? b : null) : null, href: '#/game/' + gameKey(gm) }); };

// ---------- one game, move by move ----------
// keys: Next jumps between the moments that matter instead of every move. onEnd: what comes after the last one.
export function gameView(holder, gm, { keys = false, onEnd, endLabel = 'Finish' } = {}) {
  const an = gm.an; const G = new Chess(); G.loadPgn(gm.pgn); const hist = G.history({ verbose: true }); const N = hist.length, start = hist[0].before; const mine = (i) => hist[i].color === gm.me; const err = Object.fromEntries(an.errors.map((e) => [e.ply, e]));
  let k = 0, g = new Chess(start), stop = () => { }, tries = null; const coach = coachBox(); const slot = h('div', { class: 'bslot' }), tools = h('div', { class: 'gtools' }), row = h('div', { class: 'btnrow' }); const eb = evalBar(gm.me); const mount = () => holder.replaceChildren(frame(coach, slot, tools, row)); mount();
  const cls = [...an.cls]; const keyPly = cls.map((c, i) => ((mine(i) ? 'bgmsx' : 'bx').includes(c) ? i + 1 : 0)).filter(Boolean); const slips = cls.filter((c, i) => mine(i) && 'msx'.includes(c)).length; const nB = countOf(gm, 'b'); const fenAt = (p) => (p ? hist[p - 1].after : start);
  onLeave(() => stop());
  // Winning chances over the game, from your side. Tap to jump.
  const graph = () => {
    const W = 100, H = 28, n = Math.max(1, an.ev.length - 1); const pts = an.ev.map((v, i) => `${(i / n * W).toFixed(2)} ${(H - v / 100 * H).toFixed(2)}`);
    const el = h('button', { class: 'evg', 'aria-label': 'Winning chances. Tap to jump to a move.', onclick: (e) => { const r = el.getBoundingClientRect(); show(Math.max(0, Math.min(N, Math.round((e.clientX - r.left) / r.width * n)))); } });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${H}L${pts.join('L')}L${W} ${H}Z" fill="#fff"/><path d="M0 ${H / 2}H${W}" stroke="#8A939D" stroke-width=".4"/></svg>`;
    keyPly.filter((p) => mine(p - 1)).forEach((p) => el.append(h('i', { class: 'mb dot ' + cls[p - 1], style: { left: p / n * 100 + '%', top: Math.max(14, Math.min(86, 100 - an.ev[p])) + '%' } }))); el.append(h('i', { class: 'cur', style: { left: k / n * 100 + '%' } })); return el;
  };
  const chips = () => h('div', { class: 'gch' }, ['b', 'g', 'i', 'm', 's', 'x'].map((c) => { const at = cls.map((x, i) => (x === c && mine(i) ? i + 1 : 0)).filter(Boolean); return h('button', { class: k && cls[k - 1] === c && mine(k - 1) ? 'on' : '', disabled: !at.length, 'aria-label': `${CLS[c][0]}: ${at.length}`, onclick: () => show(at.find((p) => p > k) || at[0]) }, badge(c), h('b', null, String(at.length))); }));
  // The evaluation of the position on the board: the stored one at once, then a deeper look while you think.
  const evaluate = (fen, white) => { stop(); eb.set(white ?? null); stop = live(fen, (r) => { if (!eb.el.isConnected) return stop(); if (white == null || r.depth >= 15) eb.set(r.white); }); };
  const board = Board({ game: () => g, orient: gm.me, canMove: () => true, onMove: (mv) => tryMove(mv) }); slot.replaceChildren(board.el);
  const nav = () => {
    const nx = keys ? keyPly.find((p) => p > k) : k < N ? k + 1 : null, pv = keys ? [...keyPly].reverse().find((p) => p < k) || 0 : k - 1;
    const mid = k && (err[k] && 'imsx'.includes(cls[k - 1]) || an.why?.[k]) ? btn('Show why', () => explain(k)) : !k && !keys && keyPly.length ? btn('Key moves', () => { keys = true; show(nB ? cls.findIndex((c, i) => c === 'b' && mine(i)) + 1 : keyPly[0]); }) : null;
    row.replaceChildren(h('button', { class: 'btn', disabled: !k, onclick: () => show(pv) }, 'Previous'), mid, nx ? btn('Next', () => show(nx, true), true) : btn(onEnd ? endLabel : 'Finish', () => summary(), true));
  };
  // What the coach says about a move: about this position, not a general rule. The recorded line is what he speaks.
  function talk(m, c, me) {
    const e = err[k];
    if (me && e && 'imsx'.includes(c)) { const w = whyWrong(e, fenAt(k - 1)); return { t: c === 'i' ? `Fine, but ${w.good.charAt(0) === e.bestSan.charAt(0) ? w.good : 'there was better.'}` : `${w.bad} ${w.good}`, voice: L.game[e.skill + ':' + e.why] || L.better, loud: c !== 'i' }; }
    if (an.why?.[k]) { const w = whyBrilliant(an.why[k], fenAt(k)); if (w) return { t: me ? `${w.say.replace('You left', 'Brilliant. You left')}` : L.clsThem.b[0], voice: me ? L.cls.b : L.clsThem.b, loud: true }; }
    if (me && c === 'g') return { t: 'Great. Every other move was clearly worse here.', voice: L.cls.g, loud: true };
    if (!me && 'msx'.includes(c) && an.best[k]) { const b = an.best[k]; return { t: `${c === 'x' ? 'They slipped' : 'They gave you a chance'}. Your best answer is ${sanOf(fenAt(k), b)}.`, voice: L.clsThem[c === 's' ? 'm' : c], loud: c === 'x', arrow: [b.slice(0, 2), b.slice(2, 4), 'g'] }; }
    const plain = c !== 'k' && (m.captured || m.promotion || /[+#]/.test(m.san)); return { t: plain ? describeMove(g, m, me) : whyMove(m.after, m, hist[k - 2]) };
  }
  function show(p, snd) {
    k = p; tries = null; g = new Chess(fenAt(k)); const m = hist[k - 1] || null, c = k ? cls[k - 1] : null, me = k > 0 && mine(k - 1); board.last = m; board.mark({}); if (snd && m) sound(m);
    board.badge(m && (me ? 'bgtimsx' : 'bmsx').includes(c) ? [m.to, c, CLS[c][1]] : null);
    if (!k) { board.arrows([]); const a = myAcc(gm), o = theirAcc(gm); coach.say(nB ? L.sumB : !slips ? (keyPly.length ? L.sumGood : L.gameClean) : gm.res === 'W' ? L.gameW : gm.res === 'D' ? L.gameD : L.sumBad, { kick: a != null ? `Accuracy: you ${a}%` + (o != null ? `, them ${o}%` : '') : 'Your game', right: { W: 'Won', L: 'Lost', D: 'Draw' }[gm.res] }); }
    else {
      const e = err[k], big = me && e && 'imsx'.includes(c), b = an.best[k - 1], x = talk(m, c, me); board.arrows(big && b ? [[b.slice(0, 2), b.slice(2, 4), 'g']] : x.arrow ? [x.arrow] : c === 'k' ? [] : moveArrows(g, m, me));
      coach.say(x.t, { voice: x.voice, kick: (me ? 'You: ' : 'They: ') + moveLabel(k, m.san), right: h('span', { class: 'cl ' + c }, CLS[c]?.[0] || ''), tone: 'bg'.includes(c) && me ? 'good' : big && c !== 'i' ? 'bad' : '', quiet: !x.loud });
    }
    tools.replaceChildren(eb.el, graph(), chips()); nav(); evaluate(g.fen(), an.cp?.[k]);
  }
  // Step by step: what they could do after your move, then what you had instead.
  function explain(p) {
    const e = err[p], w = an.why?.[p], from = fenAt(p - 1), after = fenAt(p), frames = []; const arrow = (m, c) => (m ? [[m.from, m.to, c]] : []);
    if (w) { const b = whyBrilliant(w, after); const st = b.steps; frames.push({ fen: after, last: hist[p - 1], say: `${b.say} ${b.then}`, kick: 'Why it is brilliant', arrows: arrow(st[0]?.move, 'r') });
      st.forEach((s, i) => frames.push({ fen: s.fen, last: s.move, say: i === 0 ? `Say they take: ${s.move.san}.` : i % 2 ? `You play ${s.move.san}. ${describeMove(new Chess(s.fen), s.move, true)}` : `They play ${s.move.san}.`, kick: 'If they take it', arrows: arrow(st[i + 1]?.move, i % 2 ? 'r' : 'g') })); }
    else if (e) { const x = whyWrong(e, from); const bad = !['nomate', 'free', 'missed'].includes(e.why) || e.cp[1] < -50;
      if (bad && x.theirs[0]) { frames.push({ fen: after, last: hist[p - 1], say: `${x.bad} ${x.cost}`, kick: `After ${e.san}`, arrows: arrow(x.theirs[0].move, 'r'), tone: 'bad' }); x.theirs.slice(0, 3).forEach((s, i) => frames.push({ fen: s.fen, last: s.move, say: i % 2 ? `You would answer ${s.move.san}.` : `They play ${s.move.san}. ${s.move.captured ? describeMove(new Chess(s.fen), s.move, false) : ''}`.trim(), kick: 'What happens next', arrows: arrow(x.theirs[i + 1]?.move, i % 2 ? 'r' : 'g') })); }
      frames.push({ fen: from, last: hist[p - 2] || null, say: x.good, kick: `Better than ${e.san}`, arrows: arrow(x.better[0]?.move, 'g'), tone: 'good' });
      x.better.slice(0, 3).forEach((s, i) => frames.push({ fen: s.fen, last: s.move, say: i === 2 || i === x.better.length - 1 ? `${i % 2 ? 'They answer' : 'You play'} ${s.move.san}, and you are ${Math.abs(e.cp[0]) >= 9000 ? '' : 'at '}${chance(e.cp[0])}.` : i % 2 ? `They would answer ${s.move.san}.` : `You play ${s.move.san}.`, kick: 'The better line', arrows: arrow(x.better[i + 1]?.move, i % 2 ? 'g' : 'r') })); }
    let i = 0; const draw = () => { const f = frames[i]; g = new Chess(f.fen); board.badge(null); board.mark({}); board.last = f.last; board.arrows(f.arrows); coach.say(f.say, { kick: f.kick, right: `${i + 1}/${frames.length}`, tone: f.tone || '', quiet: true }); evaluate(f.fen);
      row.replaceChildren(btn('Previous', () => { if (i) { i--; draw(); } else show(p); }), i + 1 < frames.length ? btn('Next', () => { i++; if (frames[i].last !== frames[i - 1].last && frames[i].last) sound(frames[i].last); draw(); }, true) : [e ? btn('Try it', () => retry(e)) : null, btn('Back to game', () => show(p), true)]); };
    if (frames.length) draw();
  }
  // Move the pieces yourself: any "what if", with the evaluation and the best answer.
  function tryMove(mv) {
    let m; try { m = g.move(mv); } catch { return board.draw(); } (tries ||= { from: k, moves: [] }).moves.push(m); const was = eb.cp; board.badge(null); board.mark({}); board.last = m; sound(m); board.arrows([]); const fen = g.fen(), my = m.color === gm.me;
    coach.say('Let me check that.', { kick: `What if ${m.san}`, right: '', quiet: true });
    row.replaceChildren(btn('Undo', () => { const T = tries; T.moves.pop(); if (!T.moves.length) return show(T.from); g.undo(); board.last = T.moves.at(-1); board.arrows([]); evaluate(g.fen()); coach.say('Your move or theirs. Move any piece.', { kick: 'What if', right: '', quiet: true }); }), btn('Back to game', () => show(tries.from), true));
    stop(); eb.set(null); stop = live(fen, (r) => { if (!eb.el.isConnected) return stop(); eb.set(r.white); if (r.depth < 13 && !r.over) return; if (!tries) return; const d = was == null ? null : (my ? was - eb.cp : eb.cp - was), l = d == null ? 0 : my ? lossOf(was, eb.cp) : lossOf(-was, -eb.cp); const ans = r.best ? sanOf(fen, r.best) : null;
      coach.set(`What if ${m.san}`, h('span', { class: 'cl ' + (l <= 2 ? 't' : l <= 10 ? 'i' : 'x') }, l <= 2 ? 'Good' : l <= 5 ? 'Playable' : l <= 10 ? 'Not the best' : 'Bad'));
      coach.say(r.over ? (g.isCheckmate() ? 'That is checkmate.' : 'That is a draw.') : `${l <= 2 ? 'That works.' : l <= 5 ? 'That is playable.' : l <= 10 ? 'That gives a little away.' : 'That loses a lot.'} ${my ? 'They' : 'You'} would answer ${ans}.`, { quiet: true }); if (r.best) board.arrows([[r.best.slice(0, 2), r.best.slice(2, 4), my ? 'r' : 'g']]); });
  }
  // Try the position again, right here.
  function retry(e) {
    stop(); const id = gm.id + '#' + e.ply; const R = S.review.find((x) => x.id === id) || { id, fen: fenAt(e.ply - 1), best: e.best, bestSan: e.bestSan, played: e.san, uci: e.uci, line: e.line, theirs: e.theirs, reply: e.reply, cp: e.cp, ply: e.ply, t: gm.t, k: 0, me: gm.me, skill: e.skill, why: e.why };
    const again = () => { mount(); slot.replaceChildren(board.el); show(e.ply); };
    const v = reviewView(R, { coach, onDone: () => row.replaceChildren(btn('Play on', () => holder.replaceChildren(playOut({ fen: v.fen, side: gm.me }, { onNext: again }))), btn('Back to game', again, true)) });
    slot.replaceChildren(v.board.el); tools.replaceChildren(v.scan); row.replaceChildren(btn('Hint', v.hint), btn('Back to game', again));
  }
  // The end of a review: what the coach takes from this game into your training.
  function summary() {
    stop(); const by = {}; for (const e of an.errors.filter((x) => 'msx'.includes(cls[x.ply - 1]))) by[e.skill] = (by[e.skill] || 0) + 1; const top = Object.entries(by).sort((a, b) => b[1] - a[1]); const add = S.review.filter((x) => x.id.startsWith(gm.id + '#')).length; const c = coachBox(), a = myAcc(gm), o = theirAcc(gm);
    const n = (x) => cls.filter((y, i) => y === x && mine(i)).length; const teaches = clsOf(gm) !== 'bullet';
    holder.replaceChildren(h('div', { class: 'stack gsum' }, c.el, h('div', { class: 'card statrow', style: { gridTemplateColumns: 'repeat(3, 1fr)' } }, [[a == null ? '-' : a + '%', 'You'], [o == null ? '-' : o + '%', 'Them'], [n('b') + n('g'), 'Special moves']].map(([v, l]) => h('div', null, h('b', null, String(v)), h('span', null, l)))),
      top.length ? list(...top.slice(0, 3).map(([s, q]) => line({ title: M.skillName(s), sub: `${q} time${q > 1 ? 's' : ''} in this game`, state: teaches ? 'Train' : null, href: '#/train/fix?skill=' + s }))) : null,
      h('p', { class: 'small status' }, !teaches ? 'Bullet games do not change your training.' : add ? `${add} position${add > 1 ? 's' : ''} from this game will come back in your training.` : 'Nothing new to fix from this one.'),
      h('div', { class: 'btnrow' }, btn('Back to game', () => { mount(); slot.replaceChildren(board.el); show(k); }), btn(onEnd ? endLabel : 'My games', () => (onEnd ? onEnd() : go('review')), true))));
    c.say(top.length ? L.learned : L.gameClean, { kick: 'What I take from this' });
  }
  preload(keyPly.map((p) => err[p] && L.game[err[p].skill + ':' + err[p].why]).filter(Boolean)); show(0);
}
// Waits for the analysis with the coach on screen (the board plays through the game), then opens the review.
export function openGame(holder, gm, opts) {
  if (reviewed(gm)) return gameView(holder, gm, opts);
  let hist = []; try { const G = new Chess(); G.loadPgn(gm.pgn); hist = G.history({ verbose: true }); } catch { }
  if (!hist.length) { holder.replaceChildren(h('div', { class: 'card' }, 'This game has no moves to review.')); return; }
  const coach = coachBox(); let g = new Chess(hist[0].before); const board = Board({ game: () => g, orient: gm.me, canMove: () => false, onMove: () => { } }); const fill = h('i');
  holder.replaceChildren(frame(coach, h('div', { class: 'bslot' }, board.el), h('div', { class: 'sbar' }, fill), btnrow(opts?.onEnd ? btn('Skip', opts.onEnd) : btn('Review it later', () => go('review'))))); coach.say(L.scanGame, { kick: 'Analyzing', right: '0%' });
  const fail = () => { if (holder.isConnected) coach.say('The engine stopped. Go back and open the game again.', { tone: 'bad', quiet: true }); };
  ensure(gm, (i, n) => { if (!fill.isConnected) return; const p = Math.min(95, Math.round(i / n * 95)); fill.style.width = p + '%'; coach.set(null, p + '%'); if (i < n && hist[i - 2]) { g = new Chess(hist[i - 2].after); board.last = hist[i - 2]; board.draw(); } }).then(() => { if (!fill.isConnected) return; reviewed(gm) ? gameView(holder, gm, opts) : fail(); }).catch(fail);
}
route(/^game\/([\w-]+)$/, (k) => { const gm = gameByKey(k); if (!gm) return page({ title: 'Game not found', back: 'review', large: false }, h('div', { class: 'card' }, 'This game is no longer stored on this phone.')); const holder = h('div'); setTimeout(() => openGame(holder, gm)); return page({ title: 'vs ' + gm.oppName, back: 'review', large: false, right: voiceBtn() }, holder); });

// ---------- the list ----------
function pasteSheet() {
  const ta = h('textarea', { placeholder: 'Paste the game here (PGN)', 'aria-label': 'Game text (PGN)', spellcheck: false, autocapitalize: 'off' }); const msg = h('p', { class: 'small muted', style: { margin: 0 } }, 'In Chess.com: open the game, tap Share, copy the PGN.'); const row = h('div', { class: 'btnrow' });
  const open = (side) => { const gm = addPgn(ta.value, side); close(); go('game/' + gameKey(gm)); };
  const ask = () => { let r; try { r = readPgn(ta.value); } catch { msg.textContent = 'That does not read as a game. Copy the whole PGN text.'; return; }
    const u = S.ccom.user, w = r.hd.White || '', b = r.hd.Black || ''; if (u && w.toLowerCase() === u) return open('w'); if (u && b.toLowerCase() === u) return open('b');
    msg.textContent = 'Which side were you?'; row.replaceChildren(btn(w && w !== '?' ? w : 'White', () => open('w')), btn(b && b !== '?' ? b : 'Black', () => open('b'))); };
  row.append(btn('Review', ask, true)); const close = sheet('Paste a game', h('div', { class: 'stack' }, ta, msg, row));
}
// What the coach has learned from your games so far, each with training made from it.
function learnedCard() {
  const c = M.initCoach(S), rows = M.gamesNew(c).slice(0, 20), n = rows.length; if (!n) return null; const tot = {}; for (const g of rows) for (const s in g.n || {}) tot[s] = (tot[s] || 0) + g.n[s];
  const top = Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 3); if (!top.length) return null;
  return h('div', null, sec(`Learned from your last ${n} game${n > 1 ? 's' : ''}`), list(...top.map(([s, q]) => { const t = M.errorTrend(c, s); return line({ title: M.skillName(s), sub: `Cost you ${q} time${q > 1 ? 's' : ''}` + (t.better ? ', getting better' : ''), state: 'Train', href: '#/train/fix?skill=' + s }); })), h('p', { class: 'small status' }, 'Your daily training leans on these.'), sec('Games'));
}
let filter = 'all';
route(/^review$/, () => {
  const holder = h('div', { class: 'stack' }); const status = h('p', { class: 'small status', role: 'status' });
  const draw = () => {
    const c = S.ccom, due = reviewDue().length, all = [...c.games].reverse(); const kinds = [['all', 'All'], ...(all.some((g) => countOf(g, 'b')) ? [['b', 'Brilliant']] : []), ...['rapid', 'blitz', 'bullet', 'daily'].filter((k) => all.some((g) => clsOf(g) === k)).map((k) => [k, cap(k)])];
    if (!kinds.some(([k]) => k === filter)) filter = 'all'; const games = all.filter((g) => filter === 'all' || (filter === 'b' ? countOf(g, 'b') : clsOf(g) === filter));
    holder.replaceChildren(
      !c.user ? h('div', { class: 'card stack' }, h('b', null, 'Connect Chess.com'), h('p', { class: 'muted', style: { margin: 0 } }, 'Your username is enough. No password.'), h('a', { class: 'btn primary', href: '#/settings' }, 'Connect')) : null,
      btnrow(c.user ? h('button', { class: 'btn', onclick: async (e) => { e.currentTarget.disabled = true; try { await sync({ onStatus: (s) => { status.textContent = s; } }); } catch (err) { status.textContent = netError(err); } if (holder.isConnected) draw(); } }, 'Get new games') : null, btn('Paste a game', pasteSheet)),
      due ? h('a', { class: 'btn primary block', href: '#/review/solve' }, `Fix ${due} mistake${due > 1 ? 's' : ''}`) : null, status,
      learnedCard(), kinds.length > 2 ? h('div', { class: 'chips' }, kinds.map(([k, l]) => h('button', { class: 'chip' + (filter === k ? ' on' : ''), 'aria-pressed': String(filter === k), onclick: () => { filter = k; draw(); } }, l))) : null,
      games.length ? list(...games.slice(0, 40).map(gameRow)) : c.user ? h('div', { class: 'card muted' }, 'No games here yet. Play one on Chess.com, then tap Get new games.') : null);
    if (isScanning()) status.textContent = `Looking through your games. ${waiting().length} to go.`; status.hidden = !status.textContent;
  };
  const upd = () => { status.textContent = ''; draw(); }; addEventListener('analyzed', upd); onLeave(() => removeEventListener('analyzed', upd)); draw();
  return page({ title: 'My games', back: 'train' }, holder);
});
// Solve your own mistakes one after another. onEmpty: what to do when none are left.
export function solveRun(holder, { onEach, onEmpty, max = Infinity, skill = null, all = false, onBack = null } = {}) {
  let n = 0; const seen = new Set(); const pool = () => (all ? S.review.filter((x) => !seen.has(x.id)) : reviewDue().filter((x) => !seen.has(x.id))).sort((a, b) => (b.skill === skill) - (a.skill === skill)).filter((x) => !all || x.skill === skill); const coach = coachBox(); const slot = h('div', { class: 'bslot' }), tools = h('div', { class: 'tools' }), row = h('div', { class: 'btnrow' }); holder.replaceChildren(frame(coach, slot, tools, row)); const pg = pager(coach, slot, tools, row); let done = false;
  const next = () => {
    if (done) pg.keep(); done = false; const R = n < max ? pool()[0] : null; if (!R) return onEmpty(n); n++; seen.add(R.id);
    const v = reviewView(R, { coach, onDone: (ok) => { done = true; onEach?.({ ok }); row.replaceChildren(btn('Next', next, true)); } }); slot.replaceChildren(v.board.el); tools.replaceChildren(v.scan);
    row.replaceChildren(...[pg.prev(onBack), btn('Hint', v.hint), btn('Skip', () => { R.due = Date.now() + DAY; R.k = 0; save(); next(); })].filter(Boolean));
  }; next();
}
route(/^review\/solve$/, () => { const holder = h('div'); setTimeout(() => solveRun(holder, { onEmpty: () => { toast('All fixed for today'); go('review'); } })); return page({ title: 'Your mistakes', back: 'review', large: false, right: voiceBtn() }, holder); });
// Training for one weakness, built from your games: first the exact positions where it went wrong, then new ones with the same idea.
route(/^train\/fix$/, () => {
  const s = M.SKILLS[Q.get('skill')] ? Q.get('skill') : 'hang'; const holder = h('div'); if (s === 'open') { setTimeout(() => { location.replace('#/train/openings'); }); return h('div'); }
  const similar = () => (s === 'hang' ? visionRun(holder, { rounds: ['safe', 'hit', 'safe', 'hit', 'safe', 'hit'], onEnd: similar }) : puzzleRun(holder, { plan: () => ({ skill: s, label: s }), intro: L.similar }));
  setTimeout(() => solveRun(holder, { skill: s, all: true, max: 5, onEmpty: similar })); return page({ title: M.skillName(s), back: 'review', large: false, right: voiceBtn() }, holder);
});
export { icon };
