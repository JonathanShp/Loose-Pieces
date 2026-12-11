// Loose Pieces: a 15-minute daily chess trainer. Shell, first-run setup, Today, the session, Plan, Progress, Settings.
import { h, icon, S, save, route, render, page, row, group, sec, sheet, toast, go, replaceState, confirmSheet, sfx, todayKey, onLeave, keepAwake } from './core.js';
import { boardSettings } from './board.js';
import { startFelt, setBg, currentBg, BG_LIST } from './felt.js';
import { puzzleRun, placement, nextLesson, lessonCard, markLesson, nextOpening, openingById, openingTrainer, dueOpenings, opState, ENDGAMES, endState, endgameTrainer, nextEndgame, weakThemes, themeName, dueCount, TACTICS, ENDINGS, SOURCES, ALL_OPENINGS } from './train.js';
import { checkUser, sync, rapidNow, reviewDue, unanalyzed, analyzeGame, reviewView, ratingChart } from './ccom.js';

const DAY = 864e5;
document.addEventListener('click', (e) => { const b = e.target.closest?.('button, a[href], [role=button]'); if (b && !b.disabled && !b.closest('.board')) sfx.tap(); }, true);

// ---- background picker (Settings): switches live, remembered on this phone ----
function bgPicker() {
  const box = h('div', { class: 'group', role: 'radiogroup', 'aria-label': 'Background' });
  const draw = () => box.replaceChildren(...BG_LIST.map(([id, name, sub, sw]) => { const on = currentBg() === id;
    return h('button', { class: 'rowi', role: 'radio', 'aria-checked': on ? 'true' : 'false', onclick: () => { setBg(id); draw(); } },
      h('div', { class: 'tile', style: { background: sw } }), h('div', { class: 't' }, h('b', null, name), h('span', null, sub)),
      on ? icon('check', 'bgchk') : null); }));
  draw(); return box;
}

// ---- tab bar ----
const TABS = [['today', 'Today', 'today'], ['train', 'Train', 'knight'], ['plan', 'Plan', 'list'], ['progress', 'Progress', 'target']];
document.body.append(h('div', { class: 'tabbar' }, h('nav', { 'aria-label': 'Main' }, TABS.map(([id, label, ic]) => h('a', { href: '#/' + id, 'data-tab': id }, icon(ic), h('span', null, label))))));

// ---- the week: one topic per day, the whole 15 minutes ----
// Tactics 3 days, openings 2, endgames 1, your own games 1 (the user's choice).
const WEEK = ['tactics', 'tactics', 'openings', 'endgames', 'tactics', 'openings', 'games']; // Sun..Sat
const TYPES = {
  tactics: { n: 'Tactics', short: 'Tactics', tl: 'c', tone: 'c-coral', ic: 'target', what: 'A short lesson, then puzzles on that idea, then mixed puzzles at your level.' },
  openings: { n: 'Openings', short: 'Opening', tl: 'b', tone: 'c-blue', ic: 'book', what: 'Learn or drill one opening line from memory, then older lines that are due.' },
  endgames: { n: 'Endgames', short: 'Endgame', tl: 't', tone: 'c-teal', ic: 'flag', what: 'One endgame idea, practiced against Stockfish until you can win it.' },
  games: { n: 'My games', short: 'Games', tl: 'p', tone: 'c-purple', ic: 'search', what: 'Your own Chess.com mistakes, found by Stockfish, as puzzles.' },
};
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayRec = (k = todayKey()) => S.days[k];
const todayType = () => dayRec()?.type || WEEK[new Date().getDay()];
const SESSION = 15 * 60;

// ---- plan math (sources in data-lessons.js SOURCES) ----
const START = () => S.setup?.date ? new Date(S.setup.date + 'T00:00') : new Date();
const END = () => new Date(START().getTime() + 182 * DAY);
const TARGET = 1700;
function pace() {
  const st = S.setup?.rapid0; const now = rapidNow(); if (st == null) return null;
  const days = Math.max(0, (Date.now() - START()) / DAY); const plan = Math.round(st + (TARGET - st) * Math.min(1, days / 182));
  const h30 = S.ccom.hist.filter((p) => p.t * 1000 > Date.now() - 30 * DAY); const gain30 = h30.length > 1 ? h30.at(-1).r - h30[0].r : null;
  const nextGoal = now == null ? null : Math.min(TARGET, now + Math.max(40, Math.round(((gain30 ?? 40) * 1.1) / 10) * 10));
  return { st, now, plan, gain30, nextGoal, perMonth: Math.round((TARGET - st) / 6) };
}

