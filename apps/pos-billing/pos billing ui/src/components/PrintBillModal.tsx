import React, { useState } from 'react';
import logoUrl from '../assets/logo.png';
import { X, Printer, Receipt } from 'lucide-react';
import { Table } from '../types/pos';
import { PrintSheetPortal } from './PrintSheetPortal';
import { apiRequest } from '../api';

interface PrintBillModalProps {
  table: Table | null;
  mode?: 'bill' | 'kot';
  onClose: () => void;
}

export const PrintBillModal: React.FC<PrintBillModalProps> = ({
  table,
  mode = 'bill',
  onClose,
}) => {
  if (!table) return null;

  const isKot = mode === 'kot';
  const subtotal = table.items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const taxable = Math.max(0, subtotal - (table.discount || 0));
  const cgst = taxable * 0.025;
  const sgst = taxable * 0.025;
  const grandTotal = Math.round(taxable + cgst + sgst);
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const [ipPrintStatus, setIpPrintStatus] = useState<string>('');
  const [sendingIp, setSendingIp] = useState<boolean>(false);

  const handlePrint = () => {
    window.print();
  };

  const handleIpPrint = async () => {
    setSendingIp(true);
    setIpPrintStatus('');
    try {
      const res = await apiRequest(`/api/tables/${encodeURIComponent(table.id)}/print`, {
        method: 'POST',
        body: JSON.stringify({ type: isKot ? 'kot' : 'bill' }),
      });
      setIpPrintStatus(`Sent to 80mm IP printer (${res.job?.printerIp}:${res.job?.printerPort}) — Status: ${res.job?.status?.toUpperCase()}`);
    } catch (err: any) {
      setIpPrintStatus(`IP Print error: ${err.message}. Use Browser Print or login first.`);
    } finally {
      setSendingIp(false);
    }
  };

  const renderSlip = (isForPrint: boolean) => (
    <div
      className={
        isForPrint
          ? 'w-full bg-white text-black font-mono text-[11px] leading-snug p-1 space-y-2'
          : 'border border-dashed border-stone-300 p-4 rounded-lg bg-[#fffdfa] shadow-inner space-y-3'
      }
    >
      {/* Header / Logo */}
      {isKot ? (
        <div className="text-center space-y-0.5 border-b border-dashed border-stone-400 pb-2">
          <span className="inline-block bg-stone-900 text-white text-[10px] font-black px-2 py-0.5 rounded tracking-widest uppercase">
            *** KITCHEN ORDER TICKET ***
          </span>
          <h4 className="text-lg font-black text-stone-900 pt-1">
            {table.kotNo || 'KOT-408'}
          </h4>
          <p className="text-[11px] font-bold text-stone-800">
            Table {table.id} ({table.zone})
          </p>
          <p className="text-[10px] text-stone-600">
            Order Type: <strong className="text-stone-900">{table.orderType || 'Dine In'}</strong>
          </p>
        </div>
      ) : (
        <div className="text-center space-y-0.5">
          <img
            src={logoUrl}
            alt="जेवण फॅमिली रेस्टॉरंट"
            className={`${isForPrint ? 'h-8' : 'h-10'} w-auto mx-auto object-contain mb-0.5`}
          />
          <p className="font-sans font-bold text-sm text-maroon-900">जेवण फॅमिली रेस्टॉरंट</p>
          <p className="text-[10px] text-stone-600">Pure Maharashtrian &amp; Multi-Cuisine Dining</p>
          <p className="text-[10px] text-stone-500">FC Road, Shivajinagar, Pune - 411005</p>
          <p className="text-[10px] text-stone-500">Tel: 07969 223344 • GSTIN: 27AABCT8192K1Z9</p>
          <p className="text-[10px] text-stone-500">FSSAI Lic: 11521034000412</p>
        </div>
      )}

      {!isKot && <div className="border-t border-dashed border-stone-400 my-1.5" />}

      {/* Bill / KOT Details */}
      <div className="grid grid-cols-2 text-[11px] gap-y-0.5">
        <div>
          <span className="text-stone-500">{isKot ? 'KOT No:' : 'Bill No:'}</span>{' '}
          <strong className="font-bold">
            {isKot ? table.kotNo || 'KOT-408' : table.billNo || 'B-1042'}
          </strong>
        </div>
        <div className="text-right">
          <span className="text-stone-500">Table:</span>{' '}
          <strong className="font-bold">
            {table.id} ({table.zone})
          </strong>
        </div>
        <div>
          <span className="text-stone-500">Date:</span> {dateStr}
        </div>
        <div className="text-right">
          <span className="text-stone-500">Time:</span> {timeStr}
        </div>
        {!isKot && (
          <div>
            <span className="text-stone-500">KOT No:</span> {table.kotNo || 'KOT-408'}
          </div>
        )}
        <div className={isKot ? 'col-span-2' : 'text-right'}>
          <span className="text-stone-500">Captain:</span> {table.serverName || 'Ramesh K.'}
        </div>
      </div>

      <div className="border-t border-dashed border-stone-400 my-1.5" />

      {/* Items Table */}
      <div>
        <div className="flex justify-between font-bold text-[11px] pb-1 border-b border-stone-300">
          {isKot ? (
            <>
              <span className="w-10 text-center">Qty</span>
              <span className="flex-1 pl-2">Dish / Item</span>
            </>
          ) : (
            <>
              <span className="w-1/2">Item</span>
              <span className="w-12 text-center">Qty</span>
              <span className="w-14 text-right">Rate</span>
              <span className="w-16 text-right">Amount</span>
            </>
          )}
        </div>

        <div className="divide-y divide-stone-100 py-0.5">
          {table.items.map((it) => (
            <div key={it.id} className="py-1">
              <div className="flex justify-between items-baseline text-[11px]">
                {isKot ? (
                  <>
                    <span className="w-10 text-center font-black text-maroon-900">
                      {it.quantity}×
                    </span>
                    <span className="flex-1 pl-2 font-sans font-bold text-stone-900">
                      {it.name}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-1/2 font-sans font-medium text-stone-800 pr-1">
                      {it.name}
                    </span>
                    <span className="w-12 text-center">{it.quantity}</span>
                    <span className="w-14 text-right">₹{it.price}</span>
                    <span className="w-16 text-right font-bold">
                      ₹{it.price * it.quantity}
                    </span>
                  </>
                )}
              </div>
              {(it.notes || it.customization) && (
                <div className={`${isKot ? 'pl-12' : 'pl-1'} text-[10px] text-rose-700 italic`}>
                  * {it.notes || it.customization}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-dashed border-stone-400 my-1.5" />

      {isKot ? (
        <div className="space-y-1 text-[10px] text-stone-600">
          <div className="flex justify-between">
            <span>Total Dishes: <strong>{table.items.length}</strong></span>
            <span>
              Total Qty:{' '}
              <strong>
                {table.items.reduce((s, it) => s + it.quantity, 0)} Units
              </strong>
            </span>
          </div>
          <p className="text-center font-bold text-stone-800 pt-1">
            *** FOR KITCHEN USE ONLY ***
          </p>
        </div>
      ) : (
        <>
          {/* Totals */}
          <div className="space-y-0.5 text-[11px]">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>CGST (2.5%):</span>
              <span>₹{cgst.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>SGST (2.5%):</span>
              <span>₹{sgst.toFixed(2)}</span>
            </div>
            <div className="border-t border-stone-800 pt-1 flex justify-between font-bold text-sm text-stone-900">
              <span>NET TOTAL:</span>
              <span>₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <div className="border-t border-dashed border-stone-400 my-1.5" />

          {/* UPI QR Code */}
          <div className="text-center space-y-0.5 pt-0.5">
            <div
              className={`${
                isForPrint ? 'w-16 h-16' : 'w-20 h-20'
              } mx-auto p-1 bg-white border border-stone-300 rounded flex items-center justify-center`}
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <rect width="100" height="100" fill="#fff" />
                <rect x="10" y="10" width="25" height="25" fill="#000" />
                <rect x="15" y="15" width="15" height="15" fill="#fff" />
                <rect x="18" y="18" width="9" height="9" fill="#000" />
                <rect x="65" y="10" width="25" height="25" fill="#000" />
                <rect x="70" y="15" width="15" height="15" fill="#fff" />
                <rect x="73" y="18" width="9" height="9" fill="#000" />
                <rect x="10" y="65" width="25" height="25" fill="#000" />
                <rect x="15" y="70" width="15" height="15" fill="#fff" />
                <rect x="18" y="73" width="9" height="9" fill="#000" />
                <rect x="42" y="20" width="8" height="16" fill="#000" />
                <rect x="52" y="32" width="6" height="8" fill="#000" />
                <rect x="42" y="45" width="16" height="16" fill="#000" />
                <rect x="65" y="55" width="20" height="8" fill="#000" />
                <rect x="45" y="72" width="12" height="18" fill="#000" />
                <rect x="70" y="72" width="18" height="14" fill="#000" />
              </svg>
            </div>
            <p className="text-[10px] text-stone-500 font-sans">
              Scan with GPay / PhonePe / Paytm
            </p>
            <p className="font-marathi font-bold text-xs text-maroon-900 pt-0.5">
              धन्यवाद! पुन्हा अवश्य या!
            </p>
          </div>
        </>
      )}
    </div>
  );

  return (
    <>
      <PrintSheetPortal>{renderSlip(true)}</PrintSheetPortal>

      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-stone-900/60 backdrop-blur-sm animate-in fade-in duration-150">
        <div className="bg-[#f7f4ed] w-full max-w-md rounded-2xl shadow-2xl border border-[#ded5c2] flex flex-col overflow-hidden">
          {/* Modal Header */}
          <div className="bg-[#ede8dd] px-4 py-3 border-b border-[#ded5c2] flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isKot ? (
                <Printer className="w-4 h-4 text-[#731b21]" />
              ) : (
                <Receipt className="w-4 h-4 text-[#731b21]" />
              )}
              <h3 className="font-roman font-bold text-sm text-maroon-950">
                {isKot
                  ? `Kitchen KOT Preview (Table ${table.id})`
                  : `Tax Invoice / Bill Preview (Table ${table.id})`}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-stone-200/70 text-stone-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Thermal Slip Preview */}
          <div className="p-5 bg-white overflow-y-auto max-h-[70vh] font-mono text-xs text-stone-900 select-all">
            {renderSlip(false)}
          </div>

          {/* Modal Action Buttons */}
          {ipPrintStatus && (
            <div className="px-4 py-2 text-[11px] font-semibold bg-amber-50 border-t border-amber-200 text-maroon-900">
              {ipPrintStatus}
            </div>
          )}
          <div className="bg-[#ede8dd] px-4 py-3 border-t border-[#ded5c2] flex flex-wrap items-center justify-end gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg border border-[#ded5c2] bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={handleIpPrint}
              disabled={sendingIp}
              className="px-3.5 py-1.5 rounded-lg border border-[#731b21]/30 bg-amber-100 hover:bg-amber-200 text-xs font-bold text-[#731b21] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{sendingIp ? 'Sending…' : isKot ? '80mm IP KOT Print' : '80mm IP Bill Print'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="btn-premium-maroon px-4 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-white" />
              <span>{isKot ? 'Browser Print KOT' : 'Browser Print Bill'}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
