// Loose Pieces: a 15-minute daily chess trainer. Shell, first-run setup, Today, the session, Train, Plan, Progress, Settings.
import { h, icon, S, save, route, render, page, sec, sheet, toast, go, replaceState, confirmSheet, sfx, todayKey, onLeave, keepAwake } from './core.js';
import { boardSettings, analyse } from './board.js';
import { startFelt } from './felt.js';
import { PIECES } from './pieces.js';
import { coachBox, voiceBtn, voiceOn, hush, saveVoice, L } from './coach.js';
import { M, puzzleRun, mixPlan, placement, lessonFor, demoRun, visionRun, nextOpening, openingById, openingTrainer, dueOpenings, opState, playOut, planThenPlay, ENDGAMES, endState, endgameTrainer, nextEndgame, dueCount, puzzles, TACTICS, ENDINGS, SOURCES, ALL_OPENINGS, line, list, frame, btn, btnrow, PLAY_MOVES } from './train.js';
import { checkUser, sync, netError, rapidNow, reviewDue, ratingChart, autoAnalyze, latestGame, waiting } from './ccom.js';
import { openGame, solveRun, gameRow } from './games.js';

const DAY = 864e5;
document.addEventListener('click', (e) => { const b = e.target.closest?.('button, a[href], [role=button]'); if (b && !b.disabled && !b.closest('.board')) sfx.tap(); }, true);
const C = () => M.initCoach(S);
const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
const stats = (...items) => h('div', { class: 'card statrow', style: { gridTemplateColumns: `repeat(${items.length}, 1fr)` } }, items.map(([v, l]) => h('div', null, h('b', null, String(v)), h('span', null, l))));
const bar = (f, mark) => h('div', { class: 'pbar' }, h('i', { style: { width: Math.max(0, Math.min(100, f * 100)) + '%' } }), mark != null ? h('u', { style: { left: Math.max(0, Math.min(100, mark * 100)) + '%' } }) : null);

// ---- tab bar ----
const TABS = [['today', 'Today', 'today'], ['train', 'Train', 'rook'], ['plan', 'Plan', 'list'], ['progress', 'Progress', 'bars']];
document.body.append(h('div', { class: 'tabbar' }, h('nav', { 'aria-label': 'Main' }, TABS.map(([id, label, ic]) => h('a', { href: '#/' + id, 'data-tab': id }, icon(ic), h('span', null, label))))));

// ---- what today is about: chosen by the coach (js/model.js) ----
const TYPES = { tactics: ['Tactics', 'Lesson, puzzles, then play it out'], openings: ['Openings', 'One line, then play on from it'], endgames: ['Endgames', 'One idea, then win it yourself'], games: ['My games', 'Your last game and your mistakes'] };
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; const SESSION = 15 * 60;
const dayRec = (k = todayKey()) => S.days[k];
const weights = () => M.dayWeights(C(), rapidNow(), reviewDue().length);
const todayType = () => dayRec()?.type || M.nextDay(C().credit, weights());
const shares = () => M.dailyShares(C(), rapidNow());
function todayFocus(ty) { const r = dayRec(); if (r?.focus && r.type === ty) return r.focus; return ty === 'tactics' ? M.pickFocus(C(), shares()) : ty === 'endgames' ? M.pickFocus(C(), shares(), M.ENDSK) : ty === 'openings' ? 'open' : 'games'; }
// The coach only names a weakness when your own games show it (three or more analysed).
function todayLine(ty, f) {
  if (dayRec()?.done) return L.doneToday; if (!S.ccom.user && !Object.keys(C().games).length) return ty === 'games' ? L.connect : L.focus[f];
  if (f !== 'games' && M.topCosts(C(), rapidNow()).some((x) => x.s === f)) return L.why[f]; const hb = M.habits(C()); if (ty === 'games') return hb.rush ? L.rush : hb.late ? L.late : hb.thrown ? L.thrown : L.focus.games; return L.focus[f];
}
function todayDetail(ty, f) {
  if (ty === 'tactics') return M.skillName(f); if (ty === 'openings') { const o = nextOpening(); return openingById(o.id).name; } if (ty === 'endgames') return lessonFor(f, 'e').t;
  const d = reviewDue().length; return d ? `${d} mistake${d > 1 ? 's' : ''} to fix` : latestGame() ? 'Your last game' : 'Connect Chess.com';
}

