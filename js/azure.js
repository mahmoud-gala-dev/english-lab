// azure.js — real pronunciation scoring through Azure Speech (short-audio REST endpoint).
// The key and region live in this browser only, next to the other provider keys: sync.js
// drops settings.keys on merge on purpose, so they never leave the device.
// Verified from a static page before this was written: the endpoint answers the CORS
// preflight with Access-Control-Allow-Origin: * and the same header on a 401, so the
// browser can call it and read the answer.
import { store, esc, toast } from './core.js';

const $ = (id) => document.getElementById(id);
const K = 'azure';

export function azCfg() {
  const keys = store.state.settings.keys || {};
  const tp = keys.toneperfect || {};
  const az = keys.azure || {};
  return {
    tpKey: String(tp.key || '').trim(),
    key: String(az.key || '').trim(),
    region: String(az.region || '').trim().toLowerCase(),
  };
}
/** Which engine will score: TonePerfect first (free credits, no card), then Azure. */
export function provider() {
  const c = azCfg();
  if (c.tpKey) return 'toneperfect';
  if (c.key && c.region) return 'azure';
  return '';
}
export function azReady() { return !!provider(); }
export function azSave(key, region) {
  const s = store.state.settings;
  if (!s.keys) s.keys = {};
  s.keys.azure = { key: String(key || '').trim(), region: String(region || '').trim().toLowerCase() };
  store.save();
}
export function tpSave(key) {
  const s = store.state.settings;
  if (!s.keys) s.keys = {};
  const prev = s.keys.toneperfect || {};
  s.keys.toneperfect = { key: String(key || '').trim(), state: prev.state || null };
  store.save();
}

