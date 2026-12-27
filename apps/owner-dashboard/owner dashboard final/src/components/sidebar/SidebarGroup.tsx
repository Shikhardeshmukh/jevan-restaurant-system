import React from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { OutletSubNavItem } from './outletSidebarConfig';
import { OutletNavRoute } from '../../data/outletOperationsData';
import { SidebarItem } from './SidebarItem';

interface SidebarGroupProps {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: OutletSubNavItem[];
  activeRoute: OutletNavRoute;
  isOpen: boolean;
  collapsed: boolean;
  badgeCount?: number;
  resolveBadge: (item: OutletSubNavItem) => number | undefined;
  onToggle: (id: string) => void;
  onSelectRoute: (route: OutletNavRoute) => void;
}

export const SidebarGroup: React.FC<SidebarGroupProps> = ({
  id,
  label,
  icon: Icon,
  items,
  activeRoute,
  isOpen,
  collapsed,
  badgeCount,
  resolveBadge,
  onToggle,
  onSelectRoute,
}) => {
  const hasActiveChild = items.some((item) => item.route === activeRoute);
  const showGroupBadge = typeof badgeCount === 'number' && badgeCount > 0;

  return (
    <div className="pt-0.5">
      <div className="relative group/group">
        <button
          type="button"
          onClick={() => {
            if (collapsed && items.length > 0) {
              onSelectRoute(items[0].route);
            } else {
              onToggle(id);
            }
          }}
          title={collapsed ? label : undefined}
          aria-label={label}
          aria-expanded={!collapsed ? isOpen : undefined}
          className={`group relative flex w-full min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 cursor-pointer ${
            hasActiveChild
              ? collapsed
                ? 'bg-[#A43833]/85 backdrop-blur-md border border-white/25 text-white shadow-xs'
                : 'bg-white/10 border border-white/15 text-white font-semibold'
              : 'text-white/90 hover:bg-white/12 hover:backdrop-blur-sm hover:text-white border border-transparent'
          } ${collapsed ? 'justify-center px-2' : ''}`}
        >
          <Icon className="h-[18px] w-[18px] shrink-0 text-white" />
          {!collapsed && (
            <>
              <span className="flex-1 truncate text-left">{label}</span>
              {showGroupBadge && !isOpen && (
                <span className="rounded-full bg-[#D94B38] border border-white/25 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                  {badgeCount}
                </span>
              )}
              {isOpen ? (
                <ChevronDown className="h-4 w-4 shrink-0 text-white/75 transition-transform duration-150" />
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0 text-white/75 transition-transform duration-150" />
              )}
            </>
          )}
          {collapsed && showGroupBadge && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#F5C58A] ring-2 ring-[#681D1C]" />
          )}
        </button>

        {collapsed && (
          <span
            role="tooltip"
            className="pointer-events-none invisible opacity-0 group-hover/group:visible group-hover/group:opacity-100 absolute left-full top-1/2 z-50 ml-2.5 -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#1F1210] px-2.5 py-1.5 text-[11.5px] font-semibold text-white shadow-lg transition-opacity duration-150"
          >
            {label}
          </span>
        )}
      </div>

      {!collapsed && isOpen && (
        <div className="mt-1 ml-3.5 space-y-1 border-l border-white/18 pl-2.5">
          {items.map((sub) => (
            <SidebarItem
              key={sub.route}
              label={sub.label}
              icon={sub.icon}
              isActive={activeRoute === sub.route}
              collapsed={false}
              badgeCount={resolveBadge(sub)}
              isSubItem
              onClick={() => onSelectRoute(sub.route)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
