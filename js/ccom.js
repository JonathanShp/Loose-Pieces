// Chess.com Published-Data API (read-only, no password). Docs: https://www.chess.com/news/view/published-data-api
// Requests go one at a time (parallel requests can get 429). Data on Chess.com refreshes up to every 12-24 hours.
import { h, S, save, route, page, group, row, sec, toast, sfx, haptic, todayKey } from './core.js';
import { Chess, Board, analyse, uciMove, sanOf, sound, moveLabel } from './board.js';

const API = 'https://api.chess.com/pub/player/';
const DAY = 864e5;
const C = () => S.ccom;
async function getJSON(url) { const r = await fetch(url, { headers: { Accept: 'application/json' } }); if (r.status === 404) throw new Error('not found'); if (r.status === 429) throw new Error('busy'); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }

export async function checkUser(name) {
  const u = name.trim().toLowerCase(); if (!/^[a-z0-9_-]{3,25}$/.test(u)) throw new Error('That does not look like a Chess.com username.');
  try { await getJSON(API + u); } catch (e) { throw new Error(e.message === 'not found' ? 'No Chess.com player with that name.' : e.message === 'busy' ? 'Chess.com is busy. Try again in a minute.' : 'Could not reach Chess.com. Check the connection.'); }
  const st = await getJSON(API + u + '/stats').catch(() => ({}));
  return { user: u, rapid: st.chess_rapid?.last?.rating ?? null, best: st.chess_rapid?.best?.rating ?? null, record: st.chess_rapid?.record ?? null };
}

// Pull rapid games: on the first sync the last 6 months, after that only months since the last sync.
export async function sync({ onStatus } = {}) {
  const c = C(); if (!c.user) throw new Error('No username');
  onStatus?.('Checking Chess.com...');
  const st = await getJSON(API + c.user + '/stats').catch(() => null);
  if (st?.chess_rapid) { c.rapid = st.chess_rapid.last?.rating ?? c.rapid; c.best = st.chess_rapid.best?.rating ?? c.best; c.record = st.chess_rapid.record ?? c.record; }
  const { archives = [] } = await getJSON(API + c.user + '/games/archives');
  const lastMonth = c.last ? new Date(c.last * 1000) : null;
  const want = archives.filter((u) => { const [y, m] = u.split('/').slice(-2).map(Number); if (!lastMonth) return Date.UTC(y, m, 1) > Date.now() - 200 * DAY; return Date.UTC(y, m, 1) > Date.UTC(lastMonth.getUTCFullYear(), lastMonth.getUTCMonth(), 1); });
  let added = 0;
  for (const [i, url] of want.entries()) {
    onStatus?.(`Loading games ${i + 1} of ${want.length}...`);
    const { games = [] } = await getJSON(url);
    for (const gm of games) {
      if (gm.time_class !== 'rapid' || gm.rules !== 'chess' || !gm.end_time) continue;
      if (c.games.some((x) => x.id === gm.url) || (c.hist.some((x) => x.t === gm.end_time))) continue;
      const white = gm.white?.username?.toLowerCase() === c.user; const me = white ? gm.white : gm.black; const opp = white ? gm.black : gm.white;
      const res = me.result === 'win' ? 'W' : ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'].includes(me.result) ? 'D' : 'L';
      c.hist.push({ t: gm.end_time, r: me.rating });
      c.games.push({ id: gm.url, t: gm.end_time, me: white ? 'w' : 'b', my: me.rating, opp: opp.rating, oppName: opp.username, res, how: (res === 'W' ? opp.result : me.result), tc: gm.time_control, pgn: gm.pgn, rated: gm.rated });
      added++;
    }
  }
  c.hist.sort((a, b) => a.t - b.t); c.games.sort((a, b) => a.t - b.t);
  if (c.games.length > 60) { c.games = c.games.slice(-60); }
  c.last = c.hist.at(-1)?.t || c.last || Math.floor(Date.now() / 1000); c.synced = Date.now(); save();
  onStatus?.(added ? `${added} new rapid game${added > 1 ? 's' : ''}.` : 'No new rapid games.');
  return added;
}
export const rapidNow = () => C().rapid ?? C().hist.at(-1)?.r ?? null;

// ---------- turn mistakes into review positions ----------
// Engine looks at your moves only (depth 10). A move that loses 1.5 pawns or more, while the game was still
// undecided, becomes a position to solve. Same thresholds as Starboard's review screen.
export async function analyzeGame(gm, onProgress) {
  const g = new Chess(); try { g.loadPgn(gm.pgn); } catch { gm.done = true; save(); return 0; }
  const hist = g.history({ verbose: true }); const start = g.getHeaders().FEN || new Chess().fen();
  const fens = [start, ...hist.map((m) => m.after)];
  let found = 0;
  for (let i = 0; i < hist.length; i++) {
    if (hist[i].color !== gm.me) continue;
    onProgress?.(i + 1, hist.length);
    const a0 = await analyse(fens[i], 10); const a1 = await analyse(fens[i + 1], 10);
    const before = a0.score, after = -a1.score, loss = before - after;
    if (loss < 150 || before < -500 || (before > 600 && after > 300) || hist[i].lan === a0.best) continue;
    const id = gm.id + '#' + (i + 1);
    if (S.review.some((r) => r.id === id)) continue;
    S.review.push({ id, fen: fens[i], best: a0.best, bestSan: sanOf(fens[i], a0.best), played: hist[i].san, loss, ply: i + 1, url: gm.id, t: gm.t, due: Date.now(), k: 0, me: gm.me });
    found++;
  }
  gm.done = true; gm.found = found; save();
  return found;
}
export const reviewDue = () => S.review.filter((r) => r.due <= Date.now()).sort((a, b) => a.due - b.due);
export const unanalyzed = () => C().games.filter((g) => !g.done).slice(-5).reverse();

