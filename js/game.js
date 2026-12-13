// game.js — the game layer: XP, levels, streak, hearts, missions, badges, units, sound, celebrations
import { store, toast, nowISO } from './core.js';
import { READY_SENTENCES, READY_STORIES } from './data.js';

const G = () => store.state.game;
const S = () => store.state.settings;

/* ---------------- levels ---------------- */
export const TITLES = [
  { min: 1, name: 'مبتدئ', icon: '🌱' },
  { min: 2, name: 'مستكشف', icon: '🧭' },
  { min: 3, name: 'متعلّم', icon: '📗' },
  { min: 4, name: 'متدرب', icon: '🎯' },
  { min: 5, name: 'محترف', icon: '🏅' },
  { min: 7, name: 'خبير', icon: '🏆' },
  { min: 9, name: 'سفير اللغة', icon: '👑' },
  { min: 12, name: 'أسطورة', icon: '🔥' },
];

export function titleFor(level) {
  let t = TITLES[0];
  for (const x of TITLES) if (level >= x.min) t = x;
  return t;
}

/** XP needed to go from `level` to `level + 1` */
export function needFor(level) { return 60 + (level - 1) * 40; }

export function levelInfo() {
  let xp = Math.max(0, Math.round(G().xp || 0));
  let level = 1;
  let need = needFor(level);
  while (xp >= need && level < 60) { xp -= need; level += 1; need = needFor(level); }
  return {
    level,
    into: xp,
    need,
    pct: Math.max(0, Math.min(100, Math.round((xp / need) * 100))),
    total: Math.round(G().xp || 0),
    title: titleFor(level),
  };
}

/* ---------------- days ---------------- */
export function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function dayShift(key, delta) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return dayKey(dt);
}
export const todayKey = () => dayKey();

/* ---------------- streak ---------------- */
export function liveStreak() {
  const g = G();
  const today = todayKey();
  if (!g.lastDay) return { n: 0, active: false, alive: false };
  if (g.lastDay === today) return { n: g.streak || 0, active: true, alive: true };
  if (g.lastDay === dayShift(today, -1)) return { n: g.streak || 0, active: false, alive: true };
  return { n: 0, active: false, alive: false };
}

export function touchToday() {
  const g = G();
  const today = todayKey();
  if (g.lastDay === today) return false;
  const y = dayShift(today, -1);
  g.streak = g.lastDay === y ? (g.streak || 0) + 1 : 1;
  g.bestStreak = Math.max(g.bestStreak || 0, g.streak);
  g.lastDay = today;
  g.counters.days = (g.counters.days || 0) + 1;
  store.save();
  return true;
}

/* ---------------- hearts ---------------- */
export const HEART_MAX = 5;
const HEART_MS = 10 * 60 * 1000;

export function hearts() {
  const g = G();
  if (!g.heartAt) g.heartAt = nowISO();
  let n = typeof g.hearts === 'number' ? g.hearts : HEART_MAX;
  const last = new Date(g.heartAt).getTime() || Date.now();
  if (n < HEART_MAX) {
    const gained = Math.floor((Date.now() - last) / HEART_MS);
    if (gained > 0) {
      n = Math.min(HEART_MAX, n + gained);
      g.hearts = n;
      g.heartAt = new Date(last + gained * HEART_MS).toISOString();
      store.save();
    }
  } else {
    g.heartAt = nowISO();
  }
  const lastAt = new Date(g.heartAt).getTime() || Date.now();
  const nextIn = n >= HEART_MAX ? 0 : Math.max(0, HEART_MS - (Date.now() - lastAt));
  return { n, max: HEART_MAX, nextIn, minutes: Math.ceil(nextIn / 60000) };
}

export function loseHeart(n = 1) {
  const h = hearts();
  const g = G();
  g.hearts = Math.max(0, h.n - n);
  g.heartAt = nowISO();
  store.save();
  sfx.heart();
  if (g.hearts === 0) toast('خلصت القلوب — كل ١٠ دقايق يرجع قلب، أو اتمرن على الكلمات من غير قلب', 'bad');
  return hearts();
}

export function refillHearts() {
  const g = G();
  g.hearts = HEART_MAX;
  g.heartAt = nowISO();
  store.save();
}

