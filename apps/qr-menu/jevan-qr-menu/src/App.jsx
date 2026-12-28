import { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { Search, Plus, Minus, X, Eye, ShoppingBag, ArrowRight, Check, ChevronRight, ConciergeBell, GlassWater, Receipt, Utensils, Sparkles, Clock } from 'lucide-react';
import logo from './assets/jevan-logo.png';
import OrderTrackerModal from './OrderTrackerModal';
import { apiRequest, getTableContextFromUrl, requestBrowserLocation } from './api';

/* ── Waiter Call Request Options ── */
const WAITER_REQUEST_OPTIONS = [
  { id: 'assistance', label: 'Call Server', icon: ConciergeBell, desc: 'General assistance at your table' },
  { id: 'water', label: 'Drinking Water', icon: GlassWater, desc: 'Chilled / regular water refill' },
  { id: 'bill', label: 'Request Bill', icon: Receipt, desc: 'Bill check & payment method' },
  { id: 'cutlery', label: 'Extra Cutlery', icon: Utensils, desc: 'Forks, spoons & extra plates' },
  { id: 'clean', label: 'Clear Table', icon: Sparkles, desc: 'Clear dishes & fresh napkins' },
];

/* ── Pleasant luxury concierge chime synthesizer ── */
const playChime = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();

    // Primary crystal chime tone
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1174.66, ctx.currentTime); // D6
    gain1.gain.setValueAtTime(0.2, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.85);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start();
    osc1.stop(ctx.currentTime + 0.85);

    // Harmonic sparkle
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(2349.32, ctx.currentTime); // D7
    gain2.gain.setValueAtTime(0.08, ctx.currentTime);
    gain2.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start();
    osc2.stop(ctx.currentTime + 0.5);
  } catch {
    // Graceful fallback if audio is not permitted
  }
};

/* ── Emoji icons for categories ── */
const categoryIcons = {
  All: '🍽️',
  'Main Course': '🍛',
  Breads: '🫓',
  Rice: '🍚',
  Starters: '🥘',
  Drinks: '🥤',
  Desserts: '🍮',
};

const categories = ['All', 'Main Course', 'Breads', 'Rice', 'Starters', 'Drinks', 'Desserts'];