// ---- plan math (sources in data-lessons.js SOURCES) ----
const START = () => S.setup?.date ? new Date(S.setup.date + 'T00:00') : new Date();
const goal = () => ({ r: S.goal?.r || 1700, m: S.goal?.m || 6 });
const GDAYS = () => Math.round(goal().m * 30.4);
const END = () => new Date(START().getTime() + GDAYS() * DAY);
const fmt = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
function goalPicker() {
  const g = { ...goal() }; const el = h('div', { class: 'stack' });
  const draw = () => el.replaceChildren(h('b', null, 'Rapid rating'), h('div', { class: 'pick' }, [1000, 1200, 1400, 1700, 2000].map((r) => h('button', { class: g.r === r ? 'on' : '', 'aria-pressed': String(g.r === r), onclick: () => { g.r = r; draw(); } }, String(r)))),
    h('b', null, 'In how long'), h('div', { class: 'pick' }, [3, 6, 12].map((m) => h('button', { class: g.m === m ? 'on' : '', 'aria-pressed': String(g.m === m), onclick: () => { g.m = m; draw(); } }, m + ' months'))));
  draw(); return { el, save() { S.goal = { r: g.r, m: g.m }; save(); } };
}
function pace() {
  const st = S.setup?.rapid0, now = rapidNow(); if (st == null) return null;
  const days = Math.max(0, (Date.now() - START()) / DAY), T = goal().r; const plan = Math.round(st + (T - st) * Math.min(1, days / GDAYS()));
  const h30 = S.ccom.hist.filter((p) => p.t * 1000 > Date.now() - 30 * DAY); const gain30 = h30.length > 1 ? h30.at(-1).r - h30[0].r : null;
  return { st, now, plan, gain30, nextGoal: now == null ? null : Math.min(T, now + Math.max(40, Math.round(((gain30 ?? 40) * 1.1) / 10) * 10)), perMonth: Math.round((T - st) / goal().m) };
}
const nameField = (onGo) => { const i = h('input', { class: 'field', placeholder: 'Chess.com username', 'aria-label': 'Chess.com username', autocapitalize: 'off', autocorrect: 'off', autocomplete: 'username', spellcheck: false, enterkeyhint: 'go', value: S.ccom.user || '', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); i.blur(); onGo(); } } }); return i; };

// ---- first run ----
route(/^setup$/, () => {
  const holder = h('div', { class: 'setup' }); const fit = (on) => document.body.classList.toggle('fit', on);
  const step1 = () => { const gp = goalPicker(); const c = coachBox(); c.say(L.hello, { quiet: true }); holder.replaceChildren(h('div', { class: 'stack' }, h('h1', { class: 'ltitle' }, '15 minutes a day'), c.el, h('div', { class: 'card' }, gp.el), h('button', { class: 'btn primary block', onclick: () => { gp.save(); step2(); } }, 'Next'))); };
  const up = (fn) => h('button', { class: 'nb sback', onclick: fn }, icon('back'), h('span', null, 'Back'));
  const step2 = () => {
    const msg = h('p', { class: 'small muted', style: { margin: 0 } }, 'No password. The app reads your public games.'); const inp = nameField(() => goBtn.click());
    const goBtn = h('button', { class: 'btn primary block', onclick: async () => {
      if (!inp.value.trim()) return step3(); goBtn.disabled = true; msg.textContent = 'Checking...';
      try { const r = await checkUser(inp.value); S.ccom.user = r.user; S.ccom.rapid = r.rapid; S.setup = { ...(S.setup || {}), rapid0: r.rapid }; save(); msg.textContent = r.rapid ? `Found. Rapid rating ${r.rapid}.` : 'Found, no rapid rating yet.'; sync().catch(() => { }); setTimeout(step3, 900); }
      catch (e) { msg.textContent = netError(e); goBtn.disabled = false; }
    } }, 'Connect');
    const c = coachBox(); holder.replaceChildren(h('div', { class: 'stack' }, up(step1), h('h1', { class: 'ltitle' }, 'Your games'), c.el, h('div', { class: 'card stack' }, inp, msg), goBtn, h('button', { class: 'btn ghost block', onclick: step3 }, 'Skip for now'))); c.say(L.connect);
  };
  const step3 = () => { fit(true); placement(holder, (est) => { fit(false); step4(est); }); holder.prepend(up(() => { fit(false); step2(); })); };
  const step4 = (est) => {
    S.setup = { ...(S.setup || {}), date: todayKey(), pz0: est }; if (S.setup.rapid0 == null && S.ccom.rapid != null) S.setup.rapid0 = S.ccom.rapid; save(); const c = coachBox();
    holder.replaceChildren(h('div', { class: 'stack' }, h('h1', { class: 'ltitle' }, 'You are ready'), c.el, h('div', { class: 'hero' }, h('div', { class: 'k' }, 'Puzzle level'), h('div', { class: 'big' }, String(est)), h('div', { class: 'sub' }, 'It moves as you train. It runs higher than a game rating.')), h('button', { class: 'btn primary block', onclick: () => go('today') }, 'See today'))); c.say(L.ready);
  };
  step1(); return holder;
});

