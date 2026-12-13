// bulk.js — bulk translate / correct for the word bank: batched, stoppable, previewable
import { chat } from './ai.js';

const BATCH_SIZE = 12;
const PAUSE_MS = 400;
const RETRY_PAUSE_MS = 1400;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function chunk(list, n) {
  const out = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}

function systemFor(mode) {
  const base = [
    'You are cleaning up a personal English-learning word bank for an Egyptian Arabic speaker.',
    'Every item has an id. Answer with the SAME ids, one result per input id, nothing else.',
    'Return ONLY valid JSON, no markdown fences, no comments, no extra keys.',
  ];
  if (mode === 'correct') {
    base.push(
      'For each item fix the English spelling and grammar (a word stays one word; a sentence keeps its meaning)',
      'and fix the Arabic if it is wrong, unnatural or does not match the English.',
      'Keep the level simple and beginner-friendly. If an item is already correct, return it unchanged.'
    );
  } else {
    base.push(
      'For each item write the Arabic meaning of the English: short, natural Egyptian-friendly Modern Standard Arabic,',
      'no transliteration, no quotes, no notes inside the translation. Do not change the English.'
    );
  }
  return base.join(' ');
}

function promptFor(mode, batch) {
  const payload = batch.map((b) => ({ id: b.id, en: b.en, ar: b.ar }));
  const shape = mode === 'correct'
    ? '{"items":[{"id":"...","en":"...","ar":"...","note":"ملاحظة قصيرة بالعربي لو فيه تغيير"}]}'
    : '{"items":[{"id":"...","ar":"..."}]}';
  return 'Items:\n' + JSON.stringify(payload, null, 0) + '\n\nJSON shape:\n' + shape;
}

function parseAnswer(text, batch) {
  let t = String(text || '').trim();
  t = t.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start >= 0 && end > start) t = t.slice(start, end + 1);
  let data;
  try { data = JSON.parse(t); } catch (e) { return null; }
  const list = Array.isArray(data) ? data : (data && data.items);
  if (!Array.isArray(list) || !list.length) return null;
  const byId = new Map();
  for (const row of list) {
    if (!row || typeof row !== 'object') continue;
    const id = String(row.id || '').trim();
    if (!id) continue;
    byId.set(id, {
      en: typeof row.en === 'string' ? row.en.trim() : '',
      ar: typeof row.ar === 'string' ? row.ar.trim() : '',
      note: typeof row.note === 'string' ? row.note.trim() : '',
    });
  }
  if (!byId.size) return null;
  // keep the input order, and say plainly which items the answer skipped
  return batch.map((b) => {
    const hit = byId.get(b.id);
    if (!hit) return { id: b.id, ok: false, error: 'الموديل مردّش على العنصر ده' };
    return { id: b.id, ok: true, en: hit.en, ar: hit.ar, note: hit.note };
  });
}

function retryable(err) {
  if (!err) return false;
  if (!err.status) return true;
  return err.status === 429 || err.status === 503;
}

/**
 * Run bulk translate or correct over the given bank entries.
 * items: [{ id, en, ar, kind }]
 * opts: { mode: 'translate'|'correct', onProgress(info), shouldStop() }
 * Returns [{ id, ok, en, ar, note, error }]
 */
export async function runBulk(items, opts = {}) {
  const mode = opts.mode === 'correct' ? 'correct' : 'translate';
  const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : () => {};
  const shouldStop = typeof opts.shouldStop === 'function' ? opts.shouldStop : () => false;

  const batches = chunk(items, BATCH_SIZE);
  const results = [];
  let stopped = false;

  for (let i = 0; i < batches.length; i++) {
    if (shouldStop()) { stopped = true; break; }
    const batch = batches[i];
    onProgress({ phase: 'batch-start', batch: i + 1, batches: batches.length, done: results.length, total: items.length });

    let rows = null;
    let lastErr = null;
    for (let attempt = 0; attempt < 2 && !rows; attempt++) {
      try {
        const out = await chat(promptFor(mode, batch), {
          system: systemFor(mode),
          maxTokens: 2048,
          temperature: 0.2,
          json: true,
          thinking: { thinkingBudget: 0 },
        });
        rows = parseAnswer(out.text, batch);
        if (!rows) lastErr = new Error('الرد مش JSON مفهوم: ' + String(out.text).slice(0, 120));
      } catch (err) {
        lastErr = err;
        if (!retryable(err)) break;
        await sleep(RETRY_PAUSE_MS);
      }
    }

    if (rows) {
      results.push(...rows);
    } else {
      for (const b of batch) results.push({ id: b.id, ok: false, error: lastErr || new Error('مفيش رد') });
    }
    onProgress({
      phase: 'batch-done', batch: i + 1, batches: batches.length,
      done: results.length, total: items.length, failed: results.filter((r) => !r.ok).length,
    });
    if (i < batches.length - 1 && !shouldStop()) await sleep(PAUSE_MS);
  }

  if (stopped) onProgress({ phase: 'stopped', done: results.length, total: items.length, batches: batches.length });
  return { results, stopped, mode };
}