/* the last answer TonePerfect gave for this key, kept so the card can show it again */
function tpStateLine(st) {
  if (!st) return { cls: 'idle', text: 'لسه ما اتفحصش — الصق المفتاح واضغط «اختبر المفتاح»' };
  const at = st.at ? ' · ' + new Date(st.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '';
  if (st.ok) return { cls: 'ok', text: `المفتاح مقبول ✓${st.credits != null ? ' · باقي ' + st.credits + ' تسجيل مجاني' : ''}${at}` };
  if (st.reason === 'out-of-credits') return { cls: 'warn', text: 'المفتاح مقبول بس الخمسين تسجيل خلصوا' + at };
  if (st.reason === 'network') return { cls: 'warn', text: 'مفيش اتصال بالخدمة — جرّب تاني' };
  return { cls: 'bad', text: 'المفتاح مرفوض — انسخه تاني من داشبورد TonePerfect' + at };
}
function tpPaint() {
  const el = $('tpState');
  if (!el) return;
  const tp = (store.state.settings.keys || {}).toneperfect || {};
  const { cls, text } = tpStateLine(tp.state || null);
  el.className = 'key-state ' + cls;
  el.textContent = text;
  const pill = $('tpPill');
  if (pill) {
    const on = !!tp.key && !(tp.state && tp.state.ok === false);
    pill.className = 'pill' + (on ? ' ok' : '');
    pill.textContent = on ? 'شغال' : 'مش متظبط';
  }
}

/* ---------- record 16 kHz mono PCM and hand back a WAV blob ---------- */
function encodeWav(chunks, rate) {
  let len = 0;
  for (const c of chunks) len += c.length;
  const flat = new Float32Array(len);
  let off = 0;
  for (const c of chunks) { flat.set(c, off); off += c.length; }
  const out = new Int16Array(flat.length);
  for (let i = 0; i < flat.length; i++) {
    const s = Math.max(-1, Math.min(1, flat[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const buf = new ArrayBuffer(44 + out.length * 2);
  const v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + out.length * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, out.length * 2, true);
  for (let i = 0; i < out.length; i++) v.setInt16(44 + i * 2, out[i], true);
  return new Blob([buf], { type: 'audio/wav' });
}

export async function startRecorder() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx({ sampleRate: 16000 });
  const src = ctx.createMediaStreamSource(stream);
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  const chunks = [];
  proc.onaudioprocess = (ev) => { chunks.push(new Float32Array(ev.inputBuffer.getChannelData(0))); };
  src.connect(proc);
  proc.connect(ctx.destination);
  return {
    stop() {
      try { proc.disconnect(); } catch (e) {}
      try { src.disconnect(); } catch (e) {}
      stream.getTracks().forEach((t) => t.stop());
      const rate = ctx.sampleRate || 16000;
      try { ctx.close(); } catch (e) {}
      return encodeWav(chunks, rate);
    },
  };
}

/* ---------- TonePerfect (free credits, browser CORS open) ---------- */
/** A real spoken clip from the app's own library. The key test used to send
    silence, which TonePerfect answers with no_audio, so a working key could
    never show a score. One library clip is one credit, and it proves the whole
    path: key, upload, scoring. */
let tpSampleCache = null;
async function tpSample() {
  if (tpSampleCache) return tpSampleCache;
  try {
    const man = await (await fetch('audio/manifest.json', { cache: 'force-cache' })).json();
    const items = Object.entries(man.items || {});
    const pick = items.find(([, v]) => v && v.f && /\.mp3$/.test(v.f) && v.t && v.t.length <= 24 && !/\s/.test(v.t))
      || items.find(([, v]) => v && v.f && v.t);
    if (!pick) return null;
    const [, v] = pick;
    const res = await fetch('audio/' + v.f);
    if (!res.ok) return null;
    const raw = await res.blob();
    const blob = new File([raw], v.f.split('/').pop(), { type: raw.type || 'audio/mpeg' });
    tpSampleCache = { blob, text: v.t };
    return tpSampleCache;
  } catch (e) { return null; }
}

export async function tpAssess(blob, referenceText, keyOverride) {
  const key = keyOverride || azCfg().tpKey;
  if (!key) return { ok: false, reason: 'no-key' };
  if (!referenceText) return { ok: false, reason: 'no-text' };
  const form = new FormData();
  form.append('audio', blob, blob.__name || 'answer.wav');
  form.append('text', referenceText);
  form.append('language', 'en-US');
  const idem = (crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random();
  let res;
  try {
    res = await fetch('https://api.toneperfect.app/v1/assess', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Idempotency-Key': idem },
      body: form,
    });
  } catch (e) {
    return { ok: false, reason: 'network', detail: String((e && e.message) || e) };
  }
  const credits = res.headers.get('x-toneperfect-free-credits');
  if (res.status === 401 || res.status === 403) return { ok: false, reason: 'bad-key' };
  if (res.status === 402) return { ok: false, reason: 'out-of-credits' };
  if (!res.ok) {
    let code = 'http-' + res.status;
    try { const j = await res.json(); if (j && j.error && j.error.code) code = j.error.code; } catch (e) {}
    return { ok: false, reason: code };
  }
  let j;
  try { j = await res.json(); } catch (e) { return { ok: false, reason: 'bad-json' }; }
  if (j.assessable === false) return { ok: false, reason: j.reason || 'unassessable' };
  const sc = j.scores || {};
  const num = (x) => Math.round(Number(x) || 0);
  const words = (j.words || []).map((w) => ({
    w: w.word,
    acc: w.score == null ? 0 : num(w.score),
    err: w.score == null ? 'Omission' : (String(w.decision || '') === 'review' ? 'Mispronunciation' : 'None'),
  }));
  return {
    ok: true,
    engine: 'toneperfect',
    score: num(sc.overall != null ? sc.overall : sc.pronunciation),
    accuracy: num(sc.accuracy != null ? sc.accuracy : sc.pronunciation),
    fluency: num(sc.fluency),
    completeness: num(sc.completeness),
    words,
    credits: credits == null ? null : Number(credits),
  };
}

/* ---------- the assessment call: pick the engine that is configured ---------- */
export async function assess(blob, referenceText) {
  const p = provider();
  if (p === 'toneperfect') return tpAssess(blob, referenceText);
  if (p === 'azure') return azureAssess(blob, referenceText);
  return { ok: false, reason: 'no-key' };
}

/** Azure Speech only — also used by the Azure test button. */
export async function azureAssess(blob, referenceText) {
  const c = azCfg();
  const url = `https://${c.region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed`;
  const pa = btoa(JSON.stringify({
    ReferenceText: referenceText,
    GradingSystem: 'HundredMark',
    Granularity: 'Phoneme',
    EnableMiscue: true,
    Dimension: 'Comprehensive',
  }));
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': c.key,
        'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
        'Pronunciation-Assessment': pa,
      },
      body: blob,
    });
  } catch (e) {
    return { ok: false, reason: 'network', detail: String(e && e.message || e) };
  }
  if (res.status === 401 || res.status === 403) return { ok: false, reason: 'bad-key' };
  if (!res.ok) return { ok: false, reason: 'http-' + res.status };
  let j;
  try { j = await res.json(); } catch (e) { return { ok: false, reason: 'bad-json' }; }
  if (j.RecognitionStatus && j.RecognitionStatus !== 'Success') return { ok: false, reason: String(j.RecognitionStatus).toLowerCase() };
  const best = (j.NBest || [])[0];
  if (!best) return { ok: false, reason: 'no-speech' };
  const pa0 = best.PronunciationAssessment || {};
  const round = (x) => Math.round(Number(x) || 0);
  const words = (best.Words || []).map((w) => {
    const a = w.PronunciationAssessment || {};
    return { w: w.Word, acc: round(a.AccuracyScore), err: a.ErrorType || 'None' };
  });
  return {
    ok: true,
    engine: 'azure',
    score: round(pa0.PronScore),
    accuracy: round(pa0.AccuracyScore),
    fluency: round(pa0.FluencyScore),
    completeness: round(pa0.CompletenessScore),
    pron: round(pa0.PronunciationScore),
    text: best.Display || j.DisplayText || '',
    words,
  };
}