// ---- first run ----
route(/^setup$/, () => {
  const holder = h('div');
  const step1 = () => holder.replaceChildren(h('div', { class: 'stack' },
    h('div', { class: 'hero' }, h('div', { class: 'k' }, 'Loose Pieces'), h('div', { class: 'big' }, '15 minutes a day'), h('div', { class: 'sub' }, 'One topic each day: tactics, openings, endgames or your own games. A clear plan, no streaks.')),
    h('div', { class: 'card stack' }, h('b', null, 'An honest note first'), h('p', { class: 'muted', style: { margin: 0 } }, 'The goal is 1700 on Chess.com Rapid in 6 months. That is about 150 points a month. In a survey of about 400 players, adults starting near 800 gained a median of about 190 points in a full year, and the top quarter more than 480. So 1700 in 6 months would be far faster than usual.'),
      h('p', { class: 'muted', style: { margin: 0 } }, 'The app keeps 1700 as the target, shows where you really are, and sets each month\'s next goal from your actual progress.'),
      h('a', { class: 'small dim', href: SOURCES.gains[1], target: '_blank', rel: 'noopener', style: { display: 'block', padding: '12px 0 4px' } }, 'Source: ' + SOURCES.gains[0])),
    h('button', { class: 'btn primary block', onclick: step2 }, 'Next')));
  const step2 = () => {
    const inp = h('input', { placeholder: 'Chess.com username', 'aria-label': 'Chess.com username', autocapitalize: 'off', autocorrect: 'off', autocomplete: 'username', spellcheck: false, enterkeyhint: 'go', value: S.ccom.user || '', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); goBtn.click(); } } });
    const msg = h('p', { class: 'small muted', style: { margin: 0 } }, 'Optional. No password: the app reads your public rapid games and rating.');
    const goBtn = h('button', { class: 'btn primary block', onclick: async () => {
      if (!inp.value.trim()) return step3();
      goBtn.disabled = true; msg.textContent = 'Checking...';
      try { const r = await checkUser(inp.value); S.ccom.user = r.user; S.ccom.rapid = r.rapid; S.setup = { ...(S.setup || {}), rapid0: r.rapid }; save(); msg.textContent = r.rapid ? `Found. Rapid rating ${r.rapid}.` : 'Found, but no rapid rating yet.'; sync().catch(() => { }); setTimeout(step3, 900); }
      catch (e) { msg.textContent = e.message; goBtn.disabled = false; }
    } }, 'Connect');
    holder.replaceChildren(h('div', { class: 'stack' }, h('h2', { class: 'ltitle', style: { fontSize: '30px' } }, 'Your Chess.com account'), h('div', { class: 'card stack' }, inp, msg), goBtn, h('button', { class: 'btn ghost block', style: { color: '#fff' }, onclick: step3 }, 'Skip for now')));
  };
  const step3 = () => {
    const box = h('div');
    holder.replaceChildren(h('div', { class: 'stack' }, h('h2', { class: 'ltitle', style: { fontSize: '30px' } }, 'Placement'), h('p', { class: 'lsub', style: { margin: 0 } }, 'About 10 puzzles that get harder when you solve them and easier when you miss. They set your starting puzzle level.'), box));
    placement(box, (est) => step4(est));
  };
  const step4 = (est) => {
    S.setup = { ...(S.setup || {}), date: todayKey(), pz0: est }; if (S.setup.rapid0 == null && S.ccom.rapid != null) S.setup.rapid0 = S.ccom.rapid; save();
    holder.replaceChildren(h('div', { class: 'stack' }, h('div', { class: 'hero' }, h('div', { class: 'k' }, 'Your puzzle level'), h('div', { class: 'big' }, String(est)), h('div', { class: 'sub' }, 'Puzzles will be served near this level and it moves as you solve. Puzzle ratings run higher than game ratings, so do not compare the two.')),
      h('button', { class: 'btn primary block', onclick: () => go('today') }, 'See today\'s plan')));
  };
  step1();
  return page({ title: 'Welcome', large: false }, holder);
});

