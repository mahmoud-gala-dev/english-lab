// ai.js — provider calls (Gemini first), key test, sentence/story generation
import { store, PROVIDER_KEY_URL, PROVIDER_DEFAULT_MODELS } from './core.js';

export const PROVIDERS = {
  gemini: {
    label: 'Google Gemini',
    models: ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash', 'gemini-1.5-flash'],
    keyUrl: PROVIDER_KEY_URL.gemini,
  },
  groq: {
    label: 'Groq',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    keyUrl: PROVIDER_KEY_URL.groq,
  },
  openrouter: {
    label: 'OpenRouter',
    models: ['meta-llama/llama-3.3-70b-instruct:free', 'google/gemini-2.0-flash-exp:free'],
    keyUrl: PROVIDER_KEY_URL.openrouter,
  },
  openai: {
    label: 'OpenAI',
    models: ['gpt-4o-mini', 'gpt-4.1-mini'],
    keyUrl: PROVIDER_KEY_URL.openai,
  },
  custom: { label: 'مخصص', models: [], keyUrl: '' },
};

export function currentConfig() {
  const s = store.state.settings;
  const provider = s.provider || 'gemini';
  return {
    provider,
    key: (s.keys && s.keys[provider]) || '',
    model: (s.models && s.models[provider]) || PROVIDER_DEFAULT_MODELS[provider] || '',
    baseUrl: s.baseUrl || '',
  };
}

export function hasKey() {
  const c = currentConfig();
  return !!c.key;
}

function providerLabel(p) { return (PROVIDERS[p] && PROVIDERS[p].label) || p; }

async function readError(res) {
  let body = '';
  try { body = await res.text(); } catch (e) { /* ignore */ }
  let msg = body;
  try {
    const j = JSON.parse(body);
    msg = j?.error?.message || j?.message || (Array.isArray(j) ? j[0]?.error?.message : '') || body;
  } catch (e) { /* keep raw */ }
  return `HTTP ${res.status} — ${String(msg).slice(0, 300)}`;
}

/** Send one prompt. Returns {text, model, ms}. Throws on failure. */
export async function chat(prompt, { system = '', maxTokens = 1200, temperature = 0.7, json = false } = {}) {
  const cfg = currentConfig();
  if (!cfg.key) throw new Error('مفيش مفتاح محفوظ. روح الإعدادات وحط مفتاح ' + providerLabel(cfg.provider));
  const started = performance.now();

  if (cfg.provider === 'gemini') {
    const model = cfg.model || PROVIDER_DEFAULT_MODELS.gemini;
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
    if (!res.ok) throw new Error(await readError(res));
    const data = await res.json();
    const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
    if (!text) {
      const blocked = data?.promptFeedback?.blockReason;
      throw new Error(blocked ? 'جوجل رفضت الطلب: ' + blocked : 'رد فاضي من جوجل');
    }
    return { text, model, ms: Math.round(performance.now() - started) };
  }

  // OpenAI-compatible providers
  const base = cfg.provider === 'custom'
    ? (cfg.baseUrl || '').replace(/\/+$/, '')
    : { groq: 'https://api.groq.com/openai/v1', openrouter: 'https://openrouter.ai/api/v1', openai: 'https://api.openai.com/v1' }[cfg.provider];
  if (!base) throw new Error('اكتب Base URL في الإعدادات');
  const url = base + '/chat/completions';
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.key}` };
  if (cfg.provider === 'openrouter') {
    headers['HTTP-Referer'] = location.origin;
    headers['X-Title'] = 'English Lab';
  }
  const body = {
    model: cfg.model,
    temperature,
    max_tokens: maxTokens,
    messages: [
      ...(system ? [{ role: 'system', content: system }] : []),
      { role: 'user', content: prompt },
    ],
    ...(json ? { response_format: { type: 'json_object' } } : {}),
  };
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(await readError(res));
  const data = await res.json();
  const text = (data?.choices?.[0]?.message?.content || '').trim();
  if (!text) throw new Error('رد فاضي من المزوّد');
  return { text, model: data?.model || cfg.model, ms: Math.round(performance.now() - started) };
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
  return out.text.replace(/^["'“”]+|["'“”]+$/g, '').trim();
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

/** Generate sentences or a short story. Returns {kind, title_en, title_ar, items:[{en,ar}]} */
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
  };
}
