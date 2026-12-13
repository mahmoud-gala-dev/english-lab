// ai.js — provider calls (Gemini first), model discovery, key test, generation
import { store, PROVIDER_KEY_URL } from './core.js';

export const PROVIDERS = {
  gemini: { label: 'Google Gemini', keyUrl: PROVIDER_KEY_URL.gemini },
  groq: { label: 'Groq', keyUrl: PROVIDER_KEY_URL.groq },
  openrouter: { label: 'OpenRouter', keyUrl: PROVIDER_KEY_URL.openrouter },
  openai: { label: 'OpenAI', keyUrl: PROVIDER_KEY_URL.openai },
  custom: { label: 'مخصص', keyUrl: '' },
};

const OPENAI_BASES = {
  groq: 'https://api.groq.com/openai/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  openai: 'https://api.openai.com/v1',
};

const GEMINI_HOST = 'https://generativelanguage.googleapis.com';
const GEMINI_VERSIONS = ['v1beta', 'v1'];
const MODELS_PAGE_SIZE = 1000;
// a plain Google endpoint that always answers with CORS headers — used only to
// tell "the whole network is blocked" apart from "Google refused this request"
const GOOGLE_PROBE = 'https://www.googleapis.com/discovery/v1/apis?preferred=true';

export function currentConfig() {
  const s = store.state.settings;
  const provider = s.provider || 'gemini';
  // a pasted key sometimes arrives with "Bearer " glued on; that is not part of it
  const key = String((s.keys && s.keys[provider]) || '').replace(/^Bearer\s+/i, '').trim();
  return {
    provider,
    key,
    model: (s.models && s.models[provider]) || '',
    baseUrl: s.baseUrl || '',
  };
}

export function hasKey() { return !!currentConfig().key; }

export function providerLabel(p) { return (PROVIDERS[p] && PROVIDERS[p].label) || p; }

function baseFor(provider, baseUrl) {
  if (provider === 'custom') return (baseUrl || '').replace(/\/+$/, '');
  return OPENAI_BASES[provider] || '';
}

function saveModel(provider, model, models) {
  const s = store.state.settings;
  s.models = s.models || {};
  s.models[provider] = model;
  if (Array.isArray(models) && models.length) {
    s.modelLists = s.modelLists || {};
    s.modelLists[provider] = models;
  }
  store.save();
}

/* ================= errors: what Google actually said ================= */

/** Pull the useful bits out of a Google API error body. */
function googleErrorInfo(body) {
  const info = { code: 0, status: '', reason: '', message: '', localized: '' };
  const text = String(body || '');
  try {
    const j = JSON.parse(text);
    const e = (j && j.error) || j;
    if (e && typeof e === 'object') {
      info.code = e.code || 0;
      info.status = e.status || '';
      info.message = e.message || '';
      const details = Array.isArray(e.details) ? e.details : [];
      for (const d of details) {
        if (!d || typeof d !== 'object') continue;
        if (d.reason && !info.reason) info.reason = String(d.reason);
        if (/LocalizedMessage/.test(String(d['@type'] || '')) && d.message) info.localized = String(d.message);
      }
    }
  } catch (err) { /* not JSON — keep the raw text */ }
  if (!info.message) info.message = text.slice(0, 300);
  return info;
}

async function httpError(res, url) {
  let body = '';
  try { body = await res.text(); } catch (e) { /* ignore */ }
  const info = googleErrorInfo(body);
  const msg = String(info.message || res.statusText || '').slice(0, 300);
  const err = new Error(`HTTP ${res.status} — ${msg}`);
  err.status = res.status;
  err.reason = info.reason || '';
  err.googleStatus = info.status || '';
  err.googleMessage = msg;
  err.body = String(body).slice(0, 2000);
  err.url = url || '';
  return err;
}

function networkError(e, url) {
  const err = new Error('مقدرتش أوصل لجوجل: ' + (e && e.message ? e.message : String(e)));
  err.status = 0;
  err.reason = 'NETWORK';
  err.url = url || '';
  return err;
}