// ---- Today ----
function weekStrip() {
  const now = new Date(); const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return h('div', { class: 'week' }, Array.from({ length: 7 }, (_, i) => { const d = new Date(monday.getTime() + i * DAY); const k = todayKey(d); const r = S.days[k]; const ty = r?.type || WEEK[d.getDay()]; const isT = k === todayKey();
    return h('div', { class: 'wd' + (isT ? ' now' : '') + (r?.done ? ' done' : ''), 'aria-label': `${DAYS[d.getDay()]}: ${TYPES[ty].n}${r?.done ? ', done' : ''}` }, h('span', null, DAYS[d.getDay()]), h('i', { class: 'wi ' + TYPES[ty].tone }, icon(r?.done ? 'check' : TYPES[ty].ic))); }));
}
function todayDetail(ty) {
  if (ty === 'tactics') { const L = nextLesson('t'); return L ? 'Lesson: ' + L.t : 'Mixed puzzles at your level'; }
  if (ty === 'openings') { const o = nextOpening(); const O = openingById(o.id); return (o.mode === 'learn' ? 'New line: ' : 'Drill: ') + O.name; }
  if (ty === 'endgames') { const L = nextLesson('e'); return L ? 'Lesson: ' + L.t : 'Practice: ' + nextEndgame().n; }
  const due = reviewDue().length; return !S.ccom.user ? 'Connect Chess.com in Settings first' : due ? `${due} of your mistakes to solve` : 'Analyze your latest rapid games';
}
route(/^today$/, () => {
  if (!S.setup?.date) { setTimeout(() => go('setup')); return h('div'); }
  const ty = todayType(); const T = TYPES[ty]; const rec = dayRec(); const done = rec?.done;
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const p = pace();
  const switchType = () => { const close = sheet('Today\'s topic', h('div', { class: 'group' }, Object.entries(TYPES).map(([k, v]) => h('button', { class: 'rowi', onclick: () => { S.days[todayKey()] = { ...(dayRec() || {}), type: k }; save(); close(); render(); } }, h('div', { class: 'tile ' + v.tl }, icon(v.ic)), h('div', { class: 't' }, h('b', null, v.n), h('span', null, v.what)), h('div', { class: 'check' + (k === ty ? ' on' : '') }, k === ty ? icon('check') : null))))); };
  if (S.ccom.user && navigator.onLine && Date.now() - (S.ccom.synced || 0) > 6 * 3600e3) sync().then((n) => { if (n) render(); }).catch(() => { });
  return h('div', { class: 'fade-in' },
    h('div', { class: 'top' }, h('div', { class: 'mark' }, h('i'), 'Loose Pieces'), h('div', { class: 'acts' }, h('a', { href: '#/settings', 'aria-label': 'Settings' }, icon('gear')))),
    h('div', { class: 'hero' }, h('div', { class: 'k' }, date), h('div', { class: 'big' }, T.n), h('div', { class: 'sub' }, todayDetail(ty)), h('div', { class: 'gap16' }),
      h('div', { class: 'flex wrap' }, h('a', { class: 'btn primary', href: '#/session' }, done ? 'Train more' : rec?.sec ? 'Continue' : 'Start 15 minutes'), h('button', { class: 'btn', style: { background: 'rgba(255,255,255,.16)', color: '#fff', boxShadow: 'none' }, onclick: switchType }, 'Change topic')),
      done ? h('p', { class: 'sub', style: { margin: '12px 0 0' } }, 'Done for today.') : null),
    sec('This week'), weekStrip(),
    sec('Rating'),
    S.ccom.user ? h('a', { class: 'card statrow', href: '#/progress', style: { textDecoration: 'none' } }, [[p?.now ?? rapidNow() ?? '-', 'Rapid now'], [p?.st ?? '-', 'At start'], [p?.nextGoal ?? '-', 'Next goal'], [S.pz.r, 'Puzzle level']].map(([v, l]) => h('div', null, h('b', null, String(v)), h('span', null, l))))
      : group(row({ icon: 'target', tone: 'c', title: 'Puzzle level ' + S.pz.r, sub: 'Moves up as you solve' , href: '#/progress' }), row({ icon: 'users', tone: 'n', title: 'Connect Chess.com', sub: 'Track your rapid rating against the plan', href: '#/settings' })),
    sec('Any time'),
    h('div', { class: 'bento even' },
      tile('c-coral', '#/train/puzzles', 'target', 'Puzzles', dueCount() ? dueCount() + ' misses due' : 'At your level'),
      tile('c-blue', '#/train/openings', 'book', 'Openings', ALL_OPENINGS.filter((o) => opState(o.id).known).length + ' of ' + ALL_OPENINGS.length + ' known'),
      tile('c-teal', '#/train/endgames', 'flag', 'Endgames', ENDGAMES.filter((e) => endState(e.id).reliable).length + ' of ' + ENDGAMES.length + ' reliable'),
      tile('c-purple', '#/review', 'search', 'My games', S.ccom.user ? reviewDue().length + ' to solve' : 'Connect Chess.com')));
});
const tile = (cls, href, ic, t, s) => h('a', { class: 't ' + cls, href }, h('div', { class: 'ic' }, icon(ic)), h('div', null, h('b', null, t), h('span', null, s)));