// One review position: "you played X here; find something better". Any move within 0.5 pawns of the best counts.
export function reviewView(R, { onDone } = {}) {
  const g = new Chess(R.fen); let finished = false, missed = false, checking = false;
  const msg = h('div', { class: 'card', style: { minHeight: 70 } }, h('b', null, `From your game, ${new Date(R.t * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`), h('div', { class: 'muted' }, `You played ${moveLabel(R.ply, R.played)} here, which ${R.loss >= 5000 ? 'let them force mate' : `lost about ${(R.loss / 100).toFixed(1)} pawns`}. Find a better move.`));
  const board = Board({ game: () => g, orient: R.me, canMove: (c) => !finished && !checking && c === R.me, onMove: async (mv) => {
    const t = new Chess(g.fen()); let m; try { m = t.move(mv); } catch { return board.draw(); }
    let ok = m.from + m.to === R.best.slice(0, 4);
    if (!ok) { checking = true; msg.replaceChildren(h('b', null, 'Checking that move...')); const a0 = await analyse(R.fen, 10); const a1 = await analyse(t.fen(), 10); ok = a0.score - -a1.score <= 50 || t.isCheckmate(); checking = false; if (!board.el.isConnected || finished) return; }
    if (ok) { g.move(mv); board.last = m; sound(m); board.draw(); finished = true; haptic([40, 40, 80]); sfx.win(); done(true, m.san); }
    else { missed = true; sfx.bad(); haptic([30, 40, 30]); board.mark({ [mv.to]: 'bad' }); setTimeout(() => board.mark({}), 600); msg.replaceChildren(h('b', { style: { color: 'var(--bad)' } }, `${m.san} is not better`), h('div', { class: 'muted' }, 'Look for checks, captures and threats, yours and theirs.')); }
  } });
  const done = (ok, san) => { const first = !missed; if (first) { R.k++; if (R.k >= 3) S.review = S.review.filter((x) => x !== R); else R.due = Date.now() + [3, 10][R.k - 1] * DAY; } else { R.k = 0; R.due = Date.now() + DAY; } save();
    msg.replaceChildren(h('b', { style: { color: first ? 'var(--good)' : 'var(--warn)' } }, first ? 'Good: ' + san : 'Found it: ' + san), h('div', { class: 'muted' }, `The engine move was ${R.bestSan}. `, h('a', { href: R.url, target: '_blank', rel: 'noopener' }, 'Open the game on Chess.com'))); onDone?.(first); };
  const show = () => { if (finished) return; missed = true; board.mark({ [R.best.slice(0, 2)]: 'hint', [R.best.slice(2, 4)]: 'hint' }); };
  return { board, msg, show, hint: () => { if (finished) return; missed = true; board.mark({ [R.best.slice(0, 2)]: 'hint' }); } };
}