/** Does the browser reach Google at all? Distinguishes a dead network or a
    content blocker from Google refusing this particular key/request. */
async function probeGoogle() {
  try {
    const res = await fetch(GOOGLE_PROBE, { cache: 'no-store' });
    return res.ok ? 'ok' : 'reachable';
  } catch (e) {
    return 'blocked';
  }
}

const FIX_HINTS = {
  API_KEY_INVALID: 'المفتاح مش صالح. انسخه من جديد من aistudio.google.com/apikey (من غير مسافات، والكامل بيبدأ بـ AIza أو AQ.).',
  ACCESS_TOKEN_TYPE_UNSUPPORTED: 'جوجل مش عارفة تقرا المفتاح (401 ACCESS_TOKEN_TYPE_UNSUPPORTED). ده مش طلب OAuth: معناه المفتاح ناقص أو متقطع وقت النسخ. انسخ المفتاح كامل تاني من aistudio.google.com/apikey (بيبدأ بـ AIza أو AQ.) والصقه من غير مسافات أو سطور جديدة.',
  API_KEY_MISSING: 'مفيش مفتاح وصل لجوجل — الصق المفتاح في الخانة واضغط «حفظ الإعدادات» تاني.',
  API_KEY_EXPIRED: 'المفتاح منتهي أو اتمسح. اعمل مفتاح جديد من aistudio.google.com/apikey.',
  API_KEY_HTTP_REFERRER_BLOCKED: 'المفتاح مقفول على مواقع معيّنة. Google Cloud Console → APIs & Services → Credentials → مفتاحك → Application restrictions: ضيف https://mahmoud-gala-dev.github.io/* أو اختار None، واحفظ وبعدها استنى دقيقة.',
  API_KEY_IP_ADDRESS_BLOCKED: 'المفتاح مقفول على IP ومش هينفع من المتصفح. من Credentials غيّر Application restrictions لـ None أو HTTP referrers.',
  API_KEY_SERVICE_BLOCKED: 'المفتاح مقفول على خدمات تانية. من Credentials → API restrictions اختار «Generative Language API» أو سيبها Don’t restrict key.',
  MIXED_CREDENTIALS: 'الطلب وصل فيه المفتاح مع هيدر Authorization في نفس الوقت، وجوجل بترفض ده وبتقول كلام OAuth مضلل. لازم طريقة واحدة بس: المفتاح في ?key= أو في x-goog-api-key، ومن غير Authorization. التطبيق بيبعت طريقة واحدة، فلو ظهرت الرسالة دي يبقى في إضافة أو بروكسي بيضيف الهيدر.',
  API_KEY_ANDROID_APP_BLOCKED: 'المفتاح مقفول على تطبيق أندرويد ومش هينفع من المتصفح. من Credentials غيّر Application restrictions لـ None أو HTTP referrers.',
  API_KEY_IOS_APP_BLOCKED: 'المفتاح مقفول على تطبيق iOS ومش هينفع من المتصفح. من Credentials غيّر Application restrictions لـ None أو HTTP referrers.',
  SERVICE_DISABLED: 'الـ Generative Language API مقفول في المشروع. افتح console.cloud.google.com → APIs & Services → Library → «Generative Language API» → Enable، واستنى دقيقة وجرّب.',
  ACCESS_DENIED: 'جوجل رفضت المفتاح على خدمة الموديلات. أشهر سبب: المشروع مش مفعّل عليه Generative Language API، أو المفتاح مقفول على APIs تانية من API restrictions.',
  PERMISSION_DENIED: 'جوجل رفضت المفتاح على خدمة الموديلات. أشهر سبب: المشروع مش مفعّل عليه Generative Language API، أو المفتاح مقفول على APIs تانية من API restrictions.',
  RESOURCE_EXHAUSTED: 'الحد المسموح خلص (حصة المشروع). استنى دقيقة وجرّب، أو استخدم مفتاح من مشروع تاني.',
  EMPTY_LIST: 'المفتاح وصل بس الحساب مرجّعش أي موديل نص. جرّب مفتاح تاني من مشروع فيه Generative Language API مفعّل.',
  NETWORK: 'المتصفح مقدر يوصل لـ generativelanguage.googleapis.com: يا إما النت أو الـ DNS قافل الدومين، يا إما إضافة حجب (AdBlock أو مانع تتبع) بتمنع الطلب. جرّب من غير إضافات أو من شبكة تانية.',
  NETWORK_GOOGLE_OK: 'الشبكة وجوجل شغالين، بس الطلب للموديلات نفسه مقدرش يرجّع رد مقروء. ده بيحصل لما المفتاح يكون مقفول على referrers أو على خدمات تانية، فجوجل بترفض قبل ما تبعت رد. عدّل الـ restrictions زي ما فوق وجرّب تاني.',
  MODEL_GONE: 'الموديل ده مش موجود لحسابك. اضغط «جيب الموديلات المتاحة» واختار موديل من القايمة.',
};

