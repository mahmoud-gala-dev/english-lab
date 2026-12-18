// textcheck.js — «is this real content or a code key?»
// One rule used everywhere the app picks something to show him or to drill:
// the bank, the games, the typing-speed sentence, the letter drill.
// A placeholder like original_word / translated_word / TODO must never reach the screen.

const PLACEHOLDER = /^(translated[_\-\s]?word|original[_\-\s]?word|source[_\-\s]?word|target[_\-\s]?word|word|words|text|sentence|phrase|example|sample|demo|test|todo|tbd|tba|fixme|placeholder|lorem|ipsum|undefined|null|nan|n\/a|na|none|empty|-+|—+|\.+|\?+)$/i;

/** snake_case identifiers: a key, not a sentence. Hyphenated real words (e-mail,
    check-in) are left alone. */
const KEYLIKE = /^[a-z0-9]+(_[a-z0-9]+)+$/i;
const CODEY = /(<\/?[a-z]+>|\{\{|\$\{|[A-Za-z]+_[A-Za-z]+)/;

const ARABIC = /[\u0600-\u06FF]/;
const LETTER = /[A-Za-z]/;

/** A token that is a key/placeholder rather than text he can read or type. */
export function isKeyLike(value) {
  const s = String(value == null ? '' : value).trim();
  if (!s) return true;
  if (PLACEHOLDER.test(s)) return true;
  if (KEYLIKE.test(s)) return true;
  if (CODEY.test(s)) return true;
  if (!LETTER.test(s) && !ARABIC.test(s)) return true;
  return false;
}

/** English that reads like a sentence he can type: real words, more than one of them. */
export function looksLikeSentence(en) {
  const s = String(en == null ? '' : en).trim();
  if (s.length < 8) return false;
  if (isKeyLike(s)) return false;
  if (ARABIC.test(s) && !LETTER.test(s)) return false;
  const words = s.split(/\s+/).filter((w) => LETTER.test(w));
  if (words.length < 2) return false;
  if (words.some((w) => isKeyLike(w))) return false;
  return true;
}

/** An entry the app must not show as if it were real content. */
export function isJunkEntry(e) {
  if (!e) return true;
  const en = String(e.en == null ? '' : e.en).trim();
  const ar = String(e.ar == null ? '' : e.ar).trim();
  if (!en && !ar) return true;
  if (en && isKeyLike(en)) return true;
  if (!en && isKeyLike(ar)) return true;
  return false;
}

export { PLACEHOLDER, ARABIC };
