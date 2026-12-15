// reportpdf.js — the monthly report as a real PDF file, drawn in the browser.
// Arabic is shaped by the browser's own text engine on a canvas, and each page
// becomes one image inside the PDF, so the file opens the same everywhere and
// nothing has to be installed, downloaded or sent through any channel.
import { canvasToJpeg, jpegsToPdf } from './pdf.js';

const PT_W = 595.28;
const PT_H = 841.89;
const S = 2.6;                 // px per point: A4 at ~187 dpi, crisp on paper
const W = Math.round(PT_W * S);
const H = Math.round(PT_H * S);
const M = Math.round(40 * S);  // page margin
const FOOT = Math.round(26 * S);

const INK = '#151c34';
const MUTED = '#5a6791';
const LINE = '#dde3ee';
const AC = '#2f5cf6';
const OK = '#0f9d6a';
const WARN = '#b26a00';

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

const font = (size, weight = 400) => `${weight} ${Math.round(size * S)}px Cairo, Tajawal, "Segoe UI", Tahoma, sans-serif`;

/** Make sure the two Arabic faces are ready before measuring any text. */
async function readyFonts() {
  if (!document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load('400 16px Cairo'),
      document.fonts.load('700 16px Cairo'),
      document.fonts.load('400 16px Tajawal'),
      document.fonts.load('700 16px Tajawal'),
    ]);
    await document.fonts.ready;
  } catch (e) { /* the system Arabic face still shapes correctly */ }
}

class Sheet {
  constructor() {
    this.pages = [];
    this.newPage();
  }

  newPage() {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic';
    ctx.direction = 'rtl';
    this.pages.push({ canvas, ctx });
    this.y = M;
    return ctx;
  }

  get ctx() { return this.pages[this.pages.length - 1].ctx; }

  get right() { return W - M; }
  get left() { return M; }
  get bottom() { return H - M - FOOT; }

  need(h) {
    if (this.y + h > this.bottom) this.newPage();
  }

  text(str, x, y, { size = 11, weight = 400, color = INK, align = 'right', max } = {}) {
    const ctx = this.ctx;
    ctx.font = font(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    let out = String(str == null ? '' : str);
    if (max) out = this.clip(out, max);
    ctx.fillText(out, x, y);
    return y;
  }

  clip(str, maxW) {
    const ctx = this.ctx;
    if (ctx.measureText(str).width <= maxW) return str;
    let s = str;
    while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW) s = s.slice(0, -1);
    return `${s}…`;
  }

  lines(str, maxW, size = 11, weight = 400) {
    const ctx = this.ctx;
    ctx.font = font(size, weight);
    const words = String(str == null ? '' : str).split(/\s+/).filter(Boolean);
    const out = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(next).width > maxW && cur) { out.push(cur); cur = w; } else cur = next;
    }
    if (cur) out.push(cur);
    return out.length ? out : [''];
  }

  paragraph(str, { size = 11, weight = 400, color = INK, lead = 1.85, gap = 0 } = {}) {
    const maxW = W - M * 2;
    const step = size * S * lead;
    for (const line of this.lines(str, maxW, size, weight)) {
      this.need(step);
      this.y += step;
      this.text(line, this.right, this.y - step * 0.28, { size, weight, color });
    }
    this.y += gap * S;
  }

  rule(color = LINE, weight = 1) {
    const ctx = this.ctx;
    ctx.strokeStyle = color;
    ctx.lineWidth = weight * S;
    ctx.beginPath();
    ctx.moveTo(this.left, Math.round(this.y));
    ctx.lineTo(this.right, Math.round(this.y));
    ctx.stroke();
  }

  box(x, y, w, h, { fill = null, stroke = LINE, radius = 8, lineWidth = 1 } = {}) {
    const ctx = this.ctx;
    const r = radius * S;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else {
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth * S; ctx.stroke(); }
  }

  section(title, sub) {
    this.need(46 * S);
    this.y += 26 * S;
    const ctx = this.ctx;
    ctx.fillStyle = AC;
    ctx.fillRect(this.right - 3 * S, this.y - 12 * S, 3 * S, 14 * S);
    this.text(title, this.right - 10 * S, this.y, { size: 13, weight: 700 });
    if (sub) this.text(sub, this.left, this.y, { size: 9, weight: 400, color: MUTED, align: 'left' });
    this.y += 8 * S;
    this.rule();
    this.y += 6 * S;
  }

  /** rows: array of [rightCell, leftCell]; the left cell is drawn on the left edge. */
  table(rows, { head = null, leftWidth = 90, size = 10.5 } = {}) {
    const rowH = 19 * S;
    const lw = leftWidth * S;
    const drawHead = () => {
      this.need(rowH);
      this.text(head[0], this.right, this.y + 13 * S, { size: 9.5, weight: 700, color: MUTED });
      this.text(head[1], this.left, this.y + 13 * S, { size: 9.5, weight: 700, color: MUTED, align: 'left' });
      this.y += rowH;
      this.rule(LINE, 1);
    };
    if (head) drawHead();
    rows.forEach((row, i) => {
      if (this.y + rowH > this.bottom) { this.newPage(); if (head) drawHead(); }
      if (i % 2 === 1) {
        const ctx = this.ctx;
        ctx.fillStyle = '#f6f8fd';
        ctx.fillRect(this.left, this.y, W - M * 2, rowH);
      }
      this.text(row[0], this.right - 4 * S, this.y + 13 * S, { size, max: W - M * 2 - lw - 16 * S });
      this.text(row[1], this.left + 4 * S, this.y + 13 * S, { size, weight: 600, align: 'left' });
      this.y += rowH;
      this.rule('#eef2f9', 0.7);
    });
  }

  finish() {
    const total = this.pages.length;
    const stamp = new Date();
    const when = `${stamp.getDate()} ${MONTHS[stamp.getMonth()]} ${stamp.getFullYear()}`;
    this.pages.forEach((page, i) => {
      const ctx = page.ctx;
      ctx.font = font(9, 400);
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'right';
      ctx.direction = 'rtl';
      ctx.fillText(`English Lab · تقرير شهري · ${when}`, W - M, H - M - 4 * S);
      ctx.textAlign = 'left';
      ctx.fillText(`صفحة ${i + 1} من ${total}`, M, H - M - 4 * S);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = S;
      ctx.beginPath();
      ctx.moveTo(M, H - M - 14 * S);
      ctx.lineTo(W - M, H - M - 14 * S);
      ctx.stroke();
    });
    return this.pages.map((p) => canvasToJpeg(p.canvas, 0.86));
  }
}

