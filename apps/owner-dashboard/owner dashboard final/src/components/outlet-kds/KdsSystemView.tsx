import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  INITIAL_KOT_TICKETS,
  INITIAL_NEW_KOT_TICKETS,
  KotTicket,
  SpecificOutletId,
} from '../../data/outletOperationsData';

interface KdsSystemViewProps {
  outletId: SpecificOutletId;
  outletName: string;
  onActionToast: (msg: string) => void;
}

type StationFilter = 'All Stations' | 'Grill' | 'Tandoor' | 'Curry' | 'Main' | 'Beverages';

interface KdsItemEntry {
  id: string;
  station: string;
  name: string;
  qty: number;
  note?: string;
}

interface KdsLiveCard {
  id: string;
  kotNo: string;
  orderNo: string;
  tableOrChannel: string;
  channelType: string;
  captain: string;
  createdAt: string;
  baseSeconds: number;
  status: 'WAITING' | 'PREPARING' | 'SERVED';
  servedAt?: string;
  items: KdsItemEntry[];
}

function mapStationCategory(station: KotTicket['station'], dishName: string): string {
  const n = dishName.toLowerCase();
  if (n.includes('tikka') || n.includes('kebab') || n.includes('platter')) return 'GRILL';
  if (n.includes('naan') || n.includes('roti') || n.includes('paratha') || station === 'Tandoor') {
    return 'TANDOOR';
  }
  if (n.includes('paneer') || n.includes('dal') || n.includes('curry') || n.includes('kofta')) {
    return 'CURRY';
  }
  if (n.includes('lassi') || n.includes('chaas') || n.includes('coffee') || station === 'Beverages & Bar') {
    return 'BEVERAGES';
  }
  return 'MAIN';
}

function formatTimerMmSs(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playBuzzerBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore WebAudio restrictions in headless/muted environments
  }
}

