import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Monitor,
  Power,
  QrCode,
  RefreshCw,
  Store,
} from 'lucide-react';
import {
  INITIAL_STORE_CHANNELS,
  OUTLETS,
  OutletId,
  StoreChannelConfig,
  StoreChannelKey,
} from '../data/dashboardData';

interface MenuStoreActionsPageProps {
  selectedOutlet: OutletId;
  onBackToDashboard: () => void;
  onActionToast: (message: string) => void;
}

export const MenuStoreActionsPage: React.FC<MenuStoreActionsPageProps> = ({
  selectedOutlet,
  onBackToDashboard,
  onActionToast,
}) => {
  const [channels, setChannels] = useState<StoreChannelConfig[]>(INITIAL_STORE_CHANNELS);
  const [activeChannelKey, setActiveChannelKey] = useState<StoreChannelKey | null>(null);

  const outletScopeLabel =
    selectedOutlet === 'all'
      ? 'All Outlets'
      : OUTLETS.find((o) => o.id === selectedOutlet)?.name ?? 'All Outlets';

  const activeChannel = channels.find((c) => c.key === activeChannelKey) ?? null;

  const toggleOutletOnline = (
    channelKey: StoreChannelKey,
    outletId: Exclude<OutletId, 'all'>
  ) => {
    setChannels((prev) =>
      prev.map((ch) => {
        if (ch.key !== channelKey) return ch;
        return {
          ...ch,
          outlets: ch.outlets.map((o) =>
            o.outletId === outletId
              ? { ...o, isOnline: !o.isOnline, menuSyncedAt: 'Just now' }
              : o
          ),
        };
      })
    );
    const outletName = OUTLETS.find((o) => o.id === outletId)?.name ?? outletId;
    onActionToast(`Updated store status for ${outletName}.`);
  };

  const syncChannelMenu = (
    channelKey: StoreChannelKey,
    outletId: Exclude<OutletId, 'all'>
  ) => {
    setChannels((prev) =>
      prev.map((ch) => {
        if (ch.key !== channelKey) return ch;
        return {
          ...ch,
          outlets: ch.outlets.map((o) =>
            o.outletId === outletId ? { ...o, menuSyncedAt: 'Synced just now' } : o
          ),
        };
      })
    );
    const outletName = OUTLETS.find((o) => o.id === outletId)?.name ?? outletId;
    onActionToast(`Synced menu items to ${outletName}.`);
  };

  const renderChannelIcon = (ch: StoreChannelConfig) => {
    if (ch.key === 'home-website') {
      return (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFF3E6] text-[#C25E10] border border-[#C25E10]/15">
          <Monitor className="h-6 w-6" />
        </div>
      );
    }
    if (ch.key === 'zomato') {
      return (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E23744] text-[10px] font-extrabold tracking-tight text-white shadow-xs">
          zomato
        </div>
      );
    }
    if (ch.key === 'swiggy') {
      return (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FC8019] text-lg font-extrabold text-white shadow-xs">
          S
        </div>
      );
    }
    if (ch.key === 'jungle-works') {
      return (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E6F6EE] text-sm font-extrabold text-[#15965B] border border-[#15965B]/20">
          JW
        </div>
      );
    }
    if (ch.key === 'pickup-qr') {
      return (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F7EAE0] text-[#681D1C] border border-[#681D1C]/20">
          <QrCode className="h-6 w-6" />
        </div>
      );
    }
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F4ECE0] text-[#2B1B18] border border-[#681D1C]/15">
        <Store className="h-6 w-6" />
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb + Back Button Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-sm font-medium"
        >
          <span className="text-[#5A4B46]">{outletScopeLabel}</span>
          <ChevronRight className="h-4 w-4 text-[#7F6F69]" />
          <button
            type="button"
            onClick={() => setActiveChannelKey(null)}
            className={`cursor-pointer ${
              activeChannel
                ? 'text-[#5A4B46] hover:text-[#681D1C]'
                : 'font-bold text-[#681D1C]'
            }`}
          >
            Thirdparty User List
          </button>
          {activeChannel && (
            <>
              <ChevronRight className="h-4 w-4 text-[#7F6F69]" />
              <span className="font-bold text-[#681D1C]">{activeChannel.name}</span>
            </>
          )}
        </nav>

        <button
          type="button"
          onClick={() => {
            if (activeChannel) {
              setActiveChannelKey(null);
            } else {
              onBackToDashboard();
            }
          }}
          className="jevan-btn-glass inline-flex h-9.5 items-center gap-1.5 rounded-xl px-4 text-[13px] font-semibold cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
      </div>

      {/* Main 6-Card Grid OR Selected Channel Drill-Down */}
      {!activeChannel ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {channels.map((ch) => {
            const visibleOutlets =
              selectedOutlet === 'all'
                ? ch.outlets
                : ch.outlets.filter((o) => o.outletId === selectedOutlet);
            const onlineCount = visibleOutlets.filter((o) => o.isOnline).length;

            return (
              <button
                key={ch.key}
                type="button"
                onClick={() => setActiveChannelKey(ch.key)}
                className="jevan-card jevan-card-hover flex items-center justify-between gap-4 p-5 text-left cursor-pointer"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {renderChannelIcon(ch)}
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-bold text-[#1F1210]">
                      {ch.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#5A4B46]">
                      {ch.subtitle} • {onlineCount}/{visibleOutlets.length} online
                    </p>
                  </div>
                </div>

                <ChevronRight className="h-4 w-4 shrink-0 text-[#7F6F69]" />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="jevan-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-4">
              {renderChannelIcon(activeChannel)}
              <div>
                <h2 className="font-display text-lg font-bold text-[#1F1210]">
                  {activeChannel.name} — Store &amp; Menu Controls
                </h2>
                <p className="text-xs text-[#5A4B46]">
                  Toggle outlet store status, sync menu updates, and monitor prep timings
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeChannel.outlets
              .filter(
                (o) => selectedOutlet === 'all' || o.outletId === selectedOutlet
              )
              .map((store) => {
                const outletInfo = OUTLETS.find((out) => out.id === store.outletId);
                return (
                  <div
                    key={store.outletId}
                    className="jevan-card p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#1F1210]">
                          {outletInfo?.name ?? store.outletId}
                        </h3>
                        <p className="text-xs font-mono text-[#5A4B46] mt-0.5">
                          Store ID: {store.storeCode} • Avg Prep {store.avgPrepMins} min
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          store.isOnline
                            ? 'bg-[#15965B] text-white'
                            : 'bg-[#DC4545] text-white'
                        }`}
                      >
                        {store.isOnline ? 'Store Online' : 'Store Offline'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className="jevan-glass-subtle rounded-xl p-2.5">
                        <p className="text-[11px] text-[#5A4B46]">Active Items</p>
                        <p className="font-display text-sm font-bold text-[#1F1210]">
                          {store.activeItems}
                        </p>
                      </div>
                      <div className="jevan-glass-subtle rounded-xl p-2.5">
                        <p className="text-[11px] text-[#5A4B46]">Out of Stock</p>
                        <p className="font-display text-sm font-bold text-[#DC4545]">
                          {store.outOfStockItems}
                        </p>
                      </div>
                      <div className="jevan-glass-subtle rounded-xl p-2.5">
                        <p className="text-[11px] text-[#5A4B46]">Last Sync</p>
                        <p className="text-xs font-semibold text-[#1F1210] mt-0.5">
                          {store.menuSyncedAt}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          toggleOutletOnline(activeChannel.key, store.outletId)
                        }
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                          store.isOnline
                            ? 'jevan-btn-glass text-[#DC4545]'
                            : 'jevan-btn-primary'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                        {store.isOnline ? 'Turn Store Offline' : 'Turn Store Online'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          syncChannelMenu(activeChannel.key, store.outletId)
                        }
                        className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#681D1C] cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Sync Menu
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
};