/* ---------------- missions ---------------- */
const MISSION_POOL = [
  { type: 'translate', text: 'ترجم ٣ جمل', target: 3, xp: 20, icon: '🌐' },
  { type: 'word', text: 'احفظ ٥ كلمات في المحصلة', target: 5, xp: 25, icon: '💎' },
  { type: 'drill', text: 'خلّص تمرينين كتابة', target: 2, xp: 30, icon: '✍️' },
  { type: 'drill80', text: 'جيب ٨٠٪ أو أكتر في تمرين', target: 1, xp: 25, icon: '🎯' },
  { type: 'ai', text: 'ولّد جملة بالذكاء الاصطناعي', target: 1, xp: 20, icon: '🤖' },
  { type: 'import', text: 'استورد ١٠ عناصر من JSON', target: 10, xp: 25, icon: '📥' },
  { type: 'listen', text: 'اسمع ٣ جمل بالنطق', target: 3, xp: 15, icon: '🔊' },
  { type: 'perfect', text: 'تمرين كتابة بدرجة ١٠٠٪', target: 1, xp: 35, icon: '⭐' },
];

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
  return h;
}

export function missions() {
  const g = G();
  const today = todayKey();
  if (g.missions.day !== today || !g.missions.list.length) {
    const seed = hashStr(today);
    const picked = [];
    const pool = [...MISSION_POOL];
    for (let i = 0; i < 3 && pool.length; i++) {
      const idx = (seed + i * 7 + i * i * 3) % pool.length;
      picked.push(pool.splice(idx, 1)[0]);
    }
    g.missions = {
      day: today,
      bonus: false,
      list: picked.map((m) => ({ ...m, progress: 0, done: false })),
    };
    store.save();
  }
  return g.missions;
}

export function progressMission(type, n = 1) {
  const m = missions();
  let earned = 0;
  for (const item of m.list) {
    if (item.type !== type || item.done) continue;
    item.progress = Math.min(item.target, item.progress + n);
    if (item.progress >= item.target) {
      item.done = true;
      earned += item.xp;
      sfx.badge();
      toast('مهمة خلصت: ' + item.text + ' +' + item.xp + ' نقطة');
      checkBadges();
    }
  }
  if (earned) award(earned, 'mission');
  const allDone = m.list.every((x) => x.done);
  if (allDone && !m.bonus) {
    m.bonus = true;
    award(30, 'mission-bonus');
    toast('كل مهام اليوم خلصت 🎉 +30 نقطة بونص');
    checkBadges();
  }
  store.save();
}

/* ---------------- xp ---------------- */
export function logXp(n) {
  const g = G();
  const day = todayKey();
  g.log[day] = (g.log[day] || 0) + Math.round(n);
  const keys = Object.keys(g.log).sort();
  while (keys.length > 60) delete g.log[keys.shift()];
}

export function award(n, reason) {
  const g = G();
  const before = levelInfo().level;
  g.xp = Math.max(0, Math.round((g.xp || 0) + n));
  logXp(n);
  touchToday();
  const info = levelInfo();
  g.level = info.level;
  store.save();
  if (info.level > before) levelUp(info);
  return info;
}

function levelUp(info) {
  refillHearts();
  sfx.levelUp();
  confetti(120);
  const box = document.getElementById('levelUp');
  if (box) {
    box.querySelector('.lu-level').textContent = 'المستوى ' + info.level;
    box.querySelector('.lu-title').textContent = info.title.icon + ' ' + info.title.name;
    box.querySelector('.lu-sub').textContent = 'القلوب رجعت كاملة · كمّل كده يا زعيم';
    box.hidden = false;
    clearTimeout(levelUp._t);
    levelUp._t = setTimeout(() => { box.hidden = true; }, 3400);
  }
  checkBadges();
  renderHud();
  setTimeout(checkBadges, 500);
}

/* ---------------- badges ---------------- */
const badgeWords = () => store.state.bank.filter((e) => e.kind === 'word').length;

