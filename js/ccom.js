// Chess.com Published-Data API (read-only, no password). Docs: https://www.chess.com/news/view/published-data-api
// Requests go one at a time (parallel requests can get 429). A finished game can take a while to appear there.
import { h, S, save, sfx, haptic, onLeave } from './core.js';
import { Chess, Board, analyse, sound, moveLabel, scanBar } from './board.js';
import { scanGame, AN_V } from './analyze.js';
import { L } from './coach.js';
import { whyWrong } from './explain.js';
import * as M from './model.js';

const API = 'https://api.chess.com/pub/player/';
const DAY = 864e5;
const C = () => S.ccom;
async function getJSON(url, fresh) { const r = await fetch(url, { headers: { Accept: 'application/json' }, cache: fresh ? 'no-cache' : 'default' }); if (r.status === 404) throw new Error('not found'); if (r.status === 429) throw new Error('busy'); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
export const netError = (e) => (e.message === 'busy' ? 'Chess.com is busy. Try again in a minute.' : /^(HTTP|not found|Failed|NetworkError|Load failed|offline)/.test(e.message) ? 'Could not reach Chess.com.' : e.message);

export async function checkUser(name) {
  const u = name.trim().toLowerCase(); if (!/^[a-z0-9_-]{3,25}$/.test(u)) throw new Error('That does not look like a Chess.com username.');
  try { await getJSON(API + u); } catch (e) { throw new Error(e.message === 'not found' ? 'No Chess.com player with that name.' : netError(e)); }
  const st = await getJSON(API + u + '/stats').catch(() => ({}));
  return { user: u, rapid: st.chess_rapid?.last?.rating ?? null, best: st.chess_rapid?.best?.rating ?? null, record: st.chess_rapid?.record ?? null };
}
const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
export const clsOf = (gm) => gm.cl || 'rapid';
// Analysed with the current rules (older results are redone).
export const fresh = (gm) => gm.an?.v === AN_V;
const isRapid = (g) => clsOf(g) === 'rapid';
// Pull your games: on the first sync the last 6 months, after that only months since the last sync.
// Rapid games drive the rating and the coach. The other speeds are kept too, so any game can be reviewed.
export async function sync({ onStatus } = {}) {
  const c = C(); if (!c.user) throw new Error('No username');
  onStatus?.('Checking Chess.com...');
  const st = await getJSON(API + c.user + '/stats', true).catch(() => null);
  if (st?.chess_rapid) { c.rapid = st.chess_rapid.last?.rating ?? c.rapid; c.best = st.chess_rapid.best?.rating ?? c.best; c.record = st.chess_rapid.record ?? c.record; }
  const { archives = [] } = await getJSON(API + c.user + '/games/archives', true);
  const lastMonth = c.last ? new Date(c.last * 1000) : null;
  const want = archives.filter((u) => { const [y, m] = u.split('/').slice(-2).map(Number); if (!lastMonth) return Date.UTC(y, m, 1) > Date.now() - 200 * DAY; return Date.UTC(y, m, 1) > Date.UTC(lastMonth.getUTCFullYear(), lastMonth.getUTCMonth(), 1); });
  // Games older than the oldest one kept are not added again.
  const oldest = (rapid) => { const l = c.games.filter((x) => isRapid(x) === rapid); return l.length >= (rapid ? 60 : 30) ? l[0].t : 0; };
  let added = 0; const have = new Set(c.games.map((x) => x.id)), seenT = new Set(c.hist.map((x) => x.t)), old = { true: oldest(true), false: oldest(false) };
  for (const [i, url] of want.entries()) {
    onStatus?.(want.length > 1 ? `Loading games ${i + 1} of ${want.length}...` : 'Loading games...');
    const { games = [] } = await getJSON(url, i === want.length - 1);
    for (const gm of games) {
      if (gm.rules !== 'chess' || !gm.end_time || !gm.pgn || have.has(gm.url)) continue; const rapid = gm.time_class === 'rapid';
      const white = gm.white?.username?.toLowerCase() === c.user; const me = white ? gm.white : gm.black; const opp = white ? gm.black : gm.white;
      if (rapid && !seenT.has(gm.end_time)) { c.hist.push({ t: gm.end_time, r: me.rating }); seenT.add(gm.end_time); }
      if (gm.end_time < old[rapid]) continue;
      const res = me.result === 'win' ? 'W' : DRAWS.includes(me.result) ? 'D' : 'L'; const ac = gm.accuracies;
      c.games.push({ id: gm.url, t: gm.end_time, me: white ? 'w' : 'b', my: me.rating, opp: opp.rating, oppName: opp.username, res, tc: gm.time_control, cl: gm.time_class, pgn: gm.pgn, ...(ac ? { acc: [ac.white, ac.black] } : {}) });
      have.add(gm.url); added++;
    }
  }
  c.hist.sort((a, b) => a.t - b.t); trim();
  c.last = Math.max(c.hist.at(-1)?.t || 0, c.games.at(-1)?.t || 0) || c.last || Math.floor(Date.now() / 1000); c.synced = Date.now(); save();
  onStatus?.(added ? `${added} new game${added > 1 ? 's' : ''}.` : 'No new games yet.'); autoAnalyze();
  return added;
}
function trim() { const c = C(); c.games.sort((a, b) => a.t - b.t); c.games = [...c.games.filter(isRapid).slice(-60), ...c.games.filter((g) => !isRapid(g)).slice(-30)].sort((a, b) => a.t - b.t); }
export const rapidNow = () => C().rapid ?? C().hist.at(-1)?.r ?? null;

// Add one game from pasted text (Chess.com: Share, then PGN). Works right after a game, and without an account.
export function readPgn(text) { const g = new Chess(); g.loadPgn(text.trim()); if (g.history().length < 4) throw new Error('short'); return { g, hd: g.getHeaders() }; }
export function addPgn(text, side) {
  const { g, hd } = readPgn(text); const id = /^https?:\/\/\S+$/.test(hd.Link || '') ? hd.Link : 'pgn/p' + [...text].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7).toString(36);
  const old = C().games.find((x) => x.id === id); if (old) return old;
  const r = hd.Result, w = side === 'w'; const res = r === '1/2-1/2' ? 'D' : r === '1-0' ? (w ? 'W' : 'L') : r === '0-1' ? (w ? 'L' : 'W') : g.isCheckmate() ? (g.turn() === side ? 'L' : 'W') : 'D'; const o = w ? 'Black' : 'White', m = w ? 'White' : 'Black';
  const secs = parseInt(hd.TimeControl) || 600; const cl = /\//.test(hd.TimeControl || '') ? 'daily' : secs < 180 ? 'bullet' : secs < 600 ? 'blitz' : 'rapid';
  const t = Date.parse((hd.UTCDate || hd.Date || '').replaceAll('.', '-') + 'T' + (hd.UTCTime || '12:00:00') + 'Z') / 1000 || Math.floor(Date.now() / 1000);
  const gm = { id, t, me: side, my: +hd[m + 'Elo'] || null, opp: +hd[o + 'Elo'] || null, oppName: hd[o] && hd[o] !== '?' ? hd[o] : 'Opponent', res, tc: hd.TimeControl || '600', cl, pgn: text.trim(), pasted: true };
  C().games.push(gm); trim(); if (!C().games.includes(gm)) C().games.unshift(gm); save(); return gm;
}
export const gameKey = (gm) => gm.id.split('/').pop();
export const gameByKey = (k) => C().games.find((g) => gameKey(g) === k);

