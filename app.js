/* The course app. Content lives in lessons/. Progress is saved in this browser only. */
{
const L = window.LESSONS, EX = window.EXAMS, PR = window.PRIMER, RES = window.RESOURCES, LEX = window.LEX;
const app = document.getElementById('app'), nav = document.getElementById('nav'), pop = document.getElementById('pop');
const $ = (s, r = app) => r.querySelector(s), $$ = (s, r = app) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const TERMS = ['Sounds and first contact', 'Everyday life together', 'Your topics', 'Sounding like yourself'];
const STEPS = [
  ['words', 'Words and dialogue', 'Read, listen, tap every word', 20],
  ['grammar', 'Grammar', 'How the sentences work, and why', 25],
  ['slides', 'Lecture slides', 'A quick second pass over the lesson', 8],
  ['drill', 'Exercises', 'Build, repair and explain sentences', 20],
  ['speak', 'Speaking', 'Shadow, role-play, then your own words', 20],
  ['listen', 'Listening', 'Real voices from outside the course', 15],
  ['quiz', 'Lesson quiz', '14 questions, 80% to pass', 12]];

/* ---------- saved progress ---------- */
const KEY = 'chinese-course-v1', DAY = 864e5;
const fresh = () => ({done: {}, quiz: {}, exam: {}, cards: {}, newDay: '', newCount: 0, mins: 30, pinyin: 'fade', rate: .8, voice: '', theme: ''});
let S = fresh(), canSave = true;
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { canSave = false; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { canSave = false; } };
const theme = () => S.theme ? document.documentElement.dataset.theme = S.theme : delete document.documentElement.dataset.theme;
if (S.theme) theme();
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
let toastT; const toast = t => { const e = document.getElementById('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); };

/* ---------- speech ---------- */
const synth = window.speechSynthesis; let voices = [];
const loadVoices = () => { voices = synth ? synth.getVoices().filter(v => /^(zh|cmn)/i.test(v.lang) && !/HK|yue|TW|Hant/i.test(v.lang + v.name)) : []; };
loadVoices(); if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', () => { loadVoices(); if (voices.length) $$('.novoice').forEach(e => e.remove()); });
const voice = () => voices.find(v => v.name === S.voice) || voices.find(v => /natural|premium|enhanced|xiaoxiao|google/i.test(v.name)) || voices[0];
function say(text, slow, then) {
  if (!synth) return then && then();
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/……/g, '，')); u.lang = 'zh-CN';
  if (voice()) u.voice = voice();
  u.rate = slow ? .5 : S.rate; if (then) u.onend = then; synth.speak(u); say.u = u;
}
const speaker = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7h4l5-4v14l-5-4H3zM14 6.5a5 5 0 010 7M15.5 4a8 8 0 010 12" stroke="currentColor" stroke-width="0"/><path d="M14.2 6.2a5 5 0 010 7.6" fill="none" stroke="var(--pen)" stroke-width="1.6"/></svg>';
const playBtn = t => `<button class="play" data-say="${esc(t)}" aria-label="Play ${esc(t)}">${speaker}</button>`;
const noVoice = () => synth && voices.length ? '' : '<p class="warn novoice">No Mandarin voice found on this device yet. On iPhone: Settings, Accessibility, Spoken Content, Voices, Chinese (China mainland). On Android: install the Chinese voice in Google\'s Speech Services. On a PC, Microsoft Edge has good ones built in. Then reopen this page.</p>';

/* ---------- Chinese text ---------- */
const bare = t => t.replace(/^[^\u4e00-\u9fffA-Za-z0-9]+|[^\u4e00-\u9fffA-Za-z0-9]+$/g, '');
const plain = s => s.map(t => t[0]).join('');
let curLesson = 1;
const hides = z => { if (S.pinyin === 'all') return false; if (S.pinyin === 'none') return true; const x = LEX[z]; return curLesson > 16 && x && x[2] < curLesson - 7; };
const tok = (t, force) => `<span class="w${!force && t[1] && hides(bare(t[0])) ? ' hid' : ''}" data-w="${esc(bare(t[0]))}" data-p="${esc(t[1])}"><i>${esc(t[1]) || '&nbsp;'}</i><b>${esc(t[0])}</b></span>`;
const zh = (s, cls = '', force) => `<span class="zh ${cls}" lang="zh-CN">${s.map(t => tok(t, force)).join('')}</span>`;
const mix = x => Array.isArray(x) ? zh(x) : esc(x);
const lineHTML = (s, en, who) => `<div class="line ${who === 'Y' ? 'me' : ''}">${playBtn(plain(s))}<div>${who ? `<div class="who">${{Y: 'You', X: 'Xiaoyu', J: 'Ajie'}[who]}</div>` : ''}${zh(s)}<p class="en">${esc(en)}</p></div></div>`;
const slotHTML = x => `<div class="xray">${x[0].map(([r, t]) => `<div class="slot ${/^Verb/.test(r) ? 'v' : ''}"><small>${esc(r)}</small>${zh(t)}</div>`).join('')}</div><p class="soft">${esc(x[1])}</p>`;

document.addEventListener('click', e => {
  const s = e.target.closest('[data-say]'); if (s) { say(s.dataset.say); return; }
  const w = e.target.closest('.w'); 
  if (w && !e.target.closest('button') && w.dataset.w) {
    const x = LEX[w.dataset.w]; w.classList.remove('hid'); say(w.dataset.w);
    pop.innerHTML = `<b lang="zh-CN">${esc(w.dataset.w)}</b><span>${esc(w.dataset.p || (x && x[0]) || '')}<br>${esc(x ? x[1] : '')}</span><button>Close</button>`; pop.hidden = false; return;
  }
  if (!pop.hidden) pop.hidden = true;
});

/* ---------- review cards (spaced repetition) ---------- */
const cardOf = id => {
  const [k, n, i] = id.split(':'), l = L[n - 1]; if (!l) return null;
  if (k === 'w') { const v = l.vocab[i]; return v && {han: v[0], py: v[1], en: v[2]}; }
  const m = l.more[i]; return m && {s: m[0], han: plain(m[0]), en: m[1]};
};
function unlock(n, kind) { const l = L[n - 1]; (kind === 'words' ? l.vocab.map((_, i) => `w:${n}:${i}`) : l.more.map((_, i) => `s:${n}:${i}`)).forEach(id => { if (!S.cards[id]) S.cards[id] = {n: 0, i: 0, e: 2.4, d: 0}; }); }
const newCap = () => Math.max(6, Math.round(S.mins * .4));
function dueList() {
  const now = Date.now(), ids = Object.keys(S.cards).filter(cardOf), used = S.newDay === today() ? S.newCount : 0;
  return [...ids.filter(i => S.cards[i].n && S.cards[i].d <= now).sort((a, b) => S.cards[a].d - S.cards[b].d), ...ids.filter(i => !S.cards[i].n).slice(0, Math.max(0, newCap() - used))];
}
function grade(id, g) {
  const c = S.cards[id]; if (!c.n) { if (S.newDay !== today()) { S.newDay = today(); S.newCount = 0; } S.newCount++; }
  c.i = nextInt(c, g); if (g === 0) c.e = Math.max(1.5, c.e - .2); if (g === 1) c.e = Math.max(1.5, c.e - .1);
  c.n++; c.d = g === 0 ? Date.now() : Date.now() + c.i * DAY - 4 * 36e5; save();
}
const nextInt = (c, g) => g === 0 ? 0 : g === 1 ? Math.max(1, Math.round(c.i * 1.2)) : c.i < 1 ? 1 : c.i < 3 ? 3 : Math.round(c.i * c.e);

/* ---------- questions ---------- */
const TONE = {'āēīōūǖ': 1, 'áéíóúǘ': 2, 'ǎěǐǒǔǚ': 3, 'àèìòùǜ': 4};
const flat = p => p.toLowerCase().normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC').replace(/ü/g, 'v').replace(/[^a-z]/g, '');
const tones = p => p.split(/\s+/).join('').match(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g)?.map(c => Object.entries(TONE).find(([k]) => k.includes(c))[1]) || [];
const TIMES = new Set('今天 明天 昨天 现在 晚上 早上 下午 周末 最近 以前 刚才 其实 可能 小时候'.split(' ')), PRO = new Set('我 你 他 她 我们 你们 他们'.split(' '));
const canon = a => { a = [...a]; let i = 0; while (i < a.length && TIMES.has(a[i])) i++; if (i && PRO.has(a[i])) { const p = a.splice(i, 1)[0]; a.unshift(p); } return a.join(' '); };
const sents = l => [...l.more, ...l.grammar.flatMap(g => g.x), ...l.dialogue.map(d => [d[1], d[2]])];
const buildable = s => s[0].length > 2 && s[0].length < 10 && !s[0].slice(0, -1).some(t => /[。！？：…"“]/.test(t[0])) && s[0].every(t => bare(t[0]));
const uniqBy = (a, f) => { const m = new Set(); return a.filter(x => !m.has(f(x)) && m.add(f(x))); };
const mk = {
  build: (l, s) => ({n: l.n, type: 'tiles', sec: 'grammar', head: 'Put this into Chinese', prompt: esc(s[1]), ans: s[0], say: plain(s[0]), why: ''}),
  fix: (l, f) => ({n: l.n, type: 'tiles', sec: 'grammar', head: 'This sentence is broken. Rebuild it correctly', prompt: `<span class="bad-s">${zh(f[0])}</span>${f[3] ? `<p class="soft">${esc(f[3])}</p>` : ''}`, ans: f[1], say: plain(f[1]), why: f[2]}),
  reason: (l, f, pool) => ({n: l.n, type: 'mc', sec: 'grammar', head: 'Why is this sentence wrong?', prompt: zh(f[0]) + (f[3] ? `<p class="soft">${esc(f[3])}</p>` : ''), opts: [f[2], ...pick(uniqBy(pool.filter(x => x[2] !== f[2]), x => x[2]), 2).map(x => x[2])], why: 'Correct version: ' + zh(f[1]), rawWhy: true}),
  slot: (l, x) => ({n: l.n, type: 'slots', sec: 'grammar', head: 'Put each piece in its slot', prompt: esc(x[1]), x, say: x[0].map(a => plain(a[1])).join('')}),
  check: (l, g) => ({n: l.n, type: 'mc', sec: 'grammar', head: g.t, prompt: esc(g.q.q), opts: g.q.o, why: g.q.w}),
  hear: (l, s, pool) => ({n: l.n, type: 'mc', sec: 'listening', head: 'Listen. What does it mean?', audio: plain(s[0]), prompt: '', opts: [s[1], ...pick(uniqBy(pool.filter(x => x[1] !== s[1]), x => x[1]), 2).map(x => x[1])], why: zh(s[0], '', true), rawWhy: true}),
  word: (l, v, pool) => ({n: l.n, type: 'mc', sec: 'words', head: 'Which word means this?', prompt: esc(v[2]), opts: [[[v[0], v[1]]], ...pick(uniqBy(pool.filter(x => x[0] !== v[0] && x[2] !== v[2]), x => x[0]), 3).map(x => [[x[0], x[1]]])], say: v[0], why: ''}),
  type: (l, v) => ({n: l.n, type: 'type', sec: 'words', head: 'Type the pinyin (tones optional)', prompt: esc(v[2]), v, say: v[0]}),
  tone: (l, v) => { const t = tones(v[1]).join('-'), all = new Set([t]); while (all.size < 3) { all.add(tones(v[1]).map(x => Math.random() < .5 ? 1 + (Math.random() * 4 | 0) : x).join('-')); } const nm = {1: '¯ high', 2: '´ rising', 3: 'ˇ low', 4: '` falling'}; const f = x => x.split('-').map(y => nm[y]).join(',  '); return {n: l.n, type: 'mc', sec: 'listening', head: 'Which tones do you hear?', audio: v[0], prompt: '', opts: [...all].map(f), why: zh([[v[0], v[1]]], '', true) + ' ' + esc(v[2]), rawWhy: true}; }
};
const toneable = v => { const c = v[0].replace(/[^\u4e00-\u9fff]/g, '').length; return c < 3 && tones(v[1]).length === c; };
function makeSet(ls, n, mixIn) {
  const pool = ls.flatMap(sents), voc = ls.flatMap(l => l.vocab), fixes = ls.flatMap(l => l.fix), allFix = L.slice(Math.max(0, ls[0].n - 3), ls.at(-1).n + 2).flatMap(l => l.fix), of = f => ls.find(f);
  const t = (a, f) => shuffle(ls.flatMap(l => a(l).map(x => f(l, x))));
  const Q = {
    build: t(l => sents(l).filter(buildable), mk.build), fix: t(l => l.fix, mk.fix), reason: t(l => l.fix, (l, f) => mk.reason(l, f, allFix)),
    slot: t(l => l.xray.filter(x => x[0].length > 2), mk.slot), check: t(l => l.grammar, mk.check), hear: t(l => sents(l), (l, s) => mk.hear(l, s, pool)),
    word: t(l => l.vocab, (l, v) => mk.word(l, v, voc)), type: t(l => l.vocab.filter(v => flat(v[1]).length > 1), mk.type), tone: t(l => l.vocab.filter(toneable), mk.tone)};
  const out = []; for (const [k, c] of Object.entries(mixIn)) out.push(...(Q[k].splice(0, c)));
  return out.slice(0, n);
}

/* renders one question; done(correct) is called once. feedback=false hides the answer (exam mode) */
function ask(host, q, done, feedback = true) {
  const say1 = q.audio ? `<div class="row"><button class="btn alt" data-say="${esc(q.audio)}">Play</button><button class="btn alt" id="slow">Slowly</button></div>` : '';
  host.innerHTML = `<p class="soft">${esc(q.head)}</p><div style="font-size:21px;line-height:1.45;margin-bottom:8px">${q.prompt}</div>${say1}<div id="qa"></div><div id="fb" aria-live="polite"></div>`;
  if (q.audio) { $('#slow', host).onclick = () => say(q.audio, true); if (synth) setTimeout(() => say(q.audio), 250); }
  const qa = $('#qa', host), fb = $('#fb', host); let over = false;
  const finish = (ok, model) => {
    if (over) return; over = true;
    if (!feedback) return done(ok);
    if (q.say) say(q.say);
    fb.innerHTML = `<div class="fb"><b class="${ok ? 'ok-t' : 'no-t'}">${ok ? 'Correct' : 'Not quite'}</b>${model ? `<p>${model}</p>` : ''}${q.why ? `<p>${q.rawWhy ? q.why : esc(q.why)}</p>` : ''}</div>`;
    done(ok);
  };
  if (q.type === 'mc') {
    const o = shuffle(q.opts.map((x, i) => [x, i === 0]));
    qa.innerHTML = `<div class="opts">${o.map(([x], i) => `<button class="opt" data-i="${i}">${mix(x)}</button>`).join('')}</div>`;
    $$('.opt', qa).forEach(b => b.onclick = () => { if (over) return; const ok = o[b.dataset.i][1]; if (feedback) $$('.opt', qa).forEach((c, i) => { if (o[i][1]) c.classList.add('ok'); else if (c === b) c.classList.add('no'); }); else b.classList.add('sel'); finish(ok); });
  } else if (q.type === 'type') {
    qa.innerHTML = `<form class="row"><input class="in" style="flex:1 1 200px" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Pinyin answer"><button class="btn">Check</button></form>`;
    $('form', qa).onsubmit = e => { e.preventDefault(); const v = $('input', qa).value.trim(); if (!v || over) return; const ok = flat(v) === flat(q.v[1]) || v === q.v[0]; $('input', qa).blur(); $('button', qa).disabled = true; finish(ok, zh([[q.v[0], q.v[1]]], '', true)); };
  } else {
    const slots = q.type === 'slots' ? q.x[0] : null;
    const items = shuffle(slots ? slots.map(([r, t]) => ({t: bareAll(t), p: t.map(x => x[1]).join(' ')})) : q.ans.map(t => ({t: bare(t[0]), p: t[1]})));
    const target = slots ? slots.map(s => bareAll(s[1])) : q.ans.map(t => bare(t[0])); let a = [];
    const draw = () => {
      qa.innerHTML = (slots ? `<div class="xray">${slots.map(([r], i) => `<div class="slot"><small>${esc(r)}</small><span style="min-height:34px;font-size:22px" lang="zh-CN">${a[i] === undefined ? '＿＿' : esc(items[a[i]].t)}</span></div>`).join('')}</div>` : `<div class="tiles ans" aria-label="Your sentence">${a.map((i, k) => `<button class="tile" data-u="${k}">${tileTxt(items[i])}</button>`).join('')}</div>`)
        + `<div class="tiles">${items.map((x, i) => `<button class="tile" data-i="${i}" ${a.includes(i) ? 'disabled' : ''}>${tileTxt(x)}</button>`).join('')}</div><div class="row"><button class="btn" id="chk" ${a.length === items.length ? '' : 'disabled'}>Check</button><button class="btn alt" id="undo" ${a.length ? '' : 'disabled'}>Undo</button></div>`;
      $$('[data-i]', qa).forEach(b => b.onclick = () => { a.push(+b.dataset.i); draw(); });
      $$('[data-u]', qa).forEach(b => b.onclick = () => { a.splice(+b.dataset.u, 1); draw(); });
      $('#undo', qa).onclick = () => { a.pop(); draw(); };
      $('#chk', qa).onclick = () => { const mine = a.map(i => items[i].t), ok = slots ? mine.join('|') === target.join('|') : canon(mine) === canon(target); $$('button', qa).forEach(b => b.disabled = true); finish(ok, slots ? slotHTML(q.x) : zh(q.ans, '', true)); };
    }; draw();
  }
}
const bareAll = t => t.map(x => bare(x[0])).join('');
const lower = (p, t) => /中|英国|美国|北京|阿杰|小雨|小明|毛|微信/.test(t) ? p : p.toLowerCase();
const tileTxt = x => `${x.p && !hides(x.t) ? `<small>${esc(lower(x.p, x.t))}</small>` : ''}${esc(x.t)}`;

/* run a list of questions one at a time */
function run(host, qs, {feedback = true, title = '', end}) {
  let i = 0; const res = [];
  const step = () => {
    if (i >= qs.length) return end(res);
    host.innerHTML = `<div class="bar"><i style="width:${i / qs.length * 100}%"></i></div><p class="soft small">${esc(title)} Question ${i + 1} of ${qs.length}</p><div class="q"></div><p style="margin-top:18px"><button class="btn" id="next" hidden>Next</button></p>`;
    ask($('.q', host), qs[i], ok => { res.push(ok); if (!feedback) { i++; setTimeout(step, 160); return; } const b = $('#next', host); b.hidden = false; b.onclick = () => { i++; step(); scrollTo(0, 0); }; b.focus({preventScroll: true}); }, feedback);
  }; step();
}

/* ---------- pages ---------- */
const isDone = (n, k) => k === 'quiz' ? (S.quiz[n] || 0) >= 80 : !!S.done[n + ':' + k];
const lessonDone = n => STEPS.every(s => isDone(n, s[0]));
const markDone = (n, k) => { S.done[n + ':' + k] = 1; if (k === 'words') unlock(n, 'words'); if (k === 'grammar') unlock(n, 'sent'); save(); drawNav(); };
function todo() { // every remaining step in order, with exams in their place
  const out = [];
  for (const l of L) { for (const s of STEPS) if (!isDone(l.n, s[0])) out.push({href: `#l${l.n}-${s[0]}`, t: s[1], sub: `Lesson ${l.n}: ${l.title}`, m: s[3], n: l.n}); 
    for (const e of EX) if (e.after === l.n && S.exam[e.id] === undefined) out.push({href: `#exam-${e.id}`, t: e.title, sub: `Lessons ${e.frm} to ${e.to}`, m: e.lq ? 45 : 25, n: l.n}); }
  return out;
}
const stepLi = (x, done) => `<li><a href="${x.href}"><span class="tick">${done ? '✓' : ''}</span><span><b>${esc(x.t)}</b><small>${esc(x.sub)}</small></span><span class="min">${x.m} min</span></a></li>`;
let extra = 0;
function home() {
  const t = todo(), due = dueList().length, n = t[0] ? t[0].n : 32, l = L[n - 1], plan = []; curLesson = n;
  let m = S.mins; if (due) { const r = Math.max(2, Math.min(Math.round(due * .25), Math.round(S.mins * .5))); plan.push({href: '#review', t: `Review ${due} card${due > 1 ? 's' : ''}`, sub: 'Words and sentences you are about to forget', m: r}); m -= r; }
  let i = 0; for (; i < t.length; i++) { if (i > 0 && t[i].m > m + 6) break; plan.push(t[i]); m -= t[i].m; if (m <= 4) { i++; break; } }
  plan.push(...t.slice(i, i + extra));
  const h = [...l.chars.map(c => c[0])].slice(0, 2), started = Object.keys(S.done).length;
  app.innerHTML = `<header class="hero"><div class="wrap wide"><div class="tians" lang="zh-CN">${h.map(c => `<div class="tian">${c}</div>`).join('')}</div><div><h1>${t.length ? `Lesson ${n}: ${esc(l.title)}` : 'You finished the course'}</h1><p>${t.length ? esc(l.goals.join('. ')) + '.' : 'Keep reviewing, and keep talking to your friend.'}</p>${t.length ? `<a class="btn" href="${plan[0].href}">${started ? 'Continue' : 'Start the course'}</a>` : ''}</div></div></header>
  <div class="wrap wide"><div class="two"><section><h2 style="margin-top:8px">Today's session</h2><p class="row"><span>I have</span><span class="seg" role="group" aria-label="Session length">${[15, 30, 45, 60, 90].map(x => `<button data-m="${x}" aria-pressed="${S.mins === x}">${x}</button>`).join('')}</span><span>minutes</span></p>
  <ol class="steps">${plan.map(x => stepLi(x)).join('')}</ol>${t.length > i + extra ? '<p style="margin-top:14px"><button class="btn alt" id="more">I want to do more</button></p>' : ''}</section>
  <section><h2 style="margin-top:8px">How a week works</h2><p>One lesson has seven steps, about two hours in all. At 30 to 45 minutes a day that's a lesson a week, and the whole course in about nine months. Study longer and it simply moves faster.</p><p>Do the review first, every day, even on days when you do nothing else. It brings words back just as you're about to lose them, and that's what makes them stay.</p><p>Do each lesson's task with your friend. That's the part no page can replace.</p>
  ${S.done['1:words'] ? '' : '<p class="small soft">New to this? The <a href="#grammar">grammar map</a> shows how the whole language fits together in nine short pages.</p>'}</section></div></div>`;
  $$('[data-m]').forEach(b => b.onclick = () => { S.mins = +b.dataset.m; extra = 0; save(); home(); });
  if ($('#more')) $('#more').onclick = () => { extra += 2; const y = scrollY; home(); scrollTo(0, y); };
}
function course() {
  app.innerHTML = `<div class="wrap wide"><h1>Course</h1><p style="margin-top:12px">Four terms of eight lessons. Each term has a mid-term and an exam. You can open anything at any time.</p>${TERMS.map((t, k) => `<h2>Term ${k + 1}: ${t}</h2><ol class="steps">${L.slice(k * 8, k * 8 + 8).map(l => { const d = STEPS.filter(s => isDone(l.n, s[0])).length; return `<li><a href="#l${l.n}"><span class="tick">${d === 7 ? '✓' : ''}</span><span><b>${l.n}. ${esc(l.title)}</b><small>${esc(l.grammar.map(g => g.t).join('; '))}</small></span><span class="min">${d ? d + ' of 7' : ''}</span></a></li>` + EX.filter(e => e.after === l.n).map(e => `<li><a href="#exam-${e.id}"><span class="tick">${S.exam[e.id] >= 60 ? '✓' : ''}</span><span><b>${e.title}</b><small>Lessons ${e.frm} to ${e.to}</small></span><span class="min">${S.exam[e.id] !== undefined ? S.exam[e.id] + '%' : ''}</span></a></li>`).join(''); }).join('')}</ol>`).join('')}</div>`;
}
const tabs = (n, k) => `<nav class="tabs" aria-label="Lesson steps">${STEPS.map(s => `<a href="#l${n}-${s[0]}" ${s[0] === k ? 'aria-current="page"' : ''}>${isDone(n, s[0]) ? '✓ ' : ''}${s[1]}</a>`).join('')}</nav>`;
function lesson(n) {
  const l = L[n - 1]; curLesson = n;
  app.innerHTML = `<header class="hero"><div class="wrap wide"><div class="tians" lang="zh-CN">${l.chars.slice(0, 3).map(c => `<div class="tian" style="--s:clamp(56px,16vw,120px)">${c[0]}</div>`).join('')}</div><div><p style="margin:0">Term ${Math.ceil(n / 8)}, lesson ${n}</p><h1>${esc(l.title)}</h1></div></div></header><div class="wrap wide"><div class="two"><section><p>${esc(l.intro)}</p><h3>By the end you can</h3><ul>${l.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul></section><section><ol class="steps">${STEPS.map(s => stepLi({href: `#l${n}-${s[0]}`, t: s[1], sub: s[2], m: s[3]}, isDone(n, s[0]))).join('')}</ol></section></div><p class="end row">${n > 1 ? `<a class="btn alt" href="#l${n - 1}">Lesson ${n - 1}</a>` : ''}${n < 32 ? `<a class="btn alt" href="#l${n + 1}">Lesson ${n + 1}</a>` : ''}</p></div>`;
}
function endBar(n, k) { const i = STEPS.findIndex(s => s[0] === k), nx = STEPS[i + 1]; return `<div class="end row"><button class="btn" id="fin">${isDone(n, k) ? 'Next' : 'Done'}: ${nx ? 'go to ' + nx[1].toLowerCase() : 'back to today'}</button><a href="#home">Stop here for today</a></div>`; }
function bindEnd(n, k) { const i = STEPS.findIndex(s => s[0] === k), nx = STEPS[i + 1]; $('#fin').onclick = () => { markDone(n, k); location.hash = nx ? `#l${n}-${nx[0]}` : '#home'; }; const a = $('.end a'); if (a) a.onclick = () => markDone(n, k); }
const stepHead = (l, k) => `<div class="wrap"><a class="back" href="#l${l.n}">Lesson ${l.n}: ${esc(l.title)}</a>${tabs(l.n, k)}`;

const pages = {
  words(l) {
    app.innerHTML = stepHead(l, 'words') + noVoice() + `<p>${esc(l.intro)}</p><h2>New words</h2><p class="soft">Tap a word to hear it. Say it aloud before you move on.</p><ul class="words">${l.vocab.map(v => `<li data-say="${esc(v[0])}" tabindex="0"><b lang="zh-CN">${esc(v[0])}</b><span><i>${esc(v[1])}</i>${esc(v[2])}</span></li>`).join('')}</ul>
    ${l.extra.length ? `<details><summary>Also used in this lesson (${l.extra.length})</summary><ul class="words">${l.extra.map(v => `<li data-say="${esc(v[0])}"><b lang="zh-CN">${esc(v[0])}</b><span><i>${esc(v[1])}</i>${esc(v[2])}</span></li>`).join('')}</ul></details>` : ''}
    <h2>Dialogue</h2><p class="soft">First listen with the English hidden and guess. Then tap any word you don't know.</p><p class="row"><button class="btn" id="all">Play the whole dialogue</button><button class="btn alt" id="en">Show English</button></p><div id="dlg" class="noen">${l.dialogue.map(d => lineHTML(d[1], d[2], d[0])).join('')}</div>
    <h2>Quick check</h2><div class="box" id="qc"></div>${l.notes.map(x => `<div class="why"><h3>${esc(x.t)}</h3><p>${esc(x.p)}</p></div>`).join('')}
    <h2>Characters to recognise</h2><p class="soft">Just know them when you see them. Tap to hear.</p><div class="chars">${l.chars.map(c => `<div><button class="tian" data-say="${c[0]}" lang="zh-CN">${c[0]}</button><span>${esc(c[1])}</span></div>`).join('')}</div>${endBar(l.n, 'words')}</div>`;
    $('#en').onclick = e => { const h = $('#dlg').classList.toggle('noen'); e.target.textContent = h ? 'Show English' : 'Hide English'; };
    let playing = false; $('#all').onclick = () => { if (playing) { playing = false; synth.cancel(); $('#all').textContent = 'Play the whole dialogue'; return; } playing = true; $('#all').textContent = 'Stop'; const rows = $$('#dlg .line'); let i = 0; const go = () => { rows.forEach(r => r.style.background = ''); if (!playing || i >= rows.length || !rows[0].isConnected) { playing = false; if ($('#all')) $('#all').textContent = 'Play the whole dialogue'; return; } rows[i].style.background = 'var(--panel)'; say(plain(l.dialogue[i][1]), false, () => setTimeout(go, 350)); i++; }; go(); };
    miniQuiz($('#qc'), makeSet([l], 5, {word: 2, hear: 2, tone: 1}));
    bindEnd(l.n, 'words');
  },
  grammar(l) {
    app.innerHTML = stepHead(l, 'grammar') + l.grammar.map((g, i) => `<section><h2 ${i ? '' : 'style="margin-top:8px"'}>${esc(g.t)}</h2>${g.k ? `<div class="k">${esc(g.k)}</div>` : ''}<p>${esc(g.p)}</p>${g.s.length ? `<ul class="words">${g.s.map(v => `<li data-say="${esc(v[0])}"><b lang="zh-CN">${esc(v[0])}</b><span><i>${esc(v[1])}</i>${esc(v[2])}</span></li>`).join('')}</ul>` : ''}${g.x.map(x => lineHTML(x[0], x[1])).join('')}<div class="box gq"></div></section>`).join('')
    + `<h2>Inside the sentence</h2><p>Every piece has a job and a place. The verb is in blue: scene to its left, outcome to its right.</p>${l.xray.map(slotHTML).join('')}<div class="why"><h3>Why it works this way</h3><p>${esc(l.why)}</p></div><h2>Now you take it apart</h2><div class="box" id="xr"></div><h2>Repair the sentence</h2><p>These are the mistakes English speakers really make. Rebuild each one, then read the reason.</p>${l.fix.map(() => '<div class="box fx"></div>').join('')}${endBar(l.n, 'grammar')}</div>`;
    $$('.gq').forEach((h, i) => ask(h, {...mk.check(l, l.grammar[i]), head: 'Check yourself'}, () => {}));
    miniQuiz($('#xr'), l.xray.filter(x => x[0].length > 2).map(x => mk.slot(l, x)));
    $$('.fx').forEach((h, i) => ask(h, mk.fix(l, l.fix[i]), () => {}));
    bindEnd(l.n, 'grammar');
  },
  slides(l) {
    const g4 = []; for (let i = 0; i < l.vocab.length; i += 5) g4.push(l.vocab.slice(i, i + 5));
    const sl = [`<div class="slide blue"><p>Lesson ${l.n}</p><h2>${esc(l.title)}</h2><p>${l.goals.map(esc).join('<br>')}</p></div>`,
      ...g4.map(v => `<div class="slide"><h2>Words</h2><ul class="words" style="grid-template-columns:1fr">${v.map(w => `<li data-say="${esc(w[0])}"><b lang="zh-CN">${esc(w[0])}</b><span><i>${esc(w[1])}</i>${esc(w[2])}</span></li>`).join('')}</ul></div>`),
      ...l.grammar.flatMap(g => [`<div class="slide"><h2>${esc(g.t)}</h2>${g.k ? `<div class="k">${esc(g.k)}</div>` : ''}${g.x.length ? g.x.slice(0, 3).map(x => `<div class="row nw">${playBtn(plain(x[0]))}<div>${zh(x[0])}<p class="soft">${esc(x[1])}</p></div></div>`).join('') : `<ul class="words" style="grid-template-columns:1fr 1fr">${g.s.slice(0, 6).map(w => `<li data-say="${esc(w[0])}"><b lang="zh-CN">${esc(w[0])}</b><span><i>${esc(w[1])}</i></span></li>`).join('')}</ul>`}</div>`]),
      ...l.xray.map(x => `<div class="slide"><h2>Inside the sentence</h2>${slotHTML(x)}</div>`),
      ...l.fix.slice(0, 2).map(f => `<div class="slide"><h2>Spot the mistake</h2><div class="big">${zh(f[0])}</div><details><summary>Show the fix</summary><div class="big">${zh(f[1])}</div><p>${esc(f[2])}</p></details></div>`),
      `<div class="slide blue"><h2>With your friend this week</h2><p>${esc(l.friend)}</p></div>`];
    app.innerHTML = stepHead(l, 'slides') + `<div class="deck" tabindex="0" aria-label="Slides">${sl.join('')}</div><div class="deckbar"><button class="btn alt" id="pv">Back</button><span id="ct" class="soft"></span><button class="btn" id="nx">Next</button></div>${endBar(l.n, 'slides')}</div>`;
    const d = $('.deck'); let at = 0; const show = () => { $('#ct').textContent = `${at + 1} of ${sl.length}`; $('#pv').disabled = !at; $('#nx').disabled = at === sl.length - 1; };
    const go = k => { at = Math.max(0, Math.min(sl.length - 1, at + k)); d.scrollTo({left: at * d.clientWidth}); show(); };
    d.onscroll = () => { const k = Math.round(d.scrollLeft / d.clientWidth); clearTimeout(d.t); d.t = setTimeout(() => { if (!d.isConnected) return; at = k; show(); }, 120); };
    $('#pv').onclick = () => go(-1); $('#nx').onclick = () => go(1); keys = e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } }; show();
    bindEnd(l.n, 'slides');
  },
  drill(l) {
    app.innerHTML = stepHead(l, 'drill') + '<div id="q"></div></div>';
    const old = pick(L.slice(Math.max(0, l.n - 7), l.n - 1), 2);
    const qs = [...makeSet([l], 12, {build: 5, fix: 1, reason: 2, slot: 1, hear: 2, type: 1}), ...(old.length ? makeSet(old.sort((a, b) => a.n - b.n), 4, {build: 2, reason: 1, type: 1}) : [])];
    run($('#q'), qs, {title: 'Exercises.', end: r => { const c = r.filter(Boolean).length; $('#q').innerHTML = `<h1>${c} of ${r.length} right</h1><p style="margin-top:12px">${c / r.length >= .8 ? 'Solid. You can move on to speaking.' : 'Look at the grammar page again for the ones you missed, then do another set. The questions change each time.'}</p><p><button class="btn alt" id="ag">Another set</button></p>${endBar(l.n, 'drill')}`; $('#ag').onclick = () => pages.drill(l); bindEnd(l.n, 'drill'); }});
  },
  speak(l) {
    app.innerHTML = stepHead(l, 'speak') + noVoice() + `<h2 style="margin-top:8px">1. Shadow</h2><p>Play a line and speak along with it, copying the melody, not just the words. Three times each. Then record yourself and compare.</p><p id="mic" class="soft"></p>${l.dialogue.filter(d => buildable([d[1]]) || d[1].length < 9).slice(0, 5).map(d => `<div class="line"><div>${zh(d[1])}<p class="en">${esc(d[2])}</p><div class="row" style="margin-top:8px"><button class="btn alt" data-say="${esc(plain(d[1]))}">Listen</button><button class="btn alt rec" data-t="${esc(plain(d[1]))}">Record me</button><span class="out"></span></div></div></div>`).join('')}
    <h2>2. Role-play</h2><p>Your friend speaks, you answer aloud. You only get the English for your lines.</p><div class="box" id="rp"></div>
    <h2>3. Say it yourself</h2><p>No Chinese on screen this time. Speak first, then compare. Your version can differ and still be right, so check it against the pattern.</p>${l.speak.map(p => `<div class="box"><p>${esc(p[0])}</p><details><summary>Compare with a model answer</summary><div class="row nw">${playBtn(plain(p[1]))}<div>${zh(p[1])}<p class="soft">${esc(p[2])}</p></div></div></details></div>`).join('')}
    <div class="why"><h3>4. With your friend</h3><p>${esc(l.friend)}</p></div>${endBar(l.n, 'speak')}</div>`;
    recorder(); const D = l.dialogue; let i = 0;
    const rp = $('#rp'), draw = () => { if (i >= D.length) { rp.innerHTML = '<p>End of the scene.</p><button class="btn alt" id="r2">Play it again</button>'; $('#r2', rp).onclick = () => { i = 0; draw(); }; return; }
      const [w, s, en] = D[i], me = w === 'Y'; rp.innerHTML = `<p class="soft small">Line ${i + 1} of ${D.length}</p><p class="who">${me ? 'Your turn' : 'Xiaoyu says'}</p>${me ? `<p style="font-size:21px">${esc(en)}</p><div id="rv" hidden>${zh(s, '', true)}</div>` : `<div>${zh(s)}</div>`}<p class="row" style="margin-top:12px">${me ? '<button class="btn alt" id="sh">Show and hear it</button>' : `<button class="btn alt" data-say="${esc(plain(s))}">Again</button>`}<button class="btn" id="go">Next line</button></p>`;
      if (me) $('#sh', rp).onclick = () => { $('#rv', rp).hidden = false; say(plain(s)); }; else if (i) say(plain(s)); $('#go', rp).onclick = () => { i++; draw(); if (i < D.length && D[i][0] !== 'Y') say(plain(D[i][1])); }; }; draw();
    bindEnd(l.n, 'speak');
  },
  listen(l) {
    const r = RES[Math.ceil(l.n / 8) - 1];
    app.innerHTML = stepHead(l, 'listen') + `<p>${esc(r.intro)}</p>${resList(r)}<h2>How to listen</h2><ol><li>Pick one short episode or clip. Listen straight through without pausing.</li><li>Write down three words you caught.</li><li>Listen again with subtitles or transcript. Note one phrase you'd like to use with your friend.</li><li>Listen a last time with nothing on screen.</li></ol><p>Then listen out for this week's patterns:</p><ul>${l.grammar.filter(g => g.k).map(g => `<li>${esc(g.k)}</li>`).join('')}</ul>${endBar(l.n, 'listen')}</div>`;
    bindEnd(l.n, 'listen');
  },
  quiz(l) {
    app.innerHTML = stepHead(l, 'quiz') + `<div id="q"><h1>Lesson ${l.n} quiz</h1><p style="margin-top:12px">14 questions on words, listening and grammar. You need 80% to pass. You can take it as often as you like, and the questions change.</p>${S.quiz[l.n] !== undefined ? `<p>Best so far: ${S.quiz[l.n]}%</p>` : ''}<button class="btn" id="go">Start</button></div></div>`;
    $('#go').onclick = () => { const qs = shuffle(makeSet([l], 14, {build: 3, fix: 1, reason: 1, slot: 1, check: 2, hear: 2, word: 1, type: 2, tone: 1})); run($('#q'), qs, {title: 'Quiz.', end: r => { const p = Math.round(r.filter(Boolean).length / r.length * 100); S.quiz[l.n] = Math.max(S.quiz[l.n] || 0, p); save(); const ex = EX.find(e => e.after === l.n); $('#q').innerHTML = `<div class="score">${p}%</div><p style="margin-top:14px">${p >= 80 ? `Passed. Lesson ${l.n} is done${lessonDone(l.n) ? '' : ', apart from any steps you skipped'}.` : 'Not yet. Go back over the grammar page, sleep on it and try again tomorrow.'}</p><p class="row"><a class="btn" href="${p < 80 ? `#l${l.n}-grammar` : ex ? '#exam-' + ex.id : l.n < 32 ? '#l' + (l.n + 1) : '#home'}">${p < 80 ? 'Back to the grammar' : ex ? 'Next: ' + ex.title : l.n < 32 ? 'Next lesson' : 'Finish'}</a><button class="btn alt" id="ag">Take it again</button></p>`; $('#ag').onclick = () => pages.quiz(l); }}); };
  }
};
const resList = r => `<ul class="steps">${r.items.map(x => `<li><a href="${esc(x[3])}" target="_blank" rel="noopener"><span class="tian" style="--s:40px" lang="zh-CN">${x[1] === 'Podcast' ? '听' : x[1] === 'YouTube' ? '看' : '说'}</span><span><b>${esc(x[0])}</b><small>${esc(x[1])}. ${esc(x[2])}</small></span></a></li>`).join('')}</ul>`;
function miniQuiz(h, qs) { let i = 0; const step = () => { if (i >= qs.length) { h.innerHTML = '<p style="margin:0">Done. Carry on below.</p>'; return; } h.innerHTML = '<div class="q"></div><button class="btn alt" id="n" style="margin-top:12px" hidden>Next</button>'; const q = {...qs[i]}; const auto = q.audio; ask($('.q', h), auto ? {...q, quiet: 1} : q, () => { const b = $('#n', h); b.hidden = false; b.textContent = i < qs.length - 1 ? 'Next' : 'Finish'; b.onclick = () => { i++; step(); }; }); if (auto && i === 0 && synth) setTimeout(() => synth.cancel(), 245); }; step(); }

/* record and compare; speech recognition where the browser has it */
function recorder() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, can = navigator.mediaDevices && window.MediaRecorder, note = t => { const m = $('#mic'); if (m) m.textContent = t; };
  let live = null;
  $$('.rec').forEach(b => { const out = b.parentElement.querySelector('.out');
    b.onclick = async () => {
      if (live) { live(); return; }
      if (!can) { note('This browser can\'t record here. Say the line aloud and compare by ear.'); return; }
      let st; try { st = await navigator.mediaDevices.getUserMedia({audio: true}); } catch (e) { note('The microphone isn\'t available here. Allow it in your browser\'s site settings, or say the line aloud and compare by ear.'); return; }
      const mr = new MediaRecorder(st), ch = []; mr.ondataavailable = e => ch.push(e.data);
      mr.onstop = () => { st.getTracks().forEach(t => t.stop()); live = null; b.textContent = 'Record again'; if (out.url) URL.revokeObjectURL(out.url); out.url = URL.createObjectURL(new Blob(ch, {type: mr.mimeType})); const a = new Audio(out.url); out.innerHTML = '<button class="btn alt">Hear me</button>'; out.firstChild.onclick = () => { a.currentTime = 0; a.play(); };
        if (SR) { const c = document.createElement('button'); c.className = 'btn alt'; c.textContent = 'Check with speech recognition'; c.onclick = () => recog(SR, b.dataset.t, c); out.append(' ', c); } };
      mr.start(); b.textContent = 'Stop'; live = () => mr.stop(); setTimeout(() => live && mr.state === 'recording' && mr.stop(), 12000);
    }; });
}
function recog(SR, target, btn) { const r = new SR(); r.lang = 'zh-CN'; btn.textContent = 'Listening. Say it now'; const cl = s => s.replace(/[^\u4e00-\u9fff]/g, ''); r.onresult = e => { const h = e.results[0][0].transcript, a = cl(h), b = cl(target), hit = [...b].filter(c => a.includes(c)).length; btn.textContent = `Heard: ${h || 'nothing'} (${Math.round(hit / b.length * 100)}% matched). Try again`; }; r.onerror = () => btn.textContent = 'Didn\'t catch that. Try again'; try { r.start(); } catch (e) {} }

function review() {
  let q = dueList(), n = 0; const total = q.length; const left = Object.keys(S.cards).length;
  const next = () => {
    drawNav();
    if (!q.length) { app.innerHTML = `<div class="wrap"><h1>${total ? 'Review done' : left ? 'Nothing due right now' : 'No cards yet'}</h1><p style="margin-top:12px">${total ? `${n} cards today. They come back spaced out: the better you know one, the longer it stays away.` : left ? 'Come back tomorrow, or carry on with your lesson.' : 'Finish the words page of lesson 1 and its words will turn up here.'}</p><p><a class="btn" href="#home">Back to today</a></p></div>`; return; }
    const id = q[0], c = S.cards[id], d = cardOf(id), isS = !!d.s, prod = isS || c.i >= 3; curLesson = +id.split(':')[1];
    app.innerHTML = `<div class="wrap"><p class="soft small">${q.length} to go</p><div class="card"><p class="soft" style="margin:0">${prod ? 'Say this in Chinese' : 'What does this mean?'}</p>${prod ? `<div class="q">${esc(d.en)}</div>` : `<div class="han" lang="zh-CN">${esc(d.han)}</div><div style="color:var(--pen);font-size:20px">${esc(d.py)}</div>`}<div id="bk"></div></div><div id="ct"><button class="btn" style="width:100%" id="sw">Show answer</button></div></div>`;
    if (!prod) say(d.han);
    $('#sw').onclick = () => { $('#bk').innerHTML = `${prod ? (isS ? zh(d.s, 'big', true) : `<div class="han" lang="zh-CN">${esc(d.han)}</div><div style="color:var(--pen);font-size:20px">${esc(d.py)}</div>`) : `<div class="q">${esc(d.en)}</div>`}<p style="margin:12px 0 0">${playBtn(d.han)}</p>`; if (prod) say(d.han);
      const f = g => { const x = nextInt(c, g); return g === 0 ? 'again shortly' : x === 1 ? 'tomorrow' : `in ${x} days`; };
      $('#ct').innerHTML = `<div class="g3">${['Forgot', 'Hard', 'Knew it'].map((t, g) => `<button data-g="${g}">${t}<small>${f(g)}</small></button>`).join('')}</div>`;
      const go = g => { grade(id, g); q.shift(); if (g === 0) q.splice(Math.min(4, q.length), 0, id); else n++; next(); };
      $$('[data-g]').forEach(b => b.onclick = () => go(+b.dataset.g)); keys = e => { if ('123'.includes(e.key)) go(e.key - 1); }; };
    keys = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); $('#sw') && $('#sw').click(); } };
  }; next();
}

function exam(id) {
  const e = EX.find(x => x.id === id); if (!e) return home(); const ls = L.slice(e.frm - 1, e.to), full = !!e.lq; curLesson = e.to;
  app.innerHTML = `<div class="wrap"><h1>${e.title}</h1><p style="margin-top:12px">Lessons ${e.frm} to ${e.to}. ${full ? 'Five parts: listening, words, grammar, reading and speaking. Allow 45 minutes.' : 'Listening, words, grammar and speaking. Allow 25 minutes.'} No feedback until the end, so sit somewhere quiet and don't look back at the lessons.</p>${S.exam[id] !== undefined ? `<p>Your best result: ${S.exam[id]}%</p>` : ''}${noVoice()}<button class="btn" id="go">Start the exam</button></div>`;
  $('#go').onclick = () => {
    const sec = {}, t0 = Date.now(), wrong = {}; const host = $('.wrap');
    const tally = (name, qs, r) => { sec[name] = [r.filter(Boolean).length, r.length]; r.forEach((ok, i) => { if (!ok && qs[i].n) wrong[qs[i].n] = (wrong[qs[i].n] || 0) + 1; }); };
    const part = (name, intro, qs, before) => new Promise(ok => { host.innerHTML = `<h1>${name}</h1><p style="margin-top:12px">${intro}</p>${before || ''}<p><button class="btn" id="b">Begin</button></p>`; scrollTo(0, 0); $('#b').onclick = () => { host.innerHTML = `${before ? `<div class="why">${before}</div>` : ''}<div id="q"></div>`; run($('#q'), qs, {feedback: false, title: name + '.', end: r => { tally(name, qs, r); ok(); }}); }; });
    const pq = a => a.map(x => ({type: 'mc', head: '', prompt: esc(x.q), opts: x.o, why: x.w}));
    (async () => {
      const k = full ? 1 : .6, c = n => Math.round(n * k);
      await part('Listening', 'Short sentences first. You can replay each one.', makeSet(ls, 99, {hear: c(8), tone: c(3)}));
      if (full) await part('Listening passage', 'Listen to the whole passage, twice if you need to. You won\'t see the text.', pq(e.lq), `<button class="btn alt" data-say="${esc(e.listen.map(x => plain(x[0])).join(''))}">Play the passage</button>`);
      await part('Words', 'Choose the word or type its pinyin.', shuffle(makeSet(ls, 99, {word: c(7), type: c(6)})));
      await part('Grammar', 'Build sentences, repair them, and say why they were wrong.', shuffle(makeSet(ls, 99, {build: c(6), fix: c(4), reason: c(4), slot: c(3), check: c(5)})));
      if (full) await part('Reading', 'Read the passage. Tapping words is switched off, as in a real exam.', pq(e.rq), `<div class="read" style="pointer-events:none;margin:14px 0">${e.read.map(x => `<div style="margin-bottom:10px">${zh(x[0])}</div>`).join('')}</div>`);
      const prompts = pick(ls.flatMap(l => l.speak), full ? 4 : 3), marks = [];
      const oral = i => { const talk = i === prompts.length; if (talk && !full || i > prompts.length) { sec.Speaking = [marks.reduce((a, b) => a + b, 0), marks.length * 4]; return result(); }
        const p = prompts[i]; host.innerHTML = `<h1>Speaking</h1><p style="margin-top:12px">${talk ? 'Speak without notes for one to two minutes. Record yourself on your phone if you can, or do it with your friend and let them mark you.' : `Prompt ${i + 1} of ${prompts.length}. Say it aloud, then compare and mark yourself honestly.`}</p><div class="box"><p style="font-size:21px;margin:0">${esc(talk ? e.talk : p[0])}</p></div>${talk ? '' : `<details><summary>I've said it. Show the model</summary><div class="row nw">${playBtn(plain(p[1]))}<div>${zh(p[1], '', true)}<p class="soft">${esc(p[2])}</p></div></div></details>`}<h3>Your mark</h3><div class="g5">${[0, 1, 2, 3, 4].map(x => `<button class="btn alt" data-k="${x}">${x}</button>`).join('')}</div><p class="soft small" style="margin-top:10px">0: said nothing. 1: single words. 2: got the point across with mistakes. 3: right pattern, a slip or two. 4: smooth, right, clear tones.</p>`; scrollTo(0, 0);
        $$('[data-k]').forEach(b => b.onclick = () => { marks.push(+b.dataset.k); if (talk) marks.push(+b.dataset.k); oral(i + 1); }); };
      oral(0);
    })();
    const result = () => { const P = Object.entries(sec), pct = Math.round(P.reduce((a, [, [x, y]]) => a + x / y, 0) / P.length * 100); S.exam[id] = Math.max(S.exam[id] || 0, pct); save(); const weak = Object.entries(wrong).sort((a, b) => b[1] - a[1]).slice(0, 3);
      host.innerHTML = `<div class="score">${pct}%</div><h2 style="margin-top:12px">${pct >= 85 ? 'Distinction' : pct >= 70 ? 'Good pass' : pct >= 60 ? 'Pass' : 'Not a pass yet'}</h2><p>${e.title}, time taken: ${Math.max(1, Math.round((Date.now() - t0) / 6e4))} min.</p><table><tbody>${P.map(([n, [x, y]]) => `<tr><td>${n}</td><td style="width:45%"><div class="bar" style="margin:10px 0 0"><i style="width:${x / y * 100}%"></i></div></td><td>${x} of ${y}</td></tr>`).join('')}</tbody></table>${weak.length ? `<h3>Go back to</h3><ul>${weak.map(([n, c]) => `<li><a href="#l${n}-grammar">Lesson ${n}: ${esc(L[n - 1].title)}</a> (${c} missed)</li>`).join('')}</ul>` : ''}${full ? `<h2>The passages</h2><h3>Listening</h3>${e.listen.map(x => lineHTML(x[0], x[1])).join('')}<ul style="margin-top:14px">${e.lq.map(q => `<li>${esc(q.q)} <b>${esc(q.o[0])}.</b> ${esc(q.w)}</li>`).join('')}</ul><h3>Reading</h3>${e.read.map(x => lineHTML(x[0], x[1])).join('')}<ul style="margin-top:14px">${e.rq.map(q => `<li>${esc(q.q)} <b>${esc(q.o[0])}.</b> ${esc(q.w)}</li>`).join('')}</ul>` : ''}<p class="end row"><a class="btn" href="#home">Back to today</a><a class="btn alt" href="#course">Course</a></p>`; scrollTo(0, 0); drawNav(); };
  };
}

function grammarMap() {
  curLesson = 32; const all = L.flatMap(l => l.grammar.filter(g => g.k).map(g => ({...g, n: l.n})));
  app.innerHTML = `<div class="wrap"><h1>Grammar map</h1><p style="margin-top:12px">Nine ideas explain most of Chinese grammar. Read one whenever a rule feels random, and again after each term. The examples use words you may not know yet, so tap them.</p>${PR.map((c, i) => `<details><summary>${i + 1}. ${esc(c.t)}</summary>${c.k ? `<div class="k">${esc(c.k)}</div>` : ''}${c.p.map(p => `<p>${esc(p)}</p>`).join('')}${c.x.map(x => lineHTML(x[0], x[1])).join('')}<div class="box pq" data-i="${i}"></div><p class="small">Taught in ${c.l.map(n => `<a href="#l${n}-grammar">lesson ${n}</a>`).join(', ')}</p></details>`).join('')}<h2>All patterns</h2><input class="in" id="gs" type="search" placeholder="Search: 把, compare, how long…" aria-label="Search grammar patterns"><div id="gl" style="margin-top:10px"></div></div>`;
  $$('.pq').forEach(h => { const q = PR[h.dataset.i].q; ask(h, {type: 'mc', head: 'Check yourself', prompt: esc(q.q), opts: q.o, why: q.w}, () => {}); });
  const draw = () => { const s = $('#gs').value.trim().toLowerCase(), r = all.filter(g => !s || (g.t + g.k + g.p).toLowerCase().includes(s)); $('#gl').innerHTML = r.map(g => `<details><summary>${esc(g.t)}<br><span class="soft" style="font-weight:400">${esc(g.k)}</span></summary><p>${esc(g.p)}</p>${g.x.map(x => lineHTML(x[0], x[1])).join('')}<p><a href="#l${g.n}-grammar">Lesson ${g.n}</a></p></details>`).join('') || '<p>No pattern matches that. Try a single Chinese word or a simpler English one.</p>'; };
  $('#gs').oninput = draw; draw();
}
function more() {
  curLesson = 32; const known = Object.keys(S.cards).filter(i => i[0] === 'w' && S.cards[i].i >= 7).length;
  app.innerHTML = `<div class="wrap"><h1>Library and settings</h1><p style="margin-top:12px">${known} words firmly learned, ${L.filter(l => lessonDone(l.n)).length} of 32 lessons finished.</p>
  <h2>Listen and watch</h2><p>All of these have plenty of free episodes or videos. Some of the makers sell extras, which you don't need.</p>${RES.map(r => `<details><summary>Term ${r.term}</summary><p>${esc(r.intro)}</p>${resList(r)}</details>`).join('')}
  <h2>Dictionary</h2><input class="in" id="ds" type="search" placeholder="Search in English, pinyin or characters" aria-label="Search words"><div id="dl"></div>
  <h2>Settings</h2><label class="set">Pinyin <select id="py"><option value="fade">Fades out from term 3</option><option value="all">Always shown</option><option value="none">Only when tapped</option></select></label>
  <label class="set">Voice speed <select id="rt"><option value="0.6">Slow</option><option value="0.8">Learner</option><option value="1">Natural</option></select></label>
  <label class="set">Voice <select id="vc">${voices.map(v => `<option>${esc(v.name)}</option>`).join('') || '<option>No Mandarin voice found</option>'}</select></label>
  <label class="set">Colours <select id="th"><option value="">Same as device</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
  <h2>Move progress between phone and PC</h2><p>Progress is saved in this browser. To carry it over, copy the code here and paste it on the other device. It's a good backup too.</p><p><button class="btn alt" id="cp">Copy my progress code</button></p><textarea class="in" id="pt" rows="3" placeholder="Paste a progress code here" aria-label="Progress code" style="font-size:16px"></textarea><p style="margin-top:10px"><button class="btn alt" id="ld">Load this code</button></p><p id="msg" role="status"></p></div>`;
  $('#py').value = S.pinyin; $('#rt').value = S.rate; $('#th').value = S.theme; if (voice()) $('#vc').value = voice().name;
  $('#py').onchange = e => { S.pinyin = e.target.value; save(); }; $('#rt').onchange = e => { S.rate = +e.target.value; save(); say('你好，我们一起学中文吧！'); };
  $('#vc').onchange = e => { S.voice = e.target.value; save(); say('你好，我们一起学中文吧！'); }; $('#th').onchange = e => { S.theme = e.target.value; save(); theme(); };
  $('#cp').onclick = async () => { const c = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); try { await navigator.clipboard.writeText(c); $('#msg').textContent = 'Copied. Paste it on your other device.'; } catch (e) { $('#pt').value = c; $('#pt').select(); $('#msg').textContent = 'Select the code above and copy it.'; } };
  let sure = ''; $('#ld').onclick = () => { try { const v = $('#pt').value.trim(), o = JSON.parse(decodeURIComponent(escape(atob(v)))); if (!o.cards || !o.done) throw 0; if (sure !== v) { sure = v; $('#ld').textContent = 'Replace my progress with this code'; $('#msg').textContent = `This code has ${Object.keys(o.done).length} finished steps. Loading it replaces the ${Object.keys(S.done).length} on this device.`; return; } S = Object.assign(fresh(), o); save(); theme(); more(); $('#msg').textContent = 'Progress loaded.'; drawNav(); } catch (e) { $('#msg').textContent = 'That code is incomplete. Copy it again on the other device and paste all of it.'; } };
  const W = Object.entries(LEX), draw = () => { const s = $('#ds').value.trim().toLowerCase(); if (!s) { $('#dl').innerHTML = ''; return; } const r = W.filter(([z, x]) => z.includes(s) || x[1].toLowerCase().includes(s) || (flat(s) && flat(x[0]).startsWith(flat(s)))).slice(0, 30); $('#dl').innerHTML = r.length ? `<ul class="words">${r.map(([z, x]) => `<li data-say="${esc(z)}"><b lang="zh-CN">${esc(z)}</b><span><i>${esc(x[0])}</i>${esc(x[1])}</span></li>`).join('')}</ul>` : '<p style="margin-top:12px">Not in this course. Ask your friend!</p>'; };
  $('#ds').oninput = draw;
}

