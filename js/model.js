// The coach's brain. Pure functions over a state object (no DOM), so it can be tested with simulated players.
// Three parts: a skill model (what you can do), game evidence (what costs you points), a scheduler (what to do next).
//
// Sources for the parts that are not judgement:
// - Win% curve and the 5/10/15 point thresholds: Lichess (scalachess eval.scala, lila Advice.scala).
// - Labelled puzzles count less (the label is a hint): Lichess PuzzleFinisher.scala.
// - Shared level plus per-skill offsets with shrinking variance: Glicko (glicko.net) and Pelanek 2016 (Elo in adaptive education).
// - Mixed practice beats blocked practice when ideas look alike: Brunmair & Richter 2019.
// - Players who think longer blunder more, so time alone is never called a mistake: Anderson, Kleinberg & Mullainathan 2016.
// The importance table and the pacing constants are coaching judgement, kept in CFG.
export const CFG = { G0: 1000, VG0: 250 ** 2, V0: 120 ** 2, NOISE: 80 ** 2, VGmin: 40 ** 2, Vmin: 60 ** 2, driftG: 100, driftS: 225, pseudo: 5, gameHalf: 12, dayHalf: 90, gapDiv: 200, cap: .25, floor: .02 };
const Q = Math.log(10) / 400; const DAY = 864e5;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// id: [name, short, day type, puzzle themes, importance below 1000, 1000-1400, 1400-1800]
export const SKILLS = {
  hang: ['Keeping pieces safe', 'Safety', 'tactics', [], 24, 16, 9],
  free: ['Taking free pieces', 'Free pieces', 'tactics', ['hangingPiece'], 14, 9, 5],
  threat: ['Seeing their threats', 'Threats', 'tactics', ['defensiveMove'], 16, 14, 11],
  fork: ['Forks', 'Forks', 'tactics', ['fork'], 9, 9, 7],
  pin: ['Pins and skewers', 'Pins', 'tactics', ['pin', 'skewer', 'xRayAttack'], 5, 7, 7],
  disc: ['Discovered attacks', 'Discoveries', 'tactics', ['discoveredAttack', 'discoveredCheck', 'doubleCheck'], 2, 4, 5],
  remove: ['Removing defenders', 'Defenders', 'tactics', ['capturingDefender', 'deflection', 'attraction', 'trappedPiece', 'interference', 'clearance'], 2, 4, 6],
  mate: ['Checkmates', 'Mates', 'tactics', ['mateIn1', 'mateIn2', 'backRankMate', 'smotheredMate', 'anastasiaMate', 'arabianMate', 'bodenMate', 'hookMate'], 9, 8, 6],
  calc: ['Calculating ahead', 'Calculation', 'tactics', ['mateIn3', 'intermezzo', 'quietMove', 'sacrifice'], 4, 8, 14],
  king: ['Attacking the king', 'King attack', 'tactics', ['kingsideAttack', 'exposedKing', 'attackingF2F7'], 3, 5, 7],
  pawnE: ['Pawn endings', 'Pawn endings', 'endgames', ['pawnEndgame', 'zugzwang', 'promotion', 'advancedPawn'], 2, 3, 5],
  rookE: ['Rook endings', 'Rook endings', 'endgames', ['rookEndgame', 'queenEndgame'], 1, 2, 5],
  conv: ['Winning won games', 'Converting', 'endgames', ['endgame'], 5, 5, 5],
  open: ['Openings', 'Openings', 'openings', ['opening'], 4, 6, 8],
};
export const IDS = Object.keys(SKILLS);
export const TACTICAL = IDS.filter((s) => SKILLS[s][2] === 'tactics');
export const ENDSK = IDS.filter((s) => SKILLS[s][2] === 'endgames');
export const skillName = (s) => SKILLS[s]?.[0] || s;

// ---------- state ----------
export function initCoach(S) {
  const c = (S.coach ||= {});
  c.G ??= S.pz?.r || CFG.G0; c.VG ??= S.pz?.n > 60 ? 100 ** 2 : CFG.VG0; c.sk ||= {}; c.games ||= {}; c.credit ||= {}; c.debt ||= {}; c.n ??= 0;
  for (const s of IDS) { c.sk[s] ||= { d: 0, V: CFG.V0, n: 0 }; c.debt[s] ??= 0; }
  for (const d of Object.keys(BASE)) c.credit[d] ??= 0;
  return c;
}
// Uncertainty grows while you are away; the ratings themselves do not move.
export function ageTo(c, now) {
  const day = Math.floor(now / DAY); const gone = c.aged == null ? 0 : Math.max(0, day - c.aged); c.aged = day; if (!gone) return;
  c.VG = Math.min(CFG.VG0, c.VG + CFG.driftG * gone); for (const s of IDS) c.sk[s].V = Math.min(CFG.V0, c.sk[s].V + CFG.driftS * gone);
}
export const theta = (c, s) => c.G + (c.sk[s]?.d || 0);
export const known = (c, s) => Math.sqrt(c.sk[s].V) < 90;

