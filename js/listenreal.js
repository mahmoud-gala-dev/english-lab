// listenreal.js — «استماع حقيقي»: real human speech, not the browser's robot voice.
// Public-domain LibriVox recordings (archive.org, CORS-open, seekable) plus his own audio:
// paste a URL and a transcript, tap a line while it plays to mark its start, then loop it.
import { store, esc, toast } from './core.js';

const $ = (id) => document.getElementById(id);

const CLIPS = [
  { id: 'a3', title: 'Aesop — fable 3', dur: '1:00', url: 'https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_03_aesop_64kb.mp3' },
  { id: 'a7', title: 'Aesop — fable 7', dur: '0:53', url: 'https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_07_aesop_64kb.mp3' },
  { id: 'a16', title: 'Aesop — fable 16', dur: '0:50', url: 'https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_16_aesop_64kb.mp3' },
  { id: 'a20', title: 'Aesop — fable 20', dur: '0:57', url: 'https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_20_aesop_64kb.mp3' },
];

let ab = { a: null, b: null, looping: false };
let lines = [];
let audioEl = null;

export function renderListenReal() {
  const host = $('lrealCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">استماع حقيقي <em>Real audio</em></span>
      <span class="pill">صوت بشري · ملكية عامة</span>
    </div>
    <p class="muted">دي تسجيلات صوت بشري حقيقي من LibriVox (ملكية عامة) — مش صوت المتصفح. اسمع، وقّف، كرر المقطع بنفس السرعة أو أبطأ، وبعدها ظلّ الكلام بصوتك. وتقدر تحط أي ملف صوتي عندك مع النص بتاعه.</p>
    <div class="row gap wrap mt">
      ${CLIPS.map((c) => `<button class="btn sm" data-clip="${c.id}">${esc(c.title)} · ${esc(c.dur)}</button>`).join('')}
    </div>
    <div class="lr-player mt">
      <audio id="lrAudio" controls preload="metadata" style="width:100%"></audio>
      <div class="row gap wrap mt">
        <span class="pill" id="lrNow">اختار مقطع من فوق</span>
        <button class="btn sm" data-rate="0.75">0.75×</button>
        <button class="btn sm" data-rate="0.9">0.9×</button>
        <button class="btn sm" data-rate="1">1×</button>
        <button class="btn sm" data-rate="1.15">1.15×</button>
      </div>
      <div class="row gap wrap mt">
        <button class="btn sm" id="lrSetA">ابدأ من هنا</button>
        <button class="btn sm" id="lrSetB">اقف هنا</button>
        <button class="btn sm primary" id="lrLoop">كرر المقطع</button>
        <span class="pill" id="lrAB">A—B</span>
      </div>
    </div>
    <details class="mt">
      <summary class="muted" style="cursor:pointer">صوت من عندي + النص</summary>
      <div class="mt">
        <input class="input" id="lrUrl" dir="ltr" placeholder="https://…/audio.mp3">
        <textarea class="input mt" id="lrText" rows="4" dir="ltr" spellcheck="false" placeholder="Paste the transcript here, one sentence per line…"></textarea>
        <div class="row gap wrap mt"><button class="btn sm primary" id="lrLoad">حمّل الصوت والنص</button></div>
        <p class="muted mt">لو النص موجود: شغّل الصوت، ودوس على أي سطر وانت عند بدايته عشان تسجّل وقته، وبعدها «كرر السطر».</p>
        <div id="lrLines" class="mt"></div>
      </div>
    </details>`;

  audioEl = $('lrAudio');
  host.querySelectorAll('[data-clip]').forEach((b) => {
    b.onclick = () => playClip(CLIPS.find((c) => c.id === b.dataset.clip));
  });
  host.querySelectorAll('[data-rate]').forEach((b) => {
    b.onclick = () => { if (audioEl) audioEl.playbackRate = Number(b.dataset.rate); };
  });
  $('lrSetA').onclick = () => { ab.a = audioEl.currentTime; paintAB(); };
  $('lrSetB').onclick = () => { ab.b = audioEl.currentTime; paintAB(); };
  $('lrLoop').onclick = () => { ab.looping = !ab.looping; paintAB(); };
  $('lrLoad').onclick = loadOwn;
  if (audioEl) audioEl.addEventListener('timeupdate', onTime);
}

function paintAB() {
  const el = $('lrAB');
  if (el) el.textContent = `A ${ab.a == null ? '—' : ab.a.toFixed(1)} · B ${ab.b == null ? '—' : ab.b.toFixed(1)}${ab.looping ? ' · بيكرر' : ''}`;
  const b = $('lrLoop');
  if (b) b.classList.toggle('primary', ab.looping);
}

function onTime() {
  if (!audioEl) return;
  if (!ab.looping || ab.a == null || ab.b == null) return;
  if (audioEl.currentTime >= ab.b) {
    audioEl.currentTime = ab.a;
    audioEl.play().catch(() => {});
  }
}

function playClip(clip) {
  if (!clip || !audioEl) return;
  ab = { a: null, b: null, looping: false };
  paintAB();
  audioEl.src = clip.url;
  const now = $('lrNow');
  if (now) now.textContent = clip.title;
  audioEl.play().catch((e) => {
    toast('المتصفح منع التشغيل التلقائي — دوس ▶', 'bad');
  });
}

function loadOwn() {
  const url = ($('lrUrl')?.value || '').trim();
  if (!/^https?:\/\//.test(url)) { toast('حط رابط صوت يبدأ بـ http', 'bad'); return; }
  if (!audioEl) return;
  ab = { a: null, b: null, looping: false };
  paintAB();
  audioEl.src = url;
  const now = $('lrNow');
  if (now) now.textContent = 'الصوت بتاعك';
  lines = ($('lrText')?.value || '').split(/\n+/).map((x) => x.trim()).filter(Boolean);
  paintLines();
}

function paintLines() {
  const host = $('lrLines');
  if (!host) return;
  if (!lines.length) { host.innerHTML = '<span class="muted">مفيش نص — هتسمع بس.</span>'; return; }
  host.innerHTML = lines.map((l, i) => `
    <div class="lr-line" data-i="${i}">
      <button class="lr-stamp" data-stamp="${i}" title="سجّل وقت البداية هنا">⏱</button>
      <span dir="ltr">${esc(l)}</span>
      <button class="lr-loop" data-loop="${i}" title="كرر السطر">🔁</button>
    </div>`).join('');
  host.querySelectorAll('[data-stamp]').forEach((b) => {
    b.onclick = () => {
      const i = Number(b.dataset.stamp);
      lines[i] = lines[i];
      if (!lines.times) lines.times = {};
      lines.times[i] = audioEl ? audioEl.currentTime : 0;
      b.textContent = '✓';
      b.title = 'الوقت: ' + (lines.times[i] || 0).toFixed(1);
    };
  });
  host.querySelectorAll('[data-loop]').forEach((b) => {
    b.onclick = () => {
      const i = Number(b.dataset.loop);
      const start = (lines.times && lines.times[i]) || null;
      const next = (lines.times && lines.times[i + 1]) || null;
      if (start == null) { toast('سجّل وقت البداية الأول (⏱) وانت عند السطر', 'bad'); return; }
      ab = { a: start, b: next != null ? next : start + 6, looping: true };
      paintAB();
      audioEl.currentTime = start;
      audioEl.play().catch(() => {});
    };
  });
}

export function initListenReal() {
  renderListenReal();
}
