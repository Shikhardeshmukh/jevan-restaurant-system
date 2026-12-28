import React, { useEffect, useState } from 'react';
import { Receipt, RefreshCw, X, CheckCircle2, Clock, ChefHat, Utensils } from 'lucide-react';
import { apiRequest } from './api';

const STEPS = ['new', 'accepted', 'preparing', 'ready', 'served'];
const STEP_LABELS = { new: 'Placed', accepted: 'Accepted', preparing: 'Cooking', ready: 'Ready', served: 'Served' };

export default function OrderTrackerModal({ open, onClose, tableId, qrToken, onNotify }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [requestingBill, setRequestingBill] = useState(false);
  const [error, setError] = useState('');

  async function refresh() {
    if (!tableId || !qrToken) {
      setError('Scan the QR code on your table to track live orders and view your bill.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest(`/api/qr/orders?table=${encodeURIComponent(tableId)}&token=${encodeURIComponent(qrToken)}`);
      setData(res);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    refresh();
    const timer = setInterval(refresh, 6000);
    return () => clearInterval(timer);
  }, [open, tableId, qrToken]);

  async function handleRequestBill() {
    setRequestingBill(true);
    try {
      await apiRequest('/api/qr/request-bill', {
        method: 'POST',
        body: JSON.stringify({ tableId, token: qrToken }),
      });
      onNotify?.({ title: 'Bill Requested', message: `Staff notified to bring the bill for Table ${tableId}.`, type: 'success' });
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setRequestingBill(false);
    }
  }

  if (!open) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1200, background: 'rgba(20,12,10,0.62)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 480, maxHeight: '86vh', overflowY: 'auto', background: '#fffdf9', borderRadius: '22px 22px 0 0', padding: '18px 18px 28px', color: '#261b18', boxShadow: '0 -12px 40px rgba(0,0,0,0.28)' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, color: '#781713' }}>Table {tableId} · Live Orders</h3>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b5b52' }}>Updates automatically from the kitchen</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={refresh} style={{ border: '1px solid #e4d7cb', background: '#fff', borderRadius: 10, padding: '6px 8px', cursor: 'pointer' }} aria-label="Refresh">
              <RefreshCw size={15} />
            </button>
            <button type="button" onClick={onClose} style={{ border: '1px solid #e4d7cb', background: '#fff', borderRadius: 10, padding: '6px 8px', cursor: 'pointer' }} aria-label="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        {error && <div style={{ padding: 10, borderRadius: 10, background: '#fef2f2', color: '#991b1b', fontSize: 13, marginBottom: 12 }}>{error}</div>}
        {loading && !data && <p style={{ fontSize: 13, color: '#6b5b52' }}>Loading your table orders…</p>}

        {data && (!data.orders || data.orders.length === 0) && (
          <div style={{ textAlign: 'center', padding: '26px 12px', color: '#6b5b52', fontSize: 13 }}>
            <Utensils size={28} style={{ opacity: 0.45, marginBottom: 8 }} />
            <p style={{ margin: 0 }}>No active orders for Table {tableId} yet.</p>
          </div>
        )}

        {data?.orders?.map((order) => {
          const stepIdx = STEPS.indexOf(order.status);
          return (
            <div key={order._id} style={{ border: '1px solid #e4d7cb', borderRadius: 14, padding: 12, marginBottom: 12, background: '#fff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 14, color: '#781713' }}>{order.kotNo}</strong>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 999, background: order.status === 'ready' ? '#e6f4e5' : '#fdf3e3', color: order.status === 'ready' ? '#1b7e3d' : '#941f1b', textTransform: 'uppercase' }}>
                  {STEP_LABELS[order.status] || order.status}
                </span>
              </div>

              {order.status !== 'rejected' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4, marginBottom: 10 }}>
                  {STEPS.map((st, idx) => {
                    const done = stepIdx >= idx;
                    return (
                      <div key={st} style={{ textAlign: 'center' }}>
                        <div style={{ height: 5, borderRadius: 4, background: done ? '#1b7e3d' : '#ece1d5', marginBottom: 3 }} />
                        <span style={{ fontSize: 10, color: done ? '#1b7e3d' : '#8b7b70', fontWeight: done ? 700 : 500 }}>{STEP_LABELS[st]}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ fontSize: 12, color: '#991b1b', background: '#fef2f2', padding: 8, borderRadius: 8, marginBottom: 8 }}>
                  Rejected by kitchen: {order.rejectedReason || 'Item unavailable'}
                </div>
              )}

              <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 13 }}>
                {(order.items || []).filter((i) => i.status !== 'cancelled').map((it, i) => (
                  <li key={`${it.name}-${i}`} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px dashed #ece1d5' }}>
                    <span>{it.quantity}× {it.name}{it.portion ? ` (${it.portion})` : ''}</span>
                    <strong>₹{it.lineTotal ?? it.unitPrice * it.quantity}</strong>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}

        {data?.billSummary && data.orders?.length > 0 && (
          <div style={{ background: '#f7f1e8', borderRadius: 14, padding: 14, marginTop: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><span>Subtotal</span><span>₹{data.billSummary.subtotal}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><span>CGST ({data.billSummary.cgstRate}%)</span><span>₹{data.billSummary.cgst}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}><span>SGST ({data.billSummary.sgstRate}%)</span><span>₹{data.billSummary.sgst}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 800, borderTop: '1px solid #d6cbbd', paddingTop: 6, color: '#781713' }}>
              <span>Total Bill</span><span>₹{data.billSummary.grandTotal}</span>
            </div>
            <button
              type="button"
              disabled={requestingBill}
              onClick={handleRequestBill}
              style={{ marginTop: 12, width: '100%', padding: '12px 14px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#a52822,#781713)', color: '#fff', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}
            >
              <Receipt size={16} /> {requestingBill ? 'Requesting…' : 'Request Bill'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