// ---------- 1. skill model ----------
// One item = one update of the shared level and of ONE skill. `guess` is the chance of being right by luck (.5 for yes/no items).
export function update(c, s, b, ok, { w = 1, guess = 0 } = {}) {
  if (!w || !c.sk[s]) return; const k = c.sk[s]; const th = c.G + k.d; const y = ok ? 1 : 0;
  const E = 1 / (1 + 10 ** ((b - th) / 400)); let grad, I;
  if (guess) { const P = guess + (1 - guess) * E; grad = (y - P) * (P - guess) / (P * (1 - guess)); I = Q * Q * (1 - P) * (P - guess) ** 2 / (P * (1 - guess) ** 2); }
  else { grad = y - E; I = Q * Q * E * (1 - E); }
  const D = 1 + I * (c.VG + k.V + CFG.NOISE);
  const dG = c.VG * Q * w * grad / D, dS = k.V * Q * w * grad / D;
  c.VG = Math.max(CFG.VGmin, c.VG - w * I * c.VG ** 2 / D); k.V = Math.max(CFG.Vmin, k.V - w * I * k.V ** 2 / D);
  c.G = clamp(c.G + dG, 300, 2600); k.d = clamp(k.d + dS, -500, 500); k.n++; c.n++;
}
// How much a puzzle result counts, given what the screen gave away (Lichess weights).
export const OBVIOUS = new Set(['mateIn1', 'mateIn2', 'mateIn3', 'backRankMate', 'smotheredMate', 'pawnEndgame', 'rookEndgame', 'queenEndgame', 'endgame', 'opening', 'promotion', 'doubleCheck']);
export const weightFor = (theme, ok) => (!theme ? 1 : OBVIOUS.has(theme) ? (ok ? .1 : .4) : (ok ? .2 : .7));
// The one skill a puzzle is really about: the most specific tag wins.
const ORDER = ['mate', 'fork', 'disc', 'pin', 'remove', 'threat', 'pawnE', 'rookE', 'calc', 'free', 'king', 'conv'];
export function skillOf(themes) { for (const s of ORDER) if (SKILLS[s][3].some((t) => themes.includes(t))) return s; return 'calc'; }

// Difficulty: a mix of easy, medium and stretch items that averages about 79% success, and reacts to the last few answers.
export const ratingFor = (th, p) => th - 400 * Math.log10(p / (1 - p));
export function targetP(run, rnd = Math.random()) {
  const l = run.slice(-4);
  if (l.length >= 2 && !l.at(-1) && !l.at(-2)) return .92;
  if (l.length >= 4 && l.every(Boolean)) return .62;
  return rnd < .2 ? .92 : rnd < .8 ? .8 : .62;
}

