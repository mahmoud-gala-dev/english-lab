// synccrypto.js — the browser side of sync encryption.
// The passphrase never leaves the device and is never stored: PBKDF2 turns it
// into an AES-GCM key, and only the sealed result goes to the Worker.
// No library: everything here is WebCrypto.

const enc = new TextEncoder();
const dec = new TextDecoder();

/** Bumped only if the sealed format itself changes. */
export const ENVELOPE = 'el1';
export const ITERATIONS = 310000;
export const AAD = 'englishlab.sync.v1';

export function b64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 1) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

export function unb64(text) {
  const s = atob(String(text || ''));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) out[i] = s.charCodeAt(i);
  return out;
}

export function randomBytes(n) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b;
}

/**
 * Passphrase + salt -> AES-GCM key.
 * Extractable on the way out so the caller can keep the raw key on this device
 * and re-import it as non-extractable for daily use.
 */
export async function deriveKey(passphrase, saltB64, iterations = ITERATIONS) {
  const base = await crypto.subtle.importKey('raw', enc.encode(String(passphrase)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: unb64(saltB64), iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  );
}

export async function importKey(rawB64) {
  return crypto.subtle.importKey('raw', unb64(rawB64), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function exportKeyRaw(key) {
  return b64(await crypto.subtle.exportKey('raw', key));
}

/** JSON in, {iv, ct} out. AAD binds the ciphertext to this app and this format. */
export async function sealJson(key, value, aad = AAD) {
  const iv = randomBytes(12);
  const plain = enc.encode(JSON.stringify(value));
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: enc.encode(aad), tagLength: 128 },
    key,
    plain,
  );
  return { iv: b64(iv), ct: b64(ct) };
}

/** {iv, ct} in, JSON out. Throws when the key is wrong or the bytes were touched. */
export async function openJson(key, box, aad = AAD) {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(box.iv), additionalData: enc.encode(aad), tagLength: 128 },
    key,
    unb64(box.ct),
  );
  return JSON.parse(dec.decode(plain));
}

/** Is this what our Worker holds after encryption? */
export function isEnvelope(x) {
  return !!x && typeof x === 'object' && x.el === ENVELOPE && typeof x.ct === 'string' && typeof x.iv === 'string' && !!x.kdf && typeof x.kdf.s === 'string';
}

/** What the app used to store before encryption: {data, savedAt}. */
export function isLegacyPlain(x) {
  return !!x && typeof x === 'object' && !isEnvelope(x) && !!x.data && typeof x.data === 'object';
}