// ---- the 15-minute session ----
route(/^session$/, () => {
  const k = todayKey(); const ty = todayType(); const T = TYPES[ty];
  S.days[k] = { type: ty, sec: 0, n: 0, ok: 0, ...(S.days[k] || {}) }; save();
  const rec = S.days[k];
  let clock = h('div', { class: 'clock on', role: 'timer', 'aria-label': 'Time left' }); const bar = h('div', { class: 'sbar' }, h('i'));
  let shownEnd = !!rec.done, last = performance.now(), t;
  const tick = () => { if (!clock.isConnected) return; if (clock.tagName === 'A') { rec.sec += (performance.now() - last) / 1000; last = performance.now(); t = setTimeout(tick, 1000); return; } const now = performance.now(); if (!document.hidden) rec.sec += (now - last) / 1000; last = now;
    const left = Math.max(0, SESSION - rec.sec); clock.textContent = left > 0 ? Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0') : 'Done';
    bar.firstChild.style.width = Math.min(100, rec.sec / SESSION * 100) + '%';
    if (left <= 0 && !shownEnd) { shownEnd = true; rec.done = true; save(); sfx.ok(); endNote.hidden = false; toast('15 minutes done. Finish whenever you like.'); }
    if (left <= 0 && clock.tagName !== 'A') { const fin = h('a', { class: 'clock on', href: '#/session/done' }, 'Finish'); clock.replaceWith(fin); clock = fin; }
    if (Math.round(rec.sec) % 10 === 0) save(); t = setTimeout(tick, 500); };
  const endNote = h('div', { class: 'card stack', hidden: true }, h('b', null, 'That is your 15 minutes.'), h('p', { class: 'muted', style: { margin: 0 } }, 'Finish what you are on, or keep going if you like.'), h('a', { class: 'btn primary', href: '#/session/done' }, 'Finish'));
  onLeave(() => { clearTimeout(t); save(); keepAwake(false); }); keepAwake(true);
  const body = h('div', { class: 'stack' });
  const count = { onEach: ({ ok }) => { rec.n++; if (ok) rec.ok++; save(); } };
  const puzzles = (plan, label) => { const box = h('div'); body.append(sec(label)); body.append(box); puzzleRun(box, { plan, ...count }); box.scrollIntoView?.({ behavior: 'smooth' }); };

  if (ty === 'tactics') {
    const L = nextLesson('t');
    if (L && rec.lesson !== 'skip') body.append(lessonCard(L, { onPractice: (e) => { markLesson(L); rec.lesson = L.id; save(); body.querySelector('.lesson button')?.remove(); puzzles((i) => (L.th && i < 6 ? { theme: L.th } : { pool: 'tactic' }), L.th ? 'Practice: ' + themeName(L.th) + ', then mixed' : 'Puzzles at your level'); } }));
    else puzzles(() => ({ pool: 'tactic' }), 'Puzzles at your level');
  } else if (ty === 'openings') {
    const o = nextOpening(); const O = openingById(o.id);
    const more = h('div', { class: 'stack' });
    body.append(openingTrainer(O, { mode: o.mode, onDrilled: () => {
      const due = dueOpenings().filter((id) => id !== O.id);
      more.replaceChildren(h('div', { class: 'btnrow' }, due.length ? h('button', { class: 'btn', onclick: () => { more.replaceChildren(openingTrainer(openingById(due[0]), { mode: 'drill' })); } }, 'Review ' + openingById(due[0]).name) : null,
        h('button', { class: 'btn primary', onclick: () => { more.replaceChildren(); puzzles(() => ({ pool: 'opening', op: OP_FAMILY[O.id] }), 'Puzzles from this opening'); } }, 'Opening puzzles')));
    } }), more);
  } else if (ty === 'endgames') {
    const L = nextLesson('e');
    const practice = (E, th) => { const box = h('div', { class: 'stack' }); body.append(box);
      box.append(endgameTrainer(E, { onWin: () => { } }), h('button', { class: 'btn block', onclick: (e) => { e.currentTarget.remove(); puzzles(() => ({ theme: th || null, pool: 'endgame' }), 'Endgame puzzles'); } }, 'Switch to endgame puzzles')); };
    if (L) body.append(lessonCard(L, { onPractice: () => { markLesson(L); rec.lesson = L.id; save(); body.querySelector('.lesson button')?.remove(); const E = L.e && ENDGAMES.find((x) => x.id === L.e); if (E) practice(E, L.th); else puzzles(() => ({ theme: L.th, pool: 'endgame' }), 'Practice: ' + themeName(L.th)); } }));
    else practice(nextEndgame(), null);
  } else {
    const status = h('p', { class: 'small', style: { margin: '0 4px', color: 'var(--ink2)' } }); const box = h('div', { class: 'stack' }); body.append(status, box);
    const solveLoop = () => {
      const R = reviewDue()[0];
      if (!R) return afterReview();
      const v = reviewView(R, { onDone: (ok) => { rec.n++; if (ok) rec.ok++; save(); } });
      box.replaceChildren(h('b', null, 'Your mistakes'), v.board.el, v.msg, h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: v.hint }, 'Hint'), h('button', { class: 'btn', onclick: v.show }, 'Show'), h('button', { class: 'btn primary', onclick: () => { if (R.due <= Date.now()) { R.due = Date.now() + DAY; R.k = 0; save(); } solveLoop(); } }, 'Next')));
    };
    const afterReview = () => {
      const todo = unanalyzed();
      if (todo.length) { const gm = todo[0]; const btn = h('button', { class: 'btn primary block', onclick: async () => { btn.disabled = true; const n = await analyzeGame(gm, (i, nn) => { btn.textContent = `Stockfish is checking move ${Math.ceil(i / 2)} of ${Math.ceil(nn / 2)}...`; }); toast(n ? `${n} mistake${n > 1 ? 's' : ''} found` : 'No big mistakes in that game'); solveLoop(); } }, 'Find my mistakes');
        box.replaceChildren(h('div', { class: 'card stack' }, h('b', null, `${gm.res === 'W' ? 'Win' : gm.res === 'D' ? 'Draw' : 'Loss'} vs ${gm.oppName} (${gm.opp})`, ), h('p', { class: 'muted', style: { margin: 0 } }, new Date(gm.t * 1000).toLocaleDateString(undefined, { month: 'long', day: 'numeric' }) + '. Stockfish checks each of your moves on this phone; it takes a minute or two.'), btn)); return; }
      const w = weakThemes(1)[0];
      box.replaceChildren(h('p', { class: 'muted', style: { margin: 0 } }, 'No mistakes waiting from your games. ' + (w ? `Practicing your weakest theme instead: ${themeName(w.t)}.` : 'Puzzles at your level instead.')));
      puzzles(() => ({ theme: w?.t || null }), w ? 'Practice: ' + themeName(w.t) : 'Puzzles');
    };
    if (!S.ccom.user) { box.replaceChildren(h('div', { class: 'card stack' }, h('b', null, 'Connect Chess.com'), h('p', { class: 'muted', style: { margin: 0 } }, 'Add your username in Settings and this day turns your real mistakes into puzzles.'), h('a', { class: 'btn', href: '#/settings' }, 'Settings'))); afterReview(); }
    else { (navigator.onLine ? sync({ onStatus: (s) => status.textContent = s }) : Promise.reject(new Error('offline'))).catch((e) => { status.textContent = (e.message === 'busy' ? 'Chess.com is busy right now.' : 'Could not reach Chess.com.') + ' Using the games already on this phone.'; }).finally(solveLoop); }
  }
  setTimeout(tick, 50);
  return page({ title: T.n, back: 'today', large: false, right: h('button', { class: 'iconbtn', onclick: () => boardSettings(), 'aria-label': 'Board settings' }, icon('gear')) },
    h('div', { class: 'stack' }, h('div', { class: 'sessionbar' }, h('div', { class: 'grow' }, h('span', null, T.what)), clock), bar, endNote, body));
});
// Lichess OpeningTags family for each line, used to pick puzzles that came from that opening.
const OP_FAMILY = { italian: 'Italian_Game', italian2: 'Italian_Game', friedliver: 'Italian_Game', twoknightsb: 'Italian_Game', e5black: 'Italian_Game', ruy: 'Ruy_Lopez', ruyb: 'Ruy_Lopez', scotch: 'Scotch_Game', scotchb: 'Scotch_Game', caro: 'Caro-Kann_Defense', caroadv: 'Caro-Kann_Defense', scandi: 'Scandinavian_Defense', frenchadv: 'French_Defense', alapin: 'Sicilian_Defense', qg: 'Queens_Gambit_Declined', qgd: 'Queens_Gambit_Declined', qgdexch: 'Queens_Gambit_Declined', vienna: 'Vienna_Game', viennab: 'Vienna_Game', philidorw: 'Philidor_Defense', englishb: 'English_Opening', london: 'London_System', londonb: 'London_System', londonkid: 'London_System', scholar: 'Kings_Pawn_Game' };
route(/^session\/done$/, () => {
  const r = dayRec() || {}; r.done = true; save();
  const lessonT = [...TACTICS, ...ENDINGS].find((l) => l.id === r.lesson)?.t;
  return page({ title: 'Done for today', back: 'today' },
    h('div', { class: 'card statrow', style: { gridTemplateColumns: 'repeat(3, 1fr)' } }, [[Math.round((r.sec || 0) / 60) + ' min', 'Trained'], [r.n || 0, 'Positions'], [r.n ? Math.round(100 * (r.ok || 0) / r.n) + '%' : '-', 'First try']].map(([v, l]) => h('div', null, h('b', null, String(v)), h('span', null, l)))),
    lessonT ? h('p', { class: 'lsub', style: { marginTop: 14 } }, 'Lesson: ' + lessonT) : null,
    h('div', { class: 'card stack', style: { marginTop: 12 } }, h('b', null, 'Before your next Chess.com game'), h('p', { class: 'muted', style: { margin: 0 } }, 'Every move: what did their move do? Then for your move: what checks, captures and threats do they have after it? Play 15|10 or slower.')),
    h('div', { class: 'gap16' }), h('a', { class: 'btn primary block', href: '#/today' }, 'Back to Today'));
});