const menuItems = [
  {
    id: 1,
    name: 'Paneer Butter Masala',
    description: 'A rich, creamy tomato-based curry with soft cubes of paneer, simmered with butter and aromatic spices.',
    price: 280,
    halfPrice: 160,
    category: 'Main Course',
    veg: true,
    popular: true,
    image: 'photo-1631452180519-c014fe946bc7',
    tag: 'Bestseller',
    rating: '4.8',
    weight: 'Full Plate (Serves 2)',
    halfWeight: 'Half Plate (Serves 1)',
    badges: ['Paneer', 'Creamy', 'Bestseller'],
    components: ['Cottage Cheese Cubes', 'Tomato Cashew Gravy', 'Butter Tempering', 'Aromatic Spice Mix'],
  },
  {
    id: 2,
    name: 'Butter Naan',
    description: 'Soft, fluffy tandoor-baked bread brushed with melted butter. Perfect companion for any gravy.',
    price: 80,
    halfPrice: 45,
    category: 'Breads',
    veg: true,
    popular: true,
    image: 'photo-1601050690597-df0568f70950',
    tag: 'Guest Fav',
    rating: '4.7',
    weight: '2 Pcs (Full)',
    halfWeight: '1 Pc (Half)',
    badges: ['Tandoor', 'Buttered', 'Fresh Baked'],
    components: ['Refined Flour Dough', 'Butter Glaze', 'Tandoor Baked'],
  },
  {
    id: 3,
    name: 'Veg Biryani',
    description: 'Fragrant basmati rice layered with seasonal vegetables, whole spices, saffron, and fried onions.',
    price: 260,
    halfPrice: 150,
    category: 'Rice',
    veg: true,
    popular: true,
    image: 'photo-1563379091339-03246963d96c',
    tag: "Chef's Pick",
    rating: '4.6',
    weight: 'Full Plate',
    halfWeight: 'Half Plate',
    badges: ['Basmati', 'Dum Style', "Chef's Pick"],
    components: ['Aged Basmati Rice', 'Mixed Vegetables', 'Saffron Strands', 'Crispy Fried Onions', 'Whole Spice Potli'],
  },
  {
    id: 4,
    name: 'Dal Tadka',
    description: 'Yellow lentils slow-cooked and tempered with garlic, cumin, and ghee. A comforting classic.',
    price: 190,
    halfPrice: 110,
    category: 'Main Course',
    veg: true,
    popular: false,
    image: 'photo-1546833999-b9f581a1996d',
    rating: '4.6',
    weight: 'Full Plate',
    halfWeight: 'Half Plate',
    badges: ['Lentils', 'Ghee Tadka', 'Protein Rich'],
    components: ['Yellow Lentils', 'Ghee Tempering', 'Cumin & Garlic', 'Fresh Coriander'],
  },
  {
    id: 5,
    name: 'Paneer Tikka',
    description: 'Smoky char-grilled paneer cubes marinated in spiced yogurt with bell peppers and onions.',
    price: 240,
    halfPrice: 140,
    category: 'Starters',
    veg: true,
    popular: true,
    image: 'photo-1567188040759-fb8a883dc6d8',
    tag: 'Spicy',
    rating: '4.7',
    weight: '8 Pcs (Full)',
    halfWeight: '4 Pcs (Half)',
    badges: ['Tandoor', 'Spiced', 'Crowd Fav'],
    components: ['Paneer Cubes', 'Yogurt Marinade', 'Bell Peppers', 'Onion Rings', 'Char-grill Finish'],
  },
  {
    id: 6,
    name: 'Masala Chaas',
    description: 'Chilled, spiced buttermilk blended with roasted cumin, fresh mint, and a touch of rock salt.',
    price: 60,
    halfPrice: 35,
    category: 'Drinks',
    veg: true,
    popular: false,
    image: 'photo-1556679343-c7306c1976bc',
    rating: '4.5',
    weight: '300ml (Full)',
    halfWeight: '180ml (Half)',
    badges: ['Refreshing', 'Probiotic', 'Chilled'],
    components: ['Fresh Buttermilk', 'Roasted Cumin', 'Mint Leaves', 'Rock Salt'],
  },
  {
    id: 7,
    name: 'Gulab Jamun',
    description: 'Warm golden khoya dumplings soaked in fragrant rose-cardamom sugar syrup. Melts in your mouth.',
    price: 110,
    halfPrice: 60,
    category: 'Desserts',
    veg: true,
    popular: true,
    image: 'photo-1666190092159-4d6e4f4b0b0d',
    rating: '4.8',
    weight: '4 Pcs (Full)',
    halfWeight: '2 Pcs (Half)',
    badges: ['Classic', 'Rose Syrup', 'Warm Served'],
    components: ['Khoya Dumplings', 'Rose Water Syrup', 'Cardamom', 'Saffron'],
  },
  {
    id: 8,
    name: 'Chicken Tikka',
    description: 'Succulent char-grilled chicken pieces marinated in a bold blend of yogurt, chili, and spices.',
    price: 290,
    halfPrice: 170,
    category: 'Starters',
    veg: false,
    popular: false,
    image: 'photo-1599487488170-d11ec9c172f0',
    rating: '4.7',
    weight: '8 Pcs (Full)',
    halfWeight: '4 Pcs (Half)',
    badges: ['180g Chicken', 'Smoky', 'High Protein'],
    components: ['Chicken Thigh', 'Yogurt Marinade', 'Tandoor Charred', 'Mint Chutney', 'Lemon Wedge'],
  },
  {
    id: 9,
    name: 'Garlic Naan',
    description: 'Tandoor-baked naan topped with minced garlic, coriander, and brushed with butter.',
    price: 90,
    halfPrice: 50,
    category: 'Breads',
    veg: true,
    popular: false,
    image: 'photo-1601050690597-df0568f70950',
    rating: '4.6',
    weight: '2 Pcs (Full)',
    halfWeight: '1 Pc (Half)',
    badges: ['Garlic', 'Tandoor', 'Aromatic'],
    components: ['Naan Dough', 'Minced Garlic', 'Coriander', 'Butter'],
  },
  {
    id: 10,
    name: 'Mango Lassi',
    description: 'Thick, creamy yogurt blended with sweet Alphonso mango pulp and a hint of cardamom.',
    price: 120,
    halfPrice: 70,
    category: 'Drinks',
    veg: true,
    popular: true,
    image: 'photo-1556679343-c7306c1976bc',
    rating: '4.9',
    weight: '350ml (Full)',
    halfWeight: '200ml (Half)',
    badges: ['Alphonso', 'Creamy', 'Summer Fav'],
    components: ['Fresh Yogurt', 'Alphonso Mango Pulp', 'Sugar', 'Cardamom'],
  },
];