// ---------- the coach goes through your games ----------
// One job per game, shared by the background queue and the review screen. The background waits while you train or the app is hidden.
const jobs = new Map(); let urgent = null; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function ensure(gm, onProgress) {
  if (fresh(gm)) return Promise.resolve(gm.an);
  let j = jobs.get(gm.id);
  if (!j) {
    j = { subs: new Set() }; jobs.set(gm.id, j);
    const eng = async (...a) => { while (urgent !== gm.id && (document.hidden || document.body.classList.contains('fit'))) await wait(500); return analyse(...a); };
    j.p = scanGame(gm, eng, { onProgress: (i, n) => j.subs.forEach((f) => f(i, n)) }).then((r) => { if (r) store(gm, r); return gm.an; }).finally(() => jobs.delete(gm.id));
  }
  if (onProgress) { j.subs.add(onProgress); urgent = gm.id; onLeave(() => { j.subs.delete(onProgress); if (urgent === gm.id) urgent = null; }); }
  return j.p;
}
function store(gm, r) {
  const c = M.initCoach(S); gm.an = { v: r.v, ev: r.ev, cp: r.cp, cls: r.cls || '-', best: r.best, why: r.why, line: r.line, off: r.off, errors: r.errors.map(({ fen, ...e }) => e) };
  // Every game teaches the coach, except bullet: those mistakes are mostly the clock.
  if (clsOf(gm) !== 'bullet') M.addGame(c, gm.id, { t: gm.t, errors: r.errors, moves: r.moves, line: r.line });
  // Your mistakes become exercises. Ones you never solved are replaced when a game is analysed again; ones you already fixed stay fixed.
  S.review = S.review.filter((x) => x.k || !x.id.startsWith(gm.id + '#'));
  for (const e of r.errors.filter((x) => x.loss >= 10 && x.cp[0] > -500).sort((a, b) => b.loss - a.loss).slice(0, 4)) {
    const id = gm.id + '#' + e.ply; if (S.review.some((x) => x.id === id) || gm.fixed?.includes(e.ply)) continue;
    S.review.push({ id, fen: e.fen, best: e.best, bestSan: e.bestSan, played: e.san, uci: e.uci, line: e.line, theirs: e.theirs, reply: e.reply, cp: e.cp, opp: gm.oppName, ply: e.ply, url: gm.id, t: gm.t, due: Date.now(), k: 0, me: gm.me, skill: e.skill, why: e.why });
  }
  if (S.review.length > 60) S.review = S.review.sort((a, b) => b.t - a.t).slice(0, 60);
  gm.done = true; save(); dispatchEvent(new CustomEvent('analyzed', { detail: gm }));
}
let running = false;
export const waiting = () => C().games.filter((g) => clsOf(g) !== 'bullet' && !fresh(g)).slice(-20).filter((g) => g.t * 1000 > Date.now() - 90 * DAY).reverse();
export async function autoAnalyze(max = 6) {
  if (running || S.auto === false) return; running = true;
  try { await wait(1500); for (let n = 0; n < max; n++) { const gm = waiting()[0]; if (!gm) break; await ensure(gm); } }
  catch (e) { console.warn('auto analysis stopped', e); } finally { running = false; }
}
export const isScanning = () => running && waiting().length > 0;
export const reviewDue = () => S.review.filter((r) => r.due <= Date.now()).sort((a, b) => a.due - b.due);
export const latestGame = () => C().games.filter((g) => fresh(g) && g.an.cls.length > 9 && clsOf(g) !== 'bullet').at(-1) || null;

