import React from 'react';
import {
  Bell,
  CheckCheck,
  ShoppingBag,
  ShieldCheck,
  CreditCard,
  PackageOpen,
  Settings,
} from 'lucide-react';
import { NotificationCategory, NotificationItem } from '../data/dashboardData';

interface NotificationDropdownProps {
  isOpen: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onMarkOneRead: (id: string) => void;
}

const CATEGORY_META: Record<
  NotificationCategory,
  { icon: React.ComponentType<{ className?: string }>; bg: string; fg: string }
> = {
  order: { icon: ShoppingBag, bg: 'bg-[#F7EAE0]/85', fg: 'text-[#681D1C]' },
  verification: { icon: ShieldCheck, bg: 'bg-[#FEF3C7]/85', fg: 'text-[#B45309]' },
  payment: { icon: CreditCard, bg: 'bg-[#E6F6EE]/85', fg: 'text-[#15965B]' },
  inventory: { icon: PackageOpen, bg: 'bg-[#FEE2E2]/85', fg: 'text-[#DC4545]' },
  system: { icon: Settings, bg: 'bg-[#F4ECE0]/85', fg: 'text-[#521413]' },
};

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  isOpen,
  notifications,
  onClose,
  onMarkAllRead,
  onMarkOneRead,
}) => {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="jevan-glass-popover absolute -right-11 sm:right-0 mt-2 w-[330px] sm:w-[380px] max-w-[calc(100vw-1.5rem)] rounded-2xl z-50 overflow-hidden"
      role="dialog"
      aria-label="Notifications"
    >
      <div className="flex items-center justify-between border-b border-white/60 bg-white/45 px-4 py-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#681D1C]" />
          <h3 className="text-sm font-semibold text-[#2B1B18]">Notifications</h3>
          {unreadCount > 0 && (
            <span className="rounded-full bg-[#681D1C]/90 px-2 py-0.5 text-[11px] font-semibold text-white">
              {unreadCount} new
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onMarkAllRead}
          disabled={unreadCount === 0}
          className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#681D1C] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <CheckCheck className="h-3.5 w-3.5" />
          Mark All as Read
        </button>
      </div>

      <div className="jevan-scroll max-h-[360px] divide-y divide-[#681D1C]/8 overflow-y-auto">
        {notifications.map((item) => {
          const meta = CATEGORY_META[item.category];
          const Icon = meta.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onMarkOneRead(item.id)}
              className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/70 cursor-pointer ${
                item.read ? 'bg-transparent' : 'bg-[#F7EAE0]/45'
              }`}
            >
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl backdrop-blur-sm border border-white/60 ${meta.bg} ${meta.fg}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p
                    className={`text-[13px] leading-snug ${
                      item.read
                        ? 'font-medium text-[#2B1B18]'
                        : 'font-semibold text-[#2B1B18]'
                    }`}
                  >
                    {item.title}
                  </p>
                  {!item.read && (
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#D94B38]"
                      aria-label="Unread"
                    />
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#756560] leading-relaxed">
                  {item.description}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#A39690]">
                  {item.time}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="border-t border-white/60 bg-white/40 px-4 py-2.5 text-center">
        <button
          type="button"
          onClick={onClose}
          className="jevan-btn-glass rounded-lg px-3.5 py-1 text-xs font-medium text-[#756560] hover:text-[#2B1B18] cursor-pointer"
        >
          Close notifications
        </button>
      </div>
    </div>
  );
};