function hintFor(err) {
  const reason = (err && err.reason) || '';
  const status = (err && err.status) || 0;
  const msg = String((err && (err.googleMessage || err.message)) || '');
  const model = (err && err.model) || '';
  if (/Multiple authentication credentials|Expected OAuth2 access token|not supported by this API/i.test(msg)) return FIX_HINTS.MIXED_CREDENTIALS;
  // a busy model is not a key problem: say so, name the model, suggest a way out
  if (isModelBusy(err)) {
    const why = status === 429 || reason === 'RESOURCE_EXHAUSTED'
      ? `تعدى الحد المسموح لحسابك دلوقتي (HTTP ${status || 429})`
      : `مشغول عند جوجل دلوقتي (${status ? 'HTTP ' + status + ' · ' : ''}high demand)`;
    return `الموديل ${model || 'ده'} ${why}، وده مش عيب في المفتاح. اضغط «جيب الموديلات المتاحة» واختار موديل تاني، أو استنى دقيقة وجرّب تاني.`;
  }
  // the probe already told us whether the network or the key is the problem
  if (reason === 'BLOCKED') return 'جرّب صياغة أو موضوع تاني، أو قلّل عدد الجمل.';
  if (!status && !(err && err.networkProbe) && !(err && err.attempts)) return 'كمّل الخانات الناقصة فوق (المفتاح، أو الموديل، أو Base URL) واضغط «حفظ الإعدادات» تاني.';
  if (err && err.networkProbe === 'blocked') return FIX_HINTS.NETWORK;
  if (err && err.networkProbe === 'ok' && (!status || reason === 'NETWORK')) return FIX_HINTS.NETWORK_GOOGLE_OK;
  if (FIX_HINTS[reason]) return FIX_HINTS[reason];
  if (status === 0) return FIX_HINTS.NETWORK;
  if (status === 403) return FIX_HINTS.PERMISSION_DENIED;
  if (status === 400 && /api key/i.test(msg)) return FIX_HINTS.API_KEY_INVALID;
  if (status === 404) return FIX_HINTS.MODEL_GONE;
  if (/referer|referrer/i.test(msg)) return FIX_HINTS.API_KEY_HTTP_REFERRER_BLOCKED;
  if (/has not been used|is disabled|not enabled/i.test(msg)) return FIX_HINTS.SERVICE_DISABLED;
  return 'افتح aistudio.google.com/apikey وجرّب المفتاح هناك. لو شغال عندهم ومش شغال هنا، ابعت الرسالة اللي فوق زي ما هي.';
}

/** Everything the settings screen needs to show a real reason instead of
    "مش قادر أجيب". Keeps Google's own words. */