// ---- Train hub ----
route(/^train$/, () => page({ title: 'Train', sub: 'Everything in the daily session, open any time.' },
  h('div', { class: 'bento even' },
    tile('c-coral', '#/train/puzzles', 'target', 'Puzzles', `Level ${S.pz.r}` + (dueCount() ? ` · ${dueCount()} due` : '')),
    tile('c-black', '#/train/lessons', 'bulb', 'Lessons', `${Object.keys(S.lessons).length} of ${TACTICS.length + ENDINGS.length} read`),
    tile('c-blue', '#/train/openings', 'book', 'Openings', `${ALL_OPENINGS.filter((o) => opState(o.id).known).length} of ${ALL_OPENINGS.length} known`),
    tile('c-teal', '#/train/endgames', 'flag', 'Endgames', `${ENDGAMES.filter((e) => endState(e.id).reliable).length} of ${ENDGAMES.length} reliable`),
    tile('c-purple', '#/review', 'search', 'My games', S.ccom.user ? `${reviewDue().length} to solve` : 'Connect Chess.com'),
    tile('c-yellow', '#/train/retest', 'repeat', 'Placement', 'Retake the test')),
  sec('Weakest themes'), weakThemes(5).length ? group(...weakThemes(5).map((w) => row({ icon: 'target', title: themeName(w.t), sub: `${w.a - w.m} of ${w.a} solved first try`, href: '#/train/puzzles?theme=' + w.t }))) : h('div', { class: 'card small muted' }, 'Solve a few dozen puzzles and your weakest themes show up here.')));
