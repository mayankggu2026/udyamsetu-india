// Crisp Unicode A4 Printable HTML -> Browser Print / Save-as-PDF Engine
// Replaces Latin-only jsPDF Type1 rendering so all 11 Indian scripts (Devanagari, Bengali,
// Telugu, Tamil, Gujarati, Kannada, Malayalam, Gurmukhi, Odia, Latin) export without garbled glyphs.

export function escapeHtml(input: string | number | null | undefined): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface PrintableDocumentPayload {
  documentTitle: string;
  langAttr?: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerMeta: string;
  bodyHtml: string;
  footerLeft: string;
  footerRight?: string;
}

const GOOGLE_INDIC_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=Noto+Sans+Bengali:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Sans+Gujarati:wght@400;600;700&family=Noto+Sans+Gurmukhi:wght@400;600;700&family=Noto+Sans+Kannada:wght@400;600;700&family=Noto+Sans+Malayalam:wght@400;600;700&family=Noto+Sans+Oriya:wght@400;600;700&family=Noto+Sans+Tamil:wght@400;600;700&family=Noto+Sans+Telugu:wght@400;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&family=Public+Sans:wght@400;500;600;700&display=swap';

export function buildPrintableA4Html(payload: PrintableDocumentPayload): string {
  const safeLang = escapeHtml(payload.langAttr || 'en');
  return `<!DOCTYPE html>
<html lang="${safeLang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(payload.documentTitle)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="${GOOGLE_INDIC_FONTS_URL}" />
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: "Public Sans", "Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Gujarati", "Noto Sans Kannada", "Noto Sans Malayalam", "Noto Sans Gurmukhi", "Noto Sans Oriya", "Nirmala UI", "Kohinoor Devanagari", system-ui, -apple-system, sans-serif;
      font-size: 9.5pt;
      line-height: 1.42;
    }
    .sheet {
      width: 100%;
    }
    .masthead {
      background: #0F2A4A;
      color: #ffffff;
      padding: 13px 16px;
      border-bottom: 3px solid #B45309;
      border-radius: 6px 6px 0 0;
      margin-bottom: 12px;
    }
    .masthead-title {
      margin: 0;
      font-family: "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Gujarati", "Noto Sans Kannada", "Noto Sans Malayalam", "Noto Sans Gurmukhi", "Noto Sans Oriya", system-ui, sans-serif;
      font-size: 13.5pt;
      font-weight: 800;
      letter-spacing: -0.01em;
    }
    .masthead-sub {
      margin: 4px 0 0 0;
      font-size: 8.8pt;
      color: #e2e8f0;
    }
    .masthead-meta {
      margin: 3px 0 0 0;
      font-size: 8.2pt;
      color: #cbd5e1;
      font-family: "IBM Plex Mono", "Noto Sans Devanagari", monospace;
    }
    .meta-card {
      background: #F8F7F4;
      border: 1px solid #d6d3d1;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 12px;
      break-inside: avoid;
    }
    .meta-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 6px;
    }
    .meta-name {
      font-size: 11pt;
      font-weight: 700;
      color: #0F2A4A;
    }
    .meta-grade {
      font-size: 8.5pt;
      font-weight: 700;
      color: #15803D;
      text-transform: uppercase;
    }
    .meta-grade.warn {
      color: #B45309;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 5px 14px;
      font-size: 8.4pt;
      color: #334155;
    }
    .meta-grid .full-span {
      grid-column: 1 / -1;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 12px;
      break-inside: avoid;
    }
    .kpi-card {
      border: 1px solid #d6d3d1;
      border-radius: 5px;
      padding: 7px 9px;
      background: #ffffff;
    }
    .kpi-label {
      font-size: 7.5pt;
      color: #64748b;
    }
    .kpi-val {
      font-family: "IBM Plex Mono", system-ui, monospace;
      font-variant-numeric: tabular-nums;
      font-size: 11pt;
      font-weight: 700;
      color: #0F2A4A;
      margin: 2px 0;
    }
    .kpi-val.bad {
      color: #b91c1c;
    }
    .kpi-sub {
      font-size: 7pt;
      color: #64748b;
    }
    .two-col {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 12px;
      break-inside: avoid;
    }
    .section-box {
      margin-bottom: 12px;
      break-inside: avoid;
    }
    .sec-bar {
      background: #0F2A4A;
      color: #ffffff;
      padding: 6px 10px;
      font-size: 8.8pt;
      font-weight: 700;
      border-radius: 4px 4px 0 0;
    }
    .sec-bar.light {
      background: #f1f5f9;
      color: #0F2A4A;
      border: 1px solid #cbd5e1;
      border-bottom: 0;
    }
    table.data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.2pt;
    }
    table.data-table th,
    table.data-table td {
      border: 1px solid #cbd5e1;
      padding: 4.5px 7px;
      vertical-align: top;
    }
    table.data-table th {
      background: #f1f5f9;
      color: #334155;
      font-weight: 700;
      text-align: left;
    }
    table.data-table td.num,
    table.data-table th.num {
      text-align: right;
      font-family: "IBM Plex Mono", "Noto Sans Devanagari", monospace;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    table.data-table tr.zebra td {
      background: #f8fafc;
    }
    table.data-table tr.bold td {
      background: #f1f5f9;
      font-weight: 700;
    }
    table.data-table tr.dscr td {
      background: #eff6ff;
      font-weight: 700;
      color: #0F2A4A;
    }
    .text-green { color: #15803D; font-weight: 700; }
    .text-red { color: #B91C1C; font-weight: 700; }
    .text-amber { color: #B45309; font-weight: 700; }
    .text-navy { color: #0F2A4A; font-weight: 700; }
    .audit-panel {
      border: 1px solid #cbd5e1;
      border-top: 0;
      padding: 9px 11px;
      font-size: 8.5pt;
      border-radius: 0 0 4px 4px;
    }
    .audit-panel ul {
      margin: 4px 0 8px 16px;
      padding: 0;
    }
    .audit-panel li {
      margin-bottom: 3px;
    }
    .checklist-table {
      border: 1px solid #cbd5e1;
      border-radius: 0 0 4px 4px;
    }
    .checklist-row {
      padding: 7px 10px;
      border-top: 1px solid #e2e8f0;
      break-inside: avoid;
    }
    .checklist-row:first-child {
      border-top: 0;
    }
    .checklist-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      font-weight: 700;
      font-size: 8.9pt;
    }
    .checklist-sub {
      font-size: 8pt;
      color: #475569;
      margin-top: 2px;
    }
    .checklist-meta {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
      font-size: 7.7pt;
      color: #475569;
      margin-top: 3px;
    }
    .signoff-box {
      background: #F8F7F4;
      border: 1px solid #d6d3d1;
      border-radius: 6px;
      padding: 10px 14px;
      margin-top: 10px;
      break-inside: avoid;
      font-size: 8.2pt;
    }
    .signoff-sigs {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px;
      margin-top: 14px;
    }
    .sig-line {
      border-top: 1px dashed #94a3b8;
      padding-top: 4px;
      font-weight: 600;
      color: #334155;
    }
    .doc-footer {
      margin-top: 12px;
      padding-top: 6px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      font-size: 7.5pt;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <header class="masthead">
      <h1 class="masthead-title">${escapeHtml(payload.bannerTitle)}</h1>
      <p class="masthead-sub">${escapeHtml(payload.bannerSubtitle)}</p>
      <p class="masthead-meta">${escapeHtml(payload.bannerMeta)}</p>
    </header>
    ${payload.bodyHtml}
    <footer class="doc-footer">
      <span>${escapeHtml(payload.footerLeft)}</span>
      <span>${escapeHtml(payload.footerRight || 'UdyamSetu India')}</span>
    </footer>
  </div>
</body>
</html>`;
}

