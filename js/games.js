// My games: the list, the move-by-move review with the coach, and your mistakes as positions to solve.
import { h, S, save, route, page, sheet, toast, go, onLeave, icon } from './core.js';
import { Chess, Board, moveArrows, describeMove, moveLabel, sound } from './board.js';
import { CLS, accuracy } from './analyze.js';
import { coachBox, voiceBtn, L, preload } from './coach.js';
import { frame, btn, btnrow, line, list, playOut } from './train.js';
import { sync, netError, reviewDue, reviewView, ensure, waiting, isScanning, clsOf, readPgn, addPgn, gameKey, gameByKey } from './ccom.js';

const DAY = 864e5; const cap = (s) => s[0].toUpperCase() + s.slice(1);
const day = (t) => new Date(t * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const reviewed = (gm) => gm.an?.cls && gm.an.cls !== '-';
export const myAcc = (gm) => (gm.acc ? Math.round(gm.acc[gm.me === 'w' ? 0 : 1]) : reviewed(gm) ? accuracy(gm.an.ev, gm.me) : null);
// How many of your moves got this label.
export const countOf = (gm, c) => (reviewed(gm) ? [...gm.an.cls].filter((x, i) => x === c && (i % 2 === 0) === (gm.me === 'w')).length : 0);
export const badge = (c, n) => h('i', { class: 'mb in ' + c }, CLS[c][1], n != null ? h('b', null, String(n)) : null);
export const gameRow = (gm) => { const b = countOf(gm, 'b'), a = myAcc(gm); return line({ lead: h('i', { class: 'wld ' + gm.res, 'aria-label': { W: 'Win', L: 'Loss', D: 'Draw' }[gm.res] }, gm.res), title: gm.oppName, sub: [day(gm.t), cap(clsOf(gm)), a != null ? a + '%' : null].filter(Boolean).join(' · '), state: b ? badge('b', b > 1 ? b : null) : null, href: '#/game/' + gameKey(gm) }); };

// ---------- one game, move by move ----------
// keys: Next jumps between the moments that matter instead of every move. onEnd: what comes after the last one.
export function gameView(holder, gm, { keys = false, onEnd, endLabel = 'Done' } = {}) {
  const an = gm.an; const G = new Chess(); G.loadPgn(gm.pgn); const hist = G.history({ verbose: true }); const N = hist.length, start = hist[0].before; const mine = (i) => hist[i].color === gm.me; const err = Object.fromEntries(an.errors.map((e) => [e.ply, e]));
  let k = 0, g = new Chess(start); const coach = coachBox(); const slot = h('div', { class: 'bslot' }), tools = h('div', { class: 'gtools' }), row = h('div', { class: 'btnrow' }); const mount = () => holder.replaceChildren(frame(coach, slot, tools, row)); mount();
  const cls = [...an.cls]; const keyPly = cls.map((c, i) => ((mine(i) ? 'bgmx' : 'bx').includes(c) ? i + 1 : 0)).filter(Boolean); const slips = cls.filter((c, i) => mine(i) && 'mx'.includes(c)).length; const nB = countOf(gm, 'b');
  // Winning chances over the game, from your side. Tap to jump.
  const graph = () => {
    const W = 100, H = 28, n = Math.max(1, an.ev.length - 1); const pts = an.ev.map((v, i) => `${(i / n * W).toFixed(2)} ${(H - v / 100 * H).toFixed(2)}`);
    const el = h('button', { class: 'evg', 'aria-label': 'Winning chances. Tap to jump to a move.', onclick: (e) => { const r = el.getBoundingClientRect(); show(Math.max(0, Math.min(N, Math.round((e.clientX - r.left) / r.width * n)))); } });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${H}L${pts.join('L')}L${W} ${H}Z" fill="#fff"/><path d="M0 ${H / 2}H${W}" stroke="#8A939D" stroke-width=".4"/></svg>`;
    keyPly.filter((p) => mine(p - 1)).forEach((p) => el.append(h('i', { class: 'mb dot ' + cls[p - 1], style: { left: p / n * 100 + '%', top: Math.max(14, Math.min(86, 100 - an.ev[p])) + '%' } }))); el.append(h('i', { class: 'cur', style: { left: k / n * 100 + '%' } })); return el;
  };
  const chips = () => h('div', { class: 'gch' }, ['b', 'g', 'i', 'm', 'x'].map((c) => { const at = cls.map((x, i) => (x === c && mine(i) ? i + 1 : 0)).filter(Boolean); return h('button', { class: k && cls[k - 1] === c && mine(k - 1) ? 'on' : '', disabled: !at.length, 'aria-label': `${CLS[c][0]}: ${at.length}`, onclick: () => show(at.find((p) => p > k) || at[0]) }, badge(c), h('b', null, String(at.length))); }));
  const board = Board({ game: () => g, orient: gm.me, canMove: () => false, onMove: () => { } }); slot.replaceChildren(board.el);
  const nav = () => {
    const nx = keys ? keyPly.find((p) => p > k) : k < N ? k + 1 : null, pv = keys ? [...keyPly].reverse().find((p) => p < k) || 0 : k - 1; const e = err[k];
    const mid = e && 'mx'.includes(cls[k - 1]) ? btn('Retry', () => retry(e)) : !k && !keys && keyPly.length ? btn('Key moves', () => { keys = true; show(nB ? cls.findIndex((c, i) => c === 'b' && mine(i)) + 1 : keyPly[0]); }) : null;
    row.replaceChildren(h('button', { class: 'btn', disabled: !k, onclick: () => show(pv) }, 'Previous'), mid, nx ? btn('Next', () => show(nx, true), true) : btn(endLabel, () => (onEnd ? onEnd() : go('review')), true));
  };
  function show(p, snd) {
    k = p; g = new Chess(k ? hist[k - 1].after : start); const m = hist[k - 1] || null, c = k ? cls[k - 1] : null, me = k > 0 && mine(k - 1); board.last = m; board.mark({}); if (snd && m) sound(m);
    board.badge(m && (me ? 'bgtimx' : 'bx').includes(c) ? [m.to, c, CLS[c][1]] : null);
    if (!k) { board.arrows([]); const a = myAcc(gm); coach.say(nB ? L.sumB : !slips ? (keyPly.length ? L.sumGood : L.gameClean) : gm.res === 'W' ? L.gameW : gm.res === 'D' ? L.gameD : L.sumBad, { kick: a != null ? `Accuracy ${a}%` : 'Your game', right: { W: 'Won', L: 'Lost', D: 'Draw' }[gm.res] }); }
    else {
      const e = err[k], big = e && 'imx'.includes(c), b = an.best[k - 1]; board.arrows(big ? [b && [b.slice(0, 2), b.slice(2, 4), 'g'], e.reply && c !== 'i' && [e.reply.slice(0, 2), e.reply.slice(2, 4), 'r']].filter(Boolean) : moveArrows(g, m, me));
      const loud = big ? c !== 'i' : (me ? 'bg' : 'bx').includes(c); const talk = big ? L.game[e.skill + ':' + e.why] || L.better : loud ? (me ? L.cls : L.clsThem)[c] : describeMove(g, m, me);
      coach.say(talk, { kick: (me ? 'You: ' : 'They: ') + moveLabel(k, m.san), right: h('span', { class: 'cl ' + c }, CLS[c]?.[0] || ''), tone: 'bg'.includes(c) && me ? 'good' : big && c !== 'i' ? 'bad' : '', quiet: !loud });
    }
    tools.replaceChildren(graph(), chips()); nav();
  }
  // Try the position again, right here.
  function retry(e) {
    const id = gm.id + '#' + e.ply; const R = S.review.find((x) => x.id === id) || { id, fen: hist[e.ply - 1].before, best: e.best, bestSan: e.bestSan, played: e.san, ply: e.ply, t: gm.t, k: 0, me: gm.me, skill: e.skill, why: e.why };
    const again = () => { mount(); slot.replaceChildren(board.el); show(e.ply); };
    const v = reviewView(R, { coach, onDone: () => row.replaceChildren(btn('Play on', () => holder.replaceChildren(playOut({ fen: v.fen, side: gm.me }, { onNext: again }))), btn('Back to game', again, true)) });
    slot.replaceChildren(v.board.el); tools.replaceChildren(v.scan); row.replaceChildren(btn('Hint', v.hint), btn('Back to game', again));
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
      kinds.length > 2 ? h('div', { class: 'chips' }, kinds.map(([k, l]) => h('button', { class: 'chip' + (filter === k ? ' on' : ''), 'aria-pressed': String(filter === k), onclick: () => { filter = k; draw(); } }, l))) : null,
      games.length ? list(...games.slice(0, 40).map(gameRow)) : c.user ? h('div', { class: 'card muted' }, 'No games here yet. Play one on Chess.com, then tap Get new games.') : null);
    if (isScanning()) status.textContent = `Looking through your games. ${waiting().length} to go.`; status.hidden = !status.textContent;
  };
  const upd = () => { status.textContent = ''; draw(); }; addEventListener('analyzed', upd); onLeave(() => removeEventListener('analyzed', upd)); draw();
  return page({ title: 'My games', back: 'train' }, holder);
});
// Solve your own mistakes one after another. onEmpty: what to do when none are left.
export function solveRun(holder, { onEach, onEmpty, max = Infinity } = {}) {
  let n = 0; const coach = coachBox(); const slot = h('div', { class: 'bslot' }), tools = h('div', { class: 'tools' }), row = h('div', { class: 'btnrow' }); holder.replaceChildren(frame(coach, slot, tools, row));
  const next = () => {
    const R = n < max ? reviewDue()[0] : null; if (!R) return onEmpty(); n++;
    const v = reviewView(R, { coach, onDone: (ok) => { onEach?.({ ok }); row.replaceChildren(btn('Next', next, true)); } }); slot.replaceChildren(v.board.el); tools.replaceChildren(v.scan);
    row.replaceChildren(btn('Hint', v.hint), btn('Skip', () => { R.due = Date.now() + DAY; R.k = 0; save(); next(); }));
  }; next();
}
route(/^review\/solve$/, () => { const holder = h('div'); setTimeout(() => solveRun(holder, { onEmpty: () => { toast('All fixed for today'); go('review'); } })); return page({ title: 'Your mistakes', back: 'review', large: false, right: voiceBtn() }, holder); });
export { icon };
