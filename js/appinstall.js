// appinstall.js — install the app and one daily reminder at the time he picks
import { store, toast, esc } from './core.js';

const cfg = () => {
  const s = store.state.settings;
  if (!s.pwa || typeof s.pwa !== 'object') s.pwa = { time: '20:00', on: false, last: '' };
  return s.pwa;
};

const todayKey = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

let deferredPrompt = null;

export function initInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    paintInstall();
  });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; toast('اتثبت على جهازك ✅'); paintInstall(); });
  paintInstall();
  checkReminder();
  setInterval(checkReminder, 60000);
}

function paintInstall() {
  const btn = document.getElementById('pwaInstall');
  if (btn) btn.hidden = !deferredPrompt;
  const line = document.getElementById('pwaState');
  if (line) {
    const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    line.textContent = standalone ? 'التطبيق مفتوح مثبت على الجهاز' : (deferredPrompt ? 'ممكن تثبته دلوقتي' : 'التثبيت متاح من قائمة المتصفح (Add to Home screen)');
  }
  const time = document.getElementById('pwaTime');
  const on = document.getElementById('pwaOn');
  const c = cfg();
  if (time) time.value = c.time || '20:00';
  if (on) on.checked = !!c.on;
}

export async function installApp() {
  if (!deferredPrompt) { toast('من قائمة المتصفح: Add to Home screen', 'bad'); return; }
  deferredPrompt.prompt();
  const res = await deferredPrompt.userChoice;
  if (res && res.outcome === 'accepted') toast('تمام، بيتثبت');
  deferredPrompt = null;
  paintInstall();
}

export async function toggleReminder(on) {
  const c = cfg();
  if (!on) { c.on = false; store.save(); paintInstall(); return; }
  if (!('Notification' in window)) { toast('المتصفح ده مابيدعمش الإشعارات', 'bad'); return; }
  let perm = Notification.permission;
  if (perm === 'default') perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast('الإشعارات مقفولة — افتحها من إعدادات المتصفح لو غيرت رأيك', 'bad'); paintInstall(); return; }
  c.on = true;
  store.save();
  paintInstall();
  toast('هفكرك كل يوم في ' + (c.time || '20:00'));
}

export function setReminderTime(t) {
  const c = cfg();
  c.time = t || '20:00';
  store.save();
}

/** Fires at most once a day, only while the app is open (browsers do not allow more). */
export async function checkReminder() {
  const c = cfg();
  if (!c.on || !('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date();
  const [h, m] = String(c.time || '20:00').split(':').map(Number);
  const due = now.getHours() * 60 + now.getMinutes() >= (h || 20) * 60 + (m || 0);
  const today = todayKey();
  if (!due || c.last === today) return;
  c.last = today;
  store.save();
  const dueCount = Object.values(store.state.srs || {}).filter((s) => s && s.due && s.due <= today).length;
  const body = dueCount ? `${dueCount} عنصر مستني مراجعة النهاردة` : 'خمس دقايق مراجعة تفرق كتير';
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg && reg.showNotification) {
      await reg.showNotification('English Lab — وقت المراجعة', { body, icon: './icon.svg', badge: './icon.svg', tag: 'daily' });
      return;
    }
  } catch (e) { /* fall through to the plain notification */ }
  try { new Notification('English Lab — وقت المراجعة', { body, icon: './icon.svg' }); } catch (e) { /* ignore */ }
}

export function initPwaUI() {
  const inst = document.getElementById('pwaInstall');
  if (inst) inst.onclick = installApp;
  const on = document.getElementById('pwaOn');
  if (on) on.onchange = () => toggleReminder(on.checked);
  const time = document.getElementById('pwaTime');
  if (time) time.onchange = () => { setReminderTime(time.value); toast('الميعاد اتحفظ'); };
  paintInstall();
}
