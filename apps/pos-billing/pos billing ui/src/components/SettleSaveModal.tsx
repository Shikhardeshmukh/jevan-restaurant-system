import React, { useState, useEffect } from 'react';
import { X, CreditCard, User, Phone, MapPin, Banknote, Check, QrCode, Wallet, Landmark } from 'lucide-react';
import { Table } from '../types/pos';

const OTHER_PAYMENT_METHODS = [
  { id: 'Online / UPI', label: 'Online / UPI', icon: 'upi' },
  { id: 'Google Pay', label: 'Google Pay', icon: 'upi' },
  { id: 'PhonePe', label: 'PhonePe', icon: 'upi' },
  { id: 'Paytm', label: 'Paytm', icon: 'upi' },
  { id: 'Wallets', label: 'Wallets', icon: 'wallet' },
  { id: 'Net Banking / Bank Transfer', label: 'Bank Transfer', icon: 'bank' },
  { id: 'Cheque / Sodexo', label: 'Cheque / Voucher', icon: 'bank' },
] as const;

interface SettleSaveModalProps {
  table: Table | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenDuePayment?: (table: Table) => void;
  onOpenPartPayment?: (table: Table) => void;
  onConfirmSettle: (
    table: Table,
    settleData: {
      paymentType: 'Cash' | 'Card' | 'Due' | 'Other' | 'Part';
      otherMethod?: string;
      referenceNo?: string;
      customerPaid: number;
      returnAmount: number;
      tip: number;
      settlementAmount: number;
      dueInfo?: {
        name: string;
        phone: string;
        location: string;
      };
    }
  ) => void;
}

