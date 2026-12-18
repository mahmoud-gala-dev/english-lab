// workfeed.js — «كلمات من شغلك / From your work»: the words he actually writes in commits,
// with a real sentence he wrote, an Arabic meaning, and one tap into a drill.
// Replaces the old plain term list: it knows his handle, caches what it read, and never
// leaves him staring at an empty card without saying why.
import { store, esc, toast, addToBank, speak } from './core.js';
import { translateFree } from './translate.js';
import { chatText, hasKey } from './ai.js';

const $ = (id) => document.getElementById(id);

const DEFAULT_USER = 'mahmoud-gala-dev';
const STOP = new Set(('the and for with that this from into over than then when what which who how all any one two out get got did does been being just also very more most some such only own same too now add fix update change remove use used using make made new old test tests merge branch commit code file files line lines pull request issue bump chore docs feat refactor style perf ci build deps revert wip readme setup initial version release hotfix bug error support allow enable disable improve better handle handles handled case cases value values data page pages app component components function functions class classes return true false null undefined default config settings option options string number object array list item items show hide open close start stop run load save write read need needs want wants like also still even much many well back first last next new').split(' '));

const state = () => {
  const s = store.state;
  if (!s.github || typeof s.github !== 'object') s.github = {};
  if (!Array.isArray(s.github.terms)) s.github.terms = [];
  return s.github;
};

