import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  History,
  LogOut,
  RefreshCw,
  UtensilsCrossed,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { API_BASE, apiRequest, clearSession, getToken, setSession } from './api';

function playKitchenChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [660, 880, 1046].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.26);
    });
  } catch {
    // Audio playback may be blocked until first user interaction
  }
}

function formatElapsed(createdAt, nowMs) {
  const sec = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return { text: `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`, minutes: m };
}

function LoginScreen({ onLoggedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });
      setSession(data.token, data.refreshToken);
      onLoggedIn(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <ChefHat size={32} color="#d1a856" />
          <div>
            <h1>Jevan Kitchen Display</h1>
            <p style={{ margin: 0 }}>Authorized kitchen, manager, or owner sign-in</p>
          </div>
        </div>
        <div className="field">
          <label htmlFor="kds-user">Username or Email</label>
          <input id="kds-user" required autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="kds-pass">Password</label>
          <input id="kds-pass" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <div className="err">{error}</div>}
        <button className="btn btn-gold" style={{ width: '100%', marginTop: 14, padding: 12 }} disabled={loading} type="submit">
          {loading ? 'Signing in…' : 'Open Kitchen Display'}
        </button>
      </form>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [tab, setTab] = useState('active');
  const [station, setStation] = useState('all');
  const [stations, setStations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [soundOn, setSoundOn] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState('');
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  const loadData = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ status: tab, station });
      if (search.trim()) qs.set('search', search.trim());
      const [ordRes, stRes] = await Promise.all([
        apiRequest(`/api/kitchen/orders?${qs}`),
        apiRequest('/api/kitchen/stations'),
      ]);
      setOrders(ordRes.orders || []);
      setStations(stRes.stations || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [tab, station, search]);

  useEffect(() => {
    const onForceLogout = () => { setUser(null); };
    window.addEventListener('jevan:kds-logout', onForceLogout);
    if (!getToken()) { setAuthChecked(true); return () => window.removeEventListener('jevan:kds-logout', onForceLogout); }
    apiRequest('/api/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => clearSession())
      .finally(() => setAuthChecked(true));
    return () => window.removeEventListener('jevan:kds-logout', onForceLogout);
  }, []);

  useEffect(() => {
    if (!user) return;
    loadData();
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    const poll = setInterval(loadData, 15000);

    const socket = io(API_BASE, {
      auth: { token: getToken() },
      reconnection: true,
      reconnectionDelay: 1500,
    });
    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join:room', 'kitchen');
      loadData();
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('order:new', () => {
      if (soundRef.current) playKitchenChime();
      loadData();
    });
    socket.on('order:updated', () => loadData());

    return () => {
      clearInterval(tick);
      clearInterval(poll);
      socket.disconnect();
    };
  }, [user, loadData]);

  async function updateStatus(orderId, status, reason = '') {
    setBusyId(orderId);
    setError('');
    try {
      await apiRequest(`/api/kitchen/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason }),
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  async function togglePriority(order) {
    setBusyId(order._id);
    try {
      await apiRequest(`/api/kitchen/orders/${order._id}/priority`, {
        method: 'PATCH',
        body: JSON.stringify({ priority: order.priority === 'urgent' ? 'normal' : 'urgent' }),
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  async function handleLogout() {
    await apiRequest('/api/auth/logout', { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
    clearSession();
    setUser(null);
  }

  const counts = useMemo(() => {
    const c = { new: 0, accepted: 0, preparing: 0, ready: 0 };
    orders.forEach((o) => { if (c[o.status] !== undefined) c[o.status] += 1; });
    return c;
  }, [orders]);

  if (!authChecked) return <div className="login-wrap"><p>Checking session…</p></div>;
  if (!user) return <LoginScreen onLoggedIn={setUser} />;

  return (
    <div>
      <header className="topbar">
        <div className="brand">
          <ChefHat size={28} color="#d1a856" />
          <div>
            <h1>Jevan Kitchen Display</h1>
            <small>{user.displayName} · {user.role.toUpperCase()}</small>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className={`pill ${connected ? 'live' : 'off'}`}>
            {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
            {connected ? 'LIVE SYNC' : 'RECONNECTING'}
          </span>
          <button className="btn btn-ghost" onClick={() => setSoundOn((s) => !s)}>
            {soundOn ? <Bell size={15} /> : <BellOff size={15} />}
            {soundOn ? 'Sound On' : 'Muted'}
          </button>
          <button className="btn btn-ghost" onClick={loadData}><RefreshCw size={15} /> Refresh</button>
          <button className="btn btn-ghost" onClick={handleLogout}><LogOut size={15} /> Exit</button>
        </div>
      </header>

      <div className="toolbar">
        <div className="chips">
          <button className={`chip ${tab === 'active' ? 'active' : ''}`} onClick={() => setTab('active')}>
            <UtensilsCrossed size={12} style={{ verticalAlign: -2, marginRight: 5 }} />Active Tickets
          </button>
          <button className={`chip ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
            <History size={12} style={{ verticalAlign: -2, marginRight: 5 }} />Completed History
          </button>
          <button className={`chip ${station === 'all' ? 'active' : ''}`} onClick={() => setStation('all')}>All Stations</button>
          {stations.map((st) => (
            <button key={st.code} className={`chip ${station === st.code ? 'active' : ''}`} onClick={() => setStation(st.code)}>
              {st.name}
            </button>
          ))}
        </div>
        <input className="search" placeholder="Search KOT, table, guest…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {tab === 'active' && (
        <div className="stats">
          <div className="stat"><span style={{ color: '#ef4444' }}>●</span> New <strong>{counts.new}</strong></div>
          <div className="stat"><span style={{ color: '#3b82f6' }}>●</span> Accepted <strong>{counts.accepted}</strong></div>
          <div className="stat"><span style={{ color: '#f59e0b' }}>●</span> Preparing <strong>{counts.preparing}</strong></div>
          <div className="stat"><span style={{ color: '#22c55e' }}>●</span> Ready <strong>{counts.ready}</strong></div>
        </div>
      )}

      {error && <div style={{ padding: '10px 18px', color: '#fca5a5', fontSize: 13 }}>{error}</div>}

      <main className="grid">
        {orders.length === 0 ? (
          <div className="empty">
            <ChefHat size={42} style={{ opacity: 0.4 }} />
            <h3>{tab === 'active' ? 'Kitchen queue is clear' : 'No completed tickets yet'}</h3>
            <p>New orders from QR Menu, Captain App, and POS appear here automatically in real time.</p>
          </div>
        ) : (
          orders.map((order) => {
            const elapsed = formatElapsed(order.createdAt, nowMs);
            const timerClass = elapsed.minutes >= 20 ? 'late' : elapsed.minutes >= 12 ? 'warn' : '';
            const activeItems = (order.items || []).filter((i) => i.status !== 'cancelled');
            const isBusy = busyId === order._id;

            return (
              <article key={order._id} className={`ticket status-${order.status} ${order.priority === 'urgent' ? 'urgent' : ''}`}>
                <div className="ticket-head">
                  <div>
                    <h2>{order.tableId ? `Table ${order.tableId}` : order.orderType}</h2>
                    <div className="meta">
                      <strong>{order.kotNo}</strong> · {order.source}
                      {order.serverName ? ` · ${order.serverName}` : ''}
                    </div>
                    <div className="meta" style={{ marginTop: 4, textTransform: 'uppercase', fontWeight: 700, color: '#fde68a' }}>
                      {order.status}{order.priority === 'urgent' ? ' · URGENT' : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                    <div className={`timer ${timerClass}`}><Clock size={12} style={{ verticalAlign: -1, marginRight: 4 }} />{elapsed.text}</div>
                    {tab === 'active' && (
                      <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => togglePriority(order)} disabled={isBusy}>
                        <Flame size={12} color={order.priority === 'urgent' ? '#facc15' : '#bfa99b'} />
                        {order.priority === 'urgent' ? 'Normal' : 'Priority'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="ticket-items">
                  {activeItems.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className="item-row">
                      <div style={{ display: 'flex', gap: 8 }}>
                        <span className="item-qty">{item.quantity}×</span>
                        <div>
                          <div>
                            <span style={{ color: item.isVeg !== false ? '#4ade80' : '#f87171', marginRight: 6 }}>●</span>
                            <strong>{item.name}</strong>
                            {item.portion ? <span style={{ color: '#bfa99b', fontSize: 12 }}> ({item.portion})</span> : null}
                          </div>
                          {item.selectedVariation && <div className="item-note">Variant: {item.selectedVariation}</div>}
                          {Array.isArray(item.selectedAddons) && item.selectedAddons.length > 0 && (
                            <div className="item-note">+ {item.selectedAddons.join(', ')}</div>
                          )}
                          {item.notes && <div className="item-note">Note: {item.notes}</div>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {order.notes && (
                  <div className="order-note">
                    <AlertTriangle size={12} style={{ verticalAlign: -1, marginRight: 5 }} />
                    {order.notes}
                  </div>
                )}
                {order.rejectedReason && (
                  <div className="order-note" style={{ borderColor: '#ef4444', color: '#fecaca', background: 'rgba(153,27,27,0.35)' }}>
                    Rejected: {order.rejectedReason}
                  </div>
                )}

                {tab === 'active' && (
                  <div className="ticket-actions">
                    {order.status === 'new' && (
                      <button className="btn btn-blue" disabled={isBusy} onClick={() => updateStatus(order._id, 'accepted')}>Accept Order</button>
                    )}
                    {order.status === 'accepted' && (
                      <button className="btn btn-amber" disabled={isBusy} onClick={() => updateStatus(order._id, 'preparing')}>Start Preparing</button>
                    )}
                    {order.status === 'preparing' && (
                      <button className="btn btn-green" disabled={isBusy} onClick={() => updateStatus(order._id, 'ready')}>
                        <CheckCircle2 size={15} /> Mark Ready
                      </button>
                    )}
                    {order.status === 'ready' && (
                      <button className="btn btn-gold" disabled={isBusy} onClick={() => updateStatus(order._id, 'served')}>Mark Served</button>
                    )}
                    <button
                      className="btn btn-danger"
                      title="Reject order"
                      disabled={isBusy}
                      onClick={() => { setRejectTarget(order); setRejectReason(''); }}
                    >
                      <XCircle size={15} />
                    </button>
                  </div>
                )}
              </article>
            );
          })
        )}
      </main>

      {rejectTarget && (
        <div className="modal-bg">
          <div className="modal">
            <h3 style={{ marginTop: 0 }}>Reject {rejectTarget.kotNo}?</h3>
            <p style={{ fontSize: 13, color: '#bfa99b' }}>Provide a reason so the Captain and POS are alerted immediately.</p>
            <div className="field">
              <textarea rows={3} placeholder="e.g. Ingredient out of stock" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setRejectTarget(null)}>Cancel</button>
              <button
                className="btn btn-danger"
                disabled={!rejectReason.trim()}
                onClick={async () => {
                  const target = rejectTarget;
                  setRejectTarget(null);
                  await updateStatus(target._id, 'rejected', rejectReason.trim());
                }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