const imageUrl = (id) => (!id ? '' : /^https?:\/\//.test(id) ? id : `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&q=80`);

/* ═══════════════════════════════════════════════ */
/*  APP                                            */
/* ═══════════════════════════════════════════════ */
function App() {
  const urlCtx = useMemo(() => getTableContextFromUrl(), []);
  const tableId = urlCtx.tableId || 'T08';
  const qrToken = urlCtx.token || '';
  const [liveMenu, setLiveMenu] = useState(menuItems);
  const [geofenceState, setGeofenceState] = useState({ checked: false, allowed: true, distanceMeters: null, radiusMeters: 300, message: '' });
  const [placingOrder, setPlacingOrder] = useState(false);
  const [lastKotNo, setLastKotNo] = useState('');
  const [orderError, setOrderError] = useState('');

  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState({}); // { '1-full': 1, '1-half': 2 }
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalPortion, setModalPortion] = useState('full');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [instructions, setInstructions] = useState('');

  /* ── Load live menu from MongoDB backend ── */
  useEffect(() => {
    apiRequest('/api/public/menu?availableOnly=true')
      .then((data) => {
        if (Array.isArray(data.items) && data.items.length > 0) {
          setLiveMenu(
            data.items.map((it, idx) => ({
              id: it._id || idx + 1,
              menuItemId: it._id,
              name: it.name,
              description: it.description || '',
              price: it.price,
              halfPrice: it.halfPrice || Math.round(it.price * 0.6),
              category: it.category,
              veg: it.veg !== false,
              popular: Boolean(it.popular),
              image: it.image,
              tag: it.tag || it.badge || '',
              rating: String(it.rating || '4.6'),
              weight: it.weight || 'Full Plate',
              halfWeight: it.halfWeight || 'Half Plate',
              badges: it.badges || [],
              components: it.components || [],
            }))
          );
        }
      })
      .catch(() => {
        // Fallback to bundled menu items when backend is offline
      });
  }, []);

  const [trackerOpen, setTrackerOpen] = useState(false);
  const [qrTokenValid, setQrTokenValid] = useState(true);
  const [activeCallId, setActiveCallId] = useState('');

  /* ── Verify restaurant geofence & signed QR token when opened ── */
  useEffect(() => {
    if (!qrToken) {
      setQrTokenValid(false);
      return;
    }
    apiRequest(`/api/qr/context?table=${encodeURIComponent(tableId)}&token=${encodeURIComponent(qrToken)}`)
      .then((ctx) => {
        const radius = ctx.geofence?.radiusMeters || 150;
        setQrTokenValid(ctx.tokenValid !== false);
        setGeofenceState((prev) => ({ ...prev, radiusMeters: radius }));
      })
      .catch(() => {});
  }, [tableId, qrToken]);

  /* ── Waiter Calling State ── */
  const [isWaiterModalOpen, setIsWaiterModalOpen] = useState(false);
  const [waiterStatus, setWaiterStatus] = useState('idle'); // 'idle' | 'calling' | 'assisted'
  const [waiterRequest, setWaiterRequest] = useState('assistance');
  const [waiterCustomNote, setWaiterCustomNote] = useState('');
  const [waiterNotification, setWaiterNotification] = useState(null);
  const [waiterCallTime, setWaiterCallTime] = useState(null);

  const handleCallWaiter = async (requestId, customNote = '') => {
    playChime();
    if (navigator.vibrate) {
      try { navigator.vibrate(50); } catch { /* ignore */ }
    }
    setWaiterStatus('calling');
    const selectedOpt = WAITER_REQUEST_OPTIONS.find(o => o.id === (requestId || waiterRequest));
    const label = selectedOpt ? selectedOpt.label : 'Assistance';
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setWaiterCallTime(timeStr);

    try {
      const location = await requestBrowserLocation();
      const res = await apiRequest('/api/qr/call-waiter', {
        method: 'POST',
        body: JSON.stringify({
          tableId,
          token: qrToken,
          location,
          requestType: requestId || waiterRequest,
          label,
          customNote,
        }),
      });
      setActiveCallId(res.call?._id || '');
      setWaiterStatus('assisted');
      setWaiterNotification({
        title: 'Server Alerted',
        message: `Table ${tableId} · "${label}" sent to floor team!`,
        type: 'success',
      });
    } catch (err) {
      setWaiterStatus('idle');
      setWaiterNotification({
        title: 'Could Not Alert Server',
        message: err.message,
        type: 'error',
      });
    }
  };

  const handleCancelWaiterCall = async () => {
    try {
      if (activeCallId && qrToken) {
        await apiRequest(`/api/qr/call-waiter/${activeCallId}/cancel`, {
          method: 'PATCH',
          body: JSON.stringify({ tableId, token: qrToken }),
        });
      }
      setActiveCallId('');
      setWaiterStatus('idle');
      setWaiterNotification({
        title: 'Request Cancelled',
        message: `Table ${tableId} service request has been cancelled.`,
        type: 'info',
      });
    } catch (err) {
      setWaiterNotification({ title: 'Could Not Cancel', message: err.message, type: 'error' });
    }
  };

  /* ── auto dismiss notification toast ── */
  useEffect(() => {
    if (waiterNotification) {
      const timer = setTimeout(() => {
        setWaiterNotification(null);
      }, 4200);
      return () => clearTimeout(timer);
    }
  }, [waiterNotification]);

  /* ── ref for smooth-scroll categories ── */
  const catListRef = useRef(null);

  /* ── category changes ── */
  const handleCategoryChange = useCallback((cat) => {
    setCategory(cat);
    /* smooth scroll to active chip */
    setTimeout(() => {
      const el = catListRef.current?.querySelector('.active');
      if (el) el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }, 50);
  }, []);

  /* ── filter logic ── */
  const visibleItems = useMemo(() => {
    return liveMenu.filter(item => {
      const matchesCat = category === 'All' ? true : item.category === category;
      const matchesQuery = `${item.name} ${item.description} ${item.category}`
        .toLowerCase()
        .includes(query.toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [liveMenu, category, query]);

  const popularItems = useMemo(() => liveMenu.filter(i => i.popular), [liveMenu]);

  /* ── cart calculations with full / half plate support ── */
  const cartLines = useMemo(() => {
    const lines = [];
    Object.entries(cart).forEach(([key, qty]) => {
      if (qty <= 0) return;
      const splitIdx = key.lastIndexOf('-');
      const idStr = key.slice(0, splitIdx);
      const portion = key.slice(splitIdx + 1);
      const item = liveMenu.find(i => String(i.id) === String(idStr));
      if (!item) return;
      const unitPrice = portion === 'half' ? item.halfPrice : item.price;
      const portionLabel = portion === 'half' ? 'Half Plate' : 'Full Plate';
      lines.push({
        key,
        item,
        portion,
        portionLabel,
        qty,
        unitPrice,
        total: unitPrice * qty,
      });
    });
    return lines;
  }, [cart, liveMenu]);

  const totalCount = useMemo(() => cartLines.reduce((s, l) => s + l.qty, 0), [cartLines]);
  const subtotal = useMemo(() => cartLines.reduce((s, l) => s + l.total, 0), [cartLines]);

  const updateQty = (id, portion, delta) => {
    const key = `${id}-${portion}`;
    setCart(prev => {
      const next = Math.max(0, (prev[key] || 0) + delta);
      const copy = { ...prev };
      if (next === 0) {
        delete copy[key];
      } else {
        copy[key] = next;
      }
      return copy;
    });
  };

  const addItem = (item, portion = 'full') => updateQty(item.id, portion, 1);

  const openItemModal = (item, portion = 'full') => {
    setSelectedItem(item);
    setModalPortion(portion);
  };

  const handlePlaceOrder = async () => {
    if (placingOrder || cartLines.length === 0) return;
    setOrderError('');
    setPlacingOrder(true);
    try {
      const location = await requestBrowserLocation();
      const idempotencyKey = `qr-${tableId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await apiRequest('/api/qr/order', {
        method: 'POST',
        body: JSON.stringify({
          tableId,
          token: qrToken || undefined,
          idempotencyKey,
          notes: instructions,
          location,
          items: cartLines.map((l) => ({
            menuItemId: l.item.menuItemId || undefined,
            name: l.item.name,
            portion: l.portion === 'half' ? 'Half' : 'Full',
            quantity: l.qty,
          })),
        }),
      });
      setGeofenceState({
        checked: true,
        allowed: true,
        distanceMeters: res.geofence?.distanceMeters ?? null,
        radiusMeters: res.geofence?.radiusMeters ?? 150,
        message: res.geofence?.message || '',
      });
      setLastKotNo(res.kotNo || '');
      setOrderPlaced(true);
      setWaiterNotification({
        title: `Order Sent (${res.kotNo})`,
        message: `Table ${tableId} · Verified ${res.geofence?.distanceMeters ?? 0}m from restaurant!`,
        type: 'success',
      });
      setTimeout(() => {
        setOrderPlaced(false);
        setIsCartOpen(false);
        setCart({});
        setInstructions('');
        setTrackerOpen(true);
      }, 1800);
    } catch (err) {
      setOrderError(err.message);
      if (err.data?.geofence) {
        setGeofenceState({
          checked: true,
          allowed: false,
          distanceMeters: err.data.geofence.distanceMeters,
          radiusMeters: err.data.geofence.radiusMeters,
          message: err.message,
        });
      }
    } finally {
      setPlacingOrder(false);
    }
  };

  /* ── lock body scroll when modals open ── */
  useEffect(() => {
    const locked = selectedItem || isCartOpen || isWaiterModalOpen;
    document.body.style.overflow = locked ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [selectedItem, isCartOpen, isWaiterModalOpen]);

  /* ═══════════════ RENDER ═══════════════ */
  return (
    <div className="app">
      {/* ──────── HEADER ──────── */}
      <header className="header">
        <div className="header-inner">
          <div className="header-brand">
            <img src={logo} alt="Jevan" className="header-logo" />
          </div>

          <div className="header-actions">
            {/* ── Waiter Calling Notification Symbol (Left side of Table No) ── */}
            <button
              type="button"
              className={`waiter-btn ${waiterStatus !== 'idle' ? 'is-active' : ''}`}
              onClick={() => setIsWaiterModalOpen(true)}
              aria-label="Call Waiter for Table 08"
              title="Call Waiter"
            >
              <span className="waiter-bell-box">
                <ConciergeBell size={16} className={`waiter-bell-ico ${waiterStatus !== 'idle' ? 'ringing' : ''}`} />
                {waiterStatus !== 'idle' && <span className="waiter-radar-wave" />}
                <span className={`waiter-beacon-dot ${waiterStatus !== 'idle' ? 'active' : ''}`} />
              </span>
              <span className="waiter-btn-text">
                {waiterStatus === 'idle' && (
                  <>
                    <span className="waiter-text-main">Call</span>
                    <span className="waiter-text-sub"> Waiter</span>
                  </>
                )}
                {waiterStatus === 'calling' && <span className="waiter-text-pulse">Calling...</span>}
                {waiterStatus === 'assisted' && <span className="waiter-text-active">Waiter Alerted</span>}
              </span>
            </button>

            {/* ── Table Number Badge ── */}
            <div className="header-table" onClick={() => setIsWaiterModalOpen(true)} role="button" tabIndex={0} title={`Table ${tableId} · Tap for service options`}>
              <span className="table-dot" />
              <span>Table {tableId}</span>
            </div>
          </div>
        </div>
      </header>

      {!qrTokenValid && (
        <div style={{ margin: '10px 14px 0', padding: '10px 12px', borderRadius: 12, background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', fontSize: 12, fontWeight: 600 }}>
          Please scan the official QR standee on your table to place orders, track status, or request the bill.
        </div>
      )}

      {/* ──────── SEARCH ──────── */}
      <div className="search-bar">
        <Search size={18} className="search-ico" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search dishes..."
          aria-label="Search"
        />
        {query && (
          <button className="search-clear" onClick={() => setQuery('')} aria-label="Clear">
            <X size={16} />
          </button>
        )}
      </div>

      {/* ──────── CIRCULAR CATEGORY ICONS ──────── */}
      <div className="cat-icons" ref={catListRef}>
        {categories.map(c => (
          <button
            key={c}
            className={`cat-icon-btn ${category === c ? 'active' : ''}`}
            onClick={() => handleCategoryChange(c)}
          >
            <span className="cat-circle">{categoryIcons[c]}</span>
            <span className="cat-label">{c}</span>
          </button>
        ))}
      </div>

      {/* ──────── MAIN CONTENT ──────── */}
      <main className="main">
        {/* Popular row (only shows when viewing All) */}
        {category === 'All' && !query && (
          <section className="section">
            <div className="section-header">
              <h2>Popular Dishes</h2>
              <span className="see-all" onClick={() => handleCategoryChange('All')}>
                See all ({menuItems.length})
              </span>
            </div>
            <div className="card-grid">
              {popularItems.map(item => (
                <DishCard
                  key={item.id}
                  item={item}
                  cart={cart}
                  onAdd={(dish, portion) => addItem(dish, portion)}
                  onMinus={(dish, portion) => updateQty(dish.id, portion, -1)}
                  onView={(dish, portion) => openItemModal(dish, portion)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Category section */}
        <section className="section">
          <div className="section-header">
            <h2>{query ? `Results for "${query}"` : category === 'All' ? 'Full Menu' : category}</h2>
            <span className="dish-count">{visibleItems.length} dishes</span>
          </div>
          {visibleItems.length > 0 ? (
            <div className="card-grid">
              {visibleItems.map(item => (
                <DishCard
                  key={item.id}
                  item={item}
                  cart={cart}
                  onAdd={(dish, portion) => addItem(dish, portion)}
                  onMinus={(dish, portion) => updateQty(dish.id, portion, -1)}
                  onView={(dish, portion) => openItemModal(dish, portion)}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Search size={28} />
              <h3>No dishes found</h3>
              <p>Try a different search or category.</p>
              <button onClick={() => { setQuery(''); setCategory('All'); }}>Reset</button>
            </div>
          )}
        </section>
      </main>

      {/* ──────── FLOATING CART BAR ──────── */}
      {totalCount > 0 && (
        <div className="cart-float" onClick={() => setIsCartOpen(true)}>
          <div className="cart-float-left">
            <span className="cart-float-badge">
              <ShoppingBag size={16} />
              <i>{totalCount}</i>
            </span>
            <div>
              <strong>{totalCount} {totalCount === 1 ? 'item' : 'items'}</strong>
              <span className="cart-float-price">₹{subtotal}</span>
            </div>
          </div>
          <div className="cart-float-right">
            View Order <ArrowRight size={15} />
          </div>
        </div>
      )}

      {/* ──────── ITEM DETAIL MODAL (bottom sheet) ──────── */}
      {selectedItem && (
        <div className="modal-overlay" onClick={() => setSelectedItem(null)}>
          <div className="modal-sheet" onClick={e => e.stopPropagation()}>
            <div className="modal-handle"><div className="handle-pill" /></div>

            {/* Label row */}
            <div className="modal-label-row">
              <span className="modal-label">
                {selectedItem.tag ? `${selectedItem.tag} · ` : ''}
                {selectedItem.category.toUpperCase()}
              </span>
              <button className="modal-close" onClick={() => setSelectedItem(null)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            {/* Image */}
            <div className="modal-img-wrap">
              <img
                src={imageUrl(selectedItem.image)}
                alt={selectedItem.name}
                className="modal-img"
                onError={e => { e.currentTarget.style.opacity = '.15'; }}
              />
              <span className="modal-serving">
                {modalPortion === 'half' ? selectedItem.halfWeight : selectedItem.weight}
              </span>
            </div>

            {/* Info */}
            <div className="modal-info">
              <div className="modal-price-row">
                <span className="modal-price">
                  ₹{modalPortion === 'half' ? selectedItem.halfPrice : selectedItem.price}
                </span>
                <span className={`food-dot ${selectedItem.veg ? 'veg' : 'nonveg'}`}><span /></span>
              </div>
              <h2 className="modal-name">{selectedItem.name}</h2>
              <p className="modal-desc">{selectedItem.description}</p>

              {/* Portion selector in modal */}
              <div className="modal-portion-section">
                <label className="modal-section-title">Select Portion</label>
                <div className="modal-portion-grid">
                  <button
                    type="button"
                    className={`modal-portion-card ${modalPortion === 'half' ? 'active' : ''}`}
                    onClick={() => setModalPortion('half')}
                  >
                    <div className="portion-card-left">
                      <strong>Half Plate</strong>
                      <span>{selectedItem.halfWeight}</span>
                    </div>
                    <span className="portion-card-price">₹{selectedItem.halfPrice}</span>
                  </button>

                  <button
                    type="button"
                    className={`modal-portion-card ${modalPortion === 'full' ? 'active' : ''}`}
                    onClick={() => setModalPortion('full')}
                  >
                    <div className="portion-card-left">
                      <strong>Full Plate</strong>
                      <span>{selectedItem.weight}</span>
                    </div>
                    <span className="portion-card-price">₹{selectedItem.price}</span>
                  </button>
                </div>
              </div>

              {/* Badges */}
              {selectedItem.badges && (
                <div className="modal-badges">
                  {selectedItem.badges.map(b => <span key={b} className="badge">{b}</span>)}
                </div>
              )}

              {/* Add to order CTA */}
              <button
                className="modal-cta"
                onClick={() => {
                  addItem(selectedItem, modalPortion);
                  setSelectedItem(null);
                }}
              >
                Add {modalPortion === 'half' ? 'Half Plate' : 'Full Plate'} — ₹{modalPortion === 'half' ? selectedItem.halfPrice : selectedItem.price}
              </button>

              {/* What's Inside */}
              {selectedItem.components && (
                <div className="modal-components">
                  <div className="components-header">
                    <h3>What's Inside</h3>
                    <span>{selectedItem.components.length} Components</span>
                  </div>
                  <ul>
                    {selectedItem.components.map(c => (
                      <li key={c}>
                        <span className="comp-dot" />
                        <div>
                          <strong>{c}</strong>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ──────── CART DRAWER ──────── */}
      {isCartOpen && (
        <div className="modal-overlay" onClick={() => setIsCartOpen(false)}>
          <div className="cart-sheet" onClick={e => e.stopPropagation()}>
            <div className="modal-handle"><div className="handle-pill" /></div>

            <div className="cart-header">
              <div className="cart-header-left">
                <span className="cart-table-badge">Table {tableId}</span>
                <h3>Your Order</h3>
              </div>
              <button className="modal-close" onClick={() => setIsCartOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="cart-body">
              {cartLines.length > 0 ? (
                <>
                  {cartLines.map(line => (
                    <div className="cart-line" key={line.key}>
                      <img src={imageUrl(line.item.image)} alt="" className="cart-line-img" />
                      <div className="cart-line-info">
                        <div className="cart-line-name-row">
                          <span className={`food-dot small ${line.item.veg ? 'veg' : 'nonveg'}`}><span /></span>
                          <strong>{line.item.name}</strong>
                        </div>
                        <div className="cart-line-portion-row">
                          <span className={`cart-portion-pill ${line.portion}`}>{line.portionLabel}</span>
                          <span className="cart-line-price">₹{line.unitPrice} × {line.qty}</span>
                        </div>
                      </div>
                      <div className="cart-line-controls">
                        <div className="qty-inline">
                          <button onClick={() => updateQty(line.item.id, line.portion, -1)}><Minus size={14} /></button>
                          <span>{line.qty}</span>
                          <button onClick={() => updateQty(line.item.id, line.portion, 1)}><Plus size={14} /></button>
                        </div>
                        <span className="cart-line-total">₹{line.total}</span>
                      </div>
                    </div>
                  ))}

                  {/* Instructions */}
                  <div className="cart-instructions">
                    <label>Cooking notes (optional)</label>
                    <textarea
                      value={instructions}
                      onChange={e => setInstructions(e.target.value)}
                      placeholder="e.g. less spicy, no onion..."
                      rows={2}
                    />
                  </div>

                  {/* Summary */}
                  <div className="cart-summary">
                    <div className="sum-row"><span>Item Total</span><span>₹{subtotal}</span></div>
                    <div className="sum-row muted"><span>Taxes</span><span>Included</span></div>
                    <div className="sum-row total"><strong>To Pay</strong><strong>₹{subtotal}</strong></div>
                  </div>
                </>
              ) : (
                <div className="cart-empty-msg">
                  <ShoppingBag size={32} />
                  <p>Your cart is empty</p>
                </div>
              )}
            </div>

            {totalCount > 0 && (
              <div className="cart-footer">
                {orderError && (
                  <div style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fca5a5', borderRadius: 10, padding: '8px 12px', fontSize: 12, marginBottom: 8 }}>
                    📍 {orderError}
                  </div>
                )}
                <button className="cart-cta" onClick={handlePlaceOrder} disabled={orderPlaced || placingOrder}>
                  {orderPlaced ? (
                    <span className="cta-done"><Check size={18} /> Sent ({lastKotNo || 'KOT'})!</span>
                  ) : placingOrder ? (
                    <span>Verifying {geofenceState.radiusMeters}m GPS &amp; Sending…</span>
                  ) : (
                    <>
                      <span>Place Order · Table {tableId}</span>
                      <span className="cta-price">₹{subtotal} <ChevronRight size={16} /></span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ──────── FLOATING WAITER TOAST NOTIFICATION ──────── */}
      {waiterNotification && (
        <aside className="waiter-toast" role="status" aria-live="polite">
          <div className="waiter-toast-icon">
            <ConciergeBell size={18} className="ringing" />
          </div>
          <div className="waiter-toast-content">
            <span className="waiter-toast-title">{waiterNotification.title}</span>
            <span className="waiter-toast-msg">{waiterNotification.message}</span>
          </div>
          <button
            type="button"
            className="waiter-toast-close"
            onClick={() => setWaiterNotification(null)}
            aria-label="Close notification"
          >
            <X size={14} />
          </button>
        </aside>
      )}

      {/* ──────── WAITER CALLING MODAL SHEET ──────── */}
      {isWaiterModalOpen && (
        <div className="modal-overlay" onClick={() => setIsWaiterModalOpen(false)}>
          <div className="waiter-modal-sheet" onClick={e => e.stopPropagation()}>
            <div className="modal-pill-bar" />

            <div className="waiter-modal-head">
              <div className="waiter-modal-title-group">
                <div className="waiter-modal-badge">
                  <ConciergeBell size={20} className={waiterStatus !== 'idle' ? 'ringing' : ''} />
                </div>
                <div>
                  <h2 className="waiter-modal-title">Table Assistance</h2>
                  <p className="waiter-modal-sub">Table 08 · Dining Floor Service</p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setIsWaiterModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {waiterStatus === 'idle' ? (
              <div className="waiter-modal-body">
                <p className="waiter-section-label">Select what you need:</p>
                <div className="waiter-options-grid">
                  {WAITER_REQUEST_OPTIONS.map(opt => {
                    const Icon = opt.icon;
                    const isSelected = waiterRequest === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={`waiter-option-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => setWaiterRequest(opt.id)}
                      >
                        <div className="waiter-option-icon">
                          <Icon size={18} />
                        </div>
                        <div className="waiter-option-info">
                          <span className="waiter-option-label">{opt.label}</span>
                          <span className="waiter-option-desc">{opt.desc}</span>
                        </div>
                        {isSelected && <span className="waiter-check-dot"><Check size={12} /></span>}
                      </button>
                    );
                  })}
                </div>

                <div className="waiter-note-box">
                  <input
                    type="text"
                    value={waiterCustomNote}
                    onChange={e => setWaiterCustomNote(e.target.value)}
                    placeholder="Add an optional note (e.g. less ice, extra bowl)..."
                    className="waiter-note-input"
                  />
                </div>

                <button
                  type="button"
                  className="waiter-action-btn"
                  onClick={() => handleCallWaiter(waiterRequest, waiterCustomNote)}
                >
                  <ConciergeBell size={18} />
                  <span>Ring Service Bell · Table 08</span>
                </button>
              </div>
            ) : (
              <div className="waiter-active-view">
                <div className="waiter-sonar-stage">
                  <div className="sonar-ring sonar-ring-1" />
                  <div className="sonar-ring sonar-ring-2" />
                  <div className="sonar-ring sonar-ring-3" />
                  <div className="sonar-bell-circle">
                    <ConciergeBell size={32} className="ringing" />
                  </div>
                </div>

                <div className="waiter-status-details">
                  <span className="waiter-live-pill">
                    <span className="pulse-dot" /> Staff Alerted · Table 08
                  </span>
                  <h3 className="waiter-active-heading">
                    {waiterStatus === 'calling' ? 'Calling Dining Team...' : 'Server Dispatched'}
                  </h3>
                  <p className="waiter-active-desc">
                    {waiterRequest === 'water' && 'Your request for Drinking Water has been placed.'}
                    {waiterRequest === 'bill' && 'Your request for the Bill has been notified.'}
                    {waiterRequest === 'cutlery' && 'Your request for Extra Cutlery & Plates is on the way.'}
                    {waiterRequest === 'clean' && 'A staff member is on the way to clear your table.'}
                    {waiterRequest === 'assistance' && 'A floor server has received your alert and is heading to Table 08.'}
                  </p>
                  {waiterCustomNote && (
                    <div className="waiter-active-note">
                      <span>Note:</span> "{waiterCustomNote}"
                    </div>
                  )}
                  {waiterCallTime && (
                    <span className="waiter-timestamp">
                      <Clock size={13} /> Request dispatched at {waiterCallTime}
                    </span>
                  )}
                </div>

                <div className="waiter-active-actions">
                  <button
                    type="button"
                    className="waiter-re-ring-btn"
                    onClick={() => {
                      playChime();
                      if (navigator.vibrate) {
                        try { navigator.vibrate(50); } catch { /* ignore */ }
                      }
                      setWaiterNotification({
                        title: 'Bell Rang Again',
                        message: 'Table 08 alert re-sent to floor team.',
                        type: 'success',
                      });
                    }}
                  >
                    <ConciergeBell size={16} />
                    <span>Ring Again</span>
                  </button>
                  <button
                    type="button"
                    className="waiter-cancel-btn"
                    onClick={handleCancelWaiterCall}
                  >
                    Cancel Request
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {qrTokenValid && (
        <button
          type="button"
          onClick={() => setTrackerOpen(true)}
          style={{
            position: 'fixed',
            left: 16,
            bottom: totalCount > 0 ? 86 : 20,
            zIndex: 900,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '10px 14px',
            borderRadius: 999,
            border: '1px solid #d1a856',
            background: '#521317',
            color: '#fff',
            fontWeight: 700,
            fontSize: 12,
            boxShadow: '0 8px 22px rgba(82,19,23,0.32)',
            cursor: 'pointer',
          }}
        >
          <Receipt size={15} /> Track / Bill
        </button>
      )}

      <OrderTrackerModal
        open={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        tableId={tableId}
        qrToken={qrToken}
        onNotify={setWaiterNotification}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════ */
/*  DISH CARD COMPONENT                            */
/* ═══════════════════════════════════════════════ */
function DishCard({ item, cart, onAdd, onMinus, onView }) {
  const [portion, setPortion] = useState('full');
  const currentPrice = portion === 'half' ? item.halfPrice : item.price;
  const currentWeight = portion === 'half' ? item.halfWeight : item.weight;
  const currentQty = cart[`${item.id}-${portion}`] || 0;

  return (
    <article className="card">
      {/* Image */}
      <div className="card-img-wrap" onClick={() => onView(item, portion)}>
        <img
          src={imageUrl(item.image)}
          alt={item.name}
          className="card-img"
          loading="lazy"
          onError={e => { e.currentTarget.style.opacity = '.15'; }}
        />
        {/* Rating */}
        <span className="card-rating">
          <span className="star">★</span> {item.rating}
        </span>
        {/* Tag */}
        {item.tag && <span className="card-tag">{item.tag}</span>}
      </div>

      {/* Info */}
      <div className="card-body">
        <div className="card-name-row">
          <span className={`food-dot small ${item.veg ? 'veg' : 'nonveg'}`}><span /></span>
          <h3 className="card-name">{item.name}</h3>
        </div>

        {/* Portion Selector Toggle */}
        <div className="portion-toggle" onClick={e => e.stopPropagation()}>
          <button
            type="button"
            className={`portion-btn ${portion === 'half' ? 'active' : ''}`}
            onClick={() => setPortion('half')}
          >
            Half
          </button>
          <button
            type="button"
            className={`portion-btn ${portion === 'full' ? 'active' : ''}`}
            onClick={() => setPortion('full')}
          >
            Full
          </button>
        </div>

        <div className="card-meta">
          <span className="card-price">₹{currentPrice}</span>
          <span className="card-weight">{currentWeight}</span>
        </div>

        {/* Actions */}
        <div className="card-actions">
          {currentQty > 0 ? (
            <div className="qty-ctrl">
              <button onClick={() => onMinus(item, portion)}><Minus size={14} /></button>
              <span>{currentQty}</span>
              <button onClick={() => onAdd(item, portion)}><Plus size={14} /></button>
            </div>
          ) : (
            <button className="add-btn" onClick={() => onAdd(item, portion)}>
              Add {portion === 'half' ? 'Half' : 'Full'}
            </button>
          )}
          <button className="view-btn" onClick={() => onView(item, portion)} aria-label="View details">
            <Eye size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default App;
