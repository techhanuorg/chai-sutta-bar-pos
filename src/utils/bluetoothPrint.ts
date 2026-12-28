import { Order } from '../types';

export function formatOrderNo(id: string): string {
  return id.replace(/^ORD-/, '#');
}

function padRight(str: string, len: number): string {
  return str.length >= len ? str.slice(0, len) : str + ' '.repeat(len - str.length);
}

function padLeft(str: string, len: number): string {
  return str.length >= len ? str.slice(0, len) : ' '.repeat(len - str.length) + str;
}

export function buildReceiptText(order: Partial<Order> & { items: Order['items']; total: number }, cols: 32 | 48 = 32): string {
  const line = '-'.repeat(cols);
  const istNow = new Date(order.createdAt || Date.now()).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'short',
    timeStyle: 'short',
  });

  const rows = order.items.map((i) => {
    const nameW = cols === 32 ? 14 : 26;
    const name = padRight(i.name, nameW);
    const qty = padLeft(String(i.qty), 3);
    const rate = padLeft(String(i.price), 6);
    const amt = padLeft(String(i.price * i.qty), cols === 32 ? 9 : 13);
    return `${name}${qty}${rate}${amt}`;
  });

  return [
    '        CHAI SUTTA BAR',
    '     Authentic Kulhad Chai',
    line,
    `Order: ${formatOrderNo(order.id || 'NEW')}   Token: #${order.tokenNumber || '-'}`,
    `Table: ${order.tableNumber || 'TAKEAWAY'}   ${istNow}`,
    `Cust: ${order.customerName || 'Guest'} (${order.customerPhone || ''})`,
    line,
    cols === 32 ? 'Item          Qty  Rate      Amt' : 'Item                      Qty  Rate          Amt',
    line,
    ...rows,
    line,
    `GRAND TOTAL:              ₹${order.total}`,
    `Payment: ${order.paymentMethod || 'CASH'} (${order.paymentStatus || 'PAID'})`,
    line,
    '     Thank you! Visit again.',
    '\n\n',
  ].join('\n');
}

export function buildKotText(order: Partial<Order> & { items: Order['items'] }, cols: 32 | 48 = 32): string {
  const line = '-'.repeat(cols);
  const istTime = new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  });

  const rows = order.items.map((i) => `${i.qty} x ${i.name}`);
  return [
    '*** KITCHEN ORDER TICKET (KOT) ***',
    line,
    `Token: #${order.tokenNumber || 'NEW'} | Table: ${order.tableNumber || 'TAKEAWAY'}`,
    `Time: ${istTime}`,
    line,
    ...rows,
    order.notes ? `Notes: ${order.notes}` : '',
    line,
    '\n\n',
  ]
    .filter(Boolean)
    .join('\n');
}

export function printBluetoothIntent(text: string, app: 'THERMER' | 'RAWBT' = 'THERMER') {
  if (app === 'RAWBT') {
    const b64 = btoa(unescape(encodeURIComponent(text)));
    window.location.href = `rawbt:base64,${b64}`;
    return;
  }
  window.location.href = `thermer://print?text=${encodeURIComponent(text)}`;
}

export function printBrowserThermal(text: string, widthMm: 58 | 80 = 58) {
  const win = window.open('', '_blank', 'width=360,height=600');
  if (!win) return;
  win.document.write(`
    <html>
      <head>
        <style>
          @page { margin: 0; }
          body {
            font-family: monospace;
            font-size: 12px;
            width: ${widthMm}mm;
            margin: 0;
            padding: 6px;
            white-space: pre-wrap;
          }
        </style>
      </head>
      <body>${text.replace(/</g, '&lt;')}</body>
      <script>window.print();</script>
    </html>
  `);
  win.document.close();
}

export async function shareOrCopyBill(text: string): Promise<'shared' | 'copied'> {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Chai Sutta Bar Bill', text });
      return 'shared';
    } catch {
      // fallback to clipboard
    }
  }
  await navigator.clipboard.writeText(text);
  return 'copied';
}
