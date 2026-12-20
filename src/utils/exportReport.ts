import { Transaction } from '../types';
import { formatIsoDateDisplay } from '../components/PocketfyCalendarModal';

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates a valid, self-contained PDF-1.4 document with Pocketfy's transaction history.
 */
export function buildTransactionsPdfBlob(
  transactions: Transaction[],
  currencyCode = 'BDT'
): Blob {
  const lines: string[] = [];
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  lines.push('POCKETFY - TRANSACTION HISTORY REPORT');
  lines.push(`Generated: ${new Date().toISOString().slice(0, 10)}`);
  lines.push(
    `Total Income: +${totalIncome.toLocaleString('en-US')} ${currencyCode}   |   Total Expense: -${totalExpense.toLocaleString('en-US')} ${currencyCode}`
  );
  lines.push(
    '--------------------------------------------------------------------------------'
  );
  lines.push('DATE          TYPE       CATEGORY         WALLET           AMOUNT & TITLE');
  lines.push(
    '--------------------------------------------------------------------------------'
  );

  const maxRows = Math.min(transactions.length, 42);
  for (let i = 0; i < maxRows; i++) {
    const tx = transactions[i];
    const d = formatIsoDateDisplay(tx.date).padEnd(13, ' ').slice(0, 13);
    const type = tx.type.toUpperCase().padEnd(10, ' ').slice(0, 10);
    const cat = (tx.categoryName || '-').padEnd(16, ' ').slice(0, 16);
    const wal = (tx.walletName || '-').padEnd(16, ' ').slice(0, 16);
    const sign = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '';
    const amt = `${sign}${tx.amount.toLocaleString('en-US')} ${currencyCode}`;
    const title = (tx.title || '').slice(0, 24);
    lines.push(`${d} ${type} ${cat} ${wal} ${amt} (${title})`);
  }

  if (transactions.length > maxRows) {
    lines.push(
      `... and ${transactions.length - maxRows} more transaction(s) in full archive.`
    );
  }

  const contentCommands: string[] = ['BT', '/F1 9 Tf', '36 800 Td', '14 TL'];
  lines.forEach((line, idx) => {
    const safe = escapePdfText(line);
    if (idx === 0) {
      contentCommands.push(`(${safe}) Tj`);
    } else {
      contentCommands.push(`T* (${safe}) Tj`);
    }
  });
  contentCommands.push('ET');
  const streamData = contentCommands.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
    `5 0 obj\n<< /Length ${streamData.length} >>\nstream\n${streamData}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function buildTransactionsExcelBlob(transactions: Transaction[]): Blob {
  const escapeXml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const rowsHtml = transactions
    .map(
      (tx) =>
        `<tr>
          <td>${escapeXml(formatIsoDateDisplay(tx.date))}</td>
          <td>${escapeXml(tx.time || '')}</td>
          <td>${escapeXml(tx.title)}</td>
          <td>${escapeXml(tx.categoryName)}</td>
          <td>${escapeXml(tx.walletName)}</td>
          <td>${escapeXml(tx.type.toUpperCase())}</td>
          <td>${tx.amount}</td>
          <td>${escapeXml(tx.note || '')}</td>
        </tr>`
    )
    .join('\n');

  const content = `\uFEFF<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
  <head><meta charset="UTF-8"></head>
  <body>
    <table border="1">
      <thead>
        <tr style="font-weight:bold;background:#171717;color:#ffffff;">
          <th>Date</th>
          <th>Time</th>
          <th>Title</th>
          <th>Category</th>
          <th>Wallet</th>
          <th>Type</th>
          <th>Amount</th>
          <th>Note</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
  </body>
</html>`;

  return new Blob([content], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
}

export function buildTransactionsCsvBlob(transactions: Transaction[]): Blob {
  const headers = [
    'Date',
    'Time',
    'Title',
    'Category',
    'Wallet',
    'Type',
    'Amount',
    'Note',
  ];
  const rows = transactions.map((tx) => [
    `"${formatIsoDateDisplay(tx.date)}"`,
    `"${(tx.time || '').replace(/"/g, '""')}"`,
    `"${tx.title.replace(/"/g, '""')}"`,
    `"${tx.categoryName.replace(/"/g, '""')}"`,
    `"${tx.walletName.replace(/"/g, '""')}"`,
    `"${tx.type}"`,
    String(tx.amount),
    `"${(tx.note || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent =
    '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  return new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
}
