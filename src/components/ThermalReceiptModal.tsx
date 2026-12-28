import { useState } from 'react';
import { Bluetooth, Printer, Share2, X } from 'lucide-react';
import { Order } from '../types';
import {
  buildReceiptText,
  printBluetoothIntent,
  printBrowserThermal,
  shareOrCopyBill,
} from '../utils/bluetoothPrint';

interface Props {
  order: Order;
  onClose: () => void;
}

export default function ThermalReceiptModal({ order, onClose }: Props) {
  const [widthMm, setWidthMm] = useState<58 | 80>(58);
  const [copiedMsg, setCopiedMsg] = useState('');

  const text = buildReceiptText(order, widthMm === 58 ? 32 : 48);

  const handleShare = async () => {
    const res = await shareOrCopyBill(text);
    setCopiedMsg(res === 'shared' ? 'Shared!' : 'Bill copied to clipboard!');
    setTimeout(() => setCopiedMsg(''), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3E6ED] pb-3">
          <h3 className="text-sm font-extrabold">Thermal Bill Receipt</h3>
          <button onClick={onClose}>
            <X className="h-4 w-4 text-slate-500" />
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          {([58, 80] as const).map((w) => (
            <button
              key={w}
              onClick={() => setWidthMm(w)}
              className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                widthMm === w ? 'bg-[#141824] text-white' : 'border border-[#E3E6ED] text-slate-600'
              }`}
            >
              {w}mm Paper
            </button>
          ))}
        </div>

        <pre className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-[#E3E6ED] bg-[#F5F7FA] p-3 font-mono text-[11px] leading-relaxed text-[#141824]">
          {text}
        </pre>

        {copiedMsg && (
          <p className="mt-2 text-center text-xs font-bold text-emerald-600">{copiedMsg}</p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => printBluetoothIntent(text, 'THERMER')}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#6E56CF] py-2.5 text-xs font-bold text-white"
          >
            <Bluetooth className="h-3.5 w-3.5" /> Thermer Print
          </button>
          <button
            onClick={() => printBluetoothIntent(text, 'RAWBT')}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#C26D2D] py-2.5 text-xs font-bold text-white"
          >
            <Bluetooth className="h-3.5 w-3.5" /> RawBT Print
          </button>
          <button
            onClick={() => printBrowserThermal(text, widthMm)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E3E6ED] py-2.5 text-xs font-semibold"
          >
            <Printer className="h-3.5 w-3.5" /> Desktop Print
          </button>
          <button
            onClick={handleShare}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E3E6ED] py-2.5 text-xs font-semibold"
          >
            <Share2 className="h-3.5 w-3.5" /> Share / Copy
          </button>
        </div>
      </div>
    </div>
  );
}