export const KdsSystemView: React.FC<KdsSystemViewProps> = ({
  outletId,
  outletName,
  onActionToast,
}) => {
  const [stationFilter, setStationFilter] = useState<StationFilter>('All Stations');
  const [viewMode, setViewMode] = useState<'live' | 'recent'>('live');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [elapsedTick, setElapsedTick] = useState(0);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const [tickets, setTickets] = useState<KdsLiveCard[]>(() =>
    [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS].map((kot) => ({
      id: kot.id,
      kotNo: kot.kotNo,
      orderNo: kot.orderNo,
      tableOrChannel: kot.tableOrChannel,
      channelType: kot.tableOrChannel.toLowerCase().includes('zomato') ||
        kot.tableOrChannel.toLowerCase().includes('swiggy') ||
        kot.tableOrChannel.toLowerCase().includes('delivery')
        ? 'Delivery'
        : kot.tableOrChannel.toLowerCase().includes('pick')
        ? 'Takeaway'
        : 'Dine-In',
      captain: kot.captain,
      createdAt: kot.createdAt,
      baseSeconds: kot.elapsedMinutes * 60 + 18,
      status:
        kot.status === 'New'
          ? 'WAITING'
          : kot.status === 'Preparing' || kot.status === 'Ready'
          ? 'PREPARING'
          : 'SERVED',
      servedAt: kot.status === 'Served' ? kot.createdAt : undefined,
      items: kot.items.map((item, idx) => ({
        id: `${kot.id}-item-${idx}`,
        station: mapStationCategory(kot.station, item.name),
        name: item.name,
        qty: item.qty,
        note: item.note,
      })),
    }))
  );

  // Also keep scoped tickets updated when outletId changes by filtering in memo
  const outletAllTickets = useMemo(() => {
    const validIds = new Set(
      [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS]
        .filter((k) => k.outletId === outletId)
        .map((k) => k.id)
    );
    return tickets.filter((t) => validIds.has(t.id));
  }, [tickets, outletId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedTick((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const visibleTickets = useMemo(() => {
    const targetModeTickets = outletAllTickets.filter((t) =>
      viewMode === 'live' ? t.status !== 'SERVED' : t.status === 'SERVED'
    );
    if (stationFilter === 'All Stations') return targetModeTickets;
    const upper = stationFilter.toUpperCase();
    return targetModeTickets.filter((t) =>
      t.items.some((item) => item.station === upper)
    );
  }, [outletAllTickets, viewMode, stationFilter]);

  const toggleItemChecked = (itemId: string) => {
    setCheckedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const handleStartTicket = (ticket: KdsLiveCard) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === ticket.id ? { ...t, status: 'PREPARING' } : t))
    );
    onActionToast(`Started preparing ${ticket.tableOrChannel} (${ticket.kotNo}).`);
  };

  const handleMarkReady = (ticket: KdsLiveCard) => {
    const nowTime = new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());

    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticket.id ? { ...t, status: 'SERVED', servedAt: nowTime } : t
      )
    );
    onActionToast(`${ticket.tableOrChannel} (${ticket.kotNo}) marked Ready & Served.`);
  };

  const handleRecallTicket = (ticket: KdsLiveCard) => {
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticket.id ? { ...t, status: 'PREPARING', servedAt: undefined } : t
      )
    );
    onActionToast(`Recalled ${ticket.kotNo} back to Live Kitchen Screen.`);
  };

  const handleBuzzer = () => {
    if (soundEnabled) {
      playBuzzerBeep();
    }
    onActionToast(`Kitchen buzzer alerted for ${outletName}.`);
  };

  const stationPills: StationFilter[] = [
    'All Stations',
    'Grill',
    'Tandoor',
    'Curry',
    'Main',
    'Beverages',
  ];

  const groupItemsByStation = (items: KdsItemEntry[]) => {
    const filtered =
      stationFilter === 'All Stations'
        ? items
        : items.filter((i) => i.station === stationFilter.toUpperCase());
    const map = new Map<string, KdsItemEntry[]>();
    for (const item of filtered) {
      const list = map.get(item.station) ?? [];
      list.push(item);
      map.set(item.station, list);
    }
    return Array.from(map.entries());
  };

  return (
    <div className="space-y-4">
      {/* Top Bar matching Screenshots 1 & 2 */}
      <div className="jevan-card p-3.5 sm:px-5 sm:py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-lg font-extrabold text-[#681D1C]">
            Kitchen
          </h1>

          <div className="flex flex-wrap items-center gap-1.5">
            {stationPills.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStationFilter(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  stationFilter === st
                    ? 'jevan-btn-primary'
                    : 'jevan-btn-glass text-[#5A4B46]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="jevan-btn-primary inline-flex h-8.5 w-8.5 items-center justify-center rounded-xl cursor-pointer"
            title={soundEnabled ? 'Mute Kitchen Audio' : 'Unmute Kitchen Audio'}
            aria-label={soundEnabled ? 'Mute Kitchen Audio' : 'Unmute Kitchen Audio'}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleBuzzer}
            className="jevan-btn-primary inline-flex h-8.5 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer"
          >
            <BellRing className="h-3.5 w-3.5" />
            Buzzer
          </button>

          {viewMode === 'live' ? (
            <button
              type="button"
              onClick={() => setViewMode('recent')}
              className="jevan-btn-primary inline-flex h-8.5 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer"
            >
              <Clock className="h-3.5 w-3.5" />
              Recent
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setViewMode('live')}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-[#15965B] px-3 text-xs font-semibold text-white hover:bg-[#117a4a] cursor-pointer shadow-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Back to Live
            </button>
          )}
        </div>
      </div>

      {/* Tickets Grid */}
      {visibleTickets.length === 0 ? (
        <div className="jevan-card p-10 text-center space-y-1.5">
          <p className="font-display text-sm font-bold text-[#1F1210]">
            {viewMode === 'live'
              ? 'No active KOT tickets on live screen'
              : 'No recently served KOT tickets'}
          </p>
          <p className="text-xs text-[#7F6F69]">
            {viewMode === 'live'
              ? `All kitchen orders for ${outletName} have been served.`
              : 'Completed tickets marked Ready will appear here for quick recall.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 items-start">
          {visibleTickets.map((ticket) => {
            const isPreparing = ticket.status === 'PREPARING';
            const isServed = ticket.status === 'SERVED';
            const stationGroups = groupItemsByStation(ticket.items);

            return (
              <div
                key={ticket.id}
                className={`overflow-hidden rounded-2xl border bg-white/95 shadow-sm flex flex-col justify-between ${
                  isPreparing
                    ? 'border-[#D97706]'
                    : isServed
                    ? 'border-[#681D1C]/20'
                    : 'border-[#681D1C]/15'
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div
                    className={`flex items-start justify-between gap-2 px-3.5 py-2.5 ${
                      isPreparing
                        ? 'bg-[#C88427] text-white'
                        : isServed
                        ? 'bg-[#4B4440] text-white'
                        : 'bg-[#FAF6F0] text-[#1F1210] border-b border-[#681D1C]/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-display text-sm font-extrabold truncate">
                          {ticket.tableOrChannel}
                        </span>
                        {isPreparing && (
                          <span className="rounded-full bg-white/25 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white">
                            • PREPARING
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-0.5 text-[11px] font-medium ${
                          isPreparing || isServed ? 'text-white/85' : 'text-[#7F6F69]'
                        }`}
                      >
                        #{ticket.orderNo} • {ticket.channelType}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      {isServed ? (
                        <>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                            SERVED
                          </p>
                          <p className="font-display text-xs font-extrabold tabular-nums">
                            {ticket.servedAt ?? ticket.createdAt}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="font-display text-sm font-extrabold tabular-nums">
                            {formatTimerMmSs(ticket.baseSeconds + elapsedTick)}
                          </p>
                          {!isPreparing && (
                            <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#7F6F69]">
                              WAITING
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Station Grouped Dishes */}
                  <div className="divide-y divide-[#681D1C]/10">
                    {stationGroups.map(([stationName, stationItems]) => (
                      <div key={stationName}>
                        <div className="flex items-center justify-between bg-[#F7F1E9] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#681D1C]">
                          <span>• {stationName}</span>
                          <span className="font-medium lowercase text-[#7F6F69]">
                            {stationItems.length}{' '}
                            {stationItems.length === 1 ? 'item' : 'items'}
                          </span>
                        </div>

                        <div className="divide-y divide-[#681D1C]/8">
                          {stationItems.map((item) => {
                            const checked = isServed || Boolean(checkedItems[item.id]);
                            return (
                              <div
                                key={item.id}
                                className="flex items-start justify-between gap-2 px-3.5 py-2.5 text-xs"
                              >
                                <div className="min-w-0">
                                  <p
                                    className={`font-semibold ${
                                      checked
                                        ? 'line-through text-[#9A8B84]'
                                        : 'text-[#1F1210]'
                                    }`}
                                  >
                                    <span className="font-extrabold mr-1">
                                      {item.qty}x
                                    </span>
                                    {item.name}
                                  </p>
                                  {item.note && (
                                    <p className="mt-0.5 text-[11px] italic text-[#7F6F69]">
                                      {item.note}
                                    </p>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  disabled={isServed}
                                  onClick={() => toggleItemChecked(item.id)}
                                  aria-label={`Mark ${item.name} done`}
                                  className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors ${
                                    checked
                                      ? 'border-[#15965B] bg-[#86EFAC]/60 text-[#15965B]'
                                      : 'border-[#D1C4B8] bg-white hover:border-[#681D1C]'
                                  } ${isServed ? 'cursor-default' : 'cursor-pointer'}`}
                                >
                                  {checked && <Check className="h-3 w-3 stroke-[3]" />}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer Button */}
                <div className="p-2.5 border-t border-[#681D1C]/10 bg-[#FAF6F0]/60">
                  {ticket.status === 'WAITING' ? (
                    <button
                      type="button"
                      onClick={() => handleStartTicket(ticket)}
                      className="jevan-btn-primary w-full rounded-xl py-2 text-xs font-bold cursor-pointer"
                    >
                      Start
                    </button>
                  ) : ticket.status === 'PREPARING' ? (
                    <button
                      type="button"
                      onClick={() => handleMarkReady(ticket)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#34D399] hover:bg-[#15965B] py-2 text-xs font-bold text-[#064E3B] hover:text-white transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Ready
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRecallTicket(ticket)}
                      className="jevan-btn-glass w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Recall to Live Screen
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