route(/^train\/retest$/, () => { const box = h('div'); placement(box, (est) => { toast('Puzzle level set to ' + est); go('train'); }); return page({ title: 'Placement', back: 'train', large: false }, box); });

// ---- Plan ----
function planWeeks() {
  // 26 weeks; per week 3 tactics lessons, 2 opening days (one new line), 1 endgame lesson, 1 games day.
  const w = []; let t = 0, e = 0, o = 0; const order = ['scholar', 'italian', 'e5black', 'twoknightsb', 'friedliver', 'italian2', 'qgd', 'london', 'caroadv', 'alapin', 'frenchadv', 'scotchb', 'ruyb', 'londonb', 'scotch', 'philidorw', 'englishb', 'viennab', 'qg', 'qgdexch', 'londonkid', 'ruy', 'vienna', 'caro', 'scandi'];
  for (let i = 0; i < 26; i++) { const tl = TACTICS.slice(t, t + 3); t += 3; const el = ENDINGS[e++]; const op = order[o++];
    w.push({ i, tactics: tl.map((x) => x.t), endgame: el ? el.t : 'Practice weakest endgame', opening: op ? openingById(op).name : 'Review all lines' }); }
  return w;
}
route(/^plan$/, () => {
  const p = pace(); const st = START(); const weekNow = Math.floor((Date.now() - st) / (7 * DAY));
  const fmt = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const doneT = TACTICS.filter((l) => S.lessons[l.id]).length; const contentWeek = Math.floor(doneT / 3);
  return page({ title: 'Plan', sub: `${fmt(st)} to ${fmt(END())}: 1700 Rapid on Chess.com.` },
    h('div', { class: 'card stack' }, h('b', null, 'Where you stand'),
      p && p.st >= TARGET ? h('p', { style: { margin: 0 } }, `Started at ${p.st}, already above 1700. Now ${p.now ?? '-'}.`) : p ? h('p', { style: { margin: 0 } }, `Started at ${p.st}. Now ${p.now ?? '-'}. The straight line to 1700 would be at ${p.plan} today, which needs about ${p.perMonth} points a month.` + (p.gain30 != null ? ` Your last 30 days: ${p.gain30 >= 0 ? '+' : ''}${p.gain30}.` : '')) : h('p', { style: { margin: 0 } }, 'Connect Chess.com in Settings to track your rating against the plan.'),
      p?.nextGoal ? h('p', { class: 'muted', style: { margin: 0 } }, `Next 30-day goal: ${p.nextGoal}. It is set from your recent pace (at least +40), so it stays reachable.`) : null),
    sec('How realistic is 1700 in 6 months?'),
    h('div', { class: 'card stack' },
      h('p', { style: { margin: 0 } }, 'Honestly: it would be exceptional. In ChessGoals\' survey of about 400 players, an adult starting at 800 (studying about 4 hours a week) gained a median of +194 points in 12 months; the top quarter gained over +483. Gains slow down as you climb: around 1200 the median was +95 a year.'),
      h('p', { style: { margin: 0 } }, 'Their beginner plan suggests 4 to 10 hours a week, mostly playing slow games. This app is 15 minutes a day (under 2 hours a week) plus your games, so your Chess.com games matter as much as the training.'),
      h('p', { class: 'muted', style: { margin: 0 } }, 'A realistic hope for 6 months is +200 to +400. 1700 stays the target; the next-goal number adapts to what you actually do.'),
      h('p', { class: 'small dim', style: { margin: 0 } }, 'Sources are listed at the bottom of this page.')),
    sec('What the plan is built on'),
    h('div', { class: 'card stack' },
      h('p', { style: { margin: 0 } }, 'Below 1700 most games are lost to unsafe moves, not bad strategy (Dan Heisman). So the core is the safety check and tactics, then endgames. The Chess.com study guides for 600-1000 and 1000-1400 rank tactics first and openings last.'),
      h('p', { style: { margin: 0 } }, 'You asked to lean on openings too, so two days a week teach real lines with the reason for each move. Keep them short in your games: the first 5 to 8 moves, then play on principles.'),
      h('p', { style: { margin: 0 } }, 'Play your Chess.com games at 15|10 or slower, as the guides recommend, so you have time for the safety check.')),
    sec('Your week'),
    group(...[1, 2, 3, 4, 5, 6, 0].map((d) => { const ty = WEEK[d]; return row({ icon: TYPES[ty].ic, tone: TYPES[ty].tl, title: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d] + ': ' + TYPES[ty].n, sub: TYPES[ty].what, chev: false }); })),
    sec('26 weeks', h('span', { class: 'small' }, `Calendar week ${Math.min(26, weekNow + 1)}`)),
    h('p', { class: 'small', style: { margin: '-4px 4px 10px', color: 'var(--ink2)' } }, 'The content moves at your pace, not the calendar: missing a day just means the next lesson waits for you.' + (contentWeek !== weekNow ? ` Your lessons are at week ${contentWeek + 1}.` : '')),
    group(...planWeeks().map((w) => h('div', { class: 'rowi' + (w.i === contentWeek ? ' on' : '') }, h('div', { class: 'tile ' + (w.i < contentWeek ? 'g' : 's') }, w.i < contentWeek ? icon('check') : h('b', { style: { fontSize: '14px' } }, String(w.i + 1))),
      h('div', { class: 't' }, h('b', { style: { whiteSpace: 'normal' } }, w.tactics.join(' · ') || 'Puzzles on your weakest themes'), h('span', { style: { whiteSpace: 'normal' } }, `Opening: ${w.opening}. Endgame: ${w.endgame}.`))))),
    sec('Sources'),
    group(...Object.values(SOURCES).map(([t, u]) => h('a', { class: 'rowi', href: u, target: '_blank', rel: 'noopener' }, h('div', { class: 't' }, h('b', { style: { whiteSpace: 'normal' } }, t), h('span', null, u.replace(/^https?:\/\/(www\.)?/, '')))))));
});

