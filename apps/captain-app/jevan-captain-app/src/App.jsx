import React, { useMemo, useState, useEffect, useRef, useDeferredValue } from "react";
import {
  Home,
  UtensilsCrossed,
  ChefHat,
  Receipt,
  User,
  Bell,
  BellRing,
  Check,
  Clock,
  Search,
  Plus,
  Minus,
  ChevronRight,
  LogOut,
  Filter,
  AlertCircle,
  X,
  LayoutGrid,
  PhoneCall,
  CheckCircle2,
  Calendar,
  Layers,
  HelpCircle,
  Printer,
  QrCode,
  SlidersHorizontal,
  Flame,
  ShieldCheck,
  ArrowRight,
  Eye,
  CheckCheck,
  Trash2,
} from "lucide-react";
import {
  initSmoothUi,
  smoothScrollToElement,
  playChime,
  triggerHaptic,
  setSoundEnabled,
  setHapticEnabled,
} from "./smooth-interactions";
import LoginPage from "./LoginPage";
import { io } from "socket.io-client";
import { API_BASE, apiRequest, getToken, setToken } from "./api";
import "./App.css";

const initialTables = [
  // Ground Floor (GF) - Tables T01 to T06
  { id: "T01", floor: "Ground Floor", section: "Main Hall (GF)", seats: 2, status: "available", elapsed: "—", items: 0, total: 0 },
  { id: "T02", floor: "Ground Floor", section: "Main Hall (GF)", seats: 4, status: "occupied", elapsed: "18 min", items: 3, total: 620 },
  { id: "T03", floor: "Ground Floor", section: "Main Hall (GF)", seats: 2, status: "occupied", elapsed: "32 min", items: 5, total: 1180 },
  { id: "T04", floor: "Ground Floor", section: "Main Hall (GF)", seats: 6, status: "available", elapsed: "—", items: 0, total: 0 },
  { id: "T05", floor: "Ground Floor", section: "Main Hall (GF)", seats: 4, status: "occupied", elapsed: "09 min", items: 2, total: 440 },
  { id: "T06", floor: "Ground Floor", section: "Main Hall (GF)", seats: 2, status: "available", elapsed: "—", items: 0, total: 0 },
  // 1st Floor (1F) - Tables T07 to T10
  { id: "T07", floor: "1st Floor", section: "Family Lounge (1F)", seats: 4, status: "occupied", elapsed: "46 min", items: 6, total: 1560 },
  { id: "T08", floor: "1st Floor", section: "Family Lounge (1F)", seats: 4, status: "occupied", elapsed: "24 min", items: 4, total: 900 },
  { id: "T09", floor: "1st Floor", section: "Family Lounge (1F)", seats: 6, status: "available", elapsed: "—", items: 0, total: 0 },
  { id: "T10", floor: "1st Floor", section: "Family Lounge (1F)", seats: 2, status: "occupied", elapsed: "12 min", items: 2, total: 360 },
  // Rooftop Terrace (RF) - Tables T11 to T12
  { id: "T11", floor: "Rooftop Terrace", section: "Sky Terrace (RF)", seats: 4, status: "available", elapsed: "—", items: 0, total: 0 },
  { id: "T12", floor: "Rooftop Terrace", section: "Sky Terrace (RF)", seats: 6, status: "occupied", elapsed: "55 min", items: 7, total: 1820 },
];

const menuData = [
  { category: "Starters", name: "Paneer Tikka", price: 240, priceHalf: 140, hasPortions: true, type: "Veg", desc: "Char-grilled cottage cheese with bell peppers & mint chutney", emoji: "🍢", badge: "Bestseller", spicy: 1 },
  { category: "Starters", name: "Veg Seekh Kebab", price: 190, priceHalf: 110, hasPortions: true, type: "Veg", desc: "Smoky minced vegetable skewers infused with aromatic spices", emoji: "🥙", spicy: 2 },
  { category: "Main Course", name: "Paneer Butter Masala", price: 280, priceHalf: 160, hasPortions: true, type: "Veg", desc: "Cubes of paneer in a rich, buttery tomato and cashew gravy", emoji: "🍛", badge: "Chef's Special", spicy: 1 },
  { category: "Main Course", name: "Dal Tadka", price: 220, priceHalf: 130, hasPortions: true, type: "Veg", desc: "Yellow lentils tempered with garlic, cumin, and dry red chillies", emoji: "🥘", spicy: 1 },
  { category: "Main Course", name: "Kadai Chicken", price: 340, priceHalf: 200, hasPortions: true, type: "Non-veg", desc: "Tender chicken cooked with bell peppers and roasted coriander", emoji: "🍲", badge: "Popular", spicy: 2 },
  { category: "Breads", name: "Butter Naan", price: 80, type: "Veg", desc: "Classic tandoor-baked leavened flatbread brushed with butter", emoji: "🫓", badge: "Must Try" },
  { category: "Breads", name: "Tandoori Roti", price: 35, type: "Veg", desc: "Crisp whole wheat unleavened flatbread from clay oven", emoji: "🫓" },
  { category: "Rice", name: "Jeera Rice", price: 180, priceHalf: 110, hasPortions: true, type: "Veg", desc: "Fragrant aged basmati rice tossed with roasted cumin seeds", emoji: "🍚" },
  { category: "Rice", name: "Veg Pulao", price: 210, priceHalf: 125, hasPortions: true, type: "Veg", desc: "Long-grain basmati layered with garden veggies & mild spices", emoji: "🍚" },
  { category: "Desserts", name: "Gulab Jamun", price: 120, type: "Veg", desc: "Two golden milk dumplings soaked in cardamom rose syrup", emoji: "🍮", badge: "Sweet Treat" },
  { category: "Beverages", name: "Masala Chaas", price: 70, type: "Veg", desc: "Chilled traditional spiced buttermilk with roasted cumin & mint", emoji: "🥛" },
];

const categories = ["All", "Starters", "Main Course", "Breads", "Rice", "Desserts", "Beverages"];
const menuByName = new Map(menuData.map((d) => [d.name, d]));

// Called before first render: swaps the bundled sample menu for the MongoDB menu.
export function applyLiveMenu(items) {
  menuData.splice(0, menuData.length, ...items.map((m) => ({
    category: m.category, name: m.name, price: m.price, priceHalf: m.halfPrice || undefined,
    hasPortions: Boolean(m.halfPrice), type: m.veg === false ? "Non-veg" : "Veg",
    desc: m.description || "", emoji: m.emoji || "🍽️", badge: m.badge || m.tag || undefined,
  })));
  menuByName.clear();
  menuData.forEach((d) => menuByName.set(d.name, d));
  categories.splice(0, categories.length, "All", ...new Set(menuData.map((d) => d.category)));
}
const categoryCounts = menuData.reduce(
  (acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  },
  { All: menuData.length }
);
const quickInstructions = ["Less spicy 🌶️", "No onion-garlic 🧅", "Extra butter 🧈", "Crispy roti", "Serve starters first ⏱️"];
const money = (n) => "₹" + Number(n).toLocaleString("en-IN");

