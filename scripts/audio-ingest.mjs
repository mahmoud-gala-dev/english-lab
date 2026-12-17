// audio-ingest.mjs — take the recorded clips and put them in the app.
//
//   node scripts/audio-ingest.mjs /path/to/folder-with-clips [--only-new]
//
// The folder holds one file per item, named by the id in audio/narration-batch1.tsv
// (<id>.wav, <id>.mp3, <id>.m4a, ...). Each clip is normalised to mono 24 kHz mp3
// (small, plays everywhere, works offline), filed under audio/words or audio/sentences,
// and the manifest is rebuilt so the app picks it up.
//
// --only-new keeps a clip the app already has: a re-sent batch can never overwrite a
// good recording with an older or broken take.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { build, collect } from './audio-list.mjs';

const FFMPEG = process.env.FFMPEG || '/opt/instinct/media/bin/ffmpeg';
const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const IN = process.argv[2];
const ONLY_NEW = process.argv.includes('--only-new');
if (!IN) {
  console.error('usage: node scripts/audio-ingest.mjs <folder with <id>.wav files> [--only-new]');
  process.exit(2);
}

const wanted = new Map(collect().map((i) => [i.id, i]));
const manifestPath = path.join(ROOT, 'audio', 'manifest.json');
const have = new Set(
  fs.existsSync(manifestPath) ? Object.keys(JSON.parse(fs.readFileSync(manifestPath, 'utf8')).items || {}) : [],
);
const files = fs.readdirSync(IN).filter((f) => /\.(wav|mp3|m4a|aac|ogg|opus|flac|webm)$/i.test(f));
const outDir = path.join(ROOT, 'audio');

let ok = 0;
let skipped = 0;
const missingId = [];
const failed = [];

for (const f of files) {
  const id = f.replace(/\.[^.]+$/, '');
  const item = wanted.get(id);
  if (!item) { missingId.push(f); continue; }
  if (ONLY_NEW && have.has(id)) { skipped += 1; continue; }
  const rel = (item.kind === 'word' ? 'words' : 'sentences') + '/' + id + '.mp3';
  const abs = path.join(outDir, rel);
  const r = spawnSync(FFMPEG, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-i', path.join(IN, f),
    '-ac', '1', '-ar', '24000', '-b:a', '48k', '-map_metadata', '-1',
    abs,
  ], { encoding: 'utf8' });
  if (r.status !== 0 || !fs.existsSync(abs)) { failed.push(f + ': ' + String(r.stderr || '').slice(0, 200)); continue; }
  ok += 1;
}

const out = build();
const haveNow = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(outDir, 'manifest.json'), 'utf8')).items));
const stillMissing = [...wanted.keys()].filter((id) => !haveNow.has(id));

console.log(JSON.stringify({
  converted: ok,
  skipped_already_in_library: skipped,
  failed,
  unknown_files: missingId.slice(0, 20),
  unknown_count: missingId.length,
  in_manifest: out.files,
  still_missing: stillMissing.length,
  still_missing_first: stillMissing.slice(0, 10),
}, null, 1));