// ---- Progress ----
route(/^progress$/, () => {
  const c = S.ccom; const p = pace();
  const pts = c.hist.map((x) => ({ t: x.t * 1000, r: x.r }));
  const pz = S.pz.hist.map((x) => ({ t: Date.parse(x.d + 'T12:00'), r: x.r }));
  const sessions = Object.entries(S.days).filter(([k, r]) => r.sec > 60);
  const month = sessions.filter(([k]) => Date.parse(k) > Date.now() - 30 * DAY);
  return page({ title: 'Progress', sub: 'Your real numbers, next to the plan.' },
    sec('Chess.com Rapid', c.user ? h('button', { onclick: async (e) => { e.currentTarget.textContent = 'Syncing...'; try { await sync(); } catch { toast('Could not reach Chess.com'); } render(); } }, 'Sync') : null),
    h('div', { class: 'card' }, c.user ? [ratingChart(pts, p ? { target: TARGET, start: { t: START().getTime(), r: p.st }, end: { t: END().getTime() } } : {}),
      h('p', { class: 'small muted', style: { margin: '8px 0 0' } }, p ? 'Solid line: your rapid rating after each game. Dashed: the straight line from your start to 1700.' : 'Your rapid rating after each game.')] : h('p', { class: 'muted', style: { margin: 0 } }, 'Add your Chess.com username in Settings.')),
    c.user && c.record ? h('div', { class: 'card statrow', style: { marginTop: 10 } }, [[c.rapid ?? '-', 'Rapid'], [c.best ?? '-', 'Best'], [Math.round(100 * c.record.win / Math.max(1, c.record.win + c.record.draw + c.record.loss)) + '%', 'Won'], [c.record.win + c.record.draw + c.record.loss, 'Games']].map(([v, l]) => h('div', null, h('b', null, String(v)), h('span', null, l)))) : null,
    sec('Puzzle level'),
    h('div', { class: 'card' }, pz.length > 1 ? ratingChart(pz, { height: 140 }) : h('p', { class: 'muted', style: { margin: 0 } }, `Level ${S.pz.r}. The chart appears after a few days of puzzles.`)),
    h('div', { class: 'card statrow', style: { marginTop: 10 } }, [[S.pz.r, 'Level'], [S.pz.n, 'Puzzles'], [dueCount(), 'Misses due'], [month.length, 'Sessions, 30d']].map(([v, l]) => h('div', null, h('b', null, String(v)), h('span', null, l)))),
    sec('Knowledge'),
    group(row({ icon: 'bulb', tone: 'n', title: 'Lessons', detail: `${Object.keys(S.lessons).length}/${TACTICS.length + ENDINGS.length}`, href: '#/train/lessons' }),
      row({ icon: 'book', tone: 'b', title: 'Openings known', detail: `${ALL_OPENINGS.filter((o) => opState(o.id).known).length}/${ALL_OPENINGS.length}`, href: '#/train/openings' }),
      row({ icon: 'flag', tone: 't', title: 'Endgames reliable', detail: `${ENDGAMES.filter((e) => endState(e.id).reliable).length}/${ENDGAMES.length}`, href: '#/train/endgames' }),
      row({ icon: 'search', tone: 'p', title: 'Mistakes to review', detail: String(S.review.length), href: '#/review' })),
    weakThemes(5).length ? [sec('Weakest puzzle themes'), group(...weakThemes(5).map((w) => row({ icon: 'target', title: themeName(w.t), sub: `${Math.round(100 * (w.a - w.m) / w.a)}% first try, ${w.a} tried`, href: '#/train/puzzles?theme=' + w.t })))] : null);
});

