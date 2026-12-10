// Excel (.xlsx) and PDF export helpers.
// The libraries are loaded only when the user clicks Export, which keeps the first page load fast.

const safeName = (name) => String(name).replace(/[^a-z0-9-_]+/gi, '_');
const stamp = () => new Date().toISOString().slice(0, 10);

export const exportToExcel = async ({ title, summary = {}, rows }) => {
  const XLSX = await import('xlsx');
  const sheet = XLSX.utils.json_to_sheet(rows);

  // make columns a sensible width
  const keys = Object.keys(rows[0] || {});
  sheet['!cols'] = keys.map((k) => ({ wch: Math.min(Math.max(k.length, ...rows.map((r) => String(r[k] ?? '').length)) + 2, 40) }));

  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, safeName(title).slice(0, 31) || 'Report');

  // second sheet with the summary cards
  const summaryRows = Object.entries(summary).map(([Metric, Value]) => ({ Metric, Value }));
  if (summaryRows.length) XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(summaryRows), 'Summary');

  XLSX.writeFile(book, `${safeName(title)}_${stamp()}.xlsx`);
};

// jsPDF's built-in fonts cannot draw the rupee sign, so PDFs use "Rs." instead.
const pdfText = (v) => String(v ?? '').replace(/₹\s?/g, 'Rs. ');

export const exportToPdf = async ({ title, summary = {}, rows, filtersText = '' }) => {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const keys = Object.keys(rows[0] || {});
  const doc = new jsPDF({ orientation: keys.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 40, 44);
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated on ${new Date().toLocaleString('en-IN')}${filtersText ? `   |   ${filtersText}` : ''}`, 40, 60);

  // summary line(s)
  let y = 82;
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  const summaryText = Object.entries(summary).map(([k, v]) => `${k}: ${pdfText(v)}`).join('    ');
  if (summaryText) {
    const lines = doc.splitTextToSize(summaryText, pageWidth - 80);
    doc.text(lines, 40, y);
    y += lines.length * 13 + 8;
  }

  autoTable(doc, {
    startY: y,
    head: [keys],
    body: rows.map((r) => keys.map((k) => pdfText(r[k]))),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [37, 99, 235], textColor: 255 },
    alternateRowStyles: { fillColor: [244, 247, 252] },
    margin: { left: 40, right: 40 },
  });

  doc.save(`${safeName(title)}_${stamp()}.pdf`);
};