/**
 * @param {object} st  the numbers from the app (see monthStats in more.js)
 * @param {object} names  game key -> Arabic label
 * @returns {Promise<Blob>} the PDF file
 */
export async function buildMonthlyPdf(st, names = {}) {
  await readyFonts();
  const doc = new Sheet();

  /* ---- header ---- */
  const ctx = doc.ctx;
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, AC);
  grad.addColorStop(1, '#22d3ee');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 5 * S);

  doc.y = M + 14 * S;
  doc.text('English Lab', doc.right, doc.y, { size: 10, weight: 700, color: AC });
  doc.y += 30 * S;
  doc.text(`تقرير ${st.month}`, doc.right, doc.y, { size: 24, weight: 700 });
  doc.y += 20 * S;
  doc.text(`محمود جلال · التقرير ده اتعمل على جهازك من بياناتك المحفوظة`, doc.right, doc.y, { size: 10, color: MUTED });
  doc.y += 14 * S;
  doc.rule();
  doc.y += 8 * S;

  /* ---- the four numbers ---- */
  const kpis = [
    [st.sessions, 'جلسة'],
    [st.mins, 'دقيقة'],
    [(st.results || []).length, 'تمرين'],
    [st.bank, 'عنصر في المحصلة'],
  ];
  const gap = 12 * S;
  const boxW = (W - M * 2 - gap * 3) / 4;
  const boxH = 62 * S;
  doc.need(boxH + 10 * S);
  const top = doc.y;
  kpis.forEach(([value, label], i) => {
    const x = doc.right - boxW - i * (boxW + gap);
    doc.box(x, top, boxW, boxH, { fill: '#f6f8fd', stroke: LINE });
    const cx = x + boxW / 2;
    doc.text(String(value == null ? 0 : value), cx, top + 30 * S, { size: 20, weight: 700, align: 'center' });
    doc.text(label, cx, top + 48 * S, { size: 9.5, color: MUTED, align: 'center' });
  });
  doc.y = top + boxH + 4 * S;

  /* ---- best score ---- */
  doc.section('أحسن نتيجة');
  if (st.best) {
    const label = names[st.best[0]] || st.best[0];
    doc.paragraph(`${label} — ${Math.round(st.best[1])}%`, { size: 11, weight: 600, color: OK });
  } else {
    doc.paragraph('لسه مفيش نتيجة مسجلة الشهر ده.', { size: 10.5, color: MUTED });
  }

  /* ---- mistakes ---- */
  const mistakes = st.mistakes || [];
  doc.section('أكتر الكلمات اللي غلطت فيها', mistakes.length > 10 ? 'أول ١٠' : '');
  if (mistakes.length) {
    doc.table(mistakes.slice(0, 10).map(([word, n]) => [word, String(n)]), { head: ['الكلمة', 'مرات الغلط'], leftWidth: 90 });
  } else {
    doc.paragraph('مفيش أخطاء متسجلة الشهر ده.', { size: 10.5, color: MUTED });
  }

  /* ---- grammar ---- */
  doc.section('قواعد محتاجة تكرار');
  if ((st.weakRules || []).length) {
    doc.table(st.weakRules.map((w) => [w.rule ? w.rule.ar : String(w), `${w.pct}%`]), { head: ['القاعدة', 'الدقة'], leftWidth: 70 });
  } else {
    doc.paragraph('كل القواعد فوق ٨٠٪.', { size: 10.5, color: MUTED });
  }

  /* ---- sessions ---- */
  doc.section('التمارين', `${(st.results || []).length} تمرين`);
  if ((st.results || []).length) {
    const rows = st.results.slice(0, 20).map((r) => [
      r.label || r.type || 'تمرين',
      `${Math.round(r.score || 0)}%   ·   ${String(r.at || '').slice(0, 10)}`,
    ]);
    doc.table(rows, { head: ['التمرين', 'النتيجة · التاريخ'], leftWidth: 140 });
    if (st.results.length > 20) {
      doc.y += 6 * S;
      doc.paragraph(`و${st.results.length - 20} تمرين كمان مش في الليستة، عشان الورقة تفضل مقروءة.`, { size: 9.5, color: MUTED });
    }
  } else {
    doc.paragraph('مفيش تمارين الشهر ده.', { size: 10.5, color: MUTED });
  }

  /* ---- closing note ---- */
  doc.y += 14 * S;
  doc.need(40 * S);
  doc.box(doc.left, doc.y, W - M * 2, 34 * S, { fill: '#fff8ec', stroke: '#f0d9b0' });
  doc.text('التقرير ده اتعمل جوه التطبيق على جهازك — مفيش بيانات خرجت منه عشان يتولد.', doc.right - 8 * S, doc.y + 21 * S, { size: 9.5, color: WARN });

  const pages = doc.finish();
  return new Blob([jpegsToPdf(pages)], { type: 'application/pdf' });
}
