// bankfix.js — «سلامة الترجمة»: finds bank entries whose text is a placeholder or has no
// real Arabic, repairs them (with the AI when a key is set), and marks what has been
// verified so the drill never shows "translated_word" as if it were a sentence.
import { store, esc, toast } from './core.js';
import { hasKey, chat } from './ai.js';
import { isKeyLike } from './textcheck.js';

const $ = (id) => document.getElementById(id);

const PLACEHOLDER = /^(translated[_\-\s]?word|word|words|text|sentence|todo|tbd|tba|undefined|null|nan|n\/a|na|none|-+|—+|\.+|\?+)$/i;
const ARABIC = /[\u0600-\u06FF]/;

/** Why an entry cannot be used as a drill sentence, or null when it is fine. */
export function brokenReason(e) {
  const en = String(e.en || '').trim();
  const ar = String(e.ar || '').trim();
  if (!en && !ar) return 'فاضي';
  if (!en) return 'مفيش إنجليزي';
  if (PLACEHOLDER.test(en)) return 'نص مكانه (placeholder)';
  if (isKeyLike(en)) return 'مفتاح برمجي مش جملة';
  if (/^[a-z0-9]+(_[a-z0-9]+)+$/i.test(en)) return 'مفتاح برمجي مش جملة';
  if (ARABIC.test(en) && !/[A-Za-z]/.test(en)) return 'عربي في خانة الإنجليزي';
  if (!ar) return 'مفيش ترجمة عربية';
  if (ARABIC.test(ar) === false) return 'الترجمة مش عربية';
  if (en.toLowerCase() === ar.toLowerCase()) return 'الإنجليزي والعربي نفس الحاجة';
  return null;
}

export function scan() {
  const bank = store.state.bank || [];
  const broken = [];
  for (const e of bank) {
    const why = brokenReason(e);
    if (why) broken.push({ e, why });
  }
  const ok = bank.length - broken.length;
  const verified = bank.filter((e) => e.arVerified).length;
  return { total: bank.length, ok, broken, verified, coverage: bank.length ? Math.round((ok / bank.length) * 100) : 100 };
}

function setAr(e, ar, how) {
  e.ar = String(ar || '').trim();
  e.arVerified = ARABIC.test(e.ar);
  e.arHow = how || 'ai';
  e.arAt = new Date().toISOString();
}

/** Ask the model for the Arabic of a batch, and write back what came back clean. */
async function fixBatch(list) {
  const lines = list.map((x, i) => `${i + 1}. ${x.e.en || x.e.ar}`).join('\n');
  const prompt = [
    'Translate each numbered English line into short natural Egyptian-friendly Arabic.',
    'If a line is already Arabic, fix its English instead: give a simple correct English sentence and its Arabic.',
    'Return ONLY valid JSON: {"items":[{"n":1,"en":"...","ar":"..."}]}',
    'Every "ar" must contain Arabic letters. No extra keys.',
    '',
    lines,
  ].join('\n');
  const raw = await chat(prompt);
  const text = String(raw || '');
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('الرد مش JSON');
  const data = JSON.parse(m[0]);
  let fixed = 0;
  for (const it of data.items || []) {
    const target = list[Number(it.n) - 1];
    if (!target) continue;
    const en = String(it.en || '').trim();
    const ar = String(it.ar || '').trim();
    if (en && !PLACEHOLDER.test(en) && !/^[a-z0-9]+(_[a-z0-9]+)+$/i.test(en)) target.e.en = en;
    if (ARABIC.test(ar)) { setAr(target.e, ar, 'ai'); fixed += 1; }
  }
  store.save();
  return fixed;
}

export async function fixAll(onProgress) {
  const { broken } = scan();
  if (!broken.length) { toast('كل الترجمات سليمة'); return { fixed: 0 }; }
  if (!hasKey()) { toast('محتاج مفتاح AI في الإعدادات عشان يترجم', 'bad'); return { fixed: 0, needKey: true }; }
  let fixed = 0;
  for (let i = 0; i < broken.length; i += 15) {
    const batch = broken.slice(i, i + 15);
    if (onProgress) onProgress(i, broken.length);
    try { fixed += await fixBatch(batch); } catch (err) { toast('وقف عند مجموعة: ' + (err.message || err), 'bad'); break; }
  }
  return { fixed, total: broken.length };
}

export async function fixOne(entry) {
  if (!hasKey()) { toast('محتاج مفتاح AI في الإعدادات', 'bad'); return false; }
  try { const n = await fixBatch([{ e: entry }]); return n > 0; } catch (err) { toast('مش قادر: ' + (err.message || err), 'bad'); return false; }
}

export function renderBankFixCard() {
  const host = $('bankFixCard');
  if (!host) return;
  const s = scan();
  const rows = s.broken.slice(0, 8).map(({ e, why }) => `
    <div class="bf-row" data-id="${esc(e.id)}">
      <div class="bf-main">
        <b dir="ltr">${esc(e.en || '(مفيش إنجليزي)')}</b>
        <span class="muted" dir="rtl">${esc(e.ar || '—')}</span>
      </div>
      <span class="pill bad">${esc(why)}</span>
      <button class="btn sm" data-fixone="${esc(e.id)}">صحّح</button>
    </div>`).join('') || '<p class="muted">مفيش حاجة مكسورة — كل المدخلات ليها إنجليزي وترجمة عربية.</p>';
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">سلامة الترجمة <em>Translation health</em></span>
      <span class="pill ${s.coverage === 100 ? 'ok' : ''}">تغطية ${s.coverage}%</span>
    </div>
    <p class="muted">أي مدخل نصه مكانه زي «translated_word» أو ناقص ترجمة بيوقف التمرين وبيشوّش المحصلة. من هنا بتصلحهم كلهم، واللي يترجم صح بيتعلّم بـ<span class="pill ok">ترجمة صحيحة ✓</span>.</p>
    <div class="hero-stats mt">
      <div class="st"><b>${s.total}</b><small>إجمالي المدخلات</small></div>
      <div class="st"><b>${s.ok}</b><small>سليمة</small></div>
      <div class="st"><b>${s.broken.length}</b><small>محتاجة تصليح</small></div>
      <div class="st"><b>${s.verified}</b><small>مترجمة ومتأكدة</small></div>
    </div>
    <div class="row gap wrap mt">
      <button class="btn primary" id="bfFixAll">صحّح الكل (${s.broken.length})</button>
      <button class="btn" id="bfRescan">افحص تاني</button>
      <span class="pill" id="bfStatus">${hasKey() ? 'الترجمة بالـAI جاهزة' : 'محتاج مفتاح AI في الإعدادات'}</span>
    </div>
    <div class="mt">${rows}</div>`;
  const all = $('bfFixAll');
  if (all) all.onclick = async () => {
    all.disabled = true;
    const st = $('bfStatus');
    const r = await fixAll((i, n) => { if (st) st.textContent = `بيترجم… ${i} من ${n}`; });
    all.disabled = false;
    renderBankFixCard();
    if (r.fixed) toast(`اتصلح ${r.fixed} مدخل`);
  };
  const re = $('bfRescan');
  if (re) re.onclick = () => renderBankFixCard();
  host.querySelectorAll('[data-fixone]').forEach((b) => {
    b.onclick = async () => {
      const e = (store.state.bank || []).find((x) => x.id === b.dataset.fixone);
      if (!e) return;
      b.disabled = true;
      const ok = await fixOne(e);
      renderBankFixCard();
      if (ok) toast('اتصلح');
    };
  });
}
