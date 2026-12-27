import { OutletNavRoute, SpecificOutletId } from './outletOperationsData';
import { OUTLET_SIDEBAR_SECTIONS } from '../components/sidebar/outletSidebarConfig';

export type ManagerAccessLevel = 'none' | 'read' | 'write';

export type PermissionOutletScope = 'jevan-store' | SpecificOutletId;

export const PERMISSION_OUTLET_OPTIONS: {
  id: PermissionOutletScope;
  label: string;
  code: string;
}[] = [
  { id: 'jevan-store', label: 'Jevan Store', code: '87029' },
  { id: 'indore', label: 'Indore Outlet', code: '78619' },
  { id: 'bhopal', label: 'Bhopal Outlet', code: '87029' },
  { id: 'ujjain', label: 'Ujjain Outlet', code: '91042' },
  { id: 'dewas', label: 'Dewas Outlet', code: '94218' },
];

export type OutletPermissionMatrix = Record<OutletNavRoute, ManagerAccessLevel>;

export type AllOutletPermissionsState = Record<
  PermissionOutletScope,
  OutletPermissionMatrix
>;

export const ALL_OUTLET_PERMISSION_ROUTES: OutletNavRoute[] = (() => {
  const routes: OutletNavRoute[] = [];
  for (const sec of OUTLET_SIDEBAR_SECTIONS) {
    if (sec.route) routes.push(sec.route);
    if (sec.children) {
      for (const child of sec.children) {
        routes.push(child.route);
      }
    }
  }
  return routes;
})();

export function buildDefaultOutletPermissions(): OutletPermissionMatrix {
  const map = {} as OutletPermissionMatrix;
  for (const route of ALL_OUTLET_PERMISSION_ROUTES) {
    // Default: full Write access for Store Manager / Outlet Manager until restricted
    map[route] = 'write';
  }
  // Ensure settings routes also have defaults if ever checked
  map['outlet-set-profile'] = 'read';
  map['outlet-set-hours'] = 'read';
  map['outlet-set-tax'] = 'none';
  map['outlet-set-payment'] = 'none';
  map['outlet-sales-category-wise'] = 'write';
  map['outlet-sales-peak-hours'] = 'write';
  map['outlet-sales-order-source'] = 'write';
  return map;
}

export function buildInitialAllOutletPermissions(): AllOutletPermissionsState {
  return {
    'jevan-store': buildDefaultOutletPermissions(),
    indore: buildDefaultOutletPermissions(),
    bhopal: buildDefaultOutletPermissions(),
    ujjain: buildDefaultOutletPermissions(),
    dewas: buildDefaultOutletPermissions(),
  };
}

export const MANAGER_PERMISSIONS_STORAGE_KEY = 'jevan.manager.permissions.v1';

export function loadSavedManagerPermissions(): AllOutletPermissionsState {
  const fallback = buildInitialAllOutletPermissions();
  try {
    const raw = window.localStorage.getItem(MANAGER_PERMISSIONS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AllOutletPermissionsState>;
    const merged = { ...fallback };
    for (const scope of PERMISSION_OUTLET_OPTIONS.map((o) => o.id)) {
      if (parsed[scope]) {
        merged[scope] = {
          ...fallback[scope],
          ...parsed[scope],
        };
      }
    }
    return merged;
  } catch {
    return fallback;
  }
}