/**
 * Opens the document in its own tab and prints from there. This is far more reliable than a hidden
 * frame, which many phone and desktop browsers refuse to print. Returns false if the tab was blocked.
 */
function openAndPrintInTab(html: string): boolean {
  try {
    const autoPrint =
      '<script>window.addEventListener("load",function(){setTimeout(function(){try{window.focus();window.print();}catch(e){}},400);});<\/script>';
    const withPrint = html.includes('</body>') ? html.replace('</body>', `${autoPrint}</body>`) : html + autoPrint;
    const blob = new Blob([withPrint], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (!win) {
      URL.revokeObjectURL(url);
      return false;
    }
    setTimeout(() => URL.revokeObjectURL(url), 120000);
    return true;
  } catch {
    return false;
  }
}

export function printA4HtmlDocument(payload: PrintableDocumentPayload): void {
  if (typeof document === 'undefined') return;
  const html = buildPrintableA4Html(payload);

  if (openAndPrintInTab(html)) return;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.tabIndex = -1;
  iframe.style.cssText =
    'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    try {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    } catch {
      // ignore
    }
  };

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      const win = iframe.contentWindow;
      if (!win) {
        cleanup();
        return;
      }
      win.addEventListener('afterprint', () => {
        setTimeout(cleanup, 250);
      });
      win.focus();
      win.print();
      setTimeout(cleanup, 60000);
    } catch {
      cleanup();
    }
  };

  iframe.onload = () => {
    const fonts = iframe.contentDocument?.fonts;
    if (fonts && typeof fonts.ready?.then === 'function') {
      const fontTimeout = setTimeout(triggerPrint, 550);
      fonts.ready
        .then(() => {
          clearTimeout(fontTimeout);
          triggerPrint();
        })
        .catch(() => {
          clearTimeout(fontTimeout);
          triggerPrint();
        });
    } else {
      setTimeout(triggerPrint, 120);
    }
  };

  document.body.appendChild(iframe);
  iframe.srcdoc = html;
}