export const BADGES = [
  { id: 'first_translate', icon: '🌐', name: 'أول ترجمة', desc: 'ترجمت أول جملة', check: () => (G().counters.translations || 0) >= 1 },
  { id: 'first_word', icon: '💎', name: 'أول كلمة', desc: 'حفظت أول كلمة في المحصلة', check: () => badgeWords() >= 1 },
  { id: 'words_25', icon: '📚', name: '٢٥ كلمة', desc: 'جمعت ٢٥ كلمة', check: () => badgeWords() >= 25 },
  { id: 'words_100', icon: '🏛️', name: '١٠٠ كلمة', desc: 'جمعت ١٠٠ كلمة', check: () => badgeWords() >= 100 },
  { id: 'drills_10', icon: '✍️', name: '١٠ تمارين', desc: 'خلّصت ١٠ تمارين كتابة', check: () => (G().counters.drills || 0) >= 10 },
  { id: 'perfect_drill', icon: '⭐', name: 'درجة كاملة', desc: 'تمرين كتابة ١٠٠٪', check: () => (G().counters.perfect || 0) >= 1 },
  { id: 'streak_3', icon: '🔥', name: '٣ أيام متتالية', desc: 'فضلت ٣ أيام ورا بعض', check: () => (G().bestStreak || 0) >= 3 },
  { id: 'streak_7', icon: '🗓️', name: 'أسبوع كامل', desc: '٧ أيام متتالية', check: () => (G().bestStreak || 0) >= 7 },
  { id: 'level_5', icon: '🏅', name: 'محترف', desc: 'وصلت للمستوى ٥', check: () => levelInfo().level >= 5 },
  { id: 'xp_1000', icon: '💰', name: '١٠٠٠ نقطة', desc: 'جمعت ١٠٠٠ نقطة خبرة', check: () => (G().xp || 0) >= 1000 },
  { id: 'import_50', icon: '📥', name: 'مستورد محترف', desc: 'استوردت ٥٠ عنصر من JSON', check: () => (G().counters.imported || 0) >= 50 },
  { id: 'ai_first', icon: '🤖', name: 'أول جملة AI', desc: 'ولّدت جملة بالذكاء الاصطناعي', check: () => (G().counters.ai || 0) >= 1 },
  { id: 'unit_done', icon: '🗺️', name: 'أول وحدة', desc: 'خلّصت وحدة كاملة على الخريطة', check: () => Object.values(G().units || {}).some((u) => u && u.done) },
  { id: 'all_missions', icon: '🎯', name: 'يوم كامل', desc: 'خلّصت كل مهام يوم', check: () => !!(G().missions && G().missions.bonus) },
  { id: 'listen_20', icon: '🔊', name: 'وداني شغالة', desc: 'سمعت ٢٠ جملة', check: () => (G().counters.listens || 0) >= 20 },
];

export function badgeState() {
  const got = G().badges || {};
  return BADGES.map((b) => ({ ...b, at: got[b.id] || '', on: !!got[b.id] }));
}

export function checkBadges() {
  const g = G();
  const fresh = [];
  for (const b of BADGES) {
    if (g.badges[b.id]) continue;
    let ok = false;
    try { ok = !!b.check(); } catch (e) { ok = false; }
    if (ok) {
      g.badges[b.id] = nowISO();
      fresh.push(b);
    }
  }
  if (fresh.length) {
    store.save();
    for (const b of fresh) {
      toast(b.icon + ' شارة جديدة: ' + b.name + ' +10 نقطة');
    }
    sfx.badge();
    const g2 = G();
    g2.xp = Math.round((g2.xp || 0) + fresh.length * 10);
    logXp(fresh.length * 10);
    store.save();
    renderHud();
  }
  return fresh;
}

