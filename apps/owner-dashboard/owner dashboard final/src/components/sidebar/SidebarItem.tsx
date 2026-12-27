import React from 'react';

interface SidebarItemProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive: boolean;
  collapsed: boolean;
  badgeCount?: number;
  isSubItem?: boolean;
  onClick: () => void;
}

export const SidebarItem: React.FC<SidebarItemProps> = ({
  label,
  icon: Icon,
  isActive,
  collapsed,
  badgeCount,
  isSubItem = false,
  onClick,
}) => {
  const showBadge = typeof badgeCount === 'number' && badgeCount > 0;

  if (isSubItem) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={label}
        aria-current={isActive ? 'page' : undefined}
        className={`group flex w-full min-h-[36px] items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-all duration-150 cursor-pointer ${
          isActive
            ? 'bg-[#A43833]/85 backdrop-blur-md border border-white/25 font-semibold text-white shadow-xs'
            : 'text-white/80 hover:bg-white/12 hover:text-white border border-transparent'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Icon className="h-3.5 w-3.5 shrink-0 text-white/90" />
          <span className="truncate">{label}</span>
        </span>
        {showBadge && (
          <span className="shrink-0 rounded-full bg-white/18 border border-white/20 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
            {badgeCount}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="relative group/item">
      <button
        type="button"
        onClick={onClick}
        title={collapsed ? label : undefined}
        aria-label={label}
        aria-current={isActive ? 'page' : undefined}
        className={`group relative flex w-full min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 cursor-pointer ${
          isActive
            ? 'bg-[#A43833]/85 backdrop-blur-md text-white shadow-[0_4px_14px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.28)] border border-white/25'
            : 'text-white/88 hover:bg-white/12 hover:backdrop-blur-sm hover:text-white border border-transparent'
        } ${collapsed ? 'justify-center px-2' : ''}`}
      >
        <Icon className="h-[18px] w-[18px] shrink-0 text-white" />
        {!collapsed && (
          <span className="flex flex-1 items-center justify-between gap-2 min-w-0">
            <span className="truncate">{label}</span>
            {showBadge && (
              <span className="shrink-0 rounded-full bg-[#D94B38] border border-white/25 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                {badgeCount}
              </span>
            )}
          </span>
        )}
        {collapsed && showBadge && (
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#F5C58A] ring-2 ring-[#681D1C]" />
        )}
      </button>

      {/* Visual tooltip when collapsed on desktop/tablet */}
      {collapsed && (
        <span
          role="tooltip"
          className="pointer-events-none invisible opacity-0 group-hover/item:visible group-hover/item:opacity-100 absolute left-full top-1/2 z-50 ml-2.5 -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#1F1210] px-2.5 py-1.5 text-[11.5px] font-semibold text-white shadow-lg transition-opacity duration-150"
        >
          {label}
          {showBadge ? ` (${badgeCount})` : ''}
        </span>
      )}
    </div>
  );
};
