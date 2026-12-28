import React, { useState } from 'react';
import logoUrl from '../assets/logo.png';
import {
  Menu,
  Search,
  Plus,
  Store,
  Radio,
  FileText,
  Clock,
  PauseCircle,
  Bell,
  LogOut,
  X,
  LayoutGrid
} from 'lucide-react';

interface HeaderProps {
  onMenuClick: () => void;
  onNewOrder: () => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  onOpenOrders: () => void;
  onOpenRecent: () => void;
  onOpenHold: () => void;
  onOpenAlerts: () => void;
  onOpenLiveView?: () => void;
  onOpenItemOnOff?: () => void;
  onOpenOperations?: () => void;
  onLogout?: () => void;
  ordersCount?: number;
  holdCount?: number;
  alertsCount?: number;
  activeView?: string;
}

export const Header: React.FC<HeaderProps> = ({
  onMenuClick,
  onNewOrder,
  searchQuery,
  setSearchQuery,
  onOpenOrders,
  onOpenRecent,
  onOpenHold,
  onOpenAlerts,
  onOpenLiveView,
  onOpenItemOnOff,
  onOpenOperations,
  onLogout,
  ordersCount = 0,
  holdCount = 0,
  alertsCount = 0,
  activeView,
}) => {
  const [itemsActive, setItemsActive] = useState<boolean>(true);
  const [mobileSearchOpen, setMobileSearchOpen] = useState<boolean>(false);

  return (
    <header className="sticky top-0 z-30 bg-[#f7f4ed]/95 backdrop-blur-md border-b border-[#e6decb] shadow-subtle transition-all flex-shrink-0">
      <div className="max-w-[1920px] mx-auto px-2.5 sm:px-4 lg:px-5 py-2 flex items-center justify-between gap-2 sm:gap-3 min-w-0">
        
        {/* Left: Hamburger, Clean Logo & New Order Button */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
          <button
            onClick={onMenuClick}
            aria-label="Toggle navigation drawer"
            className="p-1.5 sm:p-2 rounded-xl text-maroon-900 hover:bg-maroon-100/70 active:scale-95 transition-all duration-150 border border-transparent hover:border-maroon-200"
          >
            <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* Clean Logo without box cutout */}
          <div className="flex items-center cursor-pointer">
            <img
              src={logoUrl}
              alt="जेवण फॅमिली रेस्टॉरंट"
              className="h-8 sm:h-9 lg:h-10 w-auto object-contain drop-shadow-xs"
            />
          </div>

          {/* New Order Button directly on right side of logo */}
          <button
            onClick={onNewOrder}
            className="btn-premium-maroon h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1 shadow-xs whitespace-nowrap active:scale-95 transition-all cursor-pointer text-[#fdfaf6]"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#fdfaf6]" />
            <span className="text-[#fdfaf6]">New Order</span>
          </button>
        </div>

        {/* Center: Merged Search Bar (shown on lg+ so smaller desktop/tablet widths don't squish quick actions) */}
        <div className="hidden lg:flex flex-1 min-w-[110px] justify-center max-w-md xl:max-w-xl mx-1 xl:mx-2">
          <div className="relative w-full group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400 group-focus-within:text-maroon-800">
              <Search className="w-4 h-4 transition-colors" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Bill No. / KOT No."
              className="w-full h-8 sm:h-9 pl-9 pr-8 text-xs sm:text-sm bg-white/95 hover:bg-white focus:bg-white text-stone-800 rounded-lg border border-[#ded5c2] focus:border-maroon-800 focus:ring-2 focus:ring-maroon-800/15 focus:outline-none transition-all placeholder:text-stone-400 font-medium shadow-2xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-stone-400 hover:text-stone-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
          
          {/* Compact/Mobile Search Toggle (below lg) */}
          <button
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            aria-label="Toggle search input"
            className="lg:hidden p-1.5 rounded-xl text-maroon-900 hover:bg-maroon-100 transition-colors flex-shrink-0"
          >
            <Search className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Quick Actions Bar */}
          <div className="flex items-center gap-0.5 sm:gap-1 xl:gap-1.5 px-1.5 sm:px-2 py-1.5 rounded-xl bg-white/70 border border-[#e8dfcb] shadow-2xs max-w-full overflow-x-auto">
            {/* Item On/Off Toggle */}
            <div
              className="flex flex-col items-center justify-center px-1 sm:px-1.5 group cursor-pointer flex-shrink-0 whitespace-nowrap"
              onClick={() => {
                if (onOpenItemOnOff) {
                  onOpenItemOnOff();
                } else {
                  setItemsActive(!itemsActive);
                }
              }}
              title="Menu Item On/Off Management"
            >
              <div
                className={`relative inline-flex h-3.5 w-7 items-center rounded-full transition-colors ${
                  itemsActive ? 'bg-emerald-600' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white transition-transform ${
                    itemsActive ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </div>
              <span className="text-[9px] font-semibold text-stone-600 group-hover:text-maroon-900 transition-colors mt-0.5">
                Item On/Off
              </span>
            </div>

            <div className="h-5 w-px bg-stone-200 flex-shrink-0" />

            {/* Store Status */}
            <button
              title="Store Status: Online"
              className="flex flex-col items-center justify-center p-1 rounded-lg text-stone-700 hover:text-maroon-900 hover:bg-maroon-50/70 transition-all flex-shrink-0 whitespace-nowrap"
            >
              <Store className="w-3.5 h-3.5 text-emerald-700" />
              <span className="text-[9px] font-medium mt-0.5">Store</span>
            </button>

            {/* Live View */}
            <button
              onClick={onOpenLiveView}
              title="Kitchen Display System (KDS Live View)"
              className="flex flex-col items-center justify-center p-1 rounded-lg text-stone-700 hover:text-maroon-900 hover:bg-maroon-50/70 transition-all cursor-pointer flex-shrink-0 whitespace-nowrap"
            >
              <div className="relative">
                <Radio className="w-3.5 h-3.5 text-rose-600" />
                <span className="absolute -top-0.5 -right-0.5 w-1 h-1 rounded-full bg-rose-500 animate-ping" />
              </div>
              <span className="text-[9px] font-medium mt-0.5">Live View</span>
            </button>

            {/* Operations */}
            <button
              onClick={onOpenOperations}
              title="All Operations Page"
              className="flex flex-col items-center justify-center p-1 rounded-lg text-stone-700 hover:text-maroon-900 hover:bg-maroon-50/70 transition-all cursor-pointer flex-shrink-0 whitespace-nowrap"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-stone-600" />
              <span className="text-[9px] font-medium mt-0.5">Operations</span>
            </button>

            {/* Orders */}
            <button
              onClick={onOpenOrders}
              title="Active Orders List"
              className="relative flex flex-col items-center justify-center p-1 rounded-lg text-stone-700 hover:text-maroon-900 hover:bg-maroon-50/70 transition-all flex-shrink-0 whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-stone-600" />
              <span className="text-[9px] font-medium mt-0.5">Orders</span>
              {ordersCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-maroon-800 text-white font-mono text-[8px] font-bold px-1 rounded-full">
                  {ordersCount}
                </span>
              )}
            </button>

            {/* Recent */}
            <button
              onClick={onOpenRecent}
              title="Recent KOT View"
              className="flex flex-col items-center justify-center p-1 rounded-lg text-stone-700 hover:text-maroon-900 hover:bg-maroon-50/70 transition-all cursor-pointer flex-shrink-0 whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5 text-stone-600" />
              <span className="text-[9px] font-medium mt-0.5">Recent</span>
            </button>

            {/* Hold */}
            <button
              onClick={onOpenHold}
              title="Hold Orders"
              className={`relative flex flex-col items-center justify-center p-1 rounded-lg transition-all cursor-pointer flex-shrink-0 whitespace-nowrap ${
                activeView === 'hold'
                  ? 'bg-amber-100 text-maroon-950 ring-1 ring-amber-400'
                  : 'text-stone-700 hover:text-maroon-900 hover:bg-maroon-50/70'
              }`}
            >
              <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
              <span className="text-[9px] font-medium mt-0.5">Hold</span>
              {holdCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-500 text-white font-mono text-[8px] font-bold px-1 rounded-full">
                  {holdCount}
                </span>
              )}
            </button>

            {/* Alerts */}
            <button
              onClick={onOpenAlerts}
              title="System Alerts"
              className={`relative flex flex-col items-center justify-center p-1 rounded-lg transition-all cursor-pointer flex-shrink-0 whitespace-nowrap ${
                activeView === 'alerts'
                  ? 'bg-maroon-100 text-maroon-950 ring-1 ring-maroon-400'
                  : 'text-stone-700 hover:text-maroon-900 hover:bg-maroon-50/70'
              }`}
            >
              <Bell className={`w-3.5 h-3.5 ${activeView === 'alerts' ? 'text-maroon-900' : 'text-stone-600'}`} />
              <span className="text-[9px] font-medium mt-0.5">Alerts</span>
              {alertsCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white font-mono text-[8px] font-bold px-1 rounded-full animate-pulse">
                  {alertsCount}
                </span>
              )}
            </button>

            {/* Logout */}
            <button
              type="button"
              onClick={onLogout}
              title="Logout Session"
              className="flex flex-col items-center justify-center p-1 rounded-lg text-stone-500 hover:text-rose-700 hover:bg-rose-50 transition-all cursor-pointer flex-shrink-0 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="text-[9px] font-medium mt-0.5">Logout</span>
            </button>
          </div>

        </div>

      </div>

      {/* Mobile Search Accordion */}
      {mobileSearchOpen && (
        <div className="lg:hidden px-4 pb-3 pt-1 bg-[#f7f4ed] border-t border-stone-200">
          <div className="relative w-full">
            <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Bill No. / KOT No."
              className="w-full pl-8 pr-2 py-1.5 text-xs bg-white rounded-lg border border-stone-300 focus:outline-none focus:border-maroon-800"
            />
          </div>
        </div>
      )}
    </header>
  );
};