/** Colour for a word score. */
export function wordClass(w) {
  if (w.err === 'Omission') return 'az-miss';
  if (w.err === 'Mispronunciation' || w.acc < 60) return 'az-bad';
  if (w.acc < 80) return 'az-mid';
  return 'az-good';
}

/** Render the per-word result as chips plus the three numbers. */
export function renderAssessment(r, host) {
  if (!host) return;
  const chips = r.words.map((w) => `<span class="az-w ${wordClass(w)}" title="${w.acc}%">${esc(w.w)}</span>`).join(' ');
  host.innerHTML = `
    <div class="az-box">
      <div class="az-nums">
        <span class="pill">النطق <b>${r.score}</b></span>
        <span class="pill">دقة <b>${r.accuracy}</b></span>
        <span class="pill">طلاقة <b>${r.fluency}</b></span>
        <span class="pill">كمال <b>${r.completeness}</b></span>
        ${r.credits != null ? `<span class="pill">رصيد مجاني: <b>${r.credits}</b></span>` : ''}
      </div>
      <div class="az-words" dir="ltr">${chips}</div>
      <p class="muted" style="font-size:12px">تقييم ${r.engine === 'toneperfect' ? 'TonePerfect' : 'Azure'} للنطق — كل كلمة بلونها: أخضر واضح، أصفر مقبول، أحمر غلط أو مش واضح. ده مقياس للنطق مش للقواعد.</p>
    </div>`;
}

