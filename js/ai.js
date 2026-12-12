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

export function currentConfig() {
  const s = store.state.settings;
  const provider = s.provider || 'gemini';
  return {
    provider,
    key: (s.keys && s.keys[provider]) || '',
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

async function httpError(res) {
  let body = '';
  try { body = await res.text(); } catch (e) { /* ignore */ }
  let msg = body;
  try {
    const j = JSON.parse(body);
    msg = j?.error?.message || j?.message || (Array.isArray(j) ? j[0]?.error?.message : '') || body;
  } catch (e) { /* keep raw */ }
  const err = new Error(`HTTP ${res.status} — ${String(msg).slice(0, 300)}`);
  err.status = res.status;
  return err;
}

function isModelGone(err) {
  if (!err) return false;
  if (err.status === 404) return true;
  return /no longer available|not found|does not exist|unsupported model|invalid model|unknown model/i.test(err.message || '');
}

/* ---------- model discovery ---------- */
function dedupe(list) { return [...new Set(list.filter(Boolean))]; }

const NON_TEXT = /(^|[-.])(tts|image|audio|live|transcribe|embedding|embed|realtime|vision|video)([-.]|$)/i;

/** Every model the saved key can actually use for text generation. */
export async function listModels() {
  const cfg = currentConfig();
  if (!cfg.key) throw new Error('مفيش مفتاح محفوظ — الصق المفتاح واحفظه الأول');

  if (cfg.provider === 'gemini') {
    const names = [];
    let pageToken = '';
    for (let page = 0; page < 3; page++) {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000'
        + '&key=' + encodeURIComponent(cfg.key)
        + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '');
      const res = await fetch(url);
      if (!res.ok) throw await httpError(res);
      const data = await res.json();
      for (const m of data.models || []) {
        const methods = m.supportedGenerationMethods || [];
        if (methods.length && !methods.includes('generateContent')) continue;
        const name = String(m.name || '').replace(/^models\//, '');
        // text chat only: drop tts / image / audio / live / embedding models
        if (name && !NON_TEXT.test(name)) names.push(name);
      }
      pageToken = data.nextPageToken || '';
      if (!pageToken) break;
    }
    if (!names.length) throw new Error('الحساب رجع قايمة فاضية — المفتاح مش متاح لموديلات نص');
    return dedupe(names);
  }

  const base = baseFor(cfg.provider, cfg.baseUrl);
  if (!base) throw new Error('اكتب Base URL في الإعدادات');
  const headers = { Authorization: `Bearer ${cfg.key}` };
  if (cfg.provider === 'openrouter') { headers['HTTP-Referer'] = location.origin; headers['X-Title'] = 'English Lab'; }
  const res = await fetch(base + '/models', { headers });
  if (!res.ok) throw await httpError(res);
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
  const preferred = models.find((m) => /^gemini-3\.8-flash$/.test(String(m)));
  if (preferred) return preferred;
  const flash = models.find((m) => /flash/i.test(String(m)));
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
async function once(model, prompt, { system = '', maxTokens = 1200, temperature = 0.7, json = false } = {}) {
  const cfg = currentConfig();
  const started = performance.now();

  if (cfg.provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.key)}`;
    const body = {
      contents: [{ role: 'user', parts: [{ text: system ? `${system}\n\n${prompt}` : prompt }] }],
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
        ...(json ? { responseMimeType: 'application/json' } : {}),
      },
    };
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw await httpError(res);
    const data = await res.json();
    const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
    if (!text) {
      const blocked = data?.promptFeedback?.blockReason;
      const err = new Error(blocked ? 'جوجل رفضت الطلب: ' + blocked : 'رد فاضي من جوجل');
      err.status = 0;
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
  const res = await fetch(base + '/chat/completions', { method: 'POST', headers, body: JSON.stringify(body) });
  if (!res.ok) throw await httpError(res);
  const data = await res.json();
  const text = (data?.choices?.[0]?.message?.content || '').trim();
  if (!text) throw new Error('رد فاضي من المزوّد');
  return { text, model: data?.model || model, ms: Math.round(performance.now() - started) };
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

  try {
    const out = await once(model, prompt, opts);
    return note ? { ...out, note } : out;
  } catch (err) {
    if (!isModelGone(err)) throw err;
    const models = await listModels();
    const next = pickDefaultModel(models.filter((m) => m !== model));
    if (!next) throw err;
    saveModel(cfg.provider, next, models);
    const out = await once(next, prompt, opts);
    return {
      ...out,
      model: next,
      note: `الموديل ${model} مش متاح لحسابك (${err.message.replace(/^HTTP \d+ — /, '').slice(0, 90)}), فغيّرته تلقائي لـ ${next}`,
      switchedFrom: model,
    };
  }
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
