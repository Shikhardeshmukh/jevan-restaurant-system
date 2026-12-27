const User = require('./models/User');
const Settings = require('./models/Settings');
const Table = require('./models/Table');
const MenuItem = require('./models/MenuItem');
const Reservation = require('./models/Reservation');
const { TaxRule, DiscountRule, Customer, InventoryItem } = require('./models/Operations');
const config = require('./config/env');
const { buildQrUrl } = require('./services/qrService');

async function seedDatabase({ onlyIfEmpty = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (onlyIfEmpty && existingUsers > 0) {
    return { seeded: false };
  }

  const production = process.env.NODE_ENV === 'production';

  // 1. Settings (300m geofence + 80mm IP printers!)
  await Settings.findOneAndUpdate(
    { key: 'default' },
    {
      $setOnInsert: {
        key: 'default',
        restaurantName: 'जेवण फॅमिली रेस्टॉरंट',
        restaurantEnglishName: 'Jevan Family Restaurant',
        tagline: 'Pure Maharashtrian & Multi-Cuisine Dining',
        address: 'FC Road, Shivajinagar, Pune - 411005',
        phone: '07969 223344',
        email: 'info@jevanrestaurant.in',
        websiteUrl: 'https://www.jevanrestaurant.in',
        qrMenuUrl: config.qrMenuUrl,
        gstin: '27AABCT8192K1Z9',
        fssai: '11521034000412',
        cgstRate: 2.5,
        sgstRate: 2.5,
        serviceChargeRate: 0,
        geofence: {
          enabled: config.geofence.enabled,
          lat: config.geofence.lat,
          lng: config.geofence.lng,
          radiusMeters: config.geofence.radiusMeters,
          accuracyBufferMeters: config.geofence.accuracyBufferMeters,
        },
        printing: {
          mode: config.printer.mode,
          footerMessage: 'Thank you for dining with us! Visit Again.',
          upiId: 'jevanrestaurant@upi',
          printers: [
            {
              id: 'billing-main',
              name: 'Billing Counter 80mm Thermal',
              role: 'billing',
              ip: config.printer.billingIp,
              port: config.printer.billingPort,
              paperWidth: '80mm',
              charsPerLine: 48,
              enabled: true,
              autoPrint: true,
              copies: 1,
              buzzer: false,
              autoCut: true,
            },
            {
              id: 'kitchen-kot',
              name: 'Kitchen KOT 80mm Thermal',
              role: 'kitchen',
              ip: config.printer.kitchenIp,
              port: config.printer.kitchenPort,
              paperWidth: '80mm',
              charsPerLine: 48,
              enabled: true,
              autoPrint: true,
              copies: 1,
              buzzer: true,
              autoCut: true,
            },
          ],
        },
      },
    },
    { upsert: true, new: true }
  );

  // 2. Staff Users
  if (production) {
    const missing = ['OWNER', 'MANAGER', 'CASHIER', 'CAPTAIN']
      .map((r) => `SEED_${r}_PASSWORD`)
      .filter((k) => (process.env[k] || '').length < 8);
    if (missing.length) throw new Error(`Set ${missing.join(', ')} (8+ characters) before the first production start.`);
  }
  const usersToSeed = [
    {
      username: 'owner',
      email: 'riya@jevanpos.in',
      password: process.env.SEED_OWNER_PASSWORD || 'owner123',
      displayName: 'Riya Sharma',
      initials: 'RS',
      role: 'owner',
      allowedPortals: ['outlets', 'jevan-store', 'pos', 'captain'],
      phone: '+91 98220 00001',
    },
    {
      username: 'manager',
      email: 'store@jevanpos.in',
      password: process.env.SEED_MANAGER_PASSWORD || 'manager123',
      displayName: 'Store Manager',
      initials: 'SM',
      role: 'store-manager',
      allowedPortals: ['jevan-store'],
      phone: '+91 98220 00002',
    },
    {
      username: 'cashier',
      email: 'cashier@jevan.com',
      password: process.env.SEED_CASHIER_PASSWORD || 'cashier123',
      displayName: 'Ramesh Kulkarni',
      initials: 'RK',
      role: 'cashier',
      allowedPortals: ['pos'],
      assignedCounter: 'Main Counter #1',
      phone: '+91 98220 00003',
    },
    {
      username: 'captain',
      email: 'captain@jevan.com',
      password: process.env.SEED_CAPTAIN_PASSWORD || 'captain123',
      displayName: 'Captain Amit',
      initials: 'CA',
      role: 'captain',
      allowedPortals: ['captain', 'pos'],
      phone: '+91 98220 00004',
    },
  ];

  for (const u of usersToSeed) {
    const exists = await User.findOne({ username: u.username });
    if (!exists) {
      const passwordHash = await User.hashPassword(u.password);
      await User.create({
        username: u.username,
        email: u.email,
        passwordHash,
        displayName: u.displayName,
        initials: u.initials,
        role: u.role,
        allowedPortals: u.allowedPortals,
        assignedCounter: u.assignedCounter || '',
        phone: u.phone,
      });
    }
  }

  // 3. Tables (AC, Garden, Non-AC, Rooftop — covers POS + Captain + QR Menu!)
  const tablesToSeed = [
    { tableId: 'T01', zone: 'AC', floor: 'Ground Floor', section: 'Main Hall (GF)', seats: 2 },
    { tableId: 'T02', zone: 'AC', floor: 'Ground Floor', section: 'Main Hall (GF)', seats: 4 },
    { tableId: 'T03', zone: 'AC', floor: 'Ground Floor', section: 'Main Hall (GF)', seats: 2 },
    { tableId: 'T04', zone: 'AC', floor: 'Ground Floor', section: 'Main Hall (GF)', seats: 6 },
    { tableId: 'T05', zone: 'Non-AC', floor: 'Ground Floor', section: 'Main Hall (GF)', seats: 4 },
    { tableId: 'T06', zone: 'Non-AC', floor: 'Ground Floor', section: 'Main Hall (GF)', seats: 2 },
    { tableId: 'T07', zone: 'AC', floor: '1st Floor', section: 'Family Lounge (1F)', seats: 4 },
    { tableId: 'T08', zone: 'AC', floor: '1st Floor', section: 'Family Lounge (1F)', seats: 4 },
    { tableId: 'T09', zone: 'AC', floor: '1st Floor', section: 'Family Lounge (1F)', seats: 6 },
    { tableId: 'T10', zone: 'Garden', floor: '1st Floor', section: 'Family Lounge (1F)', seats: 2 },
    { tableId: 'T11', zone: 'Garden', floor: 'Rooftop Terrace', section: 'Sky Terrace (RF)', seats: 4 },
    { tableId: 'T12', zone: 'Smoking-Zone', floor: 'Rooftop Terrace', section: 'Sky Terrace (RF)', seats: 6 },
  ];

  for (const t of tablesToSeed) {
    const exists = await Table.findOne({ tableId: t.tableId });
    if (!exists) {
      const { token, url } = buildQrUrl(t.tableId, config.qrMenuUrl);
      await Table.create({
        ...t,
        name: `Table ${t.tableId}`,
        status: 'blank',
        qrActive: true,
        qrToken: token,
        qrUrl: url,
        qrGeneratedAt: new Date(),
      });
    }
  }

  // 4. Unified Menu Items (compatible with QR Menu, Captain App, POS Billing & Owner Dashboard)
  const menuToSeed = [
    {
      code: 'PBM-01', shortCode: 'MC01', name: 'Paneer Butter Masala', marathiName: 'पनीर बटर मसाला',
      category: 'Main Course', description: 'Rich, creamy tomato-based curry with soft cubes of paneer, butter and aromatic spices.',
      price: 280, halfPrice: 160, hasPortions: true, veg: true, popular: true, emoji: '🍛',
      image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80',
      tag: 'Bestseller', badge: 'Chef\'s Special', rating: 4.8, spicy: 1,
      weight: 'Full Plate (Serves 2)', halfWeight: 'Half Plate (Serves 1)',
      badges: ['Paneer', 'Creamy', 'Bestseller'],
      components: ['Cottage Cheese Cubes', 'Tomato Cashew Gravy', 'Butter Tempering'],
    },
    {
      code: 'PTK-01', shortCode: 'ST01', name: 'Paneer Tikka', marathiName: 'पनीर टिक्का',
      category: 'Starters', description: 'Char-grilled cottage cheese marinated in spiced yogurt with bell peppers & mint chutney.',
      price: 240, halfPrice: 140, hasPortions: true, veg: true, popular: true, emoji: '🍢',
      image: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80',
      tag: 'Spicy', badge: 'Bestseller', rating: 4.7, spicy: 2,
      weight: '8 Pcs (Full)', halfWeight: '4 Pcs (Half)',
      badges: ['Tandoor', 'Spiced', 'Crowd Fav'],
    },
    {
      code: 'DTK-01', shortCode: 'MC02', name: 'Dal Tadka', marathiName: 'दाल तडका',
      category: 'Main Course', description: 'Yellow lentils slow-cooked and tempered with garlic, cumin, ghee & dry red chillies.',
      price: 190, halfPrice: 110, hasPortions: true, veg: true, popular: false, emoji: '🥘',
      image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
      rating: 4.6, spicy: 1, weight: 'Full Plate', halfWeight: 'Half Plate',
    },
    {
      code: 'KCH-01', shortCode: 'MC03', name: 'Kadai Chicken', marathiName: 'कढई चिकन',
      category: 'Main Course', description: 'Tender chicken cooked with bell peppers and freshly roasted coriander spices.',
      price: 340, halfPrice: 200, hasPortions: true, veg: false, popular: true, emoji: '🍲',
      image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&q=80',
      tag: 'Popular', badge: 'Popular', rating: 4.7, spicy: 2,
    },
    {
      code: 'CTK-01', shortCode: 'ST02', name: 'Chicken Tikka', marathiName: 'चिकन टिक्का',
      category: 'Starters', description: 'Succulent char-grilled chicken pieces marinated in yogurt, chili & aromatic spices.',
      price: 290, halfPrice: 170, hasPortions: true, veg: false, popular: false, emoji: '🍗',
      image: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=600&q=80',
      rating: 4.7, spicy: 2,
    },
    {
      code: 'VSK-01', shortCode: 'ST03', name: 'Veg Seekh Kebab', marathiName: 'व्हेज सीख कबाब',
      category: 'Starters', description: 'Smoky minced vegetable skewers infused with aromatic Indian spices.',
      price: 190, halfPrice: 110, hasPortions: true, veg: true, popular: false, emoji: '🥙',
      image: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80',
      rating: 4.5, spicy: 2,
    },
    {
      code: 'BNN-01', shortCode: 'BR01', name: 'Butter Naan', marathiName: 'बटर नान',
      category: 'Breads', description: 'Soft, fluffy tandoor-baked flatbread brushed with melted butter.',
      price: 80, halfPrice: 45, hasPortions: true, veg: true, popular: true, emoji: '🫓',
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
      tag: 'Guest Fav', badge: 'Must Try', rating: 4.7,
      weight: '2 Pcs (Full)', halfWeight: '1 Pc (Half)',
    },
    {
      code: 'GNN-01', shortCode: 'BR02', name: 'Garlic Naan', marathiName: 'गार्लिक नान',
      category: 'Breads', description: 'Tandoor-baked naan topped with minced garlic, coriander, and butter.',
      price: 90, halfPrice: 50, hasPortions: true, veg: true, popular: false, emoji: '🫓',
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
      rating: 4.6,
    },
    {
      code: 'TRT-01', shortCode: 'BR03', name: 'Tandoori Roti', marathiName: 'तंदुरी रोटी',
      category: 'Breads', description: 'Crisp whole wheat unleavened flatbread straight from the clay oven.',
      price: 35, hasPortions: false, veg: true, popular: false, emoji: '🫓',
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
      rating: 4.4,
    },
    {
      code: 'VBR-01', shortCode: 'RC01', name: 'Veg Biryani', marathiName: 'व्हेज बिर्याणी',
      category: 'Rice', description: 'Fragrant basmati rice layered with seasonal vegetables, saffron & fried onions.',
      price: 260, halfPrice: 150, hasPortions: true, veg: true, popular: true, emoji: '🍚',
      image: 'https://images.unsplash.com/photo-1563379091339-03246963d96c?auto=format&fit=crop&w=600&q=80',
      tag: 'Chef\'s Pick', rating: 4.6,
    },
    {
      code: 'JRC-01', shortCode: 'RC02', name: 'Jeera Rice', marathiName: 'जिरा राईस',
      category: 'Rice', description: 'Fragrant aged basmati rice tossed with roasted cumin seeds.',
      price: 180, halfPrice: 110, hasPortions: true, veg: true, popular: false, emoji: '🍚',
      image: 'https://images.unsplash.com/photo-1563379091339-03246963d96c?auto=format&fit=crop&w=600&q=80',
      rating: 4.5,
    },
    {
      code: 'GJM-01', shortCode: 'DS01', name: 'Gulab Jamun', marathiName: 'गुलाब जामुन',
      category: 'Desserts', description: 'Warm golden khoya dumplings soaked in fragrant rose-cardamom sugar syrup.',
      price: 110, halfPrice: 60, hasPortions: true, veg: true, popular: true, emoji: '🍮',
      image: 'https://images.unsplash.com/photo-1666190092159-4d6e4f4b0b0d?auto=format&fit=crop&w=600&q=80',
      badge: 'Sweet Treat', rating: 4.8,
      weight: '4 Pcs (Full)', halfWeight: '2 Pcs (Half)',
    },
    {
      code: 'MCH-01', shortCode: 'DR01', name: 'Masala Chaas', marathiName: 'मसाला ताक',
      category: 'Drinks', description: 'Chilled spiced buttermilk blended with roasted cumin, mint & rock salt.',
      price: 60, halfPrice: 35, hasPortions: true, veg: true, popular: false, emoji: '🥛',
      image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80',
      rating: 4.5, kitchenStation: 'bar',
    },
    {
      code: 'MLS-01', shortCode: 'DR02', name: 'Mango Lassi', marathiName: 'मॅंगो लस्सी',
      category: 'Drinks', description: 'Thick, creamy yogurt blended with Alphonso mango pulp & cardamom.',
      price: 120, halfPrice: 70, hasPortions: true, veg: true, popular: true, emoji: '🥭',
      image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80',
      rating: 4.9, kitchenStation: 'bar',
    },
  ];

  for (const item of menuToSeed) {
    await MenuItem.findOneAndUpdate({ code: item.code }, { $setOnInsert: item }, { upsert: true });
  }

  // 5. Tax Rules & Discount Rules
  await TaxRule.findOneAndUpdate(
    { code: 'CGST-2.5' },
    { $setOnInsert: { name: 'CGST 2.5%', code: 'CGST-2.5', rate: 2.5, type: 'percentage', applicability: 'All', isActive: true } },
    { upsert: true }
  );
  await TaxRule.findOneAndUpdate(
    { code: 'SGST-2.5' },
    { $setOnInsert: { name: 'SGST 2.5%', code: 'SGST-2.5', rate: 2.5, type: 'percentage', applicability: 'All', isActive: true } },
    { upsert: true }
  );
  await DiscountRule.findOneAndUpdate(
    { code: 'WELCOME10' },
    { $setOnInsert: { name: 'Welcome 10% Off', code: 'WELCOME10', type: 'percentage', value: 10, minOrderAmount: 300, maxDiscountCap: 200, isActive: true } },
    { upsert: true }
  );

  // 6. Sample Customer, Inventory, Reservation (never in a real restaurant database)
  if (production) return { seeded: true };
  await Customer.findOneAndUpdate(
    { phone: '+91 98220 11442' },
    { $setOnInsert: { name: 'Aditya Patil', phone: '+91 98220 11442', locality: 'Kothrud, Pune', tier: 'VIP', totalVisits: 8, totalSpend: 12450, loyaltyPoints: 240, favoriteDish: 'Paneer Butter Masala' } },
    { upsert: true }
  );
  await InventoryItem.findOneAndUpdate(
    { sku: 'INV-PAN-01' },
    { $setOnInsert: { sku: 'INV-PAN-01', name: 'Fresh Malai Paneer', category: 'Dairy', availableQty: 3.5, minStockLevel: 5, unit: 'kg', unitCost: 380 } },
    { upsert: true }
  );

  const today = new Date().toLocaleDateString('en-CA');
  await Reservation.findOneAndUpdate(
    { confirmationCode: 'JEV-DEMO1' },
    {
      $setOnInsert: {
        confirmationCode: 'JEV-DEMO1',
        guestName: 'Sneha Deshmukh',
        guestPhone: '+91 98221 55443',
        tableId: 'T04',
        floorZone: 'AC',
        partySize: 4,
        date: today,
        time: '20:00',
        occasion: 'Family Dinner',
        source: 'Website',
        status: 'Confirmed',
      },
    },
    { upsert: true }
  );

  return { seeded: true };
}

module.exports = { seedDatabase };