export function aiErrorReport(err) {
  const e = err || {};
  const status = e.status || 0;
  const reason = e.reason || '';
  const message = String(e.googleMessage || e.message || '').replace(/^HTTP \d+ — /, '').slice(0, 400);
  const attempts = Array.isArray(e.attempts) ? e.attempts : [];
  const modelTries = Array.isArray(e.tried) ? e.tried : [];
  const tried = modelTries.length
    ? modelTries.map((t) => ({ label: String(t.model || ''), detail: String(t.why || '') }))
    : attempts.map((a) => ({
    label: a.label,
    detail: a.status
      ? `HTTP ${a.status}${a.reason ? ' · ' + a.reason : ''}${a.message ? ' · ' + String(a.message).replace(/^HTTP \d+ — /, '').slice(0, 160) : ''}`
      : String(a.message || 'الطلب مخرجش من المتصفح').slice(0, 160),
  }));

  const networkish = !!e.networkProbe || attempts.some((a) => a.status === 0);
  let title;
  if (reason === 'BLOCKED') title = 'جوجل رفضت المحتوى (safety)';
  else if (isModelBusy(e)) title = `الموديل ${e.model || ''} مشغول عند جوجل (HTTP ${status}${e.googleStatus ? ' ' + e.googleStatus : ''})`.replace('  ', ' ');
  else if (!status && !networkish) title = 'مشكلة في الإعدادات، مش من جوجل';
  else if (reason === 'ACCESS_TOKEN_TYPE_UNSUPPORTED') title = `المفتاح ناقص أو متقطع (HTTP ${status} · ${reason})`;
  else if (/^API_KEY/.test(reason)) title = `المفتاح مش مقبول (HTTP ${status} · ${reason})`;
  else if (reason === 'EMPTY_LIST') title = 'جوجل ردت بس من غير موديلات';
  else if (!status) title = e.networkProbe === 'ok'
    ? 'جوجل شغال، بس الطلب ده اترفض قبل ما يرجّع رد'
    : 'الطلب مقدرش يوصل لجوجل';
  else if (status === 401 || status === 403) title = `جوجل رفضت المفتاح (HTTP ${status}${e.googleStatus ? ' ' + e.googleStatus : ''}${reason ? ' · ' + reason : ''})`;
  else if (status === 429) title = 'تعديت الحد المسموح (HTTP 429)';
  else if (status === 404) title = `مش موجود (HTTP 404${reason ? ' · ' + reason : ''})`;
  else title = `جوجل رجّعت خطأ (HTTP ${status}${e.googleStatus ? ' ' + e.googleStatus : ''}${reason ? ' · ' + reason : ''})`;

  return { title, message, hint: hintFor(e), reason, status, tried, triedLabel: modelTries.length ? 'موديل' : 'طريقة' };
}

/* ---------- model discovery ---------- */
function dedupe(list) { return [...new Set(list.filter(Boolean))]; }

const NON_TEXT = /(^|[-.])(tts|image|audio|live|transcribe|embedding|embed|realtime|vision|video)([-.]|$)/i;