/* ---------------- units (progress map) ---------------- */
export const UNITS = [
  { id: 'u1', n: 1, title: 'البداية', sub: 'كلمات أول يوم', icon: '🌱', lvl: 1, cats: ['دراسة', 'تعريف', 'يوميات'] },
  { id: 'u2', n: 2, title: 'البيت والعيلة', sub: 'حياة يومية', icon: '🏠', lvl: 2, cats: ['أسرة'] },
  { id: 'u3', n: 3, title: 'الأكل والمطعم', sub: 'تسوق وأكل', icon: '🍽️', lvl: 3, cats: ['مطعم', 'تسوق'] },
  { id: 'u4', n: 4, title: 'السفر والطرق', sub: 'مطار وقطر', icon: '✈️', lvl: 4, cats: ['سفر'] },
  { id: 'u5', n: 5, title: 'الشغل والكود', sub: 'شغل ومشاريع', icon: '💻', lvl: 5, cats: ['عمل', 'شغل'] },
  { id: 'u6', n: 6, title: 'الصحة والجيم', sub: 'جسم وصحة', icon: '💪', lvl: 6, cats: ['صحة'] },
  { id: 'u7', n: 7, title: 'حكاية كاملة', sub: 'قصة ٥ سطور', icon: '📖', lvl: 7, cats: [] },
];

export function unitSentences(unit) {
  if (unit.id === 'u7') {
    const st = READY_STORIES[0];
    return st.lines.slice(0, 5).map((l) => ({ en: l.en, ar: l.ar }));
  }
  const pool = READY_SENTENCES.filter((s) => unit.cats.includes(s.cat));
  const out = [];
  for (const s of pool) {
    if (out.length >= 5) break;
    out.push({ en: s.en, ar: s.ar });
  }
  while (out.length < 5) {
    const s = READY_SENTENCES[out.length % READY_SENTENCES.length];
    out.push({ en: s.en, ar: s.ar });
  }
  return out;
}

export function unitState(unit) {
  const g = G();
  const saved = (g.units && g.units[unit.id]) || {};
  const scores = Array.isArray(saved.scores) ? saved.scores.slice(0, 5) : [];
  while (scores.length < 5) scores.push(0);
  const stars = scores.map(scoreStars);
  const total = stars.reduce((a, b) => a + b, 0);
  const unlocked = levelInfo().level >= unit.lvl;
  return { unit, scores, stars, total, unlocked, done: !!saved.done, maxStars: 15 };
}

export function scoreStars(score) {
  if (score >= 95) return 3;
  if (score >= 80) return 2;
  if (score >= 60) return 1;
  return 0;
}

export function recordUnitScore(unitId, idx, score) {
  const g = G();
  g.units = g.units || {};
  const u = g.units[unitId] || { scores: [0, 0, 0, 0, 0], done: false };
  if (!Array.isArray(u.scores)) u.scores = [0, 0, 0, 0, 0];
  while (u.scores.length < 5) u.scores.push(0);
  if (score > (u.scores[idx] || 0)) u.scores[idx] = score;
  const firstDone = !u.done && u.scores.every((s) => s >= 60);
  if (firstDone) u.done = true;
  g.units[unitId] = u;
  store.save();
  if (firstDone) {
    const unit = UNITS.find((x) => x.id === unitId);
    award(50, 'unit');
    confetti(90);
    sfx.badge();
    toast('خلصت وحدة ' + (unit ? unit.title : '') + ' 🎉 +50 نقطة');
    checkBadges();
  }
  return u;
}

export function nextUnit() {
  for (const u of UNITS) {
    const st = unitState(u);
    if (st.unlocked && !st.done) return st;
  }
  return null;
}

/* ---------------- sound ---------------- */
let actx = null;
function ac() {
  if (!('AudioContext' in window || 'webkitAudioContext' in window)) return null;
  if (!actx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    actx = new Ctor();
  }
  if (actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}

function tone(freq, dur = 0.12, type = 'sine', vol = 0.06, delay = 0) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  on() { return S().sound !== false; },
  click() { if (this.on()) tone(520, 0.06, 'triangle', 0.03); },
  correct() {
    if (!this.on()) return;
    tone(660, 0.09, 'sine', 0.05);
    tone(880, 0.12, 'sine', 0.045, 0.08);
  },
  wrong() {
    if (!this.on()) return;
    tone(180, 0.18, 'sawtooth', 0.045);
    tone(120, 0.22, 'sawtooth', 0.04, 0.1);
  },
  coin() {
    if (!this.on()) return;
    tone(1040, 0.07, 'square', 0.035);
    tone(1560, 0.09, 'square', 0.03, 0.06);
  },
  badge() {
    if (!this.on()) return;
    [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.045, i * 0.09));
  },
  levelUp() {
    if (!this.on()) return;
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, 'sine', 0.055, i * 0.1));
  },
  heart() {
    if (!this.on()) return;
    tone(300, 0.14, 'sine', 0.05);
  },
  combo(n) {
    if (!this.on()) return;
    tone(600 + Math.min(n, 10) * 60, 0.08, 'triangle', 0.04);
  },
};

