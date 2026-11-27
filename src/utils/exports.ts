import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Activity, Supplier, SupplierStore } from '../types.ts';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportActivityExcel(activity: Activity, suppliers: Supplier[]): void {
  const rows: (string | number)[][] = [
    [
      'N°',
      'Nom de l’entreprise',
      'Contact',
      'Ville / Wilaya',
      'Email 1',
      'Email 2',
      'Email 3',
      'Téléphone 1',
      'Téléphone 2',
      'Téléphone 3',
      'Note (/5)',
      'Favori',
      'Observations',
    ],
  ];

  suppliers.forEach((s, index) => {
    rows.push([
      String(index + 1).padStart(2, '0'),
      s.name,
      s.contactPerson || '',
      s.city || '',
      s.emails[0] || '',
      s.emails[1] || '',
      s.emails[2] || '',
      s.phones[0] || '',
      s.phones[1] || '',
      s.phones[2] || '',
      s.rating || 5,
      s.isFavorite ? 'Oui' : 'Non',
      s.notes || '',
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 20 },
    { wch: 16 },
    { wch: 28 },
    { wch: 28 },
    { wch: 28 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 10 },
    { wch: 9 },
    { wch: 30 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Fournisseurs');

  const meta = [
    ['Activité', activity.name],
    ['Date d’export', new Date().toLocaleString('fr-FR')],
    ['Nombre de fournisseurs', suppliers.length],
  ];
  const wsInfo = XLSX.utils.aoa_to_sheet(meta);
  wsInfo['!cols'] = [{ wch: 24 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, wsInfo, 'Informations');

  XLSX.writeFile(wb, `fournisseurs_${activity.id}.xlsx`);
}

export function exportAllExcel(activities: Activity[], store: SupplierStore): void {
  const rows: (string | number)[][] = [
    [
      'N°',
      'Activité',
      'Entreprise',
      'Contact',
      'Ville / Wilaya',
      'Email 1',
      'Email 2',
      'Email 3',
      'Téléphone 1',
      'Téléphone 2',
      'Téléphone 3',
      'Note (/5)',
      'Favori',
      'Observations',
    ],
  ];

  let counter = 1;
  activities.forEach((act) => {
    (store[act.id] || []).forEach((s) => {
      rows.push([
        String(counter++).padStart(3, '0'),
        act.name,
        s.name,
        s.contactPerson || '',
        s.city || '',
        s.emails[0] || '',
        s.emails[1] || '',
        s.emails[2] || '',
        s.phones[0] || '',
        s.phones[1] || '',
        s.phones[2] || '',
        s.rating || 5,
        s.isFavorite ? 'Oui' : 'Non',
        s.notes || '',
      ]);
    });
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 28 },
    { wch: 20 },
    { wch: 16 },
    { wch: 26 },
    { wch: 26 },
    { wch: 26 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 10 },
    { wch: 9 },
    { wch: 28 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Annuaire complet');
  XLSX.writeFile(wb, `annuaire_fournisseurs_complet.xlsx`);
}

export function exportActivityPdf(activity: Activity, suppliers: Supplier[]): void {
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(16);
  doc.setTextColor(79, 70, 229);
  doc.text(`Fournisseurs — ${activity.name}`, 14, 18);
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Généré le ${new Date().toLocaleString('fr-FR')} · ${suppliers.length} fournisseur(s)`, 14, 25);

  autoTable(doc, {
    startY: 31,
    head: [['N°', 'Entreprise', 'Ville', 'Email 1', 'Email 2', 'Email 3', 'Téléphone 1']],
    body: suppliers.map((s, idx) => [
      String(idx + 1).padStart(2, '0'),
      s.name,
      s.city || '—',
      s.emails[0] || '—',
      s.emails[1] || '—',
      s.emails[2] || '—',
      s.phones[0] || '—',
    ]),
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 3.5 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save(`fournisseurs_${activity.id}.pdf`);
}

export function exportAllPdf(activities: Activity[], store: SupplierStore): void {
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(16);
  doc.setTextColor(79, 70, 229);
  doc.text('Annuaire global des fournisseurs', 14, 18);

  const rows: string[][] = [];
  let idx = 1;
  activities.forEach((act) => {
    (store[act.id] || []).forEach((s) => {
      rows.push([
        String(idx++).padStart(3, '0'),
        act.name,
        s.name,
        s.city || '—',
        s.emails[0] || '—',
        s.phones[0] || '—',
      ]);
    });
  });

  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Généré le ${new Date().toLocaleString('fr-FR')} · ${rows.length} fournisseur(s)`, 14, 25);

  autoTable(doc, {
    startY: 31,
    head: [['N°', 'Activité', 'Entreprise', 'Ville', 'Email principal', 'Téléphone principal']],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 3.2 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save('annuaire_fournisseurs_complet.pdf');
}

export function exportActivityWord(activity: Activity, suppliers: Supplier[]): void {
  let rowsHtml = '';
  suppliers.forEach((s, i) => {
    rowsHtml += `
      <tr>
        <td class="num-cell">${String(i + 1).padStart(2, '0')}</td>
        <td class="name-cell">${escapeHtml(s.name)}</td>
        <td>${escapeHtml(s.city || '—')}</td>
        <td class="email-cell">${escapeHtml(s.emails[0] || '—')}</td>
        <td class="email-cell">${escapeHtml(s.emails[1] || '—')}</td>
        <td class="email-cell">${escapeHtml(s.emails[2] || '—')}</td>
        <td class="email-cell">${escapeHtml(s.phones[0] || '—')}</td>
      </tr>
    `;
  });

  const htmlContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8">
      <title>Fournisseurs - ${escapeHtml(activity.name)}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        @page {
          size: 29.7cm 21cm;
          mso-page-orientation: landscape;
          margin: 1.5cm;
        }
        body { font-family: Calibri, Arial, sans-serif; color: #0f172a; font-size: 10.5pt; }
        h1 { color: #4f46e5; border-bottom: 2px solid #4f46e5; padding-bottom: 6px; font-size: 18pt; }
        .subtitle { color: #64748b; font-size: 9.5pt; margin-bottom: 14px; }
        table { border-collapse: collapse; width: 100%; font-size: 9.5pt; }
        th { background: #4f46e5; color: #ffffff; padding: 8px; border: 1px solid #4338ca; text-align: center; }
        td { border: 1px solid #cbd5e1; padding: 7px; vertical-align: middle; }
        td.num-cell { text-align: center; font-weight: bold; color: #4f46e5; background: #eef2ff; width: 38px; }
        td.name-cell { font-weight: bold; }
        td.email-cell { text-align: center; }
        tr:nth-child(even) td { background: #f8fafc; }
      </style>
    </head>
    <body>
      <h1>${escapeHtml(activity.name)}</h1>
      <div class="subtitle">
        Liste des fournisseurs &mdash; ${new Date().toLocaleString('fr-FR')}
        &nbsp;|&nbsp; Total : <strong>${suppliers.length}</strong> fournisseur(s)
      </div>
      <table>
        <thead>
          <tr>
            <th>N°</th>
            <th>Entreprise</th>
            <th>Ville</th>
            <th>Email 1</th>
            <th>Email 2</th>
            <th>Email 3</th>
            <th>Téléphone</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
  triggerBlobDownload(blob, `fournisseurs_${activity.id}.doc`);
}

export function exportJsonBackup(activities: Activity[], store: SupplierStore): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    activities,
    store,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `sauvegarde_fournisseurs_${new Date().toISOString().slice(0, 10)}.json`);
}
