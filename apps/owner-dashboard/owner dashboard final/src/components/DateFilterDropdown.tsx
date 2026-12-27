import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronDown } from 'lucide-react';
import { DateRangeKey } from '../data/dashboardData';

export interface DateFilterValue {
  range: DateRangeKey;
  customStartDate: string;
  customEndDate: string;
}

export const FILTER_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'last7', label: 'Last 7 Days' },
  { key: 'last30', label: 'Last 30 Days' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'lastMonth', label: 'Last Month' },
  { key: 'custom', label: 'Custom Range' },
];

interface DateFilterDropdownProps {
  value: DateFilterValue;
  onChange: (next: DateFilterValue) => void;
  ariaLabel?: string;
  align?: 'left' | 'right';
  compact?: boolean;
}

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
  caretLeft: number;
  openUpward: boolean;
}

export const DateFilterDropdown: React.FC<DateFilterDropdownProps> = ({
  value,
  onChange,
  ariaLabel = 'Filter by date range',
  align = 'right',
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [customExpanded, setCustomExpanded] = useState(value.range === 'custom');
  const [draftStart, setDraftStart] = useState(value.customStartDate);
  const [draftEnd, setDraftEnd] = useState(value.customEndDate);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftStart(value.customStartDate);
    setDraftEnd(value.customEndDate);
    if (value.range === 'custom') {
      setCustomExpanded(true);
    }
  }, [value.customStartDate, value.customEndDate, value.range]);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const width = customExpanded ? 248 : 216;
    const estimatedHeight = customExpanded ? 415 : 295;
    const padding = 12;

    const idealLeft = align === 'right' ? rect.right - width : rect.left;
    const clampedLeft = Math.max(
      padding,
      Math.min(idealLeft, window.innerWidth - width - padding)
    );

    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward =
      spaceBelow < estimatedHeight + padding && rect.top > estimatedHeight + padding;

    const top = openUpward
      ? Math.max(padding, rect.top - estimatedHeight - 8)
      : Math.min(
          window.innerHeight - estimatedHeight - padding,
          rect.bottom + 8
        );

    const triggerCenter = rect.left + rect.width / 2;
    const caretLeft = Math.max(
      16,
      Math.min(triggerCenter - clampedLeft - 6, width - 26)
    );

    setCoords({
      top,
      left: clampedLeft,
      width,
      caretLeft,
      openUpward,
    });
  }, [align, customExpanded]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const handleReposition = () => updatePosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const activeOption =
    FILTER_OPTIONS.find((opt) => opt.key === value.range) ??
    (value.range === 'thisWeek'
      ? { key: 'last7' as DateRangeKey, label: 'Last 7 Days' }
      : FILTER_OPTIONS[0]);

  const formatShort = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  };

  const buttonLabel =
    value.range === 'custom'
      ? `${formatShort(value.customStartDate)} – ${formatShort(value.customEndDate)}`
      : activeOption.label;

  const handleSelectOption = (key: DateRangeKey) => {
    if (key === 'custom') {
      setCustomExpanded(true);
      return;
    }
    setCustomExpanded(false);
    onChange({
      ...value,
      range: key,
    });
    setOpen(false);
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const start = draftStart <= draftEnd ? draftStart : draftEnd;
    const end = draftStart <= draftEnd ? draftEnd : draftStart;
    onChange({
      range: 'custom',
      customStartDate: start,
      customEndDate: end,
    });
    setOpen(false);
  };

  return (
    <div className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={`inline-flex items-center gap-1.5 rounded-xl font-semibold cursor-pointer ${
          open ? 'jevan-btn-glass-active' : 'jevan-btn-glass text-[#1F1210]'
        } ${compact ? 'h-8 px-2.5 text-[11.5px]' : 'h-8.5 px-3 text-xs'}`}
      >
        <Calendar className="h-3.5 w-3.5 shrink-0 text-[#681D1C]" />
        <span className="truncate max-w-[140px]">{buttonLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#5A4B46] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#681D1C]' : ''
          }`}
        />
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
            }}
            className="jevan-glass-popover z-[100] rounded-2xl"
            role="listbox"
            aria-label={ariaLabel}
          >
            {/* Theme-matched pointer caret */}
            <span
              aria-hidden="true"
              style={{ left: `${coords.caretLeft}px` }}
              className={`absolute h-3 w-3 rotate-45 bg-[#FFFEFC] ${
                coords.openUpward
                  ? '-bottom-1.5 border-r border-b border-[#681D1C]/16'
                  : '-top-1.5 border-l border-t border-[#681D1C]/16'
              }`}
            />

            <div className="relative overflow-hidden rounded-2xl">
              <div className="divide-y divide-[#681D1C]/10">
                {FILTER_OPTIONS.map((opt) => {
                  const isSelected =
                    value.range === opt.key ||
                    (value.range === 'thisWeek' && opt.key === 'last7');
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectOption(opt.key)}
                      className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[12.5px] transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#F7EAE0] font-semibold text-[#681D1C]'
                          : 'font-medium text-[#1F1210] hover:bg-[#F8F3EB]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {isSelected && (
                        <span className="h-2 w-2 rounded-full bg-[#681D1C]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {customExpanded && (
                <form
                  onSubmit={handleApplyCustom}
                  className="border-t border-[#681D1C]/12 bg-[#F8F3EB]/90 p-3 space-y-2"
                >
                  <div className="grid grid-cols-1 gap-2">
                    <div>
                      <label className="block text-[10.5px] font-semibold text-[#5A4B46] mb-0.5">
                        From Date
                      </label>
                      <input
                        type="date"
                        value={draftStart}
                        max={draftEnd}
                        onChange={(e) => setDraftStart(e.target.value)}
                        className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] font-semibold text-[#5A4B46] mb-0.5">
                        To Date
                      </label>
                      <input
                        type="date"
                        value={draftEnd}
                        min={draftStart}
                        onChange={(e) => setDraftEnd(e.target.value)}
                        className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="jevan-btn-primary w-full rounded-xl py-1.5 text-[11.5px] font-semibold cursor-pointer"
                  >
                    Apply Range
                  </button>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
