import { MENU_CATALOG, MENU_CATEGORIES } from './data/mockData';
import { apiRequest } from './api';

/** Replace the bundled sample menu with the MongoDB menu, so POS and QR prices match. */
export async function loadLiveMenu(): Promise<void> {
  const { items } = await apiRequest<{ items: any[] }>('/api/public/menu?availableOnly=true');
  const lines = items.flatMap((m) => {
    const base = {
      id: m._id, name: m.name, marathiName: m.marathiName, price: m.price, quantity: 1,
      category: m.category, isVeg: m.veg !== false, shortCode: m.shortCode, image: m.image,
      hasVariations: Boolean(m.variations?.length), variations: m.variations, addonsList: m.addonsList,
    };
    return m.halfPrice
      ? [base, { ...base, id: `${m._id}-half`, name: `${m.name} (Half)`, price: m.halfPrice, shortCode: m.shortCode && `${m.shortCode}H` }]
      : [base];
  });
  MENU_CATALOG.splice(0, MENU_CATALOG.length, ...lines);
  MENU_CATEGORIES.splice(0, MENU_CATEGORIES.length, 'Favorite Items', ...Array.from(new Set(items.map((m) => m.category))));
}