export const SettleSaveModal: React.FC<SettleSaveModalProps> = ({
  table,
  isOpen,
  onClose,
  onOpenDuePayment,
  onOpenPartPayment,
  onConfirmSettle,
}) => {
  const totalAmount = table?.amount || 0;
  const [paymentType, setPaymentType] = useState<'Cash' | 'Card' | 'Due' | 'Other' | 'Part'>('Cash');
  const [otherMethod, setOtherMethod] = useState<string>('Online / UPI');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [customerPaid, setCustomerPaid] = useState<string>(totalAmount.toString());
  const [tip, setTip] = useState<string>('0');
  const [settlementAmount, setSettlementAmount] = useState<string>(totalAmount.toString());

  // Due payment fields
  const [dueName, setDueName] = useState<string>(table?.customerName || '');
  const [duePhone, setDuePhone] = useState<string>(table?.customerPhone || '');
  const [dueLocation, setDueLocation] = useState<string>(table?.customerLocation || '');

  useEffect(() => {
    if (isOpen && table) {
      const amt = table.amount || 0;
      setPaymentType('Cash');
      setOtherMethod('Online / UPI');
      setReferenceNo('');
      setCustomerPaid(amt.toString());
      setSettlementAmount(amt.toString());
      setTip('0');
      setDueName(table.customerName || '');
      setDuePhone(table.customerPhone || '');
      setDueLocation(table.customerLocation || '');
    }
  }, [isOpen, table]);

  if (!isOpen || !table) return null;

  const paidNum = parseFloat(customerPaid) || 0;
  const settleNum = parseFloat(settlementAmount) || totalAmount;
  const tipNum = parseFloat(tip) || 0;
  const returnToCustomer = Math.max(0, paidNum - settleNum - tipNum);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (paymentType === 'Due') {
      if (!dueName.trim() || !duePhone.trim()) {
        alert('Please enter customer Full Name and Mobile No. for Due Payment');
        return;
      }
    }

    onConfirmSettle(table, {
      paymentType,
      otherMethod: paymentType === 'Other' ? otherMethod : undefined,
      referenceNo: paymentType === 'Other' && referenceNo.trim() ? referenceNo.trim() : undefined,
      customerPaid: paidNum,
      returnAmount: returnToCustomer,
      tip: tipNum,
      settlementAmount: settleNum,
      dueInfo:
        paymentType === 'Due'
          ? {
              name: dueName,
              phone: duePhone,
              location: dueLocation,
            }
          : undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs select-none animate-fadeIn">
      <div className="bg-[#f7f4ed] w-full max-w-lg max-h-[92vh] rounded-2xl shadow-2xl border border-[#ded5c2] overflow-hidden flex flex-col animate-scaleUp">
        {/* Header */}
        <div className="bg-[#ede8dd] px-5 py-3.5 border-b border-[#ded5c2] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#731b21] border border-[#c59b27]/45 text-amber-200 flex items-center justify-center shadow-2xs">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-roman font-bold text-base text-maroon-950">
                Settle &amp; Save • Table {table.id}
              </h3>
              <p className="text-[11px] text-stone-600 font-medium">
                {table.zone} Zone {table.billNo ? `• Bill ${table.billNo}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-white border border-[#ded5c2] font-mono font-bold text-xs text-[#731b21]">
              ₹{totalAmount.toFixed(2)}
            </span>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-600 hover:text-maroon-950 rounded-lg bg-white hover:bg-stone-50 border border-[#ded5c2] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs sm:text-sm overflow-y-auto flex-1">
          {/* Payment Type Selector Pills */}
          <div className="bg-white rounded-xl border border-[#ded5c2] p-3.5 space-y-2.5 shadow-2xs">
            <label className="font-extrabold uppercase tracking-wider text-[11px] text-maroon-900 block">
              Payment Type
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {(['Cash', 'Card', 'Due', 'Other', 'Part'] as const).map((type) => {
                const isSelected = paymentType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      if (type === 'Due' && onOpenDuePayment) {
                        onOpenDuePayment(table);
                        return;
                      }
                      if (type === 'Part' && onOpenPartPayment) {
                        onOpenPartPayment(table);
                        return;
                      }
                      setPaymentType(type);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#731b21] border-[#731b21] text-[#fdfaf6] shadow-2xs'
                        : 'bg-[#fdfaf6] border-[#ded5c2] text-stone-700 hover:border-maroon-300'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Remaining Payment Methods (shown when Other is selected) */}
          {paymentType === 'Other' && (
            <div className="bg-[#fdfaf6] border border-[#ded5c2] rounded-xl p-3.5 space-y-2.5 animate-fadeIn">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-maroon-900 flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-[#731b21]" />
                  <span>Select Other Payment Method</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                  {otherMethod}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {OTHER_PAYMENT_METHODS.map((m) => {
                  const isActive = otherMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setOtherMethod(m.id)}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#731b21] border-[#731b21] text-[#fdfaf6] shadow-2xs'
                          : 'bg-white border-[#ded5c2] text-stone-700 hover:border-maroon-300'
                      }`}
                    >
                      {m.icon === 'upi' ? (
                        <QrCode className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-amber-200' : 'text-[#731b21]'}`} />
                      ) : m.icon === 'wallet' ? (
                        <Wallet className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-amber-200' : 'text-[#731b21]'}`} />
                      ) : (
                        <Landmark className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-amber-200' : 'text-[#731b21]'}`} />
                      )}
                      <span className="truncate">{m.label}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-600 uppercase block mb-1">
                  Transaction / Reference No. (Optional)
                </label>
                <input
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  placeholder="e.g. UPI Ref / Txn ID / Cheque No."
                  className="w-full px-3 py-1.5 bg-white border border-[#ded5c2] rounded-lg text-xs font-mono focus:outline-none focus:border-[#731b21]"
                />
              </div>
            </div>
          )}

          {/* Due Payment Fields */}
          {paymentType === 'Due' && (
            <div className="bg-[#fdfaf6] border border-[#ded5c2] rounded-xl p-3.5 space-y-2.5 animate-fadeIn">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-maroon-900 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#731b21]" />
                <span>Customer Due Details (Required)</span>
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-600 uppercase block mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    required
                    value={dueName}
                    onChange={(e) => setDueName(e.target.value)}
                    placeholder="Enter customer full name"
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#ded5c2] rounded-lg text-xs focus:outline-none focus:border-[#731b21]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-stone-600 uppercase block mb-1">
                    Mobile No. *
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
                    <input
                      type="tel"
                      required
                      value={duePhone}
                      onChange={(e) => setDuePhone(e.target.value)}
                      placeholder="10-digit mobile"
                      className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#ded5c2] rounded-lg text-xs font-mono focus:outline-none focus:border-[#731b21]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-stone-600 uppercase block mb-1">
                    Location / Area
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={dueLocation}
                      onChange={(e) => setDueLocation(e.target.value)}
                      placeholder="e.g. MG Road, Pune"
                      className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#ded5c2] rounded-lg text-xs focus:outline-none focus:border-[#731b21]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Settlement Amounts Card */}
          <div className="bg-white rounded-xl border border-[#ded5c2] p-4 space-y-3 shadow-2xs">
            {paymentType === 'Cash' && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
                <span className="text-[11px] font-bold text-stone-500 flex items-center gap-1">
                  <Banknote className="w-3.5 h-3.5 text-[#731b21]" />
                  <span>Quick Tender:</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: 'Exact', val: settleNum },
                    { label: '₹500', val: 500 },
                    { label: '₹1000', val: 1000 },
                    { label: '₹2000', val: 2000 },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setCustomerPaid(chip.val.toString())}
                      className="px-2.5 py-1 rounded-md bg-[#f7f4ed] hover:bg-[#ede8dd] border border-[#ded5c2] text-[11px] font-mono font-bold text-maroon-900 cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <label className="font-semibold text-stone-700 text-xs sm:text-sm">
                Customer Paid
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={customerPaid}
                onChange={(e) => setCustomerPaid(e.target.value)}
                className="w-44 px-3 py-1.5 bg-[#fdfaf6] border border-[#ded5c2] rounded-lg font-mono font-bold text-right text-stone-900 focus:outline-none focus:border-[#731b21]"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="font-semibold text-stone-700 text-xs sm:text-sm">
                Return to Customer
              </label>
              <span className="font-mono font-bold text-[#731b21] bg-rose-50 border border-rose-200 rounded-lg text-sm text-right w-44 px-3 py-1">
                ₹{returnToCustomer.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="font-semibold text-stone-700 text-xs sm:text-sm">
                Tip
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={tip}
                onChange={(e) => setTip(e.target.value)}
                className="w-44 px-3 py-1.5 bg-[#fdfaf6] border border-[#ded5c2] rounded-lg font-mono font-bold text-right text-stone-900 focus:outline-none focus:border-[#731b21]"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-stone-100">
              <label className="font-bold text-maroon-950 text-xs sm:text-sm">
                Settlement Amount
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={settlementAmount}
                onChange={(e) => setSettlementAmount(e.target.value)}
                className="w-44 px-3 py-1.5 bg-white border border-[#731b21]/50 rounded-lg font-mono font-bold text-right text-maroon-950 focus:outline-none focus:border-[#731b21]"
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="btn-premium-secondary px-4 py-2 rounded-lg font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-premium-maroon px-5 py-2 rounded-lg font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Settle &amp; Save</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
