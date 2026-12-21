// The coach on screen: a speech bubble with a voice. Lines are recorded (voice/) and played through Web Audio;
// a line with no recording falls back to the phone's own voice.
import { h, icon, S, save, ac } from './core.js';
import { PIECES } from './pieces.js';
import { VO, CORE } from './data-voice.js';
import { L } from './data-lines.js';
export { L };

export const voiceOn = () => S.voice !== false;
const cache = new Map(); let src = null, gen = 0;
export const one = (x) => (Array.isArray(x) ? x[Math.floor(Math.random() * x.length)] : x);
async function load(f) { if (!cache.has(f)) cache.set(f, fetch('voice/' + f).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((a) => new Promise((ok, no) => ac().decodeAudioData(a, ok, no))).catch((e) => { cache.delete(f); throw e; })); return cache.get(f); }
export function hush() { gen++; try { src?.stop(); } catch { } src = null; try { window.speechSynthesis?.cancel(); } catch { } document.querySelectorAll('.cbox.talk').forEach((e) => e.classList.remove('talk')); }
// Speaks one line now, replacing whatever was being said. Browsers allow sound only after the first tap.
export async function say(text, el) {
  hush(); if (!text || !voiceOn() || document.hidden || navigator.userActivation?.hasBeenActive === false) return; const g = gen; const stop = () => el?.classList.remove('talk');
  const f = VO[text];
  try { if (!f) throw 0; const b = await load(f); if (g !== gen) return; const c = ac(); src = c.createBufferSource(); src.buffer = b; const v = c.createGain(); v.gain.value = .95; src.connect(v).connect(c.destination); src.onended = () => { if (g === gen) stop(); }; el?.classList.add('talk'); src.start(); }
  catch { if (g !== gen || !('speechSynthesis' in window)) return; const u = new SpeechSynthesisUtterance(speakable(text)); u.lang = 'en-US'; u.rate = 1; u.onend = u.onerror = stop; el?.classList.add('talk'); speechSynthesis.speak(u); }
}
export const preload = (texts) => { if (voiceOn()) for (const t of texts) if (VO[t]) load(VO[t]).catch(() => { }); };
// Saves the everyday lines for offline use, a few at a time, when the phone is not on data saver.
export async function saveVoice() { if (!voiceOn() || !navigator.onLine || navigator.connection?.saveData || !navigator.serviceWorker?.controller) return; for (const f of new Set(Object.values(VO).slice(0, CORE))) { if (document.hidden || !voiceOn()) return; try { if (!(await caches.match('voice/' + f))) await fetch('voice/' + f); } catch { return; } } }
// Chess notation as words, for the voice.
export function speakable(t) {
  const N = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
  return t.replace(/\b\d+\.(\.\.)?\s*(?=[KQRBN]?[a-h1-8]?x?[a-h][1-8]|O-O)/g, '').replace(/\.\.\./g, '').replace(/\?\?/g, ',').replace(/\b(NOT|AND)\b/g, (w) => w.toLowerCase()).replace(/O-O-O/g, 'castle long').replace(/O-O/g, 'castle').replace(/\b([KQRBN])([a-h1-8]?)(x?)([a-h][1-8])([+#?!]*)/g, (_, p, d, x, s, e) => N[p] + ' ' + (x ? 'takes ' : '') + s + (e.includes('+') ? ' check' : e.includes('#') ? ' mate' : '')).replace(/\b([a-h])x([a-h][1-8])/g, '$1 takes $2').replace(/([a-h][1-8])[-–](?=[a-h][1-8])/g, '$1, ').replace(/ [—–] /g, ', ').replace(/["“”]/g, '').replace(/\ba([1-8])\b/g, 'A$1').replace(/^[a-z]/, (c) => c.toUpperCase());
}
export const avatar = (color = 'w') => h('span', { class: 'cav', 'aria-hidden': 'true' }, h('i', { style: { backgroundImage: `url("${PIECES[color + 'n']}")` } }));
// The bubble. `voice` is what is spoken when it differs from the text. say(line, { kick, right, tone, quiet, extra }): kick = small label on top, right = small text at its end.
export function coachBox({ kick = 'Coach', cls = '' } = {}) {
  let last = '';
  const k = h('span', { class: 'ck' }), r = h('span', { class: 'cr' }), p = h('p'); const x = h('div', { class: 'cx', hidden: true });
  const el = h('div', { class: 'cbox ' + cls, role: 'status', 'aria-live': 'polite' }, h('button', { class: 'cavb', 'aria-label': 'Say it again', onclick: () => say(last, el) }, avatar()), h('div', { class: 'cb' }, h('div', { class: 'ch' }, k, r), p, x));
  // Training screens give the bubble a fixed height: step the text size down until the line fits.
  const over = () => { const b = el.lastChild; return b.scrollHeight > b.clientHeight + 1; };
  const step = () => { if (!el.isConnected || !el.closest('.tframe')) return; for (const c of ['long', 'xl', 'xs']) if (over()) el.classList.add(c); };
  const fit = () => { el.classList.remove('xs'); if (el.isConnected) step(); else requestAnimationFrame(step); };
  const api = { el, get text() { return last; },
    say(line, { kick: kk, right, tone = '', quiet = false, extra = null, voice = null } = {}) { const t = one(line) || ''; last = one(voice) || t; p.textContent = t; el.classList.toggle('long', t.length > 74); el.classList.toggle('xl', t.length > 112); p.className = tone; if (kk != null) k.textContent = kk; if (right !== undefined) r.replaceChildren(right); x.hidden = !extra; x.replaceChildren(extra); fit(); if (!quiet) say(last, el); return api; },
    // Remembers what the bubble shows now; calling the result shows it again, silently.
    snap() { const t = p.textContent, c = p.className, kk = k.textContent, rr = [...r.childNodes], cl = ['long', 'xl'].map((x) => [x, el.classList.contains(x)]), v = last; return () => { hush(); p.textContent = t; p.className = c; k.textContent = kk; r.replaceChildren(...rr); cl.forEach(([x, on]) => el.classList.toggle(x, on)); last = v; fit(); }; },
    set(kk, right) { if (kk != null) k.textContent = kk; if (right !== undefined) r.replaceChildren(right); return api; } };
  k.textContent = kick; return api;
}
// Sound switch for the top bar of training screens.
export function voiceBtn() { const b = h('button', { class: 'iconbtn vbtn' + (voiceOn() ? '' : ' off'), 'aria-label': 'Coach voice', 'aria-pressed': String(voiceOn()), onclick: () => { S.voice = !voiceOn(); save(); b.classList.toggle('off', !voiceOn()); b.setAttribute('aria-pressed', String(voiceOn())); if (!voiceOn()) hush(); } }, icon('vol')); return b; }
