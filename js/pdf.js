// pdf.js — turn page images into a real PDF file, in the browser, with no library.
// Each page is one JPEG (DCTDecode), which is what a canvas gives us for free and
// what keeps Arabic shaping and fonts exactly as the browser drew them.

const PT_W = 595.28; // A4 width in points
const PT_H = 841.89; // A4 height in points

/**
 * @param {{bytes: Uint8Array, width: number, height: number}[]} pages
 * @returns {Uint8Array} a complete PDF file
 */
export function jpegsToPdf(pages) {
  const encoder = new TextEncoder();
  const parts = [];
  let size = 0;

  const put = (chunk) => {
    const bytes = typeof chunk === 'string' ? encoder.encode(chunk) : chunk;
    parts.push(bytes);
    size += bytes.length;
  };
  const offsets = {};
  const begin = (id) => { offsets[id] = size; put(`${id} 0 obj\n`); };
  const end = () => put('\nendobj\n');

  put('%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n');

  const count = pages.length;
  const pageId = (i) => 3 + i * 3;
  const imageId = (i) => 4 + i * 3;
  const contentId = (i) => 5 + i * 3;

  begin(1);
  put('<< /Type /Catalog /Pages 2 0 R >>');
  end();

  begin(2);
  put(`<< /Type /Pages /Kids [${pages.map((_, i) => `${pageId(i)} 0 R`).join(' ')}] /Count ${count} >>`);
  end();

  pages.forEach((page, i) => {
    begin(pageId(i));
    put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PT_W} ${PT_H}]`
      + ` /Resources << /XObject << /Im0 ${imageId(i)} 0 R >> /ProcSet [/PDF /ImageC] >>`
      + ` /Contents ${contentId(i)} 0 R >>`);
    end();

    begin(imageId(i));
    put(`<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height}`
      + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode'
      + ` /Length ${page.bytes.length} >>\nstream\n`);
    put(page.bytes);
    put('\nendstream');
    end();

    const content = `q\n${PT_W} 0 0 ${PT_H} 0 0 cm\n/Im0 Do\nQ\n`;
    begin(contentId(i));
    put(`<< /Length ${encoder.encode(content).length} >>\nstream\n${content}endstream`);
    end();
  });

  const xrefAt = size;
  const total = 2 + count * 3 + 1; // highest object number + 1
  let xref = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let id = 1; id < total; id += 1) {
    xref += `${String(offsets[id] || 0).padStart(10, '0')} 00000 n \n`;
  }
  put(xref);
  put(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);

  const out = new Uint8Array(size);
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

/** Canvas -> JPEG bytes, ready for jpegsToPdf. */
export function canvasToJpeg(canvas, quality = 0.86) {
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return { bytes, width: canvas.width, height: canvas.height };
}
