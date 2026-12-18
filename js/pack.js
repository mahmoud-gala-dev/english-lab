// pack.js — the ready-made technical dictionary (AI, programming, technology, internet,
// hosting). The data lives in its own file and is fetched only when the pack is on, so the
// first paint never waits for it. Turning it on materialises its words into the bank once
// (marked source:'pack', so every existing tool — review, games, drills, search, totals —
// works on them with no special case). Turning it off removes exactly those words and
// leaves everything he saved himself alone.
import { store, toast, esc } from './core.js';

const FILE = 'pack/tech.json';
const CAT_AR = { ai: 'ذكاء اصطناعي', programming: 'برمجة', technology: 'تكنولوجيا', internet: 'إنترنت', hosting: 'استضافة' };
let cache = null;

export const packOn = () => store.state.settings.packTech !== false;
const meta = () => store.state.settings.packMeta || null;

/* the same folding the build script uses, so «Token/tokens» cannot arrive twice */
function fold(w) {
  const raw = String(w || '').trim();
  const upper = raw.length > 1 && raw === raw.toUpperCase() && /[A-Z]/.test(raw);
  let s = raw.toLowerCase().replace(/[^a-z0-9+#./ -]/g, ' ').replace(/\s+/g, ' ').trim();
  const words = s.split(' ');
  const last = words[words.length - 1] || '';
  if (!upper) {
    if (last.length > 4 && last.endsWith('ies')) words[words.length - 1] = last.slice(0, -3) + 'y';
    else if (last.length > 4 && /(ches|shes|sses|xes)$/.test(last)) words[words.length - 1] = last.slice(0, -2);
    else if (last.length > 3 && last.endsWith('s') && !last.endsWith('ss') && !last.endsWith('us')) words[words.length - 1] = last.slice(0, -1);
  }
  return words.join(' ');
}

export async function loadPack() {
  if (cache) return cache;
  const r = await fetch(FILE, { cache: 'force-cache' });
  if (!r.ok) throw new Error('pack HTTP ' + r.status);
  cache = await r.json();
  return cache;
}

const uid = () => 'pk' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

export async function syncPack() {
  const s = store.state;
  if (!packOn()) {
    const before = s.bank.length;
    s.bank = s.bank.filter((e) => e.source !== 'pack');
    s.settings.packMeta = Object.assign({}, meta() || {}, { off: true, at: new Date().toISOString() });
    store.save();
    return { removed: before - s.bank.length };
  }
  const pack = await loadPack();
  const have = new Set(s.bank.map((e) => fold(e.en)));
  const now = new Date().toISOString();
  let added = 0;
  for (const w of pack.words) {
    const k = fold(w.en);
    if (!k || have.has(k)) continue;
    have.add(k);
    s.bank.push({
      id: uid(),
      kind: 'word',
      en: w.en,
      ar: w.ar,
      example_en: w.ex || '',
      example_ar: '',
      category: CAT_AR[w.cat] || 'تقني',
      source: 'pack',
      notes: '',
      starred: false,
      hits: 1,
      createdAt: now,
      lastSeen: now,
    });
    added += 1;
  }
  s.settings.packMeta = { at: now, total: pack.total, added, on: true };
  store.save();
  return { added, total: pack.total };
}

/* ---------------- the switch in settings ---------------- */
function paintPackCard(pack) {
  const line = document.getElementById('packState');
  if (line) {
    const m = meta();
    const s = store.state;
    const inBank = s.bank.filter((e) => e.source === 'pack').length;
    if (!packOn()) line.innerHTML = `مقفول — المحصلة فيها <b>${inBank}</b> كلمة من القاموس (هتتشال لما تشغّله تاني).`;
    else if (inBank) line.innerHTML = `مضاف: <b>${inBank}</b> كلمة في المحصلة${m && m.at ? ' · آخر مزامنة ' + new Date(m.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : ''}`;
    else line.innerHTML = 'لسه ما اتضافش — دوس «شغّل» أو استنى ثانية.';
    line.className = 'key-state ' + (packOn() ? 'ok' : 'idle');
  }
  const cats = document.getElementById('packCats');
  if (cats && pack) {
    cats.innerHTML = pack.cats.map((c) => `<span class="chip">${esc(c.ar)} <b>${c.count}</b></span>`).join('') + `<span class="chip">الإجمالي <b>${pack.total}</b></span>`;
  }
  const sw = document.getElementById('packSwitch');
  if (sw) sw.checked = packOn();
}

function buildCard() {
  const gh = document.getElementById('ghKeyCard');
  const key = document.getElementById('aiKey');
  const anchor = gh || (key && key.closest('.card'));
  if (!anchor || document.getElementById('packCard')) return;
  const card = document.createElement('div');
  card.className = 'card';
  card.id = 'packCard';
  card.innerHTML = `
    <div class="row between wrap">
      <div>
        <b>قاموس تقني جاهز</b>
        <div class="muted" style="font-size:.9rem">ذكاء اصطناعي، برمجة، تكنولوجيا، إنترنت، واستضافة — كلمات حقيقية بمعناها العربي.</div>
      </div>
      <span class="key-badge" id="packBadge">Technical pack</span>
    </div>
    <div class="row gap wrap mt" style="align-items:center">
      <label class="row gap" style="align-items:center; cursor:pointer">
        <input type="checkbox" id="packSwitch">
        <span>شغّل القاموس في المحصلة</span>
      </label>
      <button class="btn sm" id="packNow">مزامنة الآن</button>
    </div>
    <div class="row gap wrap mt" id="packCats"></div>
    <div class="row gap wrap mt"><span class="key-state idle" id="packState">…</span></div>
    <p class="muted" style="font-size:.86rem; margin-top:8px">
      الكلمات بتتضاف للمحصلة والإحصاءات وبتبان في البحث، ومعلّمة بـ«قاموس تقني» عشان تفرّقها عن كلماتك.
      بتشتغل مع المراجعة والألعاب والتمارين زي أي كلمة. تقدر تقفله في أي وقت ويرجع المحصلة زي ما كانت.
    </p>`;
  anchor.insertAdjacentElement('afterend', card);

  const sw = card.querySelector('#packSwitch');
  sw.onchange = async () => {
    store.state.settings.packTech = !!sw.checked;
    store.save();
    sw.disabled = true;
    const r = await syncPack();
    sw.disabled = false;
    if (window.__refreshBank) window.__refreshBank();
    paintPackCard(cache);
    toast(packOn() ? `اتضاف ${r.added || 0} كلمة من القاموس` : `اتشال ${r.removed || 0} كلمة من القاموس`, 'ok');
  };
  card.querySelector('#packNow').onclick = async () => {
    store.state.settings.packTech = true;
    store.save();
    const r = await syncPack();
    if (window.__refreshBank) window.__refreshBank();
    paintPackCard(cache);
    toast(`القاموس فيه ${r.total || 0} كلمة — اتضاف ${r.added || 0}`, 'ok');
  };
}

export async function initPack() {
  buildCard();
  paintPackCard(null);
  if (!packOn()) { paintPackCard(null); return; }
  // never on the first paint: wait for the app to be idle, then fill the bank once
  const run = async () => {
    try {
      const pack = await loadPack();
      paintPackCard(pack);
      const r = await syncPack();
      if (r.added && window.__refreshBank) window.__refreshBank();
      paintPackCard(pack);
    } catch (e) {
      const line = document.getElementById('packState');
      if (line) { line.className = 'key-state warn'; line.textContent = 'مش قادر أحمّل ملف القاموس — جرّب «مزامنة الآن».'; }
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(() => run(), { timeout: 3000 });
  else setTimeout(run, 1800);
  document.addEventListener('el:view', () => setTimeout(() => paintPackCard(cache), 120));
}