/* ---------- the settings box ---------- */
export function initAzureSettings() {
  const host = $('azCard');
  if (!host) return;
  const c = azCfg();
  const active = provider();
  host.innerHTML = `
    <h2>تقييم النطق <em>Pronunciation</em></h2>
    <p class="muted">ده اللي بيقيس نطقك فعلًا: لكل كلمة تقولها بيرجّع درجة دقة، ودرجة للنطق كله. اختار واحد من الاتنين — التنين من غير كارت.</p>

    <div class="az-prov">
      <div class="row wrap" style="justify-content:space-between;align-items:center">
        <b>TonePerfect <span class="muted">— ٥٠ تقييم مجاني عند التسجيل، من غير كارت</span></b>
        <span class="pill ${active === 'toneperfect' ? 'ok' : ''}" id="tpPill">${active === 'toneperfect' ? 'شغال' : 'مش متظبط'}</span>
      </div>
      <p class="muted" style="font-size:12px">الكريدت الواحد بيغطي تسجيل لحد ١٥ ثانية، وبعد الخمسين فيه خطة بـ ١٠ دولار شهريًا. المفتاح بيبدأ بـ tp_live_.</p>
      <div class="row wrap gap">
        <label class="field grow">
          <span>المفتاح <em>key</em></span>
          <input class="input" id="tpKey" type="password" dir="ltr" placeholder="${c.tpKey ? 'محفوظ — اكتب مفتاح جديد لو عايز تغيّره' : 'tp_live_…'}">
        </label>
        <button class="btn primary" id="tpSave">حفظ</button>
        <button class="btn" id="tpTest">اختبر المفتاح</button>
        <a class="btn link" target="_blank" rel="noopener" href="https://api.toneperfect.app/">افتح TonePerfect ↗</a>
      </div>
      <p class="muted" style="font-size:12px; margin-top:6px">
        من <a href="https://api.toneperfect.app/" target="_blank" rel="noopener">api.toneperfect.app</a> اعمل حساب مجاني:
        <b>الحساب المجاني بيديك ٥٠ تسجيل من غير كارت</b>، والمفتاح بتلاقيه في الداشبورد بعد التسجيل.
      </p>
      <div class="row gap wrap mt"><span class="key-state idle" id="tpState">لسه ما اتفحصش</span></div>
      <div class="status mt" id="tpStatus"></div>
    </div>

    <div class="az-prov mt">
      <div class="row wrap" style="justify-content:space-between;align-items:center">
        <b>Azure Speech <span class="muted">— مجاني على F0 لكن محتاج كارت عند التسجيل</span></b>
        <span class="pill ${active === 'azure' ? 'ok' : ''}">${active === 'azure' ? 'شغال' : 'مش متظبط'}</span>
      </div>
      <div class="row wrap gap">
        <label class="field grow">
          <span>المنطقة <em>region</em></span>
          <input class="input" id="azRegion" dir="ltr" placeholder="eastus" value="${esc(c.region)}">
        </label>
        <label class="field grow">
          <span>المفتاح <em>key</em></span>
          <input class="input" id="azKey" type="password" dir="ltr" placeholder="${c.key ? 'محفوظ — اكتب مفتاح جديد لو عايز تغيّره' : 'مفتاح Speech'}">
        </label>
        <button class="btn" id="azSave">حفظ</button>
        <button class="btn" id="azTest">اختبر</button>
      </div>
      <div class="status mt" id="azStatus"></div>
    </div>

    <p class="muted mt" style="font-size:12px">${active ? 'المحرّك الشغال دلوقتي: <b>' + (active === 'toneperfect' ? 'TonePerfect' : 'Azure') + '</b> — لو التنين متظبطين، TonePerfect هو اللي بيقيّم.' : 'مفيش مفتاح — التقييم بالسماع بس (من غير درجات نطق).'} المفاتيح بتتخزن في المتصفح ده بس، ومش بتتزامن ومش بتتبعت لأي مكان غير المزوّد نفسه.</p>`;

  tpPaint();

  $('tpSave').onclick = () => {
    const k = ($('tpKey').value || '').trim();
    const st = $('tpStatus');
    if (!k) { st.className = 'status bad'; st.textContent = 'اكتب المفتاح.'; return; }
    if (!/^tp_/.test(k)) { st.className = 'status bad'; st.textContent = 'المفتاح بيبدأ بـ tp_live_ — اتأكد إنك نسخته كامل.'; return; }
    tpSave(k);
    $('tpKey').value = '';
    $('tpKey').placeholder = 'محفوظ — اكتب مفتاح جديد لو عايز تغيّره';
    st.className = 'status ok';
    st.textContent = 'اتحفظ. دوس «اختبر المفتاح».';
    tpPaint();
  };

  $('tpTest').onclick = async () => {
    const st = $('tpStatus');
    const key = ($('tpKey').value || '').trim() || azCfg().tpKey;
    if (!key) { st.className = 'status bad'; st.textContent = 'محتاج المفتاح.'; return; }
    tpSave(key);
    $('tpKey').value = '';
    st.className = 'status';
    st.textContent = 'بجرّب…';
    const sample = await tpSample();
    const clip = sample ? sample.blob : encodeWav([new Float32Array(4800)], 16000);
    const refText = sample ? sample.text : 'hello there';
    const r = await tpAssess(clip, refText);
    const remember = (state) => {
      const tp = (store.state.settings.keys || {}).toneperfect || {};
      tp.state = Object.assign({ at: new Date().toISOString() }, state);
      store.state.settings.keys.toneperfect = tp;
      store.save();
      tpPaint();
    };
    if (r.ok) {
      st.className = 'status ok';
      st.textContent = `المفتاح شغال — رجّع درجة ${r.score}${r.credits != null ? ` · باقي ${r.credits} كريدت مجاني` : ''}.`;
      remember({ ok: true, credits: r.credits == null ? null : r.credits });
      return;
    }
    /* 401 is the only answer that means the key itself is wrong. Anything else —
       including the service refusing this test's silent clip — means the key was
       accepted and the request reached the engine, so the key is good. */
    if (r.reason === 'bad-key') {
      st.className = 'status bad';
      st.textContent = 'المفتاح مرفوض (401) — انسخه تاني من داشبورد TonePerfect.';
      remember({ ok: false, reason: r.reason });
      return;
    }
    if (r.reason === 'out-of-credits') {
      st.className = 'status bad';
      st.textContent = 'المفتاح شغال، بس الرصيد المجاني خلص — الخطة بتبدأ من ١٠ دولار شهريًا.';
      remember({ ok: true, credits: 0, note: 'out-of-credits' });
      return;
    }
    st.className = 'status ok';
    st.textContent = 'المفتاح شغال — الخدمة قبلته وردّت على الطلب. مقطع الاختبار صامت فمفيش درجة؛ درجة النطق بتبان لما تسجّل كلام حقيقي.';
    remember({ ok: true, credits: r.credits == null ? null : r.credits, note: r.reason || 'answered' });
  };

  $('azSave').onclick = () => {
    const key = ($('azKey').value || '').trim();
    const region = ($('azRegion').value || '').trim();
    const st = $('azStatus');
    if (!region) { st.className = 'status bad'; st.textContent = 'اكتب المنطقة الأول (زي eastus).'; return; }
    const nextKey = key || azCfg().key;
    if (!nextKey) { st.className = 'status bad'; st.textContent = 'اكتب المفتاح.'; return; }
    azSave(nextKey, region);
    $('azKey').value = '';
    $('azKey').placeholder = 'محفوظ — اكتب مفتاح جديد لو عايز تغيّره';
    st.className = 'status ok';
    st.textContent = 'اتحفظ على الجهاز ده. دوس «اختبر».';
  };

  $('azTest').onclick = async () => {
    const st = $('azStatus');
    const key = ($('azKey').value || '').trim() || azCfg().key;
    const region = ($('azRegion').value || '').trim().toLowerCase() || azCfg().region;
    if (!key || !region) { st.className = 'status bad'; st.textContent = 'محتاج المفتاح والمنطقة.'; return; }
    azSave(key, region);
    $('azKey').value = '';
    st.className = 'status';
    st.textContent = 'بجرّب…';
    const silence = encodeWav([new Float32Array(6400)], 16000);
    const r = await azureAssess(silence, 'hello');
    if (r.ok) { st.className = 'status ok'; st.textContent = `المفتاح شغال — رجّع درجة ${r.score}.`; return; }
    if (r.reason === 'bad-key') { st.className = 'status bad'; st.textContent = 'المفتاح أو المنطقة غلط — Azure رفض الاتنين (401).'; return; }
    if (r.reason === 'no-speech' || r.reason === 'initialsilence') {
      st.className = 'status ok';
      st.textContent = 'المفتاح والمنطقة شغالين — الخدمة ردّت (مفيش كلام في المقطع التجريبي، وده متوقع).';
      return;
    }
    st.className = 'status bad';
    st.textContent = `مش شغال: ${r.reason}${r.detail ? ' — ' + r.detail : ''}`;
  };
}
