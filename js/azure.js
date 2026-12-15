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
  const v = (store.state.settings.keys || {})[K] || {};
  return { key: String(v.key || '').trim(), region: String(v.region || '').trim().toLowerCase() };
}
export function azReady() {
  const c = azCfg();
  return !!(c.key && c.region);
}
export function azSave(key, region) {
  const s = store.state.settings;
  if (!s.keys) s.keys = {};
  s.keys[K] = { key: String(key || '').trim(), region: String(region || '').trim().toLowerCase() };
  store.save();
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

/* ---------- the assessment call ---------- */
export async function assess(blob, referenceText) {
  const c = azCfg();
  if (!c.key || !c.region) return { ok: false, reason: 'no-key' };
  if (!referenceText) return { ok: false, reason: 'no-text' };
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
      </div>
      <div class="az-words" dir="ltr">${chips}</div>
      <p class="muted" style="font-size:12px">تقييم Azure للنطق — كل كلمة بلونها: أخضر واضح، أصفر مقبول، أحمر غلط أو مش واضح. ده مقياس للنطق مش للقواعد.</p>
    </div>`;
}

/* ---------- the settings box ---------- */
export function initAzureSettings() {
  const host = $('azCard');
  if (!host) return;
  const c = azCfg();
  host.innerHTML = `
    <h2>تقييم النطق <em>Azure Speech</em></h2>
    <p class="muted">ده اللي بيقيس نطقك فعلًا: لكل كلمة تقولها بيرجّع درجة دقة، ودرجة للنطق كله. مجاني على خطة Azure Speech المجانية (F0) — محتاج تعمل المورد في Azure وتاخد المفتاح والمنطقة.</p>
    <div class="row wrap gap">
      <label class="field grow">
        <span>المنطقة <em>region</em></span>
        <input class="input" id="azRegion" dir="ltr" placeholder="eastus" value="${esc(c.region)}">
      </label>
      <label class="field grow">
        <span>المفتاح <em>key</em></span>
        <input class="input" id="azKey" type="password" dir="ltr" placeholder="${c.key ? 'محفوظ — اكتب مفتاح جديد لو عايز تغيّره' : 'الصق مفتاح Speech هنا'}">
      </label>
    </div>
    <div class="row wrap gap mt">
      <button class="btn primary" id="azSave">حفظ</button>
      <button class="btn" id="azTest">اختبر المفتاح</button>
      <a class="btn link" id="azLink" target="_blank" rel="noopener" href="https://portal.azure.com/#create/Microsoft.CognitiveServicesSpeechServices">اعمل مورد Speech ↗</a>
    </div>
    <div class="status mt" id="azStatus">${azReady() ? 'المفتاح محفوظ على الجهاز ده — التقييم شغال.' : 'مفيش مفتاح — التقييم بالسماع بس (من غير درجات نطق).'}</div>
    <p class="muted">المفتاح بيتخزن في المتصفح ده بس، ومش بيتزامن ومش بيتبعت لأي مكان غير Azure نفسه.</p>`;

  $('azSave').onclick = () => {
    const key = ($('azKey').value || '').trim();
    const region = ($('azRegion').value || '').trim();
    if (!region) { $('azStatus').className = 'status bad'; $('azStatus').textContent = 'اكتب المنطقة الأول (زي eastus).'; return; }
    const nextKey = key || azCfg().key;
    if (!nextKey) { $('azStatus').className = 'status bad'; $('azStatus').textContent = 'اكتب المفتاح.'; return; }
    azSave(nextKey, region);
    $('azKey').value = '';
    $('azKey').placeholder = 'محفوظ — اكتب مفتاح جديد لو عايز تغيّره';
    $('azStatus').className = 'status ok';
    $('azStatus').textContent = 'اتحفظ على الجهاز ده. دوس «اختبر المفتاح» عشان نتأكد إنه شغال.';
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
    // A silent 0.4s clip: enough for the service to answer, and it tells us if the
    // key, the region and the network path are all right.
    const silence = encodeWav([new Float32Array(6400)], 16000);
    const r = await assess(silence, 'hello');
    if (r.ok) { st.className = 'status ok'; st.textContent = `المفتاح شغال — رجّع درجة ${r.score}. جاهز للتقييم.`; return; }
    if (r.reason === 'bad-key') { st.className = 'status bad'; st.textContent = 'المفتاح أو المنطقة غلط — Azure رفض الاتنين (401). راجعهم من بوابة Azure.'; return; }
    if (r.reason === 'no-speech' || r.reason === 'initialsilence') {
      st.className = 'status ok';
      st.textContent = 'المفتاح والمنطقة شغالين — الخدمة سمعت الصوت وردّت (مفيش كلام في المقطع التجريبي، وده متوقع).';
      return;
    }
    st.className = 'status bad';
    st.textContent = `مش شغال: ${r.reason}${r.detail ? ' — ' + r.detail : ''}`;
    toast('اختبار Azure فشل', 'bad');
  };
}
