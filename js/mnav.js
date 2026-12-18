// mnav.js — the phone's own navigation: a bottom bar plus a «المزيد» sheet.
// It clones the dock's own buttons, so every tap runs exactly the handler the desktop
// dock runs; nothing here re-implements navigation. Hidden above 700px.
import { esc } from './core.js';

const PRIMARY = ['play', 'write', 'chat', 'review'];

const LABEL = {
  play: 'لوحتك', translate: 'ترجمة', train: 'تدريب', read: 'قراءة', write: 'اكتب',
  chat: 'محادثة', ai: 'ذكاء اصطناعي', review: 'مراجعة', notebook: 'أخطائي',
  bank: 'المحصلة', games: 'ألعاب', settings: 'الإعدادات', guide: 'شرح',
};

const phone = () => window.matchMedia('(max-width: 700px)').matches;

function dockButton(view) {
  return document.querySelector(`#dock [data-dock="${view}"]`);
}

function go(view) {
  const b = dockButton(view);
  if (b) { b.click(); return; }
  // «شرح» has no dock entry: its view is opened by hash, like the app itself does
  location.hash = view;
}

export function buildMobileNav() {
  const host = document.getElementById('mnav');
  if (!host || host.dataset.wired) return;
  const items = [...document.querySelectorAll('#dock [data-dock]')].map((b) => b.dataset.dock);
  if (!items.length) return;
  host.dataset.wired = '1';
  const primary = PRIMARY.filter((v) => items.includes(v));
  const rest = items.filter((v) => !primary.includes(v));
  host.innerHTML = `
    ${primary.map((v) => {
      const b = dockButton(v);
      const art = b ? (b.querySelector('.dock-art') || {}).outerHTML : '';
      return `<button class="mnav-item" data-mnav="${esc(v)}"><span class="mnav-art">${art || ''}</span><span class="mnav-name">${esc(LABEL[v] || v)}</span></button>`;
    }).join('')}
    <button class="mnav-item" data-mnav="__more"><span class="mnav-art mnav-more">⋯</span><span class="mnav-name">المزيد</span></button>`;

  const sheet = document.createElement('div');
  sheet.className = 'msheet';
  sheet.id = 'msheet';
  sheet.hidden = true;
  sheet.innerHTML = `
    <div class="msheet-card">
      <div class="msheet-head"><b>كل الأقسام</b><button class="btn sm" id="msheetClose">قفل</button></div>
      <div class="msheet-grid">
        ${items.map((v) => `<button class="msheet-item" data-mnav="${esc(v)}">${esc(LABEL[v] || v)}</button>`).join('')}
        <button class="msheet-item" data-mnav="guide">${esc(LABEL.guide)}</button>
      </div>
    </div>`;
  document.body.appendChild(sheet);

  const close = () => { sheet.hidden = true; document.body.classList.remove('msheet-open'); };
  host.querySelectorAll('[data-mnav]').forEach((b) => {
    b.onclick = () => {
      const v = b.dataset.mnav;
      if (v === '__more') { sheet.hidden = false; document.body.classList.add('msheet-open'); return; }
      close();
      go(v);
    };
  });
  sheet.querySelectorAll('[data-mnav]').forEach((b) => {
    b.onclick = () => { close(); go(b.dataset.mnav); };
  });
  sheet.querySelector('#msheetClose').onclick = close;
  sheet.onclick = (e) => { if (e.target === sheet) close(); };

  const paint = () => {
    const active = (document.querySelector('.view.on') || {}).id || '';
    const view = active.replace('view-', '');
    host.querySelectorAll('.mnav-item').forEach((b) => b.classList.toggle('on', b.dataset.mnav === view));
    sheet.querySelectorAll('.msheet-item').forEach((b) => b.classList.toggle('on', b.dataset.mnav === view));
  };
  paint();
  window.addEventListener('hashchange', paint);
  host.addEventListener('click', () => setTimeout(paint, 60));
  document.addEventListener('click', (e) => { if (e.target.closest('[data-dock]')) setTimeout(paint, 60); });
  window.matchMedia('(max-width: 700px)').addEventListener('change', paint);
}

export { phone };