/* ---------------- celebrations ---------------- */
const FX_COLORS = ['#5b8cff', '#22d3ee', '#2fd39b', '#ffb347', '#ff6b81', '#c084fc'];

export function confetti(count = 90) {
  const canvas = document.getElementById('fx');
  if (!canvas) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = window.innerWidth;
  const h = window.innerHeight;
  const parts = [];
  for (let i = 0; i < count; i++) {
    parts.push({
      x: w / 2 + (Math.random() - 0.5) * w * 0.5,
      y: h * 0.35 + (Math.random() - 0.5) * 80,
      vx: (Math.random() - 0.5) * 9,
      vy: -Math.random() * 9 - 2,
      size: 4 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)],
      life: 1,
    });
  }
  let raf = 0;
  const t0 = performance.now();
  const step = (t) => {
    const dt = Math.min(32, t - t0) / 16.6;
    ctx.clearRect(0, 0, w, h);
    let alive = 0;
    for (const p of parts) {
      p.vy += 0.28 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.life -= 0.008 * dt;
      if (p.life > 0 && p.y < h + 40) {
        alive++;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
    }
    if (alive > 0) raf = requestAnimationFrame(step);
    else ctx.clearRect(0, 0, w, h);
  };
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(step);
}

export function xpFloat(n) {
  if (!n) return;
  const host = document.getElementById('hud');
  if (!host) return;
  const el = document.createElement('span');
  el.className = 'xp-float';
  el.textContent = (n > 0 ? '+' : '') + n + ' XP';
  host.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function heartsHTML() {
  const h = hearts();
  let out = '';
  for (let i = 0; i < h.max; i++) out += `<span class="heart${i < h.n ? ' on' : ''}">${i < h.n ? '❤️' : '🤍'}</span>`;
  return out;
}

export function starsHTML(n, max = 3) {
  let out = '';
  for (let i = 0; i < max; i++) out += `<span class="star${i < n ? ' on' : ''}">★</span>`;
  return out;
}

/* ---------------- header HUD ---------------- */
export function renderHud() {
  const info = levelInfo();
  const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  set('hudLvl', String(info.level));
  set('hudTitle', info.title.icon + ' ' + info.title.name);
  const xpEl = document.getElementById('hudXpText');
  if (xpEl) xpEl.innerHTML = '<span class="num">' + info.into + ' / ' + info.need + '</span>';
  const fill = document.getElementById('hudXpFill');
  if (fill) fill.style.width = info.pct + '%';
  const ring = document.getElementById('hudRing');
  if (ring) {
    const C = 2 * Math.PI * 19;
    ring.style.strokeDasharray = C.toFixed(1);
    ring.style.strokeDashoffset = (C * (1 - info.pct / 100)).toFixed(1);
  }
  const st = liveStreak();
  const streakEl = document.getElementById('hudStreak');
  if (streakEl) {
    streakEl.innerHTML = '🔥 <b>' + st.n + '</b>';
    streakEl.classList.toggle('hot', st.active);
    streakEl.title = st.active ? 'لسه مكمل النهارده' : st.alive ? 'كمّل النهارده عشان السلسلة متتقطعش' : 'ابدأ سلسلة جديدة النهارده';
  }
  const hEl = document.getElementById('hudHearts');
  if (hEl) hEl.innerHTML = heartsHTML();
  const sBtn = document.getElementById('soundBtn');
  if (sBtn) sBtn.textContent = sfx.on() ? '🔊' : '🔇';
}

/* ---------------- boot ---------------- */
export function initGame() {
  const g = G();
  if (!g.heartAt) { g.heartAt = nowISO(); g.hearts = HEART_MAX; }
  hearts();
  missions();
  const info = levelInfo();
  g.level = info.level;
  store.save();
  renderHud();
  checkBadges();
  setInterval(() => { renderHud(); }, 60000);
}
