// audio-list.mjs — builds the narration list and the manifest for the app's own voice.
//
//   node scripts/audio-list.mjs          rewrite audio/narration-batch1.tsv and audio/manifest.json
//
// The list is the contract with whoever records the clips: one line per item, with the
// id that names the file. The manifest only ever lists clips that are on disk, so the
// app can trust it: an entry in the manifest means a file that plays.
//
// Ids come from the text itself, so the same text always maps to the same file and the
// app can find a clip from any entry it shows without storing an id on the entry.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const FFPROBE = process.env.FFPROBE || '/opt/instinct/media/bin/ffprobe';

/** lower-case, straight quotes, no punctuation, single spaces */
export function normText(t) {
  return String(t || '')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function makeId(kind, text) {
  const h = crypto.createHash('sha1').update(normText(text)).digest('hex').slice(0, 8);
  return (kind === 'word' ? 'w-' : 's-') + h;
}

function readArray(file, name) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const i = src.indexOf('export const ' + name);
  if (i < 0) throw new Error(name + ' not found in ' + file);
  const s = src.indexOf('[', i);
  let d = 0, j = s;
  for (; j < src.length; j++) {
    const c = src[j];
    if (c === '[') d++;
    else if (c === ']') { d--; if (!d) break; }
  }
  return eval(src.slice(s, j + 1));
}

/** Seconds, or 0 when the file cannot be probed. */
function duration(abs) {
  try {
    const r = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', abs], { encoding: 'utf8' });
    const v = parseFloat(String(r.stdout || '').trim());
    return Number.isFinite(v) ? Math.round(v * 100) / 100 : 0;
  } catch (e) {
    return 0;
  }
}

/** Everything the app ships that needs a voice, in the order the app teaches it. */
export function collect() {
  const items = [];
  const seen = new Set();
  const push = (kind, text, group) => {
    const t = String(text || '').trim();
    if (!t) return;
    const key = normText(t);
    if (!key || seen.has(key)) return;
    seen.add(key);
    items.push({ id: makeId(kind, t), kind, text: t, group: group || '' });
  };

  // first: words he actually taps that are not in the shipped content — the
  // vocabulary list inside مكتبة الاستماع and his own saved words
  const extra = path.join(ROOT, 'audio', 'extra-texts.tsv');
  if (fs.existsSync(extra)) {
    for (const line of fs.readFileSync(extra, 'utf8').trim().split('\n').slice(1)) {
      const [text, kind, group] = line.split('\t');
      push(kind === 'sentence' ? 'sentence' : 'word', text, group || 'extra');
    }
  }

  for (const g of readArray('js/starter.js', 'GROUPS')) {
    for (const line of g.words.split('\n')) push('word', line.split('|')[0], g.id);
  }
  for (const g of readArray('js/starter.js', 'SENTENCES')) {
    for (const line of g.lines.split('\n')) push('sentence', line.split('|')[0], g.id);
  }
  for (const s of readArray('js/data.js', 'READY_SENTENCES')) push('sentence', s.en, 'ready');
  return items;
}

export function build() {
  const items = collect();
  const outDir = path.join(ROOT, 'audio');
  fs.mkdirSync(path.join(outDir, 'words'), { recursive: true });
  fs.mkdirSync(path.join(outDir, 'sentences'), { recursive: true });

  const tsv = ['id\ttext\tkind\tgroup', ...items.map((i) => [i.id, i.text, i.kind, i.group].join('\t'))].join('\n') + '\n';
  fs.writeFileSync(path.join(outDir, 'narration-batch1.tsv'), tsv);

  const manifestPath = path.join(outDir, 'manifest.json');
  let prev = { version: 1, accent: 'en-US', engine: '', items: {} };
  if (fs.existsSync(manifestPath)) {
    try { prev = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); } catch (e) { /* start a fresh skeleton */ }
  }

  const manifest = {
    version: 1,
    accent: prev.accent || 'en-US',
    engine: prev.engine || '',
    generated: prev.generated || '',
    count: 0,
    items: {},
  };

  for (const it of items) {
    const rel = (it.kind === 'word' ? 'words' : 'sentences') + '/' + it.id + '.mp3';
    const abs = path.join(outDir, rel);
    if (!fs.existsSync(abs)) continue; // nothing on disk yet: not in the manifest
    const old = (prev.items || {})[it.id] || {};
    const d = old.d && old.b === fs.statSync(abs).size ? old.d : duration(abs);
    manifest.items[it.id] = { t: it.text, f: rel, d, b: fs.statSync(abs).size };
    manifest.count += 1;
  }

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + '\n');

  // the live work list: what still has no clip, in the same order and columns
  const have = new Set(Object.keys(manifest.items));
  const remaining = items.filter((i) => !have.has(i.id));
  fs.writeFileSync(
    path.join(outDir, 'narration-remaining.tsv'),
    ['id\ttext\tkind\tgroup', ...remaining.map((i) => [i.id, i.text, i.kind, i.group].join('\t'))].join('\n') + '\n',
  );

  return { items: items.length, files: manifest.count, remaining: remaining.length, manifest: manifestPath, list: path.join(outDir, 'narration-batch1.tsv') };
}

if (process.argv[1] && process.argv[1].endsWith('audio-list.mjs')) {
  const out = build();
  console.log(JSON.stringify({ ...out, words: collect().filter((i) => i.kind === 'word').length }, null, 1));
}