// ---------- screens ----------
export function ratingChart(points, { target, start, end, height = 170 } = {}) {
  // points: [{t (ms), r}]. Plain SVG line chart; the target line runs from the start rating to the goal.
  if (!points.length) return h('div', { class: 'empty' }, 'No rapid games yet.');
  const W = 340, H = height, P = 30;
  const t0 = Math.min(points[0].t, start?.t ?? Infinity), t1 = Math.max(points.at(-1).t, end?.t ?? 0, t0 + DAY);
  const rs = points.map((p) => p.r).concat(target ? [target] : [], start ? [start.r] : []);
  const r0 = Math.floor((Math.min(...rs) - 50) / 100) * 100, r1 = Math.ceil((Math.max(...rs) + 50) / 100) * 100;
  const x = (t) => P + (t - t0) / (t1 - t0) * (W - P - 8), y = (r) => 8 + (r1 - r) / (r1 - r0) * (H - 28);
  const step = (r1 - r0) > 800 ? 400 : (r1 - r0) > 400 ? 200 : 100;
  const grid = []; for (let r = r0; r <= r1; r += step) grid.push(`<line x1="${P}" x2="${W - 8}" y1="${y(r)}" y2="${y(r)}" stroke="#E6EAEE"/><text x="${P - 4}" y="${y(r) + 4}" text-anchor="end" font-size="11" fill="#6B7480">${r}</text>`);
  const path = points.map((p, i) => (i ? 'L' : 'M') + x(p.t).toFixed(1) + ' ' + y(p.r).toFixed(1)).join(' ');
  const tl = target && start && end ? `<line x1="${x(start.t)}" y1="${y(start.r)}" x2="${x(end.t)}" y2="${y(target)}" stroke="#98A1AB" stroke-dasharray="4 4" stroke-width="1.5"/>` : '';
  const last = points.at(-1);
  const md = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const xl = `<text x="${P}" y="${H - 3}" font-size="11" fill="#6B7480">${md(t0)}</text><text x="${W - 8}" y="${H - 3}" text-anchor="end" font-size="11" fill="#6B7480">${md(t1)}</text>`;
  const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Rating over time">${grid.join('')}${xl}${tl}<path d="${path}" fill="none" stroke="#14130F" stroke-width="2"/><circle cx="${x(last.t)}" cy="${y(last.r)}" r="3.5" fill="#14130F"/></svg>`;
  return h('div', { html: svg });
}
route(/^review$/, () => {
  const c = C(); const holder = h('div'); const status = h('p', { class: 'small muted', style: { margin: '0 2px' } });
  const draw = () => {
    const due = reviewDue(); const todo = unanalyzed();
    holder.replaceChildren(
      !c.user ? h('div', { class: 'card stack' }, h('b', null, 'Connect your Chess.com account'), h('p', { class: 'muted', style: { margin: 0 } }, 'Add your username in Settings. No password: the app reads your public games only.'), h('a', { class: 'btn primary', href: '#/settings' }, 'Open Settings')) : null,
      c.user ? h('div', { class: 'btnrow' }, h('button', { class: due.length ? 'btn' : 'btn primary', onclick: async (e) => { e.currentTarget.disabled = true; try { await sync({ onStatus: (s) => status.textContent = s }); } catch (err) { status.textContent = err.message === 'busy' ? 'Chess.com is busy. Try again in a minute.' : 'Could not reach Chess.com. Check the connection.'; } draw(); } }, 'Sync games'), due.length ? h('a', { class: 'btn primary', href: '#/review/solve' }, `Solve ${due.length}`) : null) : null,
      status,
      c.user && !c.games.length ? h('div', { class: 'card stack' }, h('b', null, 'No rapid games here yet'), h('p', { class: 'muted', style: { margin: 0 } }, 'Play a rapid game on Chess.com (15|10 is ideal), then tap Sync games. Chess.com can take a few hours to publish a finished game.')) : null,
      c.user && c.games.length && !due.length && !todo.length ? h('div', { class: 'card small muted' }, 'All caught up: every recent game is checked and no mistakes are waiting.') : null,
      todo.length ? [sec('Not analyzed yet'), group(...todo.map((gm) => row({ icon: 'search', title: `${gm.res === 'W' ? 'Win' : gm.res === 'D' ? 'Draw' : 'Loss'} vs ${gm.oppName} (${gm.opp})`, sub: new Date(gm.t * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' · tap to find your mistakes', onclick: async (e) => { const el = e.currentTarget.querySelector('.t span'); const n = await analyzeGame(gm, (i, nn) => { el.textContent = `Analyzing move ${Math.ceil(i / 2)} of ${Math.ceil(nn / 2)}...`; }); toast(n ? `${n} mistake${n > 1 ? 's' : ''} added to review` : 'No big mistakes found'); draw(); } })))] : null,
      c.games.length ? [sec('Recent rapid games'), group(...c.games.slice(-8).reverse().map((gm) => row({ icon: gm.res === 'W' ? 'star' : gm.res === 'D' ? 'flip' : 'x', tone: gm.res === 'W' ? 'g' : gm.res === 'D' ? 's' : 'c', title: `${gm.res === 'W' ? 'Win' : gm.res === 'D' ? 'Draw' : 'Loss'} vs ${gm.oppName}`, sub: `${new Date(gm.t * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · you ${gm.my}, them ${gm.opp}` + (gm.done ? ` · ${gm.found || 0} to review` : ''), href: gm.id })))] : null);
  };
  draw();
  return page({ title: 'My games', sub: 'Your Chess.com rapid games, checked by Stockfish on this phone. Real mistakes become puzzles.', back: 'train' }, h('div', { class: 'stack' }, holder));
});
route(/^review\/solve$/, () => {
  const holder = h('div');
  let cur = null;
  const next = () => { if (cur && cur.due <= Date.now()) { cur.due = Date.now() + DAY; cur.k = 0; save(); } // skipped without solving: back tomorrow
    const R = cur = reviewDue()[0]; if (!R) { holder.replaceChildren(h('div', { class: 'empty' }, 'Nothing due. Sync and analyze new games on the My games screen.')); return; }
    const v = reviewView(R, { onDone: () => { } });
    holder.replaceChildren(h('div', { class: 'stack', style: { gap: 10 } }, v.board.el, v.msg, h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: v.hint }, 'Hint'), h('button', { class: 'btn', onclick: v.show }, 'Show'), h('button', { class: 'btn primary', onclick: next }, 'Next')))); };
  next();
  return page({ title: 'Your mistakes', back: 'review', large: false }, holder);
});
export { todayKey };