/** Text models out of one ListModels page. */
function textModelsOf(data) {
  const out = [];
  for (const m of (data && data.models) || []) {
    const methods = m.supportedGenerationMethods || [];
    if (methods.length && !methods.includes('generateContent')) continue;
    const name = String(m.name || '').replace(/^models\//, '');
    // text chat only: drop tts / image / audio / live / embedding models
    if (name && !NON_TEXT.test(name)) out.push(name);
  }
  return out;
}

/** The documented ways to call ListModels: both API versions, and the key
    either as ?key= or as the x-goog-api-key header. One blocked way must not
    take the whole screen down, so they are tried in order. */
function geminiModelPlan() {
  const plan = [];
  for (const version of GEMINI_VERSIONS) {
    plan.push({ version, auth: 'query', pageSize: MODELS_PAGE_SIZE });
    plan.push({ version, auth: 'header', pageSize: MODELS_PAGE_SIZE });
  }
  // last resorts: some projects reject a big pageSize
  plan.push({ version: 'v1beta', auth: 'query', pageSize: 0 });
  plan.push({ version: 'v1beta', auth: 'header', pageSize: 0 });
  return plan;
}

function modelsRequest(step, key, pageToken) {
  const qs = [];
  if (step.pageSize) qs.push('pageSize=' + step.pageSize);
  if (step.auth === 'query') qs.push('key=' + encodeURIComponent(key));
  if (pageToken) qs.push('pageToken=' + encodeURIComponent(pageToken));
  const url = `${GEMINI_HOST}/${step.version}/models` + (qs.length ? '?' + qs.join('&') : '');
  const opts = step.auth === 'header' ? { headers: { 'x-goog-api-key': key } } : undefined;
  return { url, opts };
}

function stepLabel(step) {
  return `${step.version} · ${step.auth === 'header' ? 'x-goog-api-key' : '?key='}${step.pageSize ? '' : ' · من غير pageSize'}`;
}

/** Gemini model list, resilient across the documented call shapes. */
async function geminiListModels(key) {
  const attempts = [];
  let winner = null;
  let names = [];
  let sawEmpty = false;

  for (const step of geminiModelPlan()) {
    const label = stepLabel(step);
    let pageToken = '';
    const collected = [];
    let failed = null;

    for (let page = 0; page < 3; page++) {
      const { url, opts } = modelsRequest(step, key, pageToken);
      let res;
      try {
        res = await fetch(url, opts);
      } catch (e) {
        failed = networkError(e, url);
        break;
      }
      if (!res.ok) {
        failed = await httpError(res, url);
        break;
      }
      let data;
      try { data = await res.json(); } catch (e) { data = null; }
      collected.push(...textModelsOf(data));
      pageToken = (data && data.nextPageToken) || '';
      if (!pageToken) break;
    }

    if (failed) {
      attempts.push({
        label, url: failed.url, status: failed.status, reason: failed.reason,
        googleStatus: failed.googleStatus, message: failed.message,
      });
      // a truncated key body answers the same way on every path
      if (failed.reason === 'ACCESS_TOKEN_TYPE_UNSUPPORTED') break;
      continue;
    }
    if (!collected.length) {
      sawEmpty = true;
      attempts.push({ label, status: 200, reason: 'EMPTY_LIST', message: 'الرد وصل بس مفيش موديلات نص' });
      continue;
    }
    attempts.push({ label, status: 200, message: 'تمام' });
    winner = label;
    names = dedupe(collected);
    break;
  }

  if (names.length) return { models: names, winner, attempts };

  // nothing worked: report the most informative failure, and check whether the
  // browser can reach Google at all so the hint is the real one
  const answered = attempts.filter((a) => a.status && a.status !== 200);
  const primary = answered[0] || attempts[0] || { status: 0, reason: 'NETWORK', message: 'الطلب مخرجش من المتصفح' };
  const err = new Error(primary.message || 'مش قادر أجيب الموديلات');
  err.status = primary.status || 0;
  err.reason = sawEmpty && !answered.length ? 'EMPTY_LIST' : (primary.reason || '');
  err.googleStatus = primary.googleStatus || '';
  err.googleMessage = primary.message || '';
  err.attempts = attempts;
  if (!err.status) err.networkProbe = await probeGoogle();
  throw err;
}

/** Every model the saved key can actually use for text generation. */
export async function listModels() {
  const cfg = currentConfig();
  if (!cfg.key) throw new Error('مفيش مفتاح محفوظ — الصق المفتاح واحفظه الأول');

  if (cfg.provider === 'gemini') {
    const { models } = await geminiListModels(cfg.key);
    return models;
  }

  const base = baseFor(cfg.provider, cfg.baseUrl);
  if (!base) throw new Error('اكتب Base URL في الإعدادات');
  const headers = { Authorization: `Bearer ${cfg.key}` };
  if (cfg.provider === 'openrouter') { headers['HTTP-Referer'] = location.origin; headers['X-Title'] = 'English Lab'; }
  const url = base + '/models';
  let res;
  try {
    res = await fetch(url, { headers });
  } catch (e) {
    throw networkError(e, url);
  }
  if (!res.ok) throw await httpError(res, url);
  const data = await res.json();
  const ids = (data.data || data.models || [])
    .map((m) => m.id || m.name || '')
    .filter((id) => id && !/embed|whisper|tts|dall-e|moderation|audio|realtime|image/i.test(id));
  if (!ids.length) throw new Error('مفيش موديلات في الرد');
  return dedupe(ids);
}

/** Suggested default, always from what the account actually returned:
    Gemini 3.8 Flash when the list has it, else the first flash model in the
    list, else the first model. No model name is assumed to exist. */
export function pickDefaultModel(models) {
  if (!Array.isArray(models) || !models.length) return '';
  const preferred = models.find((m) => /^gemini-3[.\-]8-flash$/i.test(String(m)));
  if (preferred) return preferred;
  const flash = models.find((m) => /flash/i.test(String(m)) && !/lite|image|tts|audio/i.test(String(m)));
  if (flash) return flash;
  return models[0];
}

/** Fetch the list and store it, returning the picked default. */
export async function refreshModels() {
  const cfg = currentConfig();
  const models = await listModels();
  const model = pickDefaultModel(models);
  saveModel(cfg.provider, model, models);
  return { models, model };
}

/* ---------- one request ---------- */
function geminiGeneratePlan() {
  return [
    { version: 'v1beta', auth: 'query' },
    { version: 'v1beta', auth: 'header' },
    { version: 'v1', auth: 'query' },
    { version: 'v1', auth: 'header' },
  ];
}

function geminiGenerateRequest(step, model, key, body) {
  const url = `${GEMINI_HOST}/${step.version}/models/${encodeURIComponent(model)}:generateContent`
    + (step.auth === 'query' ? '?key=' + encodeURIComponent(key) : '');
  const headers = { 'Content-Type': 'application/json' };
  if (step.auth === 'header') headers['x-goog-api-key'] = key;
  return { url, headers };
}

/** Worth trying another call shape? Only for key/transport trouble — a bad
    model name or a quota error answers the same way on every path. */
function worthAnotherPath(err) {
  if (!err) return false;
  // a truncated key or a bad key body answers the same way on every path
  if (err.reason === 'ACCESS_TOKEN_TYPE_UNSUPPORTED' || err.reason === 'API_KEY_INVALID') return false;
  if (!err.status) return true;
  if (err.status === 401 || err.status === 403) return true;
  return /^API_KEY/.test(err.reason || '');
}

async function geminiGenerate(model, key, body) {
  const attempts = [];
  let last = null;
  for (const step of geminiGeneratePlan()) {
    const { url, headers } = geminiGenerateRequest(step, model, key, body);
    let res;
    try {
      res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
    } catch (e) {
      last = networkError(e, url);
      attempts.push({ label: `${step.version} · ${step.auth}`, status: 0, message: last.message });
      continue;
    }
    if (!res.ok) {
      const err = await httpError(res, url);
      attempts.push({
        label: `${step.version} · ${step.auth}`, status: err.status, reason: err.reason,
        googleStatus: err.googleStatus, message: err.message,
      });
      last = err;
      if (worthAnotherPath(err)) continue;
      err.attempts = attempts;
      throw err;
    }
    const data = await res.json();
    return { data, label: `${step.version} · ${step.auth}` };
  }
  if (!last) last = new Error('مفيش مسار اشتغل');
  last.attempts = attempts;
  if (!last.status) last.networkProbe = await probeGoogle();
  throw last;
}

async function once(model, prompt, { system = '', maxTokens = 1200, temperature = 0.7, json = false } = {}) {
  const cfg = currentConfig();
  const started = performance.now();

  if (cfg.provider === 'gemini') {
    const body = {
      contents: [{ role: 'user', parts: [{ text: system ? `${system}\n\n${prompt}` : prompt }] }],
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
        ...(json ? { responseMimeType: 'application/json' } : {}),
      },
    };
    const { data } = await geminiGenerate(model, cfg.key, body);
    const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
    if (!text) {
      const blocked = data?.promptFeedback?.blockReason;
      const err = new Error(blocked ? 'جوجل رفضت الطلب: ' + blocked : 'رد فاضي من جوجل');
      err.status = 0;
      err.reason = blocked ? 'BLOCKED' : 'EMPTY_REPLY';
      throw err;
    }
    return { text, model, ms: Math.round(performance.now() - started) };
  }

  const base = baseFor(cfg.provider, cfg.baseUrl);
  if (!base) throw new Error('اكتب Base URL في الإعدادات');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.key}` };
  if (cfg.provider === 'openrouter') { headers['HTTP-Referer'] = location.origin; headers['X-Title'] = 'English Lab'; }
  const body = {
    model,
    temperature,
    max_tokens: maxTokens,
    messages: [
      ...(system ? [{ role: 'system', content: system }] : []),
      { role: 'user', content: prompt },
    ],
    ...(json ? { response_format: { type: 'json_object' } } : {}),
  };
  const url = base + '/chat/completions';
  let res;
  try {
    res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  } catch (e) {
    throw networkError(e, url);
  }
  if (!res.ok) throw await httpError(res, url);
  const data = await res.json();
  const text = (data?.choices?.[0]?.message?.content || '').trim();
  if (!text) throw new Error('رد فاضي من المزوّد');
  return { text, model: data?.model || model, ms: Math.round(performance.now() - started) };
}

function isModelGone(err) {
  if (!err) return false;
  if (err.status === 404) return true;
  return /no longer available|not found|does not exist|unsupported model|invalid model|unknown model/i.test(err.message || '');
}

/** Overloaded or rate-limited: another model from the same account may answer. */
function isModelBusy(err) {
  if (!err) return false;
  if (err.status === 503 || err.status === 429) return true;
  const reason = err.reason || '';
  if (reason === 'UNAVAILABLE' || reason === 'RESOURCE_EXHAUSTED') return true;
  return /high demand|overloaded|try again later|currently experiencing|temporarily unavailable/i.test(err.googleMessage || err.message || '');
}

function busyWhy(err) {
  const bits = [];
  if (err.status) bits.push('HTTP ' + err.status);
  const msg = String(err.googleMessage || '').replace(/^HTTP \d+ — /, '').split(/\.\s/)[0].trim();
  if (msg) bits.push(msg.slice(0, 70));
  return bits.join(' · ') || 'مشغول';
}

/** Same family first, then other flash models, then the rest. */
function rankFallbacks(busyModel, models, exclude) {
  const skip = new Set(exclude || []);
  const family = String(busyModel || '').split('-').slice(0, 2).join('-');
  const score = (m) => {
    const s = String(m);
    if (family && s.startsWith(family)) return 0;
    if (/flash/i.test(s) && !/lite/i.test(s)) return 1;
    if (/flash/i.test(s)) return 2;
    return 3;
  };
  return (models || [])
    .filter((m) => m && !skip.has(m) && m !== busyModel)
    .slice()
    .sort((a, b) => score(a) - score(b));
}

/** Send one prompt. Resolves the model from the account when needed and
    switches automatically when the saved model is gone. */
export async function chat(prompt, opts = {}) {
  const cfg = currentConfig();
  if (!cfg.key) throw new Error('مفيش مفتاح محفوظ. روح الإعدادات وحط مفتاح ' + providerLabel(cfg.provider));

  let model = cfg.model;
  let note = '';
  if (!model) {
    const picked = await refreshModels();
    model = picked.model;
    note = 'اخترت الموديل ' + model + ' من موديلات حسابك';
  }

  const tried = [];
  let current = model;
  let lastErr = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const out = await once(current, prompt, opts);
      if (!tried.length) return note ? { ...out, note } : out;
      const first = tried[0];
      const switched = `الموديل ${first.model} مش نافع دلوقتي (${first.why})، فجربت ${current}`
        + (tried.length > 1 ? ` بعد ${tried.length} محاولة` : '');
      return {
        ...out,
        model: current,
        note: note ? note + ' · ' + switched : switched,
        switchedFrom: first.model,
        tried,
      };
    } catch (err) {
      lastErr = err;
      err.model = current;

      if (isModelGone(err)) {
        const models = await listModels();
        const next = pickDefaultModel(models.filter((m) => m !== current));
        if (!next) throw err;
        saveModel(cfg.provider, next, models);
        tried.push({ model: current, why: 'مش متاح لحسابك' });
        current = next;
        continue;
      }

      // a busy or rate-limited model: try another one from the same account
      if (!isModelBusy(err)) throw err;
      tried.push({ model: current, why: busyWhy(err) });
      if (tried.length >= 3) break;
      let models = (store.state.settings.modelLists || {})[cfg.provider] || [];
      if (!models.length) {
        try { models = await listModels(); } catch (e) { break; }
      }
      const next = rankFallbacks(current, models, tried.map((t) => t.model))[0];
      if (!next) break;
      current = next;
    }
  }

  if (lastErr && tried.length) lastErr.tried = tried;
  throw lastErr || new Error('مفيش موديل رد على الطلب');
}

/** Test the saved key with a tiny real request. */
export async function testKey() {
  const cfg = currentConfig();
  if (!cfg.key) throw new Error('مفيش مفتاح محفوظ للاختبار');
  const out = await chat('Reply with exactly one word: ready', { maxTokens: 20, temperature: 0 });
  return { ...out, provider: cfg.provider };
}

/** Better translation through the AI when a key exists. */
export async function translateAI(text, from, to) {
  const src = from === 'ar' ? 'Arabic' : 'English';
  const dst = to === 'ar' ? 'Arabic' : 'English';
  const system = `You translate ${src} to ${dst} for a complete beginner. Keep it natural and simple. Reply with the ${dst} translation only — no notes, no quotes, no transliteration.`;
  const out = await chat(text, { system, maxTokens: 400, temperature: 0.2 });
  return { text: out.text.replace(/^["'“”]+|["'“”]+$/g, '').trim(), model: out.model, note: out.note || '' };
}

function extractJSON(text) {
  let t = (text || '').trim();
  t = t.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start >= 0 && end > start) t = t.slice(start, end + 1);
  return JSON.parse(t);
}

const LEVEL_HINT = {
  'مبتدئ خالص': 'absolute beginner (A1). Use only the 300 most common words, present simple, sentences of 4 to 8 words.',
  'مبتدئ': 'beginner (A1-A2). Short sentences of 6 to 10 words, present and past simple.',
  'مبتدئ متقدم': 'high beginner (A2). Sentences of 8 to 12 words with basic connectors (and, but, because).',
};

/** Generate sentences or a short story. */
export async function generate({ kind = 'sentence', level = 'مبتدئ خالص', topic = '', count = 5 }) {
  const topicLine = topic.trim() ? `Topic: ${topic.trim()}.` : 'Topic: everyday life (home, work, food, family, travel).';
  const levelLine = LEVEL_HINT[level] || LEVEL_HINT['مبتدئ خالص'];
  const system = [
    'You are an English teacher writing material for an Arabic-speaking absolute beginner.',
    'Every English line must be correct, simple and useful in daily life.',
    'Every Arabic line must be a natural Egyptian-friendly Modern Standard Arabic translation of its English line.',
    'Return ONLY valid JSON, no markdown fences, no comments.',
  ].join(' ');

  const prompt = kind === 'story'
    ? [
        'Write ONE very short story.',
        `Level: ${levelLine}`,
        topicLine,
        'The story must have 5 to 6 very short lines that connect in order.',
        'JSON shape: {"title_en":"...","title_ar":"...","items":[{"en":"...","ar":"..."}]}',
        'Exactly 5 or 6 items. No extra keys.',
      ].join('\n')
    : [
        `Write ${count} separate everyday sentences.`,
        `Level: ${levelLine}`,
        topicLine,
        'Each sentence must stand alone (not a story).',
        'JSON shape: {"items":[{"en":"...","ar":"..."}]}',
        `Exactly ${count} items. No extra keys.`,
      ].join('\n');

  const out = await chat(prompt, { system, maxTokens: kind === 'story' ? 900 : 700, temperature: 0.8, json: true });
  let data;
  try {
    data = extractJSON(out.text);
  } catch (e) {
    throw new Error('الرد مش JSON مفهوم: ' + out.text.slice(0, 120));
  }
  const items = (data.items || []).filter((x) => x && x.en && x.ar).map((x) => ({ en: String(x.en).trim(), ar: String(x.ar).trim() }));
  if (!items.length) throw new Error('مفيش جمل في الرد');
  return {
    kind,
    title_en: data.title_en || '',
    title_ar: data.title_ar || '',
    items,
    model: out.model,
    ms: out.ms,
    note: out.note || '',
  };
}