/* ---------- navigation ---------- */
let keys = null; document.addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (keys) keys(e); if ((e.key === 'Enter') && e.target.matches && e.target.matches('li[data-say]')) say(e.target.dataset.say); });
const NAV = [['home', '今', 'Today'], ['course', '课', 'Course'], ['review', '记', 'Review'], ['grammar', '文', 'Grammar'], ['more', '书', 'Library']];
function drawNav() { const h = location.hash.slice(1) || 'home', on = /^(l\d|exam)/.test(h) ? 'course' : h, d = dueList().length; nav.innerHTML = NAV.map(([k, z, t]) => `<a href="#${k}" ${k === on ? 'aria-current="page"' : ''}><b lang="zh-CN" aria-hidden="true">${z}</b><span>${t}${k === 'review' && d ? `<i>${d}</i>` : ''}</span></a>`).join(''); }
function route() {
  const h = location.hash.slice(1) || 'home'; keys = null; pop.hidden = true; if (synth) synth.cancel(); drawNav(); scrollTo(0, 0); let m;
  if ((m = h.match(/^l(\d+)(?:-(\w+))?$/)) && L[m[1] - 1]) { curLesson = +m[1]; if (m[2] && pages[m[2]]) pages[m[2]](L[m[1] - 1]); else lesson(+m[1]); const c = $('.tabs [aria-current]'); if (c) c.parentElement.scrollLeft = c.offsetLeft - 60; }
  else if (h.startsWith('exam-')) exam(h.slice(5)); else ({home, course, review, grammar: grammarMap, more}[h] || home)();
}
addEventListener('hashchange', route); route();
if (!canSave) toast('This browser is not saving progress. Turn off private browsing.');
if ('serviceWorker' in navigator && location.protocol === 'https:' && self === top) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