// ---- Today ----
function weekStrip() {
  const now = new Date(); const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)); const tk = todayKey();
  return h('a', { class: 'card week', href: '#/plan', 'aria-label': 'This week. Open the plan.' }, Array.from({ length: 7 }, (_, i) => { const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i); const k = todayKey(d), done = S.days[k]?.done;
    return h('span', { class: done ? 'done' : k === tk ? 'now' : k < tk && k >= (S.setup?.date || tk) ? 'miss' : '' }, h('b', null, DAYS[d.getDay()][0]), h('i', null, done ? icon('check') : String(d.getDate()))); }));
}
let greeted = '';
route(/^today$/, () => {
  if (!S.setup?.date) { setTimeout(() => go('setup')); return h('div'); }
  const ty = todayType(), f = todayFocus(ty), rec = dayRec(), done = rec?.done, p = pace();
  const pickType = () => { const close = sheet('Today', list(...Object.entries(TYPES).map(([k, [n, d]]) => line({ title: n, sub: d, state: k === ty ? h('i', { class: 'tick' }, icon('check')) : null, onclick: () => { S.days[todayKey()] = { ...(dayRec() || {}), type: k, focus: null, lesson: null, step: 0 }; save(); close(); render(); } })))); };
  const c = coachBox(); c.say(todayLine(ty, f), { quiet: greeted === todayKey() + ty }); greeted = todayKey() + ty;
  if (S.ccom.user && navigator.onLine && Date.now() - (S.ccom.synced || 0) > 2 * 3600e3) sync().then((n) => { if (n && /^#?\/?(today)?$/.test(location.hash)) render(); }).catch(() => { }); else autoAnalyze();
  const last = latestGame(); const slot = h('div'); const drawLast = () => { const g = latestGame(); if (g) slot.replaceChildren(list(gameRow(g))); }; if (last) drawLast(); else if (S.ccom.user && waiting().length) slot.replaceChildren(list(line({ title: 'Looking through your games', href: '#/review' }))); else if (!S.ccom.user) slot.replaceChildren(list(line({ title: 'Connect Chess.com', href: '#/settings' })));
  const onAn = () => { drawLast(); c.say(todayLine(ty, f), { quiet: true }); }; addEventListener('analyzed', onAn); onLeave(() => removeEventListener('analyzed', onAn));
  return h('div', { class: 'fade-in todayp' },
    h('div', { class: 'top' }, h('div', { class: 'mark' }, h('i'), 'Loose Pieces'), h('a', { class: 'gear', href: '#/settings', 'aria-label': 'Settings' }, icon('gear'))),
    c.el,
    h('div', { class: 'hero' }, h('div', { class: 'hd' }, h('div', { class: 'k' }, new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })), h('button', { onclick: pickType }, 'Change')),
      h('div', { class: 'big' }, TYPES[ty][0]), h('div', { class: 'sub' }, todayDetail(ty, f)), h('a', { class: 'btn primary block', href: '#/session' }, done ? 'Train more' : rec?.sec ? 'Continue' : 'Start 15 minutes')),
    weekStrip(),
    p?.now != null ? h('a', { class: 'card statrow', href: '#/progress', style: { gridTemplateColumns: 'repeat(3, 1fr)' } }, [[p.now, 'Rapid'], [p.nextGoal, 'Next goal'], [S.pz.r, 'Puzzles']].map(([v, l]) => h('div', null, h('b', null, String(v)), h('span', null, l)))) : null,
    slot);
});

// ---- the 15-minute session: a few blocks, chosen by the coach ----
// Lichess OpeningTags family for each line, used to pick puzzles that came from that opening.
const OP_FAMILY = { italian: 'Italian_Game', italian2: 'Italian_Game', friedliver: 'Italian_Game', twoknightsb: 'Italian_Game', e5black: 'Italian_Game', ruy: 'Ruy_Lopez', ruyb: 'Ruy_Lopez', scotch: 'Scotch_Game', scotchb: 'Scotch_Game', caro: 'Caro-Kann_Defense', caroadv: 'Caro-Kann_Defense', scandi: 'Scandinavian_Defense', frenchadv: 'French_Defense', alapin: 'Sicilian_Defense', qg: 'Queens_Gambit_Declined', qgd: 'Queens_Gambit_Declined', qgdexch: 'Queens_Gambit_Declined', vienna: 'Vienna_Game', viennab: 'Vienna_Game', philidorw: 'Philidor_Defense', englishb: 'English_Opening', london: 'London_System', londonb: 'London_System', londonkid: 'London_System', scholar: 'Kings_Pawn_Game' };
function blocksFor(ty, rec, count, timeUp) {
  const c = C(); let last = null;
  // Positions from your own games, the ones about today's idea first.
  const own = (f, max) => (reviewDue().length ? [{ n: 'From your games', run: (b, next) => solveRun(b, { skill: f, max, onEmpty: next, ...count }) }] : []);
  const mixed = (name, plan) => ({ n: name, run: (b, next) => puzzleRun(b, { plan, stop: timeUp, onEnd: next, ...count }) });
  if (ty === 'tactics') {
    const f = rec.focus; const l = rec.lesson ? TACTICS.find((x) => x.id === rec.lesson) || lessonFor(f) : lessonFor(f); rec.lesson = l.id; const has = f !== 'hang';
    return [
      { n: 'Warm-up', run: (b, next) => visionRun(b, { rounds: f === 'threat' || f === 'hang' ? ['hit', 'safe', 'hit'] : ['hit', 'loose', 'safe'], onEnd: next, ...count }) },
      { n: 'Lesson', run: (b, next) => demoRun(b, l, { onEnd: next, endLabel: 'Practice' }) },
      ...own(f, 3),
      { n: 'Practice', run: (b, next) => (has ? puzzleRun(b, { count: 5, intro: L.practice, plan: () => ({ skill: f, label: M.SKILLS[f][3][0], allowDue: false }), onEach: (e) => { count.onEach(e); if (!e.P.th.includes('mate')) last = e.P; }, onEnd: ({ last: q }) => { last = q && !q.P.th.includes('mate') ? q : null; next(); } }) : visionRun(b, { rounds: ['safe', 'hit', 'safe', 'hit', 'safe'], onEnd: next, ...count })) },
      { n: 'Play it out', // Only from a position the engine agrees is won for you.
        run: async (b, next) => { let ok = false; try { if (last?.fen) { const r = await analyse(last.fen, 10); ok = (last.fen.split(' ')[1] === last.side ? r.score : -r.score) >= 200 && Math.abs(r.score) < 9990; } } catch { } if (!b.isConnected) return; ok ? b.replaceChildren(playOut({ fen: last.fen, side: last.side }, { moves: 8, intro: L.sparWin, onNext: next })) : next(); } },
      mixed('Mixed puzzles', (i) => (i === 2 ? { skill: M.probe(c, M.TACTICAL.filter((s) => s !== 'hang')) } : mixPlan(c))),
    ];
  }
  if (ty === 'openings') {
    const o = rec.open ? { id: rec.open, mode: 'drill' } : nextOpening(); rec.open = o.id; const O = openingById(o.id); const due = dueOpenings().filter((x) => x !== o.id)[0];
    return [
      { n: O.name, run: (b, next) => b.replaceChildren(openingTrainer(O, { mode: o.mode === 'learn' ? 'learn' : 'drill', only: true, onNext: next })) },
      { n: 'Play it out', run: (b, next) => b.replaceChildren(planThenPlay(O, { onNext: next, nextLabel: 'Continue' })) },
      ...(due ? [{ n: openingById(due).name, run: (b, next) => b.replaceChildren(openingTrainer(openingById(due), { mode: 'drill', only: true, onNext: next })) }] : []),
      mixed('Opening puzzles', () => ({ op: OP_FAMILY[o.id], pool: 'opening' })),
    ];
  }
  if (ty === 'endgames') {
    const l = rec.lesson ? ENDINGS.find((x) => x.id === rec.lesson) || lessonFor(rec.focus, 'e') : lessonFor(rec.focus, 'e'); rec.lesson = l.id; const E = (l.e && ENDGAMES.find((x) => x.id === l.e)) || nextEndgame(rec.focus);
    return [
      { n: 'Lesson', run: (b, next) => demoRun(b, l, { onEnd: next, endLabel: 'Try it' }) },
      { n: E.n, run: (b, next) => b.replaceChildren(endgameTrainer(E, { onNext: next })) },
      ...own(rec.focus, 2),
      mixed('Endgame puzzles', (i) => (l.th && i < 3 ? { theme: l.th, label: l.th } : { pool: 'endgame' })),
    ];
  }
  const gm = S.ccom.games.filter((g) => !g.walked && (g.cl || 'rapid') !== 'bullet').at(-1);
  return [
    ...(gm ? [{ n: 'vs ' + gm.oppName, run: (b, next) => openGame(b, gm, { keys: true, endLabel: 'Fix them', onEnd: () => { gm.walked = true; save(); next(); } }) }] : []),
    { n: 'Your mistakes', run: (b, next) => (reviewDue().length ? solveRun(b, { max: 8, onEmpty: next, ...count }) : gm ? next() : (() => { const k = coachBox(); b.replaceChildren(h('div', { class: 'stack' }, k.el, btnrow(!S.ccom.user ? h('a', { class: 'btn', href: '#/settings' }, 'Connect') : null, btn('Puzzles instead', next, true)))); k.say(S.ccom.user ? L.noGames : L.connect); })()) },
    mixed('Mixed puzzles', () => mixPlan(c)),
  ];
}
route(/^session$/, () => {
  const k = todayKey(), ty = todayType(); const f = todayFocus(ty); const rec = (S.days[k] = { sec: 0, n: 0, ok: 0, step: 0, ...(S.days[k] || {}), type: ty, focus: f });
  if (!rec.served) { M.serveDay(C().credit, weights(), ty); if (M.IDS.includes(f)) { M.chargeFocus(C(), shares(), f); M.noteFocus(C(), f); } rec.served = true; } save();
  const clock = h('div', { class: 'clock', role: 'timer', 'aria-label': 'Time left' }); let last = performance.now(), t; const timeUp = () => rec.sec >= SESSION;
  const right = h('div', { class: 'nr' }, voiceBtn(), clock);
  const tick = () => { if (!clock.isConnected && !timeUp()) return; const now = performance.now(); if (!document.hidden) rec.sec += Math.min(5, (now - last) / 1000); last = now; const left = Math.max(0, SESSION - rec.sec); clock.textContent = Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0');
    if (!left && clock.isConnected) { rec.done = true; sfx.ok(); clock.replaceWith(h('a', { class: 'clock fin', href: '#/session/done' }, 'Finish')); } if (Math.round(rec.sec) % 10 === 0) save(); t = setTimeout(tick, 500); };
  onLeave(() => { clearTimeout(t); hush(); save(); keepAwake(false); }); keepAwake(true);
  const count = { onEach: ({ ok }) => { rec.n++; if (ok) rec.ok++; save(); } }; const blocks = blocksFor(ty, rec, count, timeUp); rec.step = Math.min(rec.step || 0, blocks.length - 1); save();
  const segs = h('div', { class: 'segs', 'aria-hidden': 'true' }, blocks.map(() => h('i'))); const body = h('div'); // Back: any earlier part again, or leave and pick up here later.
  const menu = () => { const close = sheet('Session', list(...blocks.map((b, i) => line({ title: `${i + 1}. ${b.n}`, state: i < rec.step ? h('i', { class: 'tick' }, icon('check')) : i === rec.step ? 'Now' : null, onclick: () => { close(); start(i); } })), h('button', { class: 'ln', onclick: () => { close(); go('today'); } }, h('span', { class: 'lt' }, h('b', null, 'Leave'), h('small', null, 'Your place and time are kept.'))))); };
  const el = page({ title: blocks[rec.step].n, back: menu, large: false, right }, segs, body);
  const start = (i) => { if (i >= blocks.length) return go('session/done'); rec.step = i; save(); el.querySelector('.nt').textContent = blocks[i].n; [...segs.children].forEach((s, j) => { s.className = j < i ? 'on' : j === i ? 'now' : ''; }); let used = false; blocks[i].run(body, () => { if (used) return; used = true; start(i + 1); }); };
  setTimeout(() => { if (!body.isConnected) return; start(rec.step); tick(); }); return el;
});
route(/^session\/done$/, () => {
  const r = dayRec() || {}; r.done = true; r.step = 0; r.lesson = null; r.open = null; save(); const c = coachBox(); const hb = M.habits(C()); c.say(r.n && r.ok / r.n < .5 ? L.recapHard : L.recap);
  return h('div', { class: 'fade-in stack done' }, h('h1', { class: 'ltitle' }, 'Done for today'), c.el, stats([Math.round((r.sec || 0) / 60) + ' min', 'Trained'], [r.n || 0, 'Positions'], [r.n ? pct(r.ok, r.n) + '%' : '-', 'First try']), weekStrip(),
    h('div', { class: 'card' }, h('b', null, 'In your next game'), h('p', { class: 'muted', style: { margin: '4px 0 0' } }, hb.rush ? 'Count to five when a piece can be taken.' : hb.late ? 'Spend your time in the middle of the game, not at the end.' : 'Before every move: what can they take? Play 15|10 or slower.')),
    h('a', { class: 'btn primary block', href: '#/today' }, 'Back to Today'));
});

// ---- Train hub ----
const tbox = (href, name, piece, num, label, f) => h('a', { class: 'tbox', href }, h('span', { class: 'tt' }, h('b', null, name), h('i', { style: { backgroundImage: `url("${PIECES[piece]}")` } })), h('span', { class: 'tn' }, h('strong', null, String(num)), h('small', null, label)), bar(f));
const skillHref = (s) => (s === 'hang' ? '#/train/vision' : s === 'conv' ? '#/train/endgames' : s === 'open' ? '#/train/openings' : '#/train/puzzles?skill=' + s);
const nKnown = () => ALL_OPENINGS.filter((o) => opState(o.id).known).length, nEnds = () => ENDGAMES.filter((e) => endState(e.id).reliable).length, nLes = () => [...TACTICS, ...ENDINGS].filter((l) => S.lessons[l.id]).length, ALLN = TACTICS.length + ENDINGS.length;
function workOn(n = 3) { const c = C(), pi = shares(); return M.IDS.filter((s) => s !== 'open').sort((a, b) => pi[b] - pi[a]).slice(0, n); }
route(/^train$/, () => page({ title: 'Train' },
  h('div', { class: 'tgrid' },
    tbox('#/train/puzzles', 'Puzzles', 'bn', S.pz.r, dueCount() ? `level, ${dueCount()} to redo` : 'your level', (S.pz.r - 400) / 1600),
    tbox('#/train/openings', 'Openings', 'bp', nKnown(), `of ${ALL_OPENINGS.length} known`, nKnown() / ALL_OPENINGS.length),
    tbox('#/train/endgames', 'Endgames', 'bk', nEnds(), `of ${ENDGAMES.length} solid`, nEnds() / ENDGAMES.length),
    tbox('#/review', 'My games', 'bq', reviewDue().length, S.ccom.user ? (reviewDue().length === 1 ? 'mistake to fix' : 'mistakes to fix') : 'Connect Chess.com', S.ccom.games.length ? S.ccom.games.filter((g) => g.an).length / Math.min(20, S.ccom.games.length) : 0)),
  h('div', { class: 'gap16' }), list(line({ title: 'Play the coach', href: '#/play' }), line({ title: 'Lessons', state: `${nLes()}/${ALLN}`, href: '#/train/lessons' }), line({ title: 'Board vision', href: '#/train/vision' }), line({ title: 'Placement test', href: '#/train/retest' })),
  sec('Work on next'), list(...workOn().map((s) => line({ title: M.skillName(s), href: skillHref(s) })))));
route(/^train\/retest$/, () => { const box = h('div'); setTimeout(() => placement(box, (est) => { toast('Puzzle level set to ' + est); go('train'); })); return page({ title: 'Placement', back: 'train', large: false, right: voiceBtn() }, box); });

// ---- Plan ----
const ORDER26 = ['scholar', 'italian', 'e5black', 'twoknightsb', 'friedliver', 'italian2', 'qgd', 'london', 'caroadv', 'alapin', 'frenchadv', 'scotchb', 'ruyb', 'londonb', 'scotch', 'philidorw', 'englishb', 'viennab', 'qg', 'qgdexch', 'londonkid', 'ruy', 'vienna', 'caro', 'scandi'];
const planWeeks = () => Array.from({ length: 26 }, (_, i) => ({ i, t: TACTICS.slice(i * 3, i * 3 + 3), e: ENDINGS[i] || null, o: ORDER26[i] ? openingById(ORDER26[i]) : null }));
const weekRows = (w) => [...w.t.map((l) => line({ title: l.t, state: S.lessons[l.id] ? h('i', { class: 'tick' }, icon('check')) : null, href: '#/train/lesson/' + l.id })), w.o ? line({ title: w.o.name, state: opState(w.o.id).known ? h('i', { class: 'tick' }, icon('check')) : 'Opening', href: '#/train/opening/' + w.o.id }) : null, w.e ? line({ title: w.e.t, state: S.lessons[w.e.id] ? h('i', { class: 'tick' }, icon('check')) : 'Endgame', href: '#/train/lesson/' + w.e.id }) : null].filter(Boolean);
const contentWeek = () => Math.min(25, Math.floor(TACTICS.filter((l) => S.lessons[l.id]).length / 3));
route(/^plan$/, () => {
  const p = pace(), g = goal(); const w = weights(), rec = dayRec(); const fc = rec?.served ? [rec.type, ...M.forecast(C(), w, 6)] : M.forecast(C(), w, 7, todayType()); const d0 = new Date().getDay(); const cw = planWeeks()[contentWeek()];
  const change = () => { const gp = goalPicker(); const close = sheet('Your goal', h('div', { class: 'stack' }, gp.el, btn('Save', () => { gp.save(); close(); render(); }, true))); };
  const span = p ? Math.max(1, g.r - p.st) : 1;
  return page({ title: 'Plan', sub: `${fmt(START())} to ${fmt(END())}` },
    h('div', { class: 'card goal' }, h('div', { class: 'gh' }, h('strong', null, String(p?.now ?? S.pz.r)), h('span', null, p ? 'to ' + g.r : 'puzzle level'), h('button', { onclick: change }, 'Change')),
      p?.now != null ? [bar((p.now - p.st) / span, (p.plan - p.st) / span), h('div', { class: 'gl' }, h('span', null, 'Start ' + p.st), h('span', null, 'Pace ' + p.plan)),
        h('div', { class: 'g3' }, [[p.nextGoal, 'Next goal'], [p.gain30 == null ? '-' : (p.gain30 >= 0 ? '+' : '') + p.gain30, 'Last 30 days'], ['+' + Math.max(0, p.perMonth), 'Monthly need']].map(([v, l]) => h('div', null, h('b', null, String(v)), h('small', null, l))))] : h('a', { class: 'btn block', href: '#/settings' }, 'Connect Chess.com')),
    sec('Next 7 days'), list(...Object.keys(TYPES).filter((t) => fc.includes(t)).map((t) => h('div', { class: 'ln wk' }, h('span', { class: 'lt' }, h('b', null, TYPES[t][0])), h('span', { class: 'wds' }, fc.map((x, i) => (x === t ? h('i', { class: i ? '' : 'on' }, i ? DAYS[(d0 + i) % 7] : 'Today') : null)))))),
    sec(`Course, week ${cw.i + 1} of 26`), list(...weekRows(cw), line({ title: 'All 26 weeks', href: '#/plan/all' })));
});
route(/^plan\/all$/, () => { const cur = contentWeek(); return page({ title: 'All 26 weeks', back: 'plan' }, planWeeks().filter((w) => weekRows(w).length).map((w) => [sec(`Week ${w.i + 1}` + (w.i === cur ? ', now' : '')), list(...weekRows(w))])); });

// ---- Progress ----
route(/^progress$/, () => {
  const c = S.ccom, k = C(), p = pace(); const pts = c.hist.map((x) => ({ t: x.t * 1000, r: x.r })), pz = S.pz.hist.map((x) => ({ t: Date.parse(x.d + 'T12:00'), r: x.r })); const nG = Object.keys(k.games).length;
  const costs = M.topCosts(k, rapidNow(), 4), hb = M.habits(k); const lv = M.IDS.filter((s) => M.known(k, s) || k.sk[s].n >= 6).sort((a, b) => k.sk[a].d - k.sk[b].d); const word = (s) => (k.sk[s].d < -60 ? 'Behind' : k.sk[s].d < 40 ? 'On level' : 'Strong');
  const month = Object.entries(S.days).filter(([d, r]) => r.sec > 60 && Date.parse(d) > Date.now() - 30 * DAY).length; const all = c.record ? c.record.win + c.record.draw + c.record.loss : 0;
  return page({ title: 'Progress' },
    sec('Chess.com Rapid', c.user ? h('button', { onclick: async (e) => { e.currentTarget.textContent = 'Syncing...'; try { await sync(); } catch (x) { toast(netError(x)); } render(); } }, 'Sync') : null),
    h('div', { class: 'card' }, c.user ? ratingChart(pts, p ? { target: goal().r, start: { t: START().getTime(), r: p.st }, end: { t: END().getTime() } } : {}) : h('a', { class: 'btn block', href: '#/settings' }, 'Connect Chess.com')),
    all ? [h('div', { class: 'gap8' }), stats([c.best ?? '-', 'Best'], [pct(c.record.win, all) + '%', 'Won'], [all, 'Games'])] : null,
    sec('What costs you points'),
    costs.length ? h('div', { class: 'card costs' }, costs.map((x) => h('a', { href: skillHref(x.s) }, h('span', null, h('b', null, M.skillName(x.s)), h('small', null, `${x.games} of last ${Math.min(10, nG)} games`)), bar(x.share / costs[0].share)))) : h('div', { class: 'card muted' }, c.user ? `${nG} of 5 games analyzed. Then I can tell you.` : 'Connect Chess.com to see this.'),
    hb.rush || hb.late || hb.thrown ? [h('div', { class: 'gap8' }), h('div', { class: 'card' }, hb.rush ? L.rush : hb.late ? L.late : L.thrown)] : null,
    sec('Puzzle level'), h('div', { class: 'card' }, pz.length > 1 ? ratingChart(pz, { height: 140 }) : h('p', { class: 'muted', style: { margin: 0 } }, `Level ${S.pz.r}. The chart starts after a few days.`)),
    h('div', { class: 'gap8' }), stats([S.pz.n, 'Puzzles'], [dueCount(), 'To redo'], [month, 'Days this month']),
    lv.length ? [sec('Your skills'), list(...lv.map((s) => line({ title: M.skillName(s), state: h('span', { class: 'lv ' + word(s)[0] }, word(s)), href: skillHref(s) })))] : null,
    sec('Learned'), list(line({ title: 'Lessons', state: `${nLes()}/${ALLN}`, href: '#/train/lessons' }), line({ title: 'Openings', state: `${nKnown()}/${ALL_OPENINGS.length}`, href: '#/train/openings' }), line({ title: 'Endgames', state: `${nEnds()}/${ENDGAMES.length}`, href: '#/train/endgames' })));
});

// ---- Settings ----
const EMPTY = (user = '') => ({ user, games: S.ccom.games.filter((g) => g.pasted), hist: [], last: 0 });
route(/^settings$/, () => {
  const inp = nameField(() => saveB.click()); const c = S.ccom;
  const msg = h('p', { class: 'small muted', style: { margin: 0 } }, c.user ? (c.synced ? 'Synced ' + new Date(c.synced).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Not synced yet') : 'No password. The app reads your public games.');
  const saveB = btn('Save and sync', async () => {
    const v = inp.value.trim(); if (!v) { S.ccom = EMPTY(); save(); msg.textContent = 'Disconnected.'; return; } saveB.disabled = true; msg.textContent = 'Checking...';
    try { const r = await checkUser(v); if (r.user !== S.ccom.user) S.ccom = EMPTY(r.user); S.ccom.rapid = r.rapid; if (S.setup && S.setup.rapid0 == null) S.setup.rapid0 = r.rapid; save(); await sync({ onStatus: (s) => { msg.textContent = s; } }); } catch (e) { msg.textContent = netError(e); } saveB.disabled = false;
  }, true);
  const sw = (title, sub, get, set) => h('label', { class: 'ln' }, h('span', { class: 'lt' }, h('b', null, title), sub ? h('small', null, sub) : null), h('input', { type: 'checkbox', role: 'switch', class: 'switch', checked: get(), onchange: (e) => { set(e.target.checked); save(); } }));
  return page({ title: 'Settings', back: 'today' },
    sec('Chess.com'), h('div', { class: 'card stack' }, inp, saveB, msg),
    sec('Coach'), list(sw('Coach voice', null, voiceOn, (v) => { S.voice = v; if (!v) hush(); }), sw('Look through my games', 'New games, while the app is open', () => S.auto !== false, (v) => { S.auto = v; if (v) autoAnalyze(); })),
    sec('Board and sound'), list(line({ title: 'Board and pieces', onclick: () => boardSettings() }), sw('Sound effects', null, () => S.sound !== false, (v) => { S.sound = v; if (v) sfx.ok(); })),
    sec('Data'), list(line({ title: 'Export backup', onclick: exportData }), line({ title: 'Import backup', onclick: importData }), line({ title: 'About the plan', href: '#/about' }), h('button', { class: 'ln del', onclick: async () => { if (await confirmSheet('Start over?', 'All progress, the plan start date and your reviews on this device will be erased. This cannot be undone.', 'Erase')) { localStorage.removeItem('loosepieces.v1'); location.hash = ''; location.reload(); } } }, h('span', { class: 'lt' }, h('b', null, 'Start over')), icon('trash'))),
    h('p', { class: 'small foot' }, 'Not affiliated with Chess.com.'));
});
route(/^about$/, () => page({ title: 'About the plan', back: 'settings' },
  h('div', { class: 'card stack txt' },
    h('p', null, 'Below 1700, most games are lost to unsafe moves, not bad strategy (Dan Heisman). So safety and tactics come first, then endgames. Openings stay short.'),
    h('p', null, 'The coach tracks 14 skills. Puzzles show what you can do, and mistakes in your games (all but bullet) show what costs you points. It trains the skills that cost you most, keeps every skill in the mix, and aims for about 8 right answers in 10.'),
    h('p', null, 'Move labels in a review come from Stockfish on this phone. A brilliant move is a sound piece sacrifice, as Chess.com describes it. Chess.com does not publish every detail, so its labels can differ. Accuracy uses the Lichess formula, put on the Chess.com scale: tested on 120 public games, it was 5 points from Chess.com on average. When Chess.com has its own number for a game, the app shows that one.')),
  sec('Sources'), list(...Object.values(SOURCES).map(([t, u]) => h('a', { class: 'ln', href: u, target: '_blank', rel: 'noopener' }, h('span', { class: 'lt wrapt' }, h('b', null, t), h('small', null, u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]))))),
  h('p', { class: 'small foot' }, 'Engine: Stockfish 19 (GPLv3). Puzzles: Lichess database (CC0). Pieces: cburnett (CC BY-SA 3.0). Rules: chess.js (BSD-2). Sounds: Kenney (CC0). Voice: Kokoro (Apache-2.0).')));
function exportData() {
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })), download: 'loose-pieces-backup-' + todayKey() + '.json' });
  document.body.append(a); a.click(); a.remove(); toast('Backup saved to Downloads');
}
function importData() {
  const inp = h('input', { type: 'file', accept: 'application/json,.json' });
  inp.onchange = async () => {
    try { const obj = JSON.parse(await inp.files[0].text()); if (!obj.pz || !obj.ccom) throw 0; if (await confirmSheet('Replace data?', 'This replaces everything on this device with the backup.', 'Replace', false)) { replaceState(obj); location.reload(); } }
    catch { toast('That file is not a Loose Pieces backup'); }
  };
  inp.click();
}

addEventListener('hashchange', hush);
startFelt(); render(); setTimeout(puzzles, 800); setTimeout(saveVoice, 15000);
if ('serviceWorker' in navigator && location.protocol !== 'file:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
  const had = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => { });
}