// ---------- 2. evidence from your own games ----------
// Expected score in percent from an engine score in centipawns (Lichess curve). Mate scores are clamped.
export const winPct = (cp) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamp(cp, -1000, 1000))) - 1);
// Loss in Win% points, with the Lichess rules for mates. before/after are from the mover's side; |score| >= 9000 is a mate.
export function lossOf(before, after) {
  const mb = Math.abs(before) >= 9000, ma = Math.abs(after) >= 9000;
  if (!mb && ma && after < 0) return before < -999 ? 5 : before < -700 ? 10 : Math.max(15, winPct(before) - winPct(after));
  if (mb && before > 0 && !(ma && after > 0)) return after > 999 ? 5 : after > 700 ? 10 : Math.max(15, winPct(before) - winPct(after));
  if (mb && ma && Math.sign(before) === Math.sign(after)) return 0;
  return Math.max(0, winPct(before) - winPct(after));
}
export const severity = (loss) => (loss >= 15 ? 'blunder' : loss >= 10 ? 'mistake' : loss >= 5 ? 'inaccuracy' : null);
// One analysed game: loss per skill, capped so one collapse cannot rewrite the plan. Same id twice changes nothing.
export function addGame(c, id, { t, errors, moves, line = null }) {
  if (moves < 10) return; const loss = {};
  for (const e of errors) if (e.loss >= 5) loss[e.skill] = Math.min(40, (loss[e.skill] || 0) + e.loss);
  const n = {}; for (const e of errors) if (e.loss >= 10) n[e.skill] = (n[e.skill] || 0) + 1;
  c.games[id] = { t, loss, n, moves, line, rush: errors.filter((e) => e.rushed).length, late: errors.filter((e) => e.low).length, thrown: errors.some((e) => e.thrown) ? 1 : 0, open: errors.filter((e) => e.ply <= 24).reduce((a, e) => a + e.loss, 0) };
  if (Object.keys(c.games).length <= 12) c.piDay = c.pi = null; // the first games may change the plan at once, later ones move it gently
  const ids = Object.keys(c.games).sort((a, b) => c.games[b].t - c.games[a].t); for (const x of ids.slice(80)) delete c.games[x];
}
export const gamesNew = (c) => Object.values(c.games).sort((a, b) => b.t - a.t);
// Importance of each skill at a rating, smooth between the bands.
export function prior(rating) {
  const x = rating ?? 850; const out = {}; let sum = 0;
  for (const s of IDS) { const [, , , , a, b, d] = SKILLS[s]; out[s] = x <= 850 ? a : x <= 1200 ? a + (b - a) * (x - 850) / 350 : x <= 1600 ? b + (d - b) * (x - 1200) / 400 : d; sum += out[s]; }
  for (const s of IDS) out[s] = out[s] * 100 / sum; return out;
}
// Share of your losses per skill: your games, pulled toward the table until there are enough of them.
export function lossShare(c, rating, now = Date.now()) {
  const pr = prior(rating); const top = IDS.reduce((o, s) => (o[s] = CFG.pseudo * pr[s], o), {}); let W = CFG.pseudo;
  gamesNew(c).forEach((g, i) => { const tot = Object.values(g.loss).reduce((a, b) => a + b, 0); if (tot < 10) return; const w = .5 ** (i / CFG.gameHalf) * .5 ** (Math.max(0, now - g.t * 1000) / DAY / CFG.dayHalf); W += w; for (const s of IDS) top[s] += w * 100 * (g.loss[s] || 0) / tot; });
  for (const s of IDS) top[s] /= W; return top;
}

// ---------- 3. what to do next ----------
export const gap = (c, s) => clamp(1 - c.sk[s].d / CFG.gapDiv, .5, 2);
// Share of practice each skill gets: what it costs you in games, times how far behind it is. Floors and a cap keep it varied.
export function shares(c, rating, now = Date.now()) {
  const L = lossShare(c, rating, now); const need = {}; let sum = 0;
  for (const s of IDS) { need[s] = L[s] * gap(c, s) * ((c.rest?.[s] || 0) > now ? .5 : 1) * (graduated(c, s) ? .3 : 1); sum += need[s]; }
  const out = {}; for (const s of IDS) out[s] = CFG.floor + (1 - CFG.floor * IDS.length) * need[s] / sum;
  for (let k = 0; k < 6; k++) { const over = IDS.filter((s) => out[s] > CFG.cap + 1e-9); if (!over.length) break; let ex = 0; for (const s of over) { ex += out[s] - CFG.cap; out[s] = CFG.cap; } const rest = IDS.filter((s) => out[s] < CFG.cap - 1e-9); const rs = rest.reduce((a, s) => a + out[s], 0); for (const s of rest) out[s] += ex * out[s] / rs; }
  return out;
}
export const graduated = (c, s) => c.sk[s].d > 75 && known(c, s) && errorTrend(c, s).better;
// Recomputed once a day and moved gently, so one bad evening does not flip the plan.
export function dailyShares(c, rating, now = Date.now()) {
  const day = Math.floor(now / DAY); if (c.pi && c.piDay === day) return c.pi; const fresh = shares(c, rating, now);
  if (c.pi) { let sum = 0; for (const s of IDS) { fresh[s] = clamp(fresh[s], c.pi[s] * .8, c.pi[s] * 1.2); sum += fresh[s]; } for (const s of IDS) fresh[s] /= sum; }
  c.pi = fresh; c.piDay = day; return fresh;
}
// Focus skill for a session, by debt: every skill earns its share, the most owed one is served and pays for it.
export function pickFocus(c, pi, pool = TACTICAL) { return [...pool].filter((s) => s !== c.lastFocus || pool.length === 1).sort((a, b) => (c.debt[b] + pi[b] * 5) - (c.debt[a] + pi[a] * 5))[0]; }
export function chargeFocus(c, pi, s) { for (const x of IDS) c.debt[x] = clamp(c.debt[x] + 10 * pi[x], -10, 10); c.debt[s] = clamp(c.debt[s] - 5, -10, 10); c.lastFocus = s; }
export function pickMixed(c, pool = TACTICAL) { const s = [...pool].sort((a, b) => c.debt[b] - c.debt[a])[0]; c.debt[s] = clamp(c.debt[s] - 1, -10, 10); return s; }
// The most uncertain skill gets one probe question per session.
export const probe = (c, pool = TACTICAL) => [...pool].sort((a, b) => c.sk[b].V - c.sk[a].V)[0];