function StatusPill({ status }) {
  const labels = {
    available: "Available",
    occupied: "Occupied",
    preparing: "Preparing",
    ready: "Ready",
    billing: "Billing",
    served: "Served",
  };
  return (
    <span className={`status-pill ${status}`}>
      <span className="status-dot-pulse" />
      {labels[status] || status}
    </span>
  );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(getToken()));
  const [captainName, setCaptainName] = useState("Captain Amit");
  const [orderDbIds, setOrderDbIds] = useState({}); // maps KOT-xxxx -> MongoDB _id
  const [page, setPage] = useState("tables");
  const [tables, setTables] = useState(initialTables);
  const [floorFilter, setFloorFilter] = useState("all");
  const [tableSearch, setTableSearch] = useState("");
  const [selectedTable, setSelectedTable] = useState("");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [billingSearch, setBillingSearch] = useState("");
  // Start cart completely empty - no dish preselected
  const [cart, setCart] = useState({});
  const [instructions, setInstructions] = useState("");
  const [orderType, setOrderType] = useState("Dine-in");
  const [orderFilter, setOrderFilter] = useState("all");
  const [billingFilter, setBillingFilter] = useState("all");
  const [orders, setOrders] = useState([
    { id: "KOT-1042", table: "T02", kind: "Dine-in", time: "18 min", status: "preparing", items: ["Paneer Tikka (Half Plate) × 1", "Butter Naan × 2"], total: 300, notes: "No onion" },
    { id: "KOT-1041", table: "T03", kind: "Dine-in", time: "32 min", status: "ready", items: ["Paneer Butter Masala (Full Plate) × 2", "Jeera Rice (Half Plate) × 1"], total: 670, notes: "Less spicy" },
    { id: "KOT-1040", table: "T05", kind: "Dine-in", time: "09 min", status: "preparing", items: ["Dal Tadka (Half Plate) × 1", "Tandoori Roti × 2"], total: 200 },
    { id: "KOT-1039", table: "Takeaway · Rahul", kind: "Takeaway", time: "14 min", status: "billing", items: ["Kadai Chicken (Full Plate) × 1", "Veg Pulao (Half Plate) × 1"], total: 465 },
  ]);
  const [history, setHistory] = useState([
    { id: "B-2081", table: "T01", date: "Today, 7:10 PM", items: 4, total: 860, payment: "Paid", paymentMode: "UPI" },
    { id: "B-2080", table: "T04", date: "Today, 6:42 PM", items: 3, total: 540, payment: "Paid", paymentMode: "Cash" },
    { id: "B-2077", table: "Takeaway · Riya", date: "Today, 6:15 PM", items: 2, total: 410, payment: "Paid", paymentMode: "Card" },
  ]);
  const [notifications, setNotifications] = useState([
    { id: "n1", type: "waiter", title: "Waiter Call · Table T07", desc: "Guest requested urgent service / water refill", time: "Just now" },
    { id: "n2", type: "kitchen", title: "Order Ready to Serve", desc: "KOT-1041 · Table T03 hot & waiting at kitchen pickup", time: "2 min ago" },
    { id: "n3", type: "table", title: "Table T11 Available", desc: "Table sanitized and reset for next walk-in guest", time: "8 min ago" },
  ]);
  const [notifFilter, setNotifFilter] = useState("all");
  const [toast, setToast] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [takeawayName, setTakeawayName] = useState("");
  // Selected portion per dish name: "Full" (default) or "Half"
  const [selectedPortions, setSelectedPortions] = useState({});

  // Premium Modals
  const [modalKot, setModalKot] = useState(null);
  const [modalReceipt, setModalReceipt] = useState(null);
  const [modalTableAction, setModalTableAction] = useState(null);

  // App Settings
  const [soundActive, setSoundActive] = useState(true);
  const [hapticActive, setHapticActive] = useState(true);

  const popoverRef = useRef(null);
  const categoryScrollRef = useRef(null);
  const toastTimerRef = useRef(null);

  // Defer high-frequency search queries so typing stays instant (low INP)
  const deferredTableSearch = useDeferredValue(tableSearch);
  const deferredMenuSearch = useDeferredValue(search);
  const deferredBillingSearch = useDeferredValue(billingSearch);

  useEffect(() => {
    const cleanupSmoothUi = initSmoothUi();
    return () => {
      cleanupSmoothUi();
      window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Load live tables, active orders & waiter calls from MongoDB backend
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    async function syncFromBackend() {
      try {
        const [tblRes, ordRes, wcRes] = await Promise.all([
          apiRequest("/api/tables"),
          apiRequest("/api/orders?limit=60"),
          apiRequest("/api/waiter-calls"),
        ]);
        if (!active) return;
        if (Array.isArray(tblRes.tables) && tblRes.tables.length) {
          setTables(
            tblRes.tables.map((t) => ({
              id: t.tableId,
              floor: t.floor || "Ground Floor",
              section: t.section || t.zone,
              seats: t.seats || 4,
              status: t.status === "blank" ? "available" : "occupied",
              elapsed: t.seatedAt ? "Active" : "—",
              items: (t.items || []).reduce((s, i) => s + (i.quantity || 1), 0),
              total: t.amount || 0,
            }))
          );
        }
        if (Array.isArray(ordRes.orders)) {
          const idMap = {};
          setOrders(
            ordRes.orders
              .filter((o) => ["new", "accepted", "preparing", "ready", "billing"].includes(o.status))
              .map((o) => {
                idMap[o.kotNo] = o._id;
                return {
                  id: o.kotNo,
                  _id: o._id,
                  table: o.tableLabel || o.tableId || o.orderType,
                  kind: o.orderType,
                  time: new Date(o.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                  status: o.status === "new" || o.status === "accepted" ? "preparing" : o.status,
                  items: (o.items || []).map((i) => `${i.name}${i.portion ? ` (${i.portion} Plate)` : ""} × ${i.quantity}`),
                  total: o.grandTotal || o.subtotal || 0,
                  notes: o.notes || "",
                };
              })
          );
          setOrderDbIds(idMap);
          const completed = ordRes.orders
            .filter((o) => o.status === "completed")
            .map((o) => ({
              id: o.billNo || o.kotNo,
              table: o.tableLabel || o.tableId || o.orderType,
              time: new Date(o.settledAt || o.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              status: (o.paymentStatus || "paid").toLowerCase(),
              mode: o.paymentMode || "Cash",
              total: o.grandTotal || 0,
              items: (o.items || []).map((i) => `${i.name} × ${i.quantity}`),
            }));
          if (completed.length) setBilling(completed);
        }
        if (Array.isArray(wcRes.calls)) {
          setNotifications((prev) => {
            const existingIds = new Set(prev.map((n) => n.id));
            const activeCallIds = new Set(wcRes.calls.map((c) => c._id));
            const kept = prev.filter((n) => n.type !== "waiter" || activeCallIds.has(n.id));
            const incoming = wcRes.calls
              .filter((c) => !existingIds.has(c._id))
              .map((c) => ({
                id: c._id,
                type: "waiter",
                title: `Waiter Call · Table ${c.tableId}`,
                desc: `${c.label}${c.customNote ? ` — ${c.customNote}` : ""}`,
                time: "Live",
              }));
            return incoming.length ? [...incoming, ...kept] : kept;
          });
        }
      } catch {
        // Keep current UI state if backend is temporarily unreachable
      }
    }
    syncFromBackend();
    const interval = setInterval(syncFromBackend, 15000);
    const socket = io(API_BASE, { auth: { token: getToken() }, reconnection: true });
    socket.on("connect", () => {
      socket.emit("join:room", "captain");
      syncFromBackend();
    });
    socket.on("kds:ready", (payload) => {
      playChime("bell");
      triggerHaptic(30);
      setNotifications((prev) => [
        {
          id: `ready-${payload.orderId}-${Date.now()}`,
          type: "ready",
          title: `Order READY · ${payload.tableId || payload.tableLabel || payload.kotNo}`,
          desc: `${payload.kotNo} is ready at kitchen pickup!`,
          time: "Just now",
        },
        ...prev,
      ]);
      syncFromBackend();
    });
    socket.on("waiter:call", () => {
      playChime("notification");
      triggerHaptic(25);
      syncFromBackend();
    });
    socket.on("order:new", syncFromBackend);
    socket.on("order:updated", syncFromBackend);
    socket.on("table:updated", syncFromBackend);
    socket.on("waiter:updated", syncFromBackend);
    return () => {
      active = false;
      clearInterval(interval);
      socket.disconnect();
    };
  }, [isAuthenticated]);

  function handleSoundToggle() {
    const next = !soundActive;
    setSoundActive(next);
    setSoundEnabled(next);
    notify(`Audio feedback ${next ? "enabled" : "muted"}`);
  }

  function handleHapticToggle() {
    const next = !hapticActive;
    setHapticActive(next);
    setHapticEnabled(next);
    notify(`Haptic feedback ${next ? "enabled" : "disabled"}`);
  }

  // Dismiss notification popover on Escape key (outside click handled by .notification-backdrop)
  useEffect(() => {
    if (!showNotifications) return;
    function handleKeyDown(event) {
      if (event.key === "Escape") setShowNotifications(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showNotifications]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, q]) => q > 0)
      .map(([key, qty]) => {
        const [name, portion] = key.includes("::") ? key.split("::") : [key, null];
        const baseDish = menuByName.get(name) || { name, price: 0, category: "Other" };
        const isHalf = portion === "Half";
        const unitPrice = isHalf && baseDish.priceHalf ? baseDish.priceHalf : (baseDish.price || 0);
        const displayName = portion ? `${baseDish.name} (${portion} Plate)` : baseDish.name;
        return {
          ...baseDish,
          cartKey: key,
          dishName: name,
          portion, // "Half" | "Full" | null
          displayName,
          unitPrice,
          price: unitPrice,
          qty,
          itemTotal: unitPrice * qty,
        };
      });
  }, [cart]);
  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.itemTotal, 0);

  // Single-pass summary counts to avoid repeated array scans in JSX
  const tableCounts = useMemo(() => {
    const counts = { occupied: 0, available: 0, "Ground Floor": 0, "1st Floor": 0, "Rooftop Terrace": 0 };
    for (const t of tables) {
      if (t.status === "occupied") counts.occupied++;
      else if (t.status === "available") counts.available++;
      counts[t.floor] = (counts[t.floor] || 0) + 1;
    }
    return counts;
  }, [tables]);

  const orderCounts = useMemo(() => {
    const counts = { preparing: 0, ready: 0, billing: 0, readyList: [] };
    for (const o of orders) {
      if (o.status === "preparing") counts.preparing++;
      else if (o.status === "ready") {
        counts.ready++;
        counts.readyList.push(o);
      } else if (o.status === "billing") counts.billing++;
    }
    return counts;
  }, [orders]);

  const historyCounts = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let paidRevenue = 0;
    let totalRevenue = 0;
    for (const h of history) {
      totalRevenue += h.total;
      if (h.payment === "Paid") {
        paid++;
        paidRevenue += h.total;
      } else if (h.payment === "Pending") {
        pending++;
      }
    }
    return { paid, pending, paidRevenue, totalRevenue };
  }, [history]);

  const notifCounts = useMemo(() => {
    let waiter = 0;
    let kitchen = 0;
    for (const n of notifications) {
      if (n.type === "waiter") waiter++;
      else if (n.type === "kitchen") kitchen++;
    }
    return { waiter, kitchen };
  }, [notifications]);

  // Dietary filter removed from menu as requested
  const visibleMenu = useMemo(() => {
    const query = deferredMenuSearch.trim().toLowerCase();
    return menuData.filter((item) => {
      const matchCategory = category === "All" || item.category === category;
      const matchSearch = !query || `${item.name} ${item.desc}`.toLowerCase().includes(query);
      return matchCategory && matchSearch;
    });
  }, [category, deferredMenuSearch]);

  // Floor-wise & search table filtering
  const filteredTables = useMemo(() => {
    const query = deferredTableSearch.trim().toLowerCase();
    return tables.filter((t) => {
      const matchFloor = floorFilter === "all" || t.floor === floorFilter;
      const matchSearch =
        !query ||
        `${t.id} ${t.floor} ${t.section} ${t.status} ${t.seats} seats`.toLowerCase().includes(query);
      return matchFloor && matchSearch;
    });
  }, [tables, floorFilter, deferredTableSearch]);

  // Kitchen orders filtering
  const filteredOrders = useMemo(() => {
    if (orderFilter === "all") return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  // Shift billing invoices filtering
  const filteredHistory = useMemo(() => {
    const query = deferredBillingSearch.trim().toLowerCase();
    return history.filter((h) => {
      const matchSearch = !query || `${h.id} ${h.table}`.toLowerCase().includes(query);
      const matchFilter =
        billingFilter === "all" ||
        (billingFilter === "paid" && h.payment === "Paid") ||
        (billingFilter === "pending" && h.payment === "Pending");
      return matchSearch && matchFilter;
    });
  }, [history, deferredBillingSearch, billingFilter]);

  const readyOrders = orderCounts.readyList;

  const filteredNotifications = useMemo(() => {
    if (notifFilter === "waiter") return notifications.filter((n) => n.type === "waiter");
    if (notifFilter === "kitchen") return notifications.filter((n) => n.type === "kitchen");
    return notifications;
  }, [notifications, notifFilter]);

  function notify(message) {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 2600);
  }

  function setDishPortion(dishName, portion) {
    triggerHaptic(8);
    setSelectedPortions((prev) => ({ ...prev, [dishName]: portion }));
  }

  function changeQty(name, delta, overridePortion) {
    triggerHaptic(10);
    const dish = menuByName.get(name);
    let key = name;
    if (dish && dish.hasPortions) {
      const portion = overridePortion || selectedPortions[name] || "Full";
      key = `${name}::${portion}`;
    }
    setCart((prev) => {
      const next = Math.max(0, (prev[key] || 0) + delta);
      const copy = { ...prev };
      if (next === 0) {
        delete copy[key];
      } else {
        copy[key] = next;
      }
      return copy;
    });
  }

  function handleTableClick(table) {
    setModalTableAction(table);
  }

  function startOrderForTable(table) {
    setSelectedTable(table.id);
    setOrderType("Dine-in");
    setCart({}); // Start with clean empty cart - zero preselected dishes
    setModalTableAction(null);
    setPage("menu");
  }

  function handleCategoryClick(c, event) {
    setCategory(c);
    if (categoryScrollRef.current && event?.currentTarget) {
      smoothScrollToElement(categoryScrollRef.current, event.currentTarget);
    }
  }

  function addQuickInstruction(tag) {
    triggerHaptic(10);
    setInstructions((prev) => (prev ? `${prev}, ${tag}` : tag));
    notify(`Added "${tag}" to instructions`);
  }

  async function sendOrder() {
    if (!cartCount) return notify("Please add dishes to the cart first.");
    if (orderType === "Dine-in" && !selectedTable) return notify("Please select a table first.");
    const tableLabel = orderType === "Takeaway" ? `Takeaway · ${takeawayName || "Walk-in"}` : selectedTable;
    try {
      const res = await apiRequest("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          orderType: orderType === "Takeaway" ? "Takeaway" : "Dine In",
          source: "Captain",
          tableId: orderType === "Dine-in" ? selectedTable : "",
          tableLabel,
          serverName: captainName,
          notes: instructions,
          autoPrintKot: true,
          items: cartItems.map((i) => ({
            name: i.dishName || i.name,
            portion: i.portion || null,
            unitPrice: i.unitPrice,
            quantity: i.qty,
            category: i.category,
            isVeg: i.type !== "Non-veg",
          })),
        }),
      });
      const o = res.order;
      setOrderDbIds((prev) => ({ ...prev, [o.kotNo]: o._id }));
      setOrders((prev) => [
        {
          id: o.kotNo,
          _id: o._id,
          table: tableLabel,
          kind: orderType,
          time: "Just now",
          status: "preparing",
          items: cartItems.map((i) => `${i.displayName || i.name} × ${i.qty}`),
          total: o.grandTotal || cartTotal,
          notes: instructions,
        },
        ...prev,
      ]);
      if (orderType === "Dine-in") {
        setTables((prev) =>
          prev.map((t) =>
            t.id === selectedTable
              ? { ...t, status: "occupied", elapsed: "Just now", items: t.items + cartCount, total: t.total + (o.grandTotal || cartTotal) }
              : t
          )
        );
      }
      setCart({});
      setInstructions("");
      setPage("status");
      notify(`Order ${o.kotNo} saved & KOT queued!`);
    } catch (err) {
      notify(`Order failed: ${err.message}`);
    }
  }

  async function updateOrder(id, status) {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    const dbId = orderDbIds[id];
    if (dbId) {
      apiRequest(`/api/orders/${dbId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }).catch(() => {});
    }
    if (status === "ready") {
      const readyNotice = {
        id: `n-${Date.now()}`,
        type: "kitchen",
        title: `Order Ready to Serve · ${id}`,
        desc: `Hot dishes waiting at kitchen pickup counter`,
        time: "Just now",
      };
      setNotifications((prev) => [readyNotice, ...prev]);
      playChime("notification");
    }
    notify(`Order ${id} marked as ${status}`);
  }

  async function requestBill(order) {
    const dbId = order._id || orderDbIds[order.id];
    let billNo = `B-${2082 + history.length}`;
    if (dbId) {
      try {
        const res = await apiRequest(`/api/orders/${dbId}/bill`, {
          method: "POST",
          body: JSON.stringify({ print: true }),
        });
        billNo = res.order?.billNo || billNo;
      } catch (err) {
        notify(`Bill not generated: ${err.message}`);
        return;
      }
    }
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: "billing" } : o)));
    setHistory((prev) => [
      {
        id: billNo,
        table: order.table,
        date: "Today, just now",
        items: order.items.length,
        total: order.total,
        payment: "Pending",
        paymentMode: "Pending",
      },
      ...prev,
    ]);
    setPage("billing");
    notify(`Bill ${billNo} generated & sent to 80mm printer!`);
  }

  function dismissNotice(id) {
    triggerHaptic(10);
    setNotifications((prev) => {
      const target = prev.find((n) => n.id === id);
      if (target && target.type === "waiter" && /^[a-f0-9]{24}$/i.test(id)) {
        apiRequest(`/api/waiter-calls/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "resolved" }),
        }).catch(() => {});
      }
      return prev.filter((n) => n.id !== id);
    });
  }

  function handleLogin(name, user) {
    const resolved = user?.displayName || name || "Captain";
    setCaptainName(resolved);
    setIsAuthenticated(true);
    setPage("tables");
    notify(`Welcome back, ${resolved}!`);
  }

  function handleLogout() {
    playChime("bell");
    setToken("");
    setShowNotifications(false);
    setShowCart(false);
    setIsAuthenticated(false);
    setPage("tables");
  }

  if (!isAuthenticated) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="app-shell">
      {/* LUXURY TOPBAR HEADER */}
      <header className="topbar">
        {/* Left: Brand Logo with Suite Tag */}
        <div className="topbar-left">
          <button className="brand" onClick={() => setPage("tables")} aria-label="Jevan Home">
            <img src="/jevan-logo.png" alt="Jevan Family Restaurant" decoding="async" fetchPriority="high" />
          </button>
          <span className="brand-suite-badge">CAPTAIN</span>
        </div>

        {/* Right Actions: Notification (left of profile) + Profile (top right) */}
        <div className="topbar-actions">
          <button
            className={`icon-button notification-button ${showNotifications ? "active" : ""}`}
            aria-label="Floor Notifications"
            onClick={() => {
              playChime("tap");
              setShowNotifications(!showNotifications);
            }}
          >
            <Bell size={19} strokeWidth={2.2} />
            {notifications.length > 0 && <span className="notification-dot" />}
          </button>

          <button
            className={`topbar-profile-btn ${page === "profile" ? "active" : ""}`}
            aria-label="Captain Profile Amit"
            onClick={() => {
              playChime("tap");
              setPage("profile");
            }}
          >
            <div className="avatar-mini">
              <span>A</span>
              <span className="avatar-status-dot" title="Active on shift" />
            </div>
            <div className="topbar-captain-text">
              <b className="captain-title">Amit</b>
              <small className="captain-role">Captain</small>
            </div>
          </button>
        </div>
      </header>

      {/* NOTIFICATIONS POPOVER WITH WAITER CALL CARDS */}
      {showNotifications && (
        <>
          <div
            className="notification-backdrop"
            onClick={() => setShowNotifications(false)}
            aria-hidden="true"
          />
          <div className="notification-popover" ref={popoverRef}>
          <div className="popover-head">
            <div className="popover-title-row">
              <BellRing size={18} className="popover-bell-icon" />
              <b>Floor Alerts</b>
              {notifications.length > 0 && <span className="popover-count-pill">{notifications.length}</span>}
            </div>
            <button
              className="popover-close-btn"
              onClick={() => setShowNotifications(false)}
              aria-label="Close notifications"
            >
              <X size={18} />
            </button>
          </div>

          {/* Quick Filter Tabs */}
          <div className="notif-filter-row">
            <button
              className={notifFilter === "all" ? "active" : ""}
              onClick={() => setNotifFilter("all")}
            >
              All
            </button>
            <button
              className={notifFilter === "waiter" ? "active" : ""}
              onClick={() => setNotifFilter("waiter")}
            >
              Waiter Calls ({notifCounts.waiter})
            </button>
            <button
              className={notifFilter === "kitchen" ? "active" : ""}
              onClick={() => setNotifFilter("kitchen")}
            >
              Kitchen ({notifCounts.kitchen})
            </button>
          </div>

          <div className="notices-list">
            {filteredNotifications.length === 0 ? (
              <div className="notices-empty">
                <CheckCircle2 size={32} className="empty-check-icon" />
                <p>All tables attended!</p>
                <small>No pending waiter calls or delayed kitchen orders.</small>
              </div>
            ) : (
              filteredNotifications.map((n) => (
                <div className={`notice-item ${n.type}`} key={n.id}>
                  <div className={`notice-icon ${n.type}`}>
                    {n.type === "waiter" && <PhoneCall size={16} strokeWidth={2.4} />}
                    {n.type === "kitchen" && <ChefHat size={16} strokeWidth={2.2} />}
                    {n.type === "table" && <Check size={16} strokeWidth={2.4} />}
                  </div>
                  <div className="notice-body">
                    <div className="notice-header-line">
                      <b>{n.title}</b>
                      <span className="notice-time">{n.time}</span>
                    </div>
                    <small>{n.desc}</small>
                    {n.type === "waiter" && (
                      <button
                        className="notice-action-btn"
                        onClick={() => {
                          playChime("bell");
                          notify(`Attending ${n.title}`);
                          dismissNotice(n.id);
                        }}
                      >
                        <Check size={13} strokeWidth={2.6} /> Attend Table Now
                      </button>
                    )}
                    {n.type === "kitchen" && (
                      <button
                        className="notice-action-btn secondary"
                        onClick={() => {
                          setPage("status");
                          setShowNotifications(false);
                        }}
                      >
                        View Order <ChevronRight size={13} />
                      </button>
                    )}
                  </div>
                  <button
                    className="notice-dismiss-btn"
                    onClick={() => dismissNotice(n.id)}
                    aria-label="Dismiss alert"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
          {notifications.length > 0 && (
            <div className="popover-footer">
              {notifFilter === "kitchen" ? (
                <button
                  className="popover-clear-btn"
                  onClick={() => {
                    setNotifications((prev) => prev.filter((n) => n.type !== "kitchen"));
                    notify("Kitchen alerts cleared");
                  }}
                >
                  <Trash2 size={13} strokeWidth={2.4} /> Clear Kitchen Alerts
                </button>
              ) : notifFilter === "waiter" ? (
                <button
                  className="popover-clear-btn"
                  onClick={() => {
                    setNotifications((prev) => prev.filter((n) => n.type !== "waiter"));
                    notify("Waiter calls cleared");
                  }}
                >
                  <Trash2 size={13} strokeWidth={2.4} /> Clear Waiter Calls
                </button>
              ) : (
                <button
                  className="popover-clear-btn"
                  onClick={() => {
                    setNotifications([]);
                    notify("All alerts cleared");
                  }}
                >
                  <Trash2 size={13} strokeWidth={2.4} /> Clear All Alerts
                </button>
              )}
            </div>
          )}
        </div>
        </>
      )}

      {/* MAIN VIEWPORT */}
      <main className="main-content">
        {/* ======================= HOME (FLOOR VIEW) ======================= */}
        {page === "tables" && (
          <section className="page-section home-section">
            {/* Table Search Bar */}
            <div className="menu-controls-row">
              <div className="search-field full-width">
                <Search size={18} />
                <input
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Search table (e.g. T01, Rooftop, available, 4 seats)..."
                  aria-label="Search tables"
                />
                {tableSearch && (
                  <button onClick={() => setTableSearch("")} aria-label="Clear table search">
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Quick KPI Stats Grid */}
            <div className="stats-grid">
              <div className="stat-card stat-occupied">
                <div className="stat-icon red">
                  <LayoutGrid size={19} />
                </div>
                <div className="stat-meta">
                  <small>Occupied</small>
                  <strong>{tableCounts.occupied}</strong>
                  <em>tables seated</em>
                </div>
              </div>
              <div className="stat-card stat-available">
                <div className="stat-icon green">
                  <CheckCircle2 size={19} />
                </div>
                <div className="stat-meta">
                  <small>Available</small>
                  <strong>{tableCounts.available}</strong>
                  <em>ready for guests</em>
                </div>
              </div>
              <div className="stat-card stat-kitchen">
                <div className="stat-icon amber">
                  <ChefHat size={19} />
                </div>
                <div className="stat-meta">
                  <small>Kitchen KOTs</small>
                  <strong>{orderCounts.preparing}</strong>
                  <em>in preparation</em>
                </div>
              </div>
            </div>

            {/* Floor-Wise Filter Tabs */}
            <div className="floor-filter-bar">
              <div className="filter-chips-scroller">
                {[
                  { id: "all", label: `All Floors`, count: tables.length },
                  { id: "Ground Floor", label: `Ground`, count: tableCounts["Ground Floor"] },
                  { id: "1st Floor", label: `1st Floor`, count: tableCounts["1st Floor"] },
                  { id: "Rooftop Terrace", label: `Rooftop`, count: tableCounts["Rooftop Terrace"] },
                ].map((f) => (
                  <button
                    key={f.id}
                    className={`filter-chip ${floorFilter === f.id ? "active" : ""}`}
                    onClick={() => setFloorFilter(f.id)}
                  >
                    <Layers size={13} strokeWidth={2.2} />
                    <span>{f.label}</span>
                    <span className="chip-count">{f.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Table Grid */}
            {filteredTables.length === 0 ? (
              <div className="empty-filter-state">
                <LayoutGrid size={32} />
                <p>No tables match your search</p>
                <small>Try searching by table number, floor, seats, or status.</small>
              </div>
            ) : (
              <div className="table-grid">
                {filteredTables.map((table) => {
                  const isSelected = selectedTable === table.id;
                  const isOccupied = table.status === "occupied";
                  const shortFloor =
                    table.floor === "Ground Floor"
                      ? "GF"
                      : table.floor === "1st Floor"
                        ? "1F"
                        : "RF";
                  return (
                    <button
                      key={table.id}
                      className={`table-card ${table.status} ${isSelected ? "selected" : ""}`}
                      onClick={() => handleTableClick(table)}
                    >
                      <span className="table-accent-strip" aria-hidden="true" />
                      <div className="table-card-top">
                        <span className="table-floor-badge">{shortFloor}</span>
                        <span className="table-seats-badge">
                          <User size={11} strokeWidth={2.5} /> {table.seats}
                        </span>
                      </div>

                      <div className="table-id-row">
                        <span className="table-id">{table.id}</span>
                        <StatusPill status={table.status} />
                      </div>

                      <div className="table-visual-chairs" aria-hidden="true">
                        {Array.from({ length: Math.min(table.seats, 6) }).map((_, i) => (
                          <span key={i} className="chair-dot" />
                        ))}
                        <span className="table-time-inline">
                          <Clock size={11} />
                          {isOccupied ? table.elapsed : "Ready"}
                        </span>
                      </div>

                      {isOccupied ? (
                        <div className="table-order-meta">
                          <span className="items-count">{table.items} items</span>
                          <span className="total-val">{money(table.total)}</span>
                        </div>
                      ) : (
                        <div className="table-available-prompt">
                          <span>Take order</span>
                          <ArrowRight size={13} strokeWidth={2.4} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* High-priority Kitchen Pickup Banner */}
            {readyOrders.length > 0 && (
              <div className="tip-banner">
                <div className="tip-check">
                  <ChefHat size={20} strokeWidth={2.2} />
                </div>
                <div>
                  <b>{readyOrders[0].table} order ready for pickup</b>
                  <p>
                    {readyOrders[0].id} prepared fresh
                    {readyOrders.length > 1 ? ` · +${readyOrders.length - 1} more ready` : ". Pick up from hot counter to serve warm."}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPage("status");
                  }}
                >
                  View KOT <ChevronRight size={16} />
                </button>
              </div>
            )}
          </section>
        )}

        {/* ======================= MENU (ORDERING) ======================= */}
        {page === "menu" && (
          <section className="page-section menu-section">
            {/* Order Context: Dine-In vs Takeaway */}
            <div className="order-context">
              <div>
                <small>ORDER DESTINATION</small>
                <div className="segmented">
                  <button
                    className={orderType === "Dine-in" ? "active" : ""}
                    onClick={() => {
                      setOrderType("Dine-in");
                    }}
                  >
                    Dine-in
                  </button>
                  <button
                    className={orderType === "Takeaway" ? "active" : ""}
                    onClick={() => {
                      setOrderType("Takeaway");
                    }}
                  >
                    Takeaway
                  </button>
                </div>
              </div>
              {orderType === "Dine-in" ? (
                <button
                  type="button"
                  className={`choose-table-btn ${selectedTable ? "selected" : "prompt"}`}
                  onClick={() => setPage("tables")}
                  aria-label="Choose dining table"
                >
                  <div className="choose-table-icon-wrap">
                    <LayoutGrid size={17} strokeWidth={2.4} />
                  </div>
                  <div className="choose-table-content">
                    <span className="choose-table-label">ASSIGNED TABLE</span>
                    <strong className="choose-table-name">
                      {selectedTable ? `Table ${selectedTable}` : "Choose Table"}
                    </strong>
                  </div>
                  <div className="choose-table-badge">
                    <span>{selectedTable ? "Change" : "Select"}</span>
                    <ChevronRight size={14} strokeWidth={2.6} />
                  </div>
                </button>
              ) : (
                <label className="takeaway-field">
                  <small>GUEST / TOKEN NAME</small>
                  <input
                    value={takeawayName}
                    onChange={(e) => setTakeawayName(e.target.value)}
                    placeholder="e.g. Rahul / Token 14"
                  />
                </label>
              )}
            </div>

            {/* Full Width Search Bar (Dietary filter removed as requested) */}
            <div className="menu-controls-row">
              <div className="search-field full-width">
                <Search size={18} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search dishes, starters, gravies, breads, desserts..."
                />
                {search && (
                  <button onClick={() => setSearch("")} aria-label="Clear search">
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Category Scroller */}
            <div className="category-scroller" ref={categoryScrollRef}>
              {categories.map((c) => {
                const count = categoryCounts[c] || 0;
                return (
                  <button
                    key={c}
                    className={category === c ? "active" : ""}
                    onClick={(e) => handleCategoryClick(c, e)}
                  >
                    <span>{c}</span>
                    <span className="category-count">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Dishes Menu List */}
            <div className="menu-list">
              {visibleMenu.length === 0 ? (
                <div className="empty-menu-box">
                  <Search size={32} />
                  <p>No dishes match your filter</p>
                  <small>Try searching another keyword or clearing dietary filter.</small>
                </div>
              ) : (
                visibleMenu.map((item) => {
                  const currentPortion = item.hasPortions ? (selectedPortions[item.name] || "Full") : null;
                  const halfKey = `${item.name}::Half`;
                  const fullKey = `${item.name}::Full`;
                  const halfQty = cart[halfKey] || 0;
                  const fullQty = cart[fullKey] || 0;
                  const totalDishQty = item.hasPortions ? (halfQty + fullQty) : (cart[item.name] || 0);
                  const activeQty = item.hasPortions ? (currentPortion === "Half" ? halfQty : fullQty) : (cart[item.name] || 0);
                  const activePrice = item.hasPortions ? (currentPortion === "Half" ? item.priceHalf : item.price) : item.price;

                  return (
                    <article className={`menu-item ${totalDishQty > 0 ? "in-cart" : ""}`} key={item.name}>
                      {/* Left: Dish Image */}
                      <div className={`dish-art ${item.category.toLowerCase().replaceAll(" ", "-")}`}>
                        <span className="dish-emoji">{item.emoji}</span>
                        <span className={`veg-mark dish-veg-overlay ${item.type === "Veg" ? "veg" : "nonveg"}`} title={item.type}>
                          <i />
                        </span>
                      </div>

                      {/* Right: Dish Name on top, Full/Half + Add button row below */}
                      <div className="dish-content">
                        <div className="dish-title-line">
                          <h3>{item.name}</h3>
                          {totalDishQty > 0 && (
                            <span className="dish-ordered-tag">{totalDishQty}</span>
                          )}
                        </div>

                        <div className="dish-bottom-row">
                          {item.hasPortions ? (
                            <div className="portion-pills-wrap" role="group" aria-label={`Portion size for ${item.name}`}>
                              <button
                                type="button"
                                className={`portion-pill-btn ${currentPortion === "Full" ? "active" : ""}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDishPortion(item.name, "Full");
                                }}
                                aria-pressed={currentPortion === "Full"}
                              >
                                <span className="p-title">Full</span>
                                <span className="p-rate">{money(item.price)}</span>
                                {fullQty > 0 && <span className="p-count-badge">{fullQty}</span>}
                              </button>

                              <button
                                type="button"
                                className={`portion-pill-btn ${currentPortion === "Half" ? "active" : ""}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDishPortion(item.name, "Half");
                                }}
                                aria-pressed={currentPortion === "Half"}
                              >
                                <span className="p-title">Half</span>
                                <span className="p-rate">{money(item.priceHalf)}</span>
                                {halfQty > 0 && <span className="p-count-badge">{halfQty}</span>}
                              </button>
                            </div>
                          ) : (
                            <div className="dish-single-price">
                              <strong>{money(activePrice)}</strong>
                              <span className="dish-unit-label">per unit</span>
                            </div>
                          )}

                          <div className="qty-control">
                            {activeQty > 0 ? (
                              <>
                                <button
                                  aria-label={`Decrease ${item.name} ${item.hasPortions ? currentPortion : ""}`}
                                  onClick={() => changeQty(item.name, -1, item.hasPortions ? currentPortion : null)}
                                >
                                  <Minus size={14} strokeWidth={2.5} />
                                </button>
                                <b>{activeQty}</b>
                                <button
                                  aria-label={`Increase ${item.name} ${item.hasPortions ? currentPortion : ""}`}
                                  onClick={() => changeQty(item.name, 1, item.hasPortions ? currentPortion : null)}
                                >
                                  <Plus size={14} strokeWidth={2.5} />
                                </button>
                              </>
                            ) : (
                              <button
                                className="add-button"
                                onClick={() => changeQty(item.name, 1, item.hasPortions ? currentPortion : null)}
                                aria-label={`Add ${item.name} ${item.hasPortions ? currentPortion + " plate" : ""}`}
                              >
                                <Plus size={14} strokeWidth={2.7} />
                                <span>Add</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            {/* Special Instructions & Quick Chips */}
            <div className="instructions-card">
              <div className="instructions-head">
                <ChefHat size={16} />
                <span>Special Kitchen Instructions</span>
              </div>
              <div className="quick-tags-scroller">
                {quickInstructions.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="quick-tag-chip"
                    onClick={() => addQuickInstruction(tag)}
                  >
                    + {tag}
                  </button>
                ))}
              </div>
              <textarea
                maxLength={200}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. less oil, extra green chutney, serve rotis piping hot..."
              />
            </div>

            {/* Sticky Floating Cart Bar */}
            <div className="cart-bar">
              <button
                type="button"
                className="cart-summary-trigger"
                onClick={() => setShowCart(true)}
                title="View selected dishes and portions"
              >
                <div className="cart-summary-content">
                  <span className="cart-item-count">
                    {cartCount} {cartCount === 1 ? "item" : "items"} · Tap to review
                  </span>
                  <strong className="cart-total-val">{money(cartTotal)}</strong>
                  <small className="cart-tax-note">Taxes & GST included</small>
                </div>
              </button>
              <button
                className="primary-button send-btn"
                disabled={cartCount === 0}
                onClick={sendOrder}
              >
                <ChefHat size={19} />
                <span>Dispatch KOT</span>
                <ChevronRight size={17} />
              </button>
            </div>
          </section>
        )}

        {/* ======================= ORDER STATUS (KITCHEN BOARD) ======================= */}
        {page === "status" && (
          <section className="page-section orders-section">
            <div className="page-heading">
              <div>
                <p className="eyebrow">KITCHEN DISPLAY BOARD</p>
                <h1>Active Kitchen Orders</h1>
                <p className="muted">Live ticket tracking from preparation to table delivery.</p>
              </div>
              <span className="count-badge">
                <Flame size={13} />
                {orders.length} active
              </span>
            </div>

            {/* Status Summary Pills */}
            <div className="status-summary">
              <button
                type="button"
                className={`stat-summary-card preparing ${orderFilter === "preparing" ? "active-summary" : ""}`}
                onClick={() => setOrderFilter(orderFilter === "preparing" ? "all" : "preparing")}
              >
                <div className="summary-icon amber">
                  <ChefHat size={17} />
                </div>
                <div className="summary-text">
                  <small>In Kitchen</small>
                  <b>{orderCounts.preparing}</b>
                </div>
              </button>
              <button
                type="button"
                className={`stat-summary-card ready ${orderFilter === "ready" ? "active-summary" : ""}`}
                onClick={() => setOrderFilter(orderFilter === "ready" ? "all" : "ready")}
              >
                <div className="summary-icon green">
                  <CheckCircle2 size={17} />
                </div>
                <div className="summary-text">
                  <small>Ready</small>
                  <b>{orderCounts.ready}</b>
                </div>
              </button>
              <button
                type="button"
                className={`stat-summary-card billing ${orderFilter === "billing" ? "active-summary" : ""}`}
                onClick={() => setOrderFilter(orderFilter === "billing" ? "all" : "billing")}
              >
                <div className="summary-icon purple">
                  <Receipt size={17} />
                </div>
                <div className="summary-text">
                  <small>Awaiting Bill</small>
                  <b>{orderCounts.billing}</b>
                </div>
              </button>
            </div>

            <div className="section-title-row">
              <div>
                <h2>Live Tickets</h2>
                <p className="muted">Inspect dish details or update kitchen delivery status.</p>
              </div>
              <div className="filter-pill-group">
                {[
                  { id: "all", label: `All (${orders.length})` },
                  { id: "preparing", label: `Kitchen (${orderCounts.preparing})` },
                  { id: "ready", label: `Ready (${orderCounts.ready})` },
                  { id: "billing", label: `Bill (${orderCounts.billing})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    className={`filter-button ${orderFilter === f.id ? "active" : ""}`}
                    onClick={() => setOrderFilter(f.id)}
                  >
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* KOT Cards List */}
            <div className="orders-list">
              {filteredOrders.length === 0 ? (
                <div className="empty-filter-state">
                  <ChefHat size={32} />
                  <p>No tickets in this category</p>
                  <small>Try selecting "All" to view all active kitchen orders.</small>
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const isReady = order.status === "ready";
                  const isPreparing = order.status === "preparing";
                  return (
                    <article className={`order-card ${order.status}`} key={order.id}>
                      <div className="order-card-head">
                        <div className="order-card-title-block">
                          <div className="kot-tag-row">
                            <span className="kot-label">{order.id}</span>
                            <span className="order-kind-tag">{order.kind}</span>
                          </div>
                          <h3>{order.table}</h3>
                          <small className="order-time-elapsed">
                            <Clock size={12} /> {order.time}
                          </small>
                        </div>
                        <StatusPill status={order.status} />
                      </div>

                      <div className="order-preview-list">
                        {order.items.map((item, i) => {
                          const [dishText, qtyText] = item.split(" × ");
                          return (
                            <div className="order-item-row" key={i}>
                              <span className="order-item-check">
                                <Check size={11} strokeWidth={2.8} />
                              </span>
                              <span className="order-item-name">{dishText}</span>
                              {qtyText && <span className="order-item-qty">× {qtyText}</span>}
                            </div>
                          );
                        })}
                      </div>

                      {order.notes && (
                        <div className="order-card-notes">
                          <AlertCircle size={13} />
                          <span>Note: {order.notes}</span>
                        </div>
                      )}

                      <div className="order-card-foot">
                        <div className="order-foot-price">
                          <small>Ticket Amount</small>
                          <strong>{money(order.total)}</strong>
                        </div>

                        <div className="order-actions">
                          <button
                            className="outline-button"
                            onClick={() => {
                              setModalKot(order);
                            }}
                          >
                            <Eye size={14} /> KOT
                          </button>
                          {isPreparing && (
                            <button
                              className="primary-button small"
                              onClick={() => updateOrder(order.id, "ready")}
                            >
                              <Check size={14} /> Mark Ready
                            </button>
                          )}
                          {isReady && (
                            <button
                              className="primary-button small success-tint"
                              onClick={() => updateOrder(order.id, "served")}
                            >
                              <CheckCheck size={14} /> Served
                            </button>
                          )}
                          {(order.status === "served" || order.status === "billing") && (
                            <button
                              className="outline-button bill-action"
                              onClick={() => requestBill(order)}
                            >
                              <Receipt size={14} /> Request Bill
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* ======================= BILLING & HISTORY ======================= */}
        {page === "billing" && (
          <section className="page-section">
            <div className="page-heading">
              <div>
                <p className="eyebrow">CASHIER & SETTLEMENTS</p>
                <h1>Billing & Shift Records</h1>
                <p className="muted">Track generated invoices and payment receipts.</p>
              </div>
              <span className="date-chip">
                <Calendar size={14} /> Today's Shift <ChevronRight size={14} />
              </span>
            </div>

            {/* Revenue Highlights Card */}
            <div className="billing-total">
              <div>
                <div className="billing-icon">
                  <Receipt size={24} />
                </div>
                <div>
                  <small>Total Billed Revenue</small>
                  <strong>{money(historyCounts.paidRevenue)}</strong>
                </div>
              </div>
              <div className="billing-total-side">
                <small>Settled Invoices</small>
                <b>{historyCounts.paid}</b>
              </div>
            </div>

            <div className="search-field full-width">
              <Search size={18} />
              <input
                value={billingSearch}
                placeholder="Search bill number (e.g. B-2081), table, or customer..."
                onChange={(e) => setBillingSearch(e.target.value)}
              />
              {billingSearch && (
                <button onClick={() => setBillingSearch("")} aria-label="Clear search">
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="section-title-row">
              <div>
                <h2>Recent Invoices</h2>
                <p className="muted">Generated during current shift.</p>
              </div>
              <div className="filter-pill-group">
                {[
                  { id: "all", label: `All Bills (${history.length})` },
                  { id: "paid", label: `Paid (${historyCounts.paid})` },
                  { id: "pending", label: `Pending (${historyCounts.pending})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    className={`filter-button ${billingFilter === f.id ? "active" : ""}`}
                    onClick={() => setBillingFilter(f.id)}
                  >
                    <Filter size={12} strokeWidth={2.4} />
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Bill Invoices List */}
            <div className="billing-list">
              {filteredHistory.length === 0 ? (
                <div className="empty-filter-state">
                  <Receipt size={32} />
                  <p>No invoices match the filter</p>
                  <small>Try clearing the search or selecting "All Bills".</small>
                </div>
              ) : (
                filteredHistory.map((bill) => (
                  <article className="bill-card" key={bill.id}>
                    <div className="bill-icon">
                      <Receipt size={20} />
                    </div>
                    <div className="bill-main">
                      <div className="bill-head-row">
                        <b>{bill.table}</b>
                        <span className="bill-id-tag">{bill.id}</span>
                      </div>
                      <small className="bill-meta-line">
                        <span>{bill.date}</span>
                        <span>·</span>
                        <span>{bill.items} items</span>
                        {bill.paymentMode && <span>· {bill.paymentMode}</span>}
                      </small>
                    </div>
                    <div className="bill-amount">
                      <b>{money(bill.total)}</b>
                      <span className={`payment-state ${bill.payment.toLowerCase()}`}>
                        {bill.payment}
                      </span>
                    </div>
                    <button
                      className="bill-more"
                      onClick={() => {
                        setModalReceipt(bill);
                      }}
                      aria-label="View guest invoice"
                    >
                      <Eye size={18} />
                    </button>
                  </article>
                ))
              )}
            </div>

            <div className="info-note">
              <ShieldCheck size={20} />
              <p>
                Invoices comply with Indian GST standards (CGST 2.5% + SGST 2.5%). Digital payment reconciliation automatically syncs with the main cash register.
              </p>
            </div>
          </section>
        )}

        {/* ======================= PROFILE VIEW ======================= */}
        {page === "profile" && (
          <section className="page-section profile-page">
            <div className="page-heading">
              <div>
                <p className="eyebrow">CAPTAIN CREDENTIALS</p>
                <h1>Captain Profile</h1>
                <p className="muted">Shift statistics, floor preferences, and account controls.</p>
              </div>
            </div>

            {/* Luxury Digital Captain Badge */}
            <div className="profile-hero">
              <div className="profile-avatar">A</div>
              <div className="profile-hero-info">
                <div className="profile-name-line">
                  <h2>Amit Sharma</h2>
                  <span className="badge-captain-gold">SENIOR CAPTAIN</span>
                </div>
                <p>Employee ID: #JEV-CAPT-042 · Jevan Family Restaurant</p>
                <span className="active-profile">
                  <span className="status-dot-pulse" /> On active duty · Main Dining Hall
                </span>
              </div>
              <button
                className="icon-button edit-btn"
                onClick={() => notify("Captain profile is managed by restaurant admin.")}
              >
                Badge Info
              </button>
            </div>

            {/* Performance Metrics */}
            <div className="profile-stats">
              <div className="p-stat">
                <small>Orders Handled</small>
                <b>{orders.length + history.length}</b>
              </div>
              <div className="p-stat">
                <small>Tables Served</small>
                <b>{new Set([...orders.map((o) => o.table), ...history.map((h) => h.table)]).size}</b>
              </div>
              <div className="p-stat">
                <small>Shift Volume</small>
                <b>{money(historyCounts.totalRevenue)}</b>
              </div>
            </div>

            {/* Shift Assignment Card */}
            <div className="settings-card">
              <h3>Shift & Roster</h3>
              <div className="settings-row">
                <div className="setting-icon">
                  <Clock size={18} />
                </div>
                <div>
                  <b>Current Shift Roster</b>
                  <small>Evening Shift · 4:00 PM – 11:00 PM</small>
                </div>
                <span className="setting-value">Active Now</span>
              </div>
              <div className="settings-row">
                <div className="setting-icon">
                  <LayoutGrid size={18} />
                </div>
                <div>
                  <b>Assigned Section</b>
                  <small>Main Dining Hall · Tables T01–T12</small>
                </div>
                <ChevronRight size={18} className="chevron-muted" />
              </div>
            </div>

            {/* App Experience Controls */}
            <div className="settings-card">
              <h3>App & Hardware Experience</h3>
              <div className="settings-row">
                <div className="setting-icon">
                  <Flame size={18} />
                </div>
                <div>
                  <b>Audio Chimes & Sound Effects</b>
                  <small>Pleasant micro-chimes on KOT dispatch & alerts</small>
                </div>
                <button
                  type="button"
                  className={`toggle ${soundActive ? "on" : ""}`}
                  onClick={handleSoundToggle}
                  aria-label="Toggle sound feedback"
                >
                  <i />
                </button>
              </div>
              <div className="settings-row">
                <div className="setting-icon">
                  <SlidersHorizontal size={18} />
                </div>
                <div>
                  <b>Haptic Touch Feedback</b>
                  <small>Gentle tactile pulses on mobile device taps</small>
                </div>
                <button
                  type="button"
                  className={`toggle ${hapticActive ? "on" : ""}`}
                  onClick={handleHapticToggle}
                  aria-label="Toggle haptic vibration"
                >
                  <i />
                </button>
              </div>
              <div className="settings-row">
                <div className="setting-icon">
                  <HelpCircle size={18} />
                </div>
                <div>
                  <b>Manager / POS Support</b>
                  <small>Dial front desk or supervisor</small>
                </div>
                <ChevronRight size={18} className="chevron-muted" />
              </div>
            </div>

            <button
              className="logout-button"
              onClick={handleLogout}
            >
              <LogOut size={18} /> End Shift & Handover
            </button>
            <p className="version-label">JEVAN RESTAURANT OS · CAPTAIN EDITION 2.4</p>
          </section>
        )}
      </main>

      {/* ======================= FOOTER NAVIGATION (4 ITEMS) ======================= */}
      <nav className="bottom-nav" aria-label="Main navigation">
        {[
          { id: "tables", label: "Home", icon: Home },
          { id: "menu", label: "Menu", icon: UtensilsCrossed },
          { id: "status", label: "Orders", icon: ChefHat, badge: orders.some((o) => o.status === "ready") },
          { id: "billing", label: "Billing", icon: Receipt },
        ].map((item) => {
          const IconComp = item.icon;
          const isActive = page === item.id;
          return (
            <button
              key={item.id}
              className={`nav-tab ${isActive ? "active" : ""}`}
              onClick={() => {
                playChime("tap");
                setPage(item.id);
              }}
            >
              <span className="nav-icon-wrap">
                <IconComp size={22} strokeWidth={isActive ? 2.4 : 1.75} />
                {item.badge && <span className="nav-alert" />}
              </span>
              <span className="nav-label">{item.label}</span>
              <span className="nav-active-dot" aria-hidden="true" />
            </button>
          );
        })}
      </nav>

      {/* ======================= PREMIUM TOAST NOTIFICATION ======================= */}
      {toast && (
        <div className="toast">
          <span className="toast-check">
            <CheckCircle2 size={16} />
          </span>
          <span>{toast}</span>
        </div>
      )}

      {/* ======================= TABLE ACTION SHEET / MODAL ======================= */}
      {modalTableAction && (
        <div className="modal-backdrop" onClick={() => setModalTableAction(null)}>
          <div className="quick-modal table-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="table-modal-title">
                <span className="table-modal-badge">{modalTableAction.id}</span>
                <div>
                  <h3>Table {modalTableAction.id}</h3>
                  <small>{modalTableAction.section} · {modalTableAction.seats} Seats</small>
                </div>
              </div>
              <button onClick={() => setModalTableAction(null)} aria-label="Close modal">
                <X size={18} />
              </button>
            </div>

            <div className="table-modal-body">
              <div className="table-modal-status-box">
                <StatusPill status={modalTableAction.status} />
                <span className="modal-status-time">
                  {modalTableAction.status === "occupied" ? `Seated ${modalTableAction.elapsed}` : "Ready for next guest"}
                </span>
              </div>

              {modalTableAction.status === "occupied" && (
                <div className="table-modal-occupied-summary">
                  <div className="t-summary-row">
                    <span>Active Orders:</span>
                    <b>{modalTableAction.items} items</b>
                  </div>
                  <div className="t-summary-row">
                    <span>Running Total:</span>
                    <strong className="summary-total">{money(modalTableAction.total)}</strong>
                  </div>
                </div>
              )}

              <div className="table-modal-actions">
                <button
                  className="primary-button full"
                  onClick={() => startOrderForTable(modalTableAction)}
                >
                  <UtensilsCrossed size={17} />
                  <span>{modalTableAction.status === "occupied" ? "Add More Dishes" : "Seat & Take Order"}</span>
                </button>

                {modalTableAction.status === "occupied" && (
                  <button
                    className="outline-button full"
                    onClick={() => {
                      setModalTableAction(null);
                      setPage("status");
                    }}
                  >
                    <Eye size={16} /> View Kitchen Status
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================= CART REVIEW MODAL ======================= */}
      {showCart && (
        <div className="modal-backdrop" onClick={() => setShowCart(false)}>
          <div className="quick-modal cart-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="cart-modal-title">
                <ChefHat size={20} />
                <div>
                  <h3>Current Order</h3>
                  <small>
                    {orderType === "Dine-in"
                      ? (selectedTable ? `Table ${selectedTable}` : "No Table Selected")
                      : `Takeaway · ${takeawayName || "Walk-in"}`}
                  </small>
                </div>
              </div>
              <button onClick={() => setShowCart(false)} aria-label="Close cart review">
                <X size={18} />
              </button>
            </div>

            <div className="cart-modal-body">
              {cartItems.length === 0 ? (
                <div className="cart-modal-empty">
                  <p>Your cart is empty</p>
                  <small>Select dishes with Full or Half portions to build an order.</small>
                </div>
              ) : (
                <div className="cart-modal-items-list">
                  {cartItems.map((item) => (
                    <div className="cart-modal-item-row" key={item.cartKey}>
                      <div className="cart-modal-item-info">
                        <div className="cart-modal-item-title">
                          <span className={`veg-mark ${item.type === "Veg" ? "veg" : "nonveg"}`}>
                            <i />
                          </span>
                          <strong>{item.dishName}</strong>
                        </div>
                        <div className="cart-modal-portion-tag">
                          {item.portion ? (
                            <span className="portion-tag-pill">
                              {item.portion} Plate · {money(item.unitPrice)}
                            </span>
                          ) : (
                            <span className="portion-tag-pill standard">
                              Standard · {money(item.unitPrice)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="cart-modal-qty-actions">
                        <div className="qty-control mini">
                          <button
                            aria-label={`Decrease ${item.displayName}`}
                            onClick={() => changeQty(item.dishName, -1, item.portion)}
                          >
                            <Minus size={13} strokeWidth={2.4} />
                          </button>
                          <b>{item.qty}</b>
                          <button
                            aria-label={`Increase ${item.displayName}`}
                            onClick={() => changeQty(item.dishName, 1, item.portion)}
                          >
                            <Plus size={13} strokeWidth={2.4} />
                          </button>
                        </div>
                        <div className="cart-modal-item-total">
                          <strong>{money(item.itemTotal)}</strong>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="cart-modal-summary-box">
                    <div className="summary-line">
                      <span>Total Items:</span>
                      <b>{cartCount} items</b>
                    </div>
                    <div className="summary-line grand">
                      <span>Grand Total:</span>
                      <strong>{money(cartTotal)}</strong>
                    </div>
                  </div>

                  <div className="cart-modal-actions">
                    <button
                      className="primary-button full"
                      onClick={() => {
                        setShowCart(false);
                        sendOrder();
                      }}
                    >
                      <ChefHat size={18} />
                      <span>Dispatch KOT ({money(cartTotal)})</span>
                    </button>
                    <button
                      className="outline-button full"
                      onClick={() => {
                        setCart({});
                        notify("Cart cleared");
                        setShowCart(false);
                      }}
                    >
                      Clear Cart
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================= DIGITAL KOT TICKET MODAL ======================= */}
      {modalKot && (
        <div className="modal-backdrop" onClick={() => setModalKot(null)}>
          <div className="quick-modal kot-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="kot-header-brand">
                <ChefHat size={20} />
                <h3>Kitchen Order Ticket</h3>
              </div>
              <button onClick={() => setModalKot(null)} aria-label="Close KOT ticket">
                <X size={18} />
              </button>
            </div>

            <div className="kot-ticket-paper">
              <div className="kot-ticket-top">
                <b>JEVAN FAMILY RESTAURANT</b>
                <p>KITCHEN ORDER TICKET (KOT)</p>
                <div className="kot-docket-info">
                  <span>Docket: <b>{modalKot.id}</b></span>
                  <span>Table: <b>{modalKot.table}</b></span>
                </div>
                <div className="kot-docket-meta">
                  <small>Captain: Amit S.</small>
                  <small>Time: {modalKot.time}</small>
                </div>
              </div>

              <div className="kot-items-table">
                <div className="kot-th">
                  <span>Item Name</span>
                  <span className="th-qty">Qty</span>
                </div>
                {modalKot.items.map((it, idx) => {
                  const parts = it.split(" × ");
                  return (
                    <div className="kot-tr" key={idx}>
                      <span>{parts[0]}</span>
                      <b className="tr-qty">{parts[1] || "1"}</b>
                    </div>
                  );
                })}
              </div>

              {modalKot.notes && (
                <div className="kot-notes-banner">
                  <b>CHEF NOTE:</b>
                  <p>{modalKot.notes}</p>
                </div>
              )}

              <div className="kot-ticket-foot">
                <small>Printed via Captain Terminal · Demo Mode</small>
              </div>
            </div>

            <div className="modal-buttons-row">
              <button
                className="primary-button full"
                onClick={() => {
                  playChime("bell");
                  notify(`KOT ${modalKot.id} reprint sent to kitchen printer`);
                  setModalKot(null);
                }}
              >
                <Printer size={16} /> Reprint Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================= GUEST INVOICE RECEIPT MODAL ======================= */}
      {modalReceipt && (
        <div className="modal-backdrop" onClick={() => setModalReceipt(null)}>
          <div className="quick-modal receipt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="receipt-head-title">
                <Receipt size={20} />
                <h3>Guest Check Invoice</h3>
              </div>
              <button onClick={() => setModalReceipt(null)} aria-label="Close invoice">
                <X size={18} />
              </button>
            </div>

            <div className="receipt-paper">
              <div className="receipt-brand">
                <h4>JEVAN FAMILY RESTAURANT</h4>
                <p>Authentic Family Dining & Banquets</p>
                <small>GSTIN: 27AAAAJ0123M1Z5 · FSSAI: 11521018000412</small>
              </div>

              <div className="receipt-meta">
                <div>
                  <span>Bill No: <b>{modalReceipt.id}</b></span>
                  <span>Table: <b>{modalReceipt.table}</b></span>
                </div>
                <div>
                  <span>Date: {modalReceipt.date}</span>
                  <span>Captain: Amit</span>
                </div>
              </div>

              <div className="receipt-divider" />

              <div className="receipt-subtotal-block">
                <div className="receipt-line">
                  <span>Subtotal ({modalReceipt.items} items):</span>
                  <span>{money(Math.round(modalReceipt.total / 1.05))}</span>
                </div>
                <div className="receipt-line">
                  <span>CGST (2.5%):</span>
                  <span>{money(Math.round((modalReceipt.total / 1.05) * 0.025))}</span>
                </div>
                <div className="receipt-line">
                  <span>SGST (2.5%):</span>
                  <span>{money(Math.round((modalReceipt.total / 1.05) * 0.025))}</span>
                </div>
                <div className="receipt-divider" />
                <div className="receipt-total-line">
                  <strong>GRAND TOTAL:</strong>
                  <strong>{money(modalReceipt.total)}</strong>
                </div>
              </div>

              <div className="receipt-payment-status">
                <div className="payment-chip">
                  <span>Status: <b>{modalReceipt.payment}</b></span>
                  {modalReceipt.paymentMode && <span>Mode: {modalReceipt.paymentMode}</span>}
                </div>
                <div className="qr-box">
                  <QrCode size={56} />
                  <small>Scan to Pay via UPI</small>
                </div>
              </div>

              <div className="receipt-footer-text">
                <p>Thank you for dining with Jevan!</p>
                <small>For feedback visit jevanrestaurant.com</small>
              </div>
            </div>

            <div className="modal-buttons-row">
              <button
                className="primary-button full"
                onClick={() => {
                  playChime("tap");
                  notify(`Invoice ${modalReceipt.id} printed for guest`);
                  setModalReceipt(null);
                }}
              >
                <Printer size={16} /> Print Guest Invoice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================= END MODALS ======================= */}
    </div>
  );
}