/* ---------------- data ---------------- */
async function readWork(user, token) {
  const headers = token ? { Authorization: 'Bearer ' + token } : { Accept: 'application/vnd.github+json' };
  const texts = [];
  const repos = new Set();
  let repoCount = 0;

  if (token) {
    const rr = await fetch('https://api.github.com/user/repos?sort=pushed&per_page=10', { headers });
    if (rr.status === 401 || rr.status === 403) {
      const err = new Error(rr.status === 403 ? 'حد GitHub خلص — استنى ساعة أو حط توكن.' : 'GitHub رفض التوكن — غالبًا انتهت صلاحيته أو ناقصه صلاحية.');
      err.rateLimited = rr.status === 403;
      throw err;
    }
    if (!rr.ok) throw new Error('GitHub رفض التوكن (HTTP ' + rr.status + '). غالبًا التوكن انتهت صلاحيته.');
    const list = await rr.json();
    repoCount = Array.isArray(list) ? list.length : 0;
    for (const repo of (list || []).slice(0, 6)) {
      repos.add(repo.name);
      const cr = await fetch(`https://api.github.com/repos/${repo.full_name}/commits?per_page=30`, { headers });
      if (!cr.ok) continue;
      const commits = await cr.json();
      for (const c of commits || []) texts.push({ text: (c.commit && c.commit.message) || '', repo: repo.name, at: c.commit?.author?.date || '' });
    }
  } else {
    // public events carry commit messages only sometimes, so read the repos themselves
    const rr = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?sort=pushed&per_page=10`, { headers });
    if (rr.status === 404) throw new Error('مفيش حساب GitHub بالاسم ده.');
    if (rr.status === 403 || rr.status === 429) {
      const left = rr.headers && rr.headers.get ? rr.headers.get('x-ratelimit-remaining') : '';
      const err = new Error(left === '0'
        ? 'حد GitHub خلص — استنى ساعة أو حط توكن.'
        : 'حد GitHub خلص — استنى ساعة أو حط توكن.');
      err.rateLimited = true;
      throw err;
    }
    if (!rr.ok) throw new Error('GitHub رفض الطلب (HTTP ' + rr.status + '). جرّب تاني بعد شوية.');
    const list = await rr.json();
    const mine = (Array.isArray(list) ? list : []).filter((r) => !r.fork && !r.archived).slice(0, 6);
    repoCount = (Array.isArray(list) ? list.length : 0);
    for (const repo of mine) {
      repos.add(repo.name);
      const cr = await fetch(`https://api.github.com/repos/${repo.full_name}/commits?per_page=30`, { headers });
      if (!cr.ok) continue;
      const commits = await cr.json();
      for (const c of commits || []) texts.push({ text: (c.commit && c.commit.message) || '', repo: repo.name, at: c.commit?.author?.date || '' });
    }
    // and the public activity feed when it does carry messages
    if (!texts.length) {
      const ev = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/events/public?per_page=100`, { headers });
      if (ev.ok) {
        for (const e of (await ev.json()) || []) {
          for (const c of (e.payload && e.payload.commits) || []) texts.push({ text: c.message || '', repo: String(e.repo?.name || '').split('/').pop(), at: e.created_at });
        }
      }
    }
  }
  if (!texts.length) {
    throw new Error(token
      ? 'التوكن شغال بس مفيش commits ظاهرة في آخر ٦ مستودعات.'
      : 'الحساب ده مفيش عليه مستودعات عامة فيها commits. لو شغلك في مستودعات خاصة، حط توكن من «خيارات» تحت.');
  }
  return { terms: topTerms(texts), repoCount: repoCount || repos.size, repos: [...repos].slice(0, 6) };
}

function topTerms(items) {
  const counts = new Map();
  for (const it of items) {
    const seen = new Set();
    for (const raw of String(it.text).split(/[^A-Za-z][^A-Za-z-]*/)) {
      const w = raw.replace(/^-+|-+$/g, '').toLowerCase();
      if (w.length < 4 || STOP.has(w) || /^\d+$/.test(w)) continue;
      const rec = counts.get(w) || { en: w, n: 0, quote: '', repo: '', at: '' };
      if (!seen.has(w)) { rec.n += 1; seen.add(w); }
      const line = String(it.text).split('\n').map((x) => x.trim()).find((x) => x && x.toLowerCase().includes(w));
      if (line && (!rec.quote || line.length < rec.quote.length)) { rec.quote = line.slice(0, 160); rec.repo = it.repo; rec.at = it.at; }
      counts.set(w, rec);
    }
  }
  return [...counts.values()].sort((a, b) => b.n - a.n).slice(0, 18);
}

/* ---------------- meaning ---------------- */
async function meaningOf(term) {
  if (term.ar) return term.ar;
  if (hasKey()) {
    try {
      const raw = await chatText(`Translate this software-engineering word to Egyptian Arabic as a developer would say it in a standup. Reply with the Arabic only, 1-3 words, no explanation, no transliteration.\n\nWord: ${term.en}`, { maxOutputTokens: 60 });
      const ar = String(raw || '').replace(/^["'«»\s]+|["'«»\s]+$/g, '').split('\n')[0];
      if (ar && ar.length < 40) return ar;
    } catch (e) { /* fall through to the free translator */ }
  }
  try {
    const out = await translateFree(term.en, 'en', 'ar');
    return String(out.text || '').trim().slice(0, 40);
  } catch (e) { return ''; }
}

/* ---------------- render ---------------- */
let selected = null;
let busy = false;

export function renderWorkFeed() {
  const host = $('ghCard');
  if (!host) return;
  const gh = state();
  const user = gh.user || DEFAULT_USER;
  const terms = gh.terms || [];
  if (!selected && terms.length) selected = terms[0].en;
  const fresh = gh.at ? timeAgo(gh.at) : '';

  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">كلمات من شغلك <em>From your work</em></span>
      <span class="pill" id="wfCount">${terms.length ? terms.length + ' كلمة' : 'لسه مفيش قراية'}</span>
    </div>
    <div class="wb">
      <div>
        <div class="wb-source">
          <span class="dot ${terms.length ? '' : 'off'}"></span>
          <b dir="ltr">@${esc(user)}</b>
          <span>${gh.repoCount ? esc(String(gh.repoCount)) + ' مستودع' : 'GitHub'}${fresh ? ' · ' + esc(fresh) : ''}</span>
        </div>
        <div class="row gap wrap mt">
          <button class="btn sm primary" id="wfGo">${terms.length ? 'حدّث' : 'اقرأ شغلك'}</button>
          <button class="btn sm" id="wfAll" ${terms.length ? '' : 'hidden'}>احفظ الكل في المحصلة</button>
        </div>
        <div class="wb-terms mt" id="wfTerms">
          ${terms.length ? terms.map(termRow).join('') : skeleton()}
        </div>
        <details class="mt" ${gh.token ? '' : ''}>
          <summary class="muted" style="cursor:pointer">خيارات <em style="font-style:normal;font-family:Inter,sans-serif">advanced</em></summary>
          <div class="mt">
            <div class="row gap wrap">
              <input class="input grow" id="wfUser" dir="ltr" placeholder="GitHub username" value="${esc(user)}">
            </div>
            <div class="row gap wrap mt">
              <input class="input grow" id="wfToken" type="password" dir="ltr" placeholder="${gh.token ? 'توكن محفوظ — الصق توكن جديد لو عايز تغيّره' : 'GitHub token (اختياري — للمستودعات الخاصة)'}" autocomplete="off">
            </div>
            <p class="muted mt">من غير توكن بيقرا الشغل العام بس. التوكن بيتخزن في متصفحك وبيستخدم لقراءة مستودعاتك الخاصة.</p>
          </div>
        </details>
      </div>
      <div class="wb-detail" id="wfDetail">${terms.length ? '' : emptyState()}</div>
    </div>`;

  $('wfGo').onclick = () => load(user);
  const all = $('wfAll');
  if (all) all.onclick = saveAll;
  host.querySelectorAll('[data-term]').forEach((b) => {
    b.onclick = () => { selected = b.dataset.term; paintSelection(); showDetail(); };
  });
  if (terms.length) { paintSelection(); showDetail(); }
}

const termRow = (t) => `
  <button class="wb-term ${t.en === selected ? 'on' : ''}" data-term="${esc(t.en)}">
    <span class="wt-en">${esc(t.en)}</span>
    <span class="wt-ar">${esc(t.ar || '')}</span>
    <span class="wt-n">${t.n}×</span>
  </button>`;

const skeleton = () => `<div class="wb-skel"></div><div class="wb-skel mt" style="width:82%"></div><div class="wb-skel mt" style="width:64%"></div>`;

const emptyState = () => `
  <div class="muted" style="line-height:2">
    <b style="color:var(--tx);font-family:Cairo,sans-serif">من هنا بتتعلم الكلمات اللي بتكتبها فعلًا.</b><br>
    التطبيق بيقرا آخر شغلك على GitHub، بيطلّع الكلمات اللي بتتكرر في رسايل الـcommit،
    وبيوريك الجملة اللي كتبتها بنفسك — عشان تتعلم من لغتك انت، مش من كتاب.
    <br>دوس «اقرأ شغلك».
  </div>`;

function paintSelection() {
  document.querySelectorAll('#wfTerms .wb-term').forEach((b) => b.classList.toggle('on', b.dataset.term === selected));
}

async function showDetail() {
  const box = $('wfDetail');
  const gh = state();
  const term = (gh.terms || []).find((t) => t.en === selected);
  if (!box || !term) return;
  const hl = term.quote ? esc(term.quote).replace(new RegExp('\\b(' + term.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\b', 'gi'), '<span class="hl">$1</span>') : '';
  box.innerHTML = `
    <div class="row between wrap" style="align-items:flex-start">
      <div>
        <div class="wb-word" dir="ltr">${esc(term.en)}</div>
        <div class="wb-ar" id="wfAr">${esc(term.ar || '…')}</div>
      </div>
      <button class="btn sm" id="wfSpeak" title="اسمعها">🔊</button>
    </div>
    ${term.quote ? `<div class="wb-quote">${hl}<small>${esc(term.repo || '')}${term.at ? ' · ' + esc(String(term.at).slice(0, 10)) : ''} — من رسايل شغلك</small></div>` : ''}
    <div class="wb-actions">
      <button class="btn sm primary" id="wfSave">احفظها في المحصلة</button>
      <button class="btn sm" id="wfDrill">تمرّن عليها</button>
      <button class="btn sm" id="wfSentence">${hasKey() ? 'جملة جديدة بالـAI' : 'جملة جديدة'}</button>
    </div>
    <div id="wfExtra" class="mt"></div>`;
  $('wfSpeak').onclick = () => speak(term.en);
  $('wfSave').onclick = () => {
    addToBank({ en: term.en, ar: term.ar || '', kind: 'word', cat: 'شغل', source: 'github' });
    toast('اتحفظت في المحصلة ✅', 'ok');
  };
  $('wfDrill').onclick = () => {
    const line = `${term.en} | ${term.ar || ''}`;
    const fn = window.__showView;
    if (fn) fn('write');
    setTimeout(() => {
      const inp = $('drillCustom');
      const btn = $('drillCustomBtn');
      if (inp && btn) { inp.value = line; btn.click(); }
      else toast('افتح «اكتب» واختار الجملة من هناك', 'warn');
    }, 60);
  };
  $('wfSentence').onclick = async () => {
    const extra = $('wfExtra');
    extra.innerHTML = '<span class="muted">بكتب جملة…</span>';
    try {
      let sentence = '';
      if (hasKey()) {
        sentence = String(await chatText(`Write one short, natural English sentence (A2-B1) a developer would say at work, using the word "${term.en}". Reply with the sentence only.`, { maxOutputTokens: 90 }) || '').trim();
      }
      if (!sentence) {
        sentence = `We should ${term.en} this before the next release.`;
      }
      let ar = '';
      try { ar = (await translateFree(sentence, 'en', 'ar')).text || ''; } catch (e) {}
      extra.innerHTML = `
        <div class="wb-quote">${esc(sentence)}<small>${esc(ar || '')}</small></div>
        <div class="row gap wrap mt">
          <button class="btn sm" id="wfSentSpeak">🔊</button>
          <button class="btn sm" id="wfSentSave">احفظ الجملة</button>
        </div>`;
      $('wfSentSpeak').onclick = () => speak(sentence);
      $('wfSentSave').onclick = () => { addToBank({ en: sentence, ar, kind: 'sentence', cat: 'شغل', source: 'github' }); toast('اتحفظت ✅', 'ok'); };
    } catch (e) {
      extra.innerHTML = `<div class="status bad">${esc(e.message || e)}</div>`;
    }
  };
  if (!term.ar) {
    const ar = await meaningOf(term);
    term.ar = ar;
    store.save();
    const arEl = $('wfAr');
    if (arEl && selected === term.en) arEl.textContent = ar || '—';
    const row = document.querySelector(`#wfTerms [data-term="${CSS.escape(term.en)}"] .wt-ar`);
    if (row) row.textContent = ar || '';
  }
}

function timeAgo(iso) {
  const ms = Date.now() - new Date(iso).getTime();
  if (!isFinite(ms) || ms < 0) return '';
  const m = Math.round(ms / 60000);
  if (m < 1) return 'دلوقتي';
  if (m < 60) return `قبل ${m} دقيقة`;
  const h = Math.round(m / 60);
  if (h < 24) return `قبل ${h} ساعة`;
  return `قبل ${Math.round(h / 24)} يوم`;
}

/* ---------------- actions ---------------- */
async function load(userOverride) {
  if (busy) return;
  const gh = state();
  const user = (userOverride || $('wfUser')?.value || gh.user || DEFAULT_USER).trim().replace(/^@/, '');
  const token = ($('wfToken')?.value || gh.token || (store.state.settings && store.state.settings.ghToken) || '').trim();
  if (!user) { toast('اكتب اسم الحساب', 'bad'); return; }
  busy = true;
  const btn = $('wfGo');
  if (btn) { btn.disabled = true; btn.textContent = 'بقرأ…'; }
  const list = $('wfTerms');
  if (list && !(gh.terms || []).length) list.innerHTML = skeleton();
  const detail = $('wfDetail');
  if (detail && !(gh.terms || []).length) detail.innerHTML = '<span class="muted">بقرأ شغلك…</span>';
  try {
    const { terms, repoCount, repos } = await readWork(user, token);
    store.state.github = { user, token, at: new Date().toISOString(), terms, repoCount, repos };
    store.save();
    selected = terms[0]?.en || null;
    busy = false;
    renderWorkFeed();
    // meanings arrive one by one, the page never waits for the network
    resolveMeanings(terms);
  } catch (e) {
    busy = false;
    const msg = String(e.message || e);
    if (detail) {
      const rate = /حد GitHub/.test(msg);
      detail.innerHTML = `
        <div class="status bad" style="line-height:1.9">${esc(msg)}</div>
        <div class="wb-actions">
          ${rate ? '<button class="btn sm primary" id="wfTokenGo">افتح الإعدادات وحط توكن</button>' : ''}
          <button class="btn sm" id="wfRetry">جرّب تاني</button>
        </div>`;
      const r = $('wfRetry');
      if (r) r.onclick = () => load(user);
      const g = $('wfTokenGo');
      if (g) g.onclick = () => { import('./ghkey.js').then((m) => m.openGhToken()).catch(() => { location.hash = 'settings'; }); };
    }
    if (btn) { btn.disabled = false; btn.textContent = 'اقرأ شغلك'; }
  }
}

async function resolveMeanings(terms) {
  for (const t of terms) {
    if (t.ar) continue;
    try {
      const ar = await meaningOf(t);
      t.ar = ar;
      store.save();
      const row = document.querySelector(`#wfTerms [data-term="${CSS.escape(t.en)}"] .wt-ar`);
      if (row) row.textContent = ar || '';
      if (selected === t.en && $('wfAr')) $('wfAr').textContent = ar || '—';
    } catch (e) { /* one word failing must not stop the rest */ }
  }
}

function saveAll() {
  const terms = state().terms || [];
  if (!terms.length) return;
  let n = 0;
  for (const t of terms) {
    if (addToBank({ en: t.en, ar: t.ar || '', kind: 'word', cat: 'شغل', source: 'github' })) n += 1;
  }
  toast(n ? `اتحفظ ${n} كلمة في المحصلة` : 'كلهم موجودين في المحصلة أصلًا', n ? 'ok' : '');
}

export function initWorkFeed() {
  renderWorkFeed();
  // first visit: read automatically, so the card is never a form to fill
  const gh = state();
  if (!gh.terms.length && !busy) setTimeout(() => load(gh.user || DEFAULT_USER), 400);
}