// ---- Settings ----
route(/^settings$/, () => {
  const inp = h('input', { placeholder: 'Chess.com username', 'aria-label': 'Chess.com username', autocapitalize: 'off', autocorrect: 'off', autocomplete: 'username', spellcheck: false, enterkeyhint: 'go', value: S.ccom.user || '', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); inp.closest('.card').querySelector('.btn.primary').click(); } } });
  const msg = h('p', { class: 'small muted', style: { margin: 0 } }, S.ccom.user ? (S.ccom.synced && S.ccom.synced <= Date.now() ? 'Last synced ' + new Date(S.ccom.synced).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '.' : 'Not synced yet.') : 'No password needed. The app reads your public rapid games.');
  const saveUser = async (e) => { const btn = e.currentTarget; const v = inp.value.trim(); if (!v) { S.ccom = { user: '', games: [], hist: [], last: 0, reviewed: {} }; save(); msg.textContent = 'Disconnected.'; return; }
    btn.disabled = true; msg.textContent = 'Checking...';
    try { const r = await checkUser(v); const changed = r.user !== S.ccom.user; if (changed) S.ccom = { user: r.user, games: [], hist: [], last: 0, reviewed: {} }; S.ccom.rapid = r.rapid; if (S.setup && S.setup.rapid0 == null) S.setup.rapid0 = r.rapid; save();
      await sync({ onStatus: (s) => msg.textContent = s }); }
    catch (err) { msg.textContent = /^(HTTP|busy|Failed|NetworkError|Load failed)/.test(err.message) ? (err.message === 'busy' ? 'Chess.com is busy. Try again in a minute.' : 'Could not reach Chess.com. Check the connection.') : err.message; } btn.disabled = false; };
  return page({ title: 'Settings', back: 'today' },
    sec('Chess.com'), h('div', { class: 'card stack' }, inp, h('button', { class: 'btn primary', onclick: saveUser }, 'Save and sync'), msg,
      h('p', { class: 'small dim', style: { margin: 0 } }, 'Loose Pieces is not affiliated with Chess.com. It uses Chess.com\'s public data API.')),
    sec('Background'), bgPicker(),
    sec('Board and sound'), group(row({ icon: 'grid', title: 'Board and pieces', onclick: () => boardSettings() })),
    h('div', { class: 'group', style: { marginTop: 10 } }, h('label', { class: 'rowi' }, h('div', { class: 'tile n' }, icon('bolt')), h('div', { class: 't' }, h('b', null, 'Sound effects'), h('span', null, 'Moves, right and wrong answers')), h('input', { type: 'checkbox', role: 'switch', class: 'switch', checked: S.sound !== false, onchange: (e) => { S.sound = e.target.checked; save(); if (S.sound) sfx.ok(); } }))),
    sec('Backup'),
    group(row({ icon: 'dl', tone: 'n', title: 'Export backup', sub: 'Progress, plan, reviews', onclick: exportData }), row({ icon: 'ul', title: 'Import backup', sub: 'Replace this device\'s data', onclick: importData })),
    sec('Data'),
    group(row({ icon: 'trash', tone: 'c', title: 'Start over', sub: 'Deletes all progress on this device', onclick: async () => { if (await confirmSheet('Start over?', 'All progress, the plan start date and your reviews on this device will be erased. This cannot be undone.', 'Erase')) { localStorage.removeItem('loosepieces.v1'); location.hash = ''; location.reload(); } } })),
    h('p', { class: 'small center', style: { marginTop: 24, color: 'var(--ink2)' } }, 'Loose Pieces · Engine: Stockfish 19 (GPLv3) · Puzzles: Lichess database (CC0) · Pieces: cburnett (CC BY-SA 3.0) · Rules: chess.js (BSD-2) · Sounds: Kenney (CC0)'));
});
function exportData() {
  const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: 'loose-pieces-backup-' + todayKey() + '.json' });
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

startFelt();
render();
if ('serviceWorker' in navigator && location.protocol !== 'file:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
  const had = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => { });
}