// One position from your own game: find something better. Any move within 5 points of the best counts.
export function reviewView(R, { onDone, coach } = {}) {
  const g = new Chess(R.fen); let finished = false, missed = false, checking = false, help = 0; const when = R.t ? new Date(R.t * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
  coach.say(L.review, { kick: 'You played ' + moveLabel(R.ply, R.played) + (R.opp ? ' vs ' + R.opp : ''), right: when });
  const board = Board({ game: () => g, orient: R.me, canMove: (c) => !finished && !checking && c === R.me, onMove: async (mv) => {
    const t = new Chess(g.fen()); let m; try { m = t.move(mv); } catch { return board.draw(); }
    let ok = m.from + m.to === R.best.slice(0, 4) || t.isCheckmate();
    if (!ok && m.san !== R.played) { checking = true; coach.set('Checking...'); const a0 = await analyse(R.fen, 11), a1 = await analyse(t.fen(), 11); ok = M.lossOf(a0.score, -a1.score) <= 5; checking = false; if (!board.el.isConnected || finished) return; }
    if (ok) { g.move(mv); board.last = m; sound(m); board.arrows([]); bar.refresh(); finished = true; haptic([40, 40, 80]); sfx.win(); done(m.san); }
    else { missed = true; sfx.bad(); haptic([30, 40, 30]); board.mark({ [mv.to]: 'bad' }); setTimeout(() => board.mark({}), 600); coach.say(L.reviewNo, { kick: m.san, tone: 'bad' }); }
  } });
  const bar = scanBar(board, () => g);
  const done = (san) => {
    const first = !missed; if (first) { R.k++; if (R.k >= 3) { S.review = S.review.filter((x) => x !== R); const gm = C().games.find((x) => x.id === R.url); if (gm) (gm.fixed ||= []).push(R.ply); } else R.due = Date.now() + [3, 10][R.k - 1] * DAY; } else { R.k = 0; R.due = Date.now() + DAY; }
    if (R.skill) M.update(M.initCoach(S), R.skill, 1000, first, { w: .5 }); save(); const w = R.uci && R.cp ? whyWrong({ ...R, san: R.played }, R.fen) : null;
    coach.say(w ? w.good : L.reviewOk, { voice: L.reviewOk, kick: san, right: san === R.bestSan ? 'Best move' : 'Best: ' + R.bestSan, tone: 'good' }); onDone?.(first);
  };
  return { board, scan: bar.el, get fen() { return g.fen(); }, hint: () => { if (finished) return; missed = true; help++; if (help === 1) { coach.say(L.hintPiece); board.mark({ [R.best.slice(0, 2)]: 'hint' }); } else { coach.say(L.shown); board.arrows([[R.best.slice(0, 2), R.best.slice(2, 4), 'g']]); } } };
}

// points: [{t (ms), r}]. Plain SVG line chart. Your line and the goal line carry their own labels, so no legend is needed.
export function ratingChart(points, { target, start, end, height = 170 } = {}) {
  if (!points.length) return h('p', { class: 'muted', style: { margin: 0 } }, 'No rapid games yet.');
  const W = 340, H = height, P = 34;
  const t0 = Math.min(points[0].t, start?.t ?? Infinity), t1 = Math.max(points.at(-1).t, end?.t ?? 0, t0 + DAY);
  const rs = points.map((p) => p.r).concat(target ? [target] : [], start ? [start.r] : []);
  const r0 = Math.floor((Math.min(...rs) - 50) / 100) * 100, r1 = Math.ceil((Math.max(...rs) + 50) / 100) * 100;
  const x = (t) => P + (t - t0) / (t1 - t0) * (W - P - 8), y = (r) => 8 + (r1 - r) / (r1 - r0) * (H - 30);
  const step = (r1 - r0) > 800 ? 400 : (r1 - r0) > 400 ? 200 : 100; const T = (a, w, tx) => `<text ${a} font-size="12" font-weight="${w}">${tx}</text>`;
  const grid = []; for (let r = r0; r <= r1; r += step) grid.push(`<line x1="${P}" x2="${W - 8}" y1="${y(r)}" y2="${y(r)}" stroke="#E6EAEE"/>` + T(`x="${P - 5}" y="${y(r) + 4}" text-anchor="end" fill="#555E6A"`, 600, r));
  const path = points.map((p, i) => (i ? 'L' : 'M') + x(p.t).toFixed(1) + ' ' + y(p.r).toFixed(1)).join(' ');
  const tl = target && start && end ? `<line x1="${x(start.t)}" y1="${y(start.r)}" x2="${x(end.t)}" y2="${y(target)}" stroke="#8A939D" stroke-dasharray="4 4" stroke-width="1.5"/>` + T(`x="${W - 14}" y="${y(target) - 7}" text-anchor="end" fill="#555E6A" stroke="#fff" stroke-width="4" paint-order="stroke"`, 700, 'Goal ' + target) : '';
  const last = points.at(-1); const md = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); const lx = x(last.t), end2 = lx > W - 60;
  const xl = T(`x="${P}" y="${H - 4}" fill="#555E6A"`, 600, md(t0)) + T(`x="${W - 8}" y="${H - 4}" text-anchor="end" fill="#555E6A"`, 600, md(t1));
  const now = T(`x="${end2 ? lx + 4 : lx + 9}" y="${y(last.r) + (end2 ? -10 : 5)}" text-anchor="${end2 ? 'end' : 'start'}" fill="#14130F" stroke="#fff" stroke-width="4" paint-order="stroke"`, 800, 'You ' + last.r);
  return h('div', { html: `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Rating over time, now ${last.r}">${grid.join('')}${xl}${tl}<path d="${path}" fill="none" stroke="#14130F" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${lx}" cy="${y(last.r)}" r="4" fill="#14130F"/>${now}</svg>` });
}
