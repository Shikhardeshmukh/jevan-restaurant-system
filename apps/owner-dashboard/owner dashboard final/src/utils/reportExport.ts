export interface ExportSummaryItem {
  label: string;
  value: string | number;
}

export interface ReportExportPayload {
  fileSlug: string;
  reportTitle: string;
  outletLabel: string;
  dateRangeLabel: string;
  filterSummary?: string;
  summaryItems: ExportSummaryItem[];
  headers: string[];
  rows: (string | number)[][];
  totalsRow?: (string | number)[];
  disclaimer?: string;
}

export function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function escapeHtmlCell(val: string | number): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportReportToCsv(payload: ReportExportPayload): void {
  const generatedAt = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
  });
  const lines: string[] = [];

  lines.push(
    ['Restaurant', 'Jevan Restaurant Management Software']
      .map(escapeCsvCell)
      .join(',')
  );
  lines.push(['Report Title', payload.reportTitle].map(escapeCsvCell).join(','));
  lines.push(['Outlet', payload.outletLabel].map(escapeCsvCell).join(','));
  lines.push(['Date Range', payload.dateRangeLabel].map(escapeCsvCell).join(','));
  if (payload.filterSummary) {
    lines.push(
      ['Active Filters', payload.filterSummary].map(escapeCsvCell).join(',')
    );
  }
  lines.push(['Generated On', `${generatedAt} IST`].map(escapeCsvCell).join(','));
  if (payload.disclaimer) {
    lines.push(['Note', payload.disclaimer].map(escapeCsvCell).join(','));
  }
  lines.push('');

  if (payload.summaryItems.length > 0) {
    lines.push(['SUMMARY METRICS'].join(','));
    for (const s of payload.summaryItems) {
      lines.push([s.label, s.value].map(escapeCsvCell).join(','));
    }
    lines.push('');
  }

  lines.push(payload.headers.map(escapeCsvCell).join(','));
  for (const row of payload.rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  if (payload.totalsRow && payload.totalsRow.length > 0) {
    lines.push(payload.totalsRow.map(escapeCsvCell).join(','));
  }

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${payload.fileSlug}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportReportToPdf(payload: ReportExportPayload): boolean {
  const generatedAt = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
  });
  const win = window.open('', '_blank', 'width=1140,height=820');
  if (!win) return false;

  const summaryHtml = payload.summaryItems
    .map(
      (s) => `
      <div class="kpi">
        <div class="kpi-l">${escapeHtmlCell(s.label)}</div>
        <div class="kpi-v">${escapeHtmlCell(s.value)}</div>
      </div>`
    )
    .join('');

  const headHtml = payload.headers
    .map((h) => `<th>${escapeHtmlCell(h)}</th>`)
    .join('');

  const rowsHtml =
    payload.rows.length > 0
      ? payload.rows
          .map(
            (r) =>
              `<tr>${r
                .map((c) => `<td>${escapeHtmlCell(c)}</td>`)
                .join('')}</tr>`
          )
          .join('')
      : `<tr><td colspan="${payload.headers.length}" style="text-align:center;color:#786A65;">No records match selected filters.</td></tr>`;

  const totalsHtml =
    payload.totalsRow && payload.totalsRow.length > 0
      ? `<tfoot><tr>${payload.totalsRow
          .map((c) => `<td><strong>${escapeHtmlCell(c)}</strong></td>`)
          .join('')}</tr></tfoot>`
      : '';

  win.document.write(`<!doctype html>
<html>
<head>
  <title>${escapeHtmlCell(payload.reportTitle)} — Jevan Restaurant</title>
  <style>
    body { font-family: Arial, sans-serif; color: #1F1210; padding: 24px; }
    .brand { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #681D1C; font-weight: bold; }
    h1 { color: #1F1210; margin: 4px 0 6px 0; font-size: 20px; }
    .meta { font-size: 12px; color: #5A4B46; margin-bottom: 14px; }
    .note { background: #FEF3C7; border: 1px solid #FDE68A; color: #92400E; padding: 8px 12px; border-radius: 6px; font-size: 11px; margin-bottom: 14px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 18px; }
    .kpi { border: 1px solid #E6D8CA; border-radius: 8px; padding: 8px 10px; background: #FFFDF9; }
    .kpi-l { font-size: 10px; color: #5A4B46; text-transform: uppercase; }
    .kpi-v { font-size: 14px; font-weight: bold; margin-top: 3px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #E6D8CA; padding: 6px 8px; text-align: left; }
    th { background: #F6F0E8; }
    tfoot td { background: #F8F3EB; }
    @media print { body { padding: 8px; } }
  </style>
</head>
<body>
  <div class="brand">Jevan Restaurant Management Software</div>
  <h1>${escapeHtmlCell(payload.reportTitle)}</h1>
  <div class="meta">
    Outlet: <strong>${escapeHtmlCell(payload.outletLabel)}</strong> &nbsp;|&nbsp;
    Date Range: <strong>${escapeHtmlCell(payload.dateRangeLabel)}</strong>
    ${
      payload.filterSummary
        ? `&nbsp;|&nbsp; Filters: <strong>${escapeHtmlCell(payload.filterSummary)}</strong>`
        : ''
    }
    &nbsp;|&nbsp; Generated: <strong>${escapeHtmlCell(generatedAt)} IST</strong>
  </div>
  ${payload.disclaimer ? `<div class="note">${escapeHtmlCell(payload.disclaimer)}</div>` : ''}
  <div class="kpis">${summaryHtml}</div>
  <table>
    <thead><tr>${headHtml}</tr></thead>
    <tbody>${rowsHtml}</tbody>
    ${totalsHtml}
  </table>
</body>
</html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
  return true;
}