// Day topics. Base mix per week: tactics 3, openings 2, endgames 1, own games 1 (your choice), stretched by need up to 1.5x.
export const BASE = { tactics: 3, openings: 2, endgames: 1, games: 1 };
export function dayWeights(c, rating, reviewCount = 3, now = Date.now()) {
  const L = lossShare(c, rating, now), P = prior(rating); const need = {};
  for (const d of ['tactics', 'openings', 'endgames']) { const ss = IDS.filter((s) => SKILLS[s][2] === d); need[d] = ss.reduce((a, s) => a + L[s] * gap(c, s), 0) / ss.reduce((a, s) => a + P[s], 0); }
  need.games = clamp(.7 + reviewCount * .1, .7, 1.5); const w = {}; let sum = 0;
  for (const d in BASE) { w[d] = BASE[d] * clamp(need[d], .67, 1.5); sum += w[d]; } for (const d in w) w[d] /= sum; return w;
}
export const nextDay = (credit, w) => Object.keys(BASE).sort((a, b) => (credit[b] + w[b]) - (credit[a] + w[a]) || BASE[b] - BASE[a])[0];
export function serveDay(credit, w, d) { for (const x in BASE) credit[x] = clamp((credit[x] || 0) + w[x], -3, 3); credit[d] -= 1; }
export function forecast(c, w, n, first) { const cr = { ...c.credit }; const out = []; for (let i = 0; i < n; i++) { const d = i === 0 && first ? first : nextDay(cr, w); serveDay(cr, w, d); out.push(d); } return out; }

// ---------- 4. what the coach notices ----------
// Errors per game for a skill: the last 10 games against the 10 before, with pseudo-counts so tiny samples say nothing.
export function errorTrend(c, s) { const g = gamesNew(c); const r = (a) => a.reduce((x, y) => x + (y.n?.[s] || 0), 0) / Math.max(1, a.length); const A = g.slice(0, 10), B = g.slice(10, 20); return { now: r(A), before: B.length ? r(B) : null, better: B.length >= 5 && r(A) < r(B) * .85, worse: B.length >= 5 && r(A) > r(B) * 1.2 }; }
export const confident = (c) => Object.keys(c.games).length >= 3;
// The top costs in real games, only once there is enough evidence to say so.
export function topCosts(c, rating, n = 3, now = Date.now()) { if (!confident(c)) return []; const L = lossShare(c, rating, now); return IDS.filter((s) => gamesNew(c).some((g) => g.loss[s])).sort((a, b) => L[b] - L[a]).slice(0, n).map((s) => ({ s, share: L[s], games: gamesNew(c).slice(0, 10).filter((g) => g.n?.[s]).length })); }
export function habits(c) { const g = gamesNew(c).slice(0, 10); const sum = (k) => g.reduce((a, x) => a + (x[k] || 0), 0); return { rush: sum('rush') >= 5, late: sum('late') >= 5, thrown: sum('thrown') >= 3, n: g.length }; }
// Which opening line to work on: how often you reach it, times what it costs you there.
export function openingNeed(c) { const by = {}; const g = gamesNew(c).slice(0, 40).filter((x) => x.line); const all = g.reduce((a, x) => a + x.open, 0) / Math.max(1, g.length); for (const x of g) (by[x.line] ||= []).push(x.open); return Object.entries(by).filter(([, l]) => l.length >= 3).map(([id, l]) => ({ id, n: l.length, score: l.length / g.length * (l.reduce((a, b) => a + b, 0) + 5 * all) / (l.length + 5) })).sort((a, b) => b.score - a.score); }
// Stuck: many focus sessions without the rating moving means change the format, then rest the skill.
export function noteFocus(c, s, now = Date.now()) { const f = ((c.focus ||= {})[s] ||= { n: 0, r0: theta(c, s), fmt: 0 }); f.n++; if (f.n >= 6) { if (theta(c, s) - f.r0 < 25 && !errorTrend(c, s).better) { f.fmt++; if (f.fmt >= 3) { (c.rest ||= {})[s] = now + 14 * DAY; f.fmt = 0; } } else f.fmt = 0; f.n = 0; f.r0 = theta(c, s); } return f.fmt; }
export const band = (c, s) => { const x = c.sk[s]; if (!known(c, s)) return 0; const L = x.d; return L < -60 ? 1 : L < 40 ? 2 : 3; };
