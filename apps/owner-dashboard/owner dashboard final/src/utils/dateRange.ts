import { DateRangeKey } from '../data/dashboardData';

export const OUTLET_TIMEZONE = 'Asia/Kolkata';

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

export interface DateRangeWindow {
  key: DateRangeKey;
  label: string;
  comparisonLabel: string;
  startDateKey: string;
  endDateKey: string;
  daysCount: number;
  includesToday: boolean;
  currentDateFormatted: string;
}

/**
 * Formats a Date into YYYY-MM-DD in Asia/Kolkata timezone.
 */
export function toKolkataDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: OUTLET_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/**
 * Formats a Date into a human-readable current date string in Asia/Kolkata.
 */
export function formatKolkataDisplayDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: OUTLET_TIMEZONE,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Returns minutes elapsed since midnight in Asia/Kolkata for operational status checks.
 */
export function getKolkataMinutesOfDay(date: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: OUTLET_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return hour * 60 + minute;
}

function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return utc.toISOString().slice(0, 10);
}

function getIsoWeekdayFromKey(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun..6=Sat
  return day === 0 ? 7 : day; // 1=Mon..7=Sun
}

function diffDaysInclusive(startKey: string, endKey: string): number {
  const [sy, sm, sd] = startKey.split('-').map(Number);
  const [ey, em, ed] = endKey.split('-').map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  return Math.max(1, Math.round(Math.abs(endUtc - startUtc) / 86400000) + 1);
}

/**
 * Computes consistent Asia/Kolkata date windows for all supported dashboard filters.
 */
export function getDateRangeWindow(
  range: DateRangeKey,
  customStartDate: string,
  customEndDate: string,
  now: Date = new Date()
): DateRangeWindow {
  const todayKey = toKolkataDateKey(now);
  const currentDateFormatted = formatKolkataDisplayDate(now);

  if (range === 'today') {
    return {
      key: range,
      label: 'Today',
      comparisonLabel: 'vs yesterday',
      startDateKey: todayKey,
      endDateKey: todayKey,
      daysCount: 1,
      includesToday: true,
      currentDateFormatted,
    };
  }

  if (range === 'yesterday') {
    const yesterdayKey = addDaysToDateKey(todayKey, -1);
    return {
      key: range,
      label: 'Yesterday',
      comparisonLabel: 'vs day before',
      startDateKey: yesterdayKey,
      endDateKey: yesterdayKey,
      daysCount: 1,
      includesToday: false,
      currentDateFormatted,
    };
  }

  if (range === 'thisWeek') {
    const isoWeekday = getIsoWeekdayFromKey(todayKey);
    const startDateKey = addDaysToDateKey(todayKey, -(isoWeekday - 1));
    return {
      key: range,
      label: 'This Week',
      comparisonLabel: 'vs previous week',
      startDateKey,
      endDateKey: todayKey,
      daysCount: isoWeekday,
      includesToday: true,
      currentDateFormatted,
    };
  }

  if (range === 'last7') {
    const startDateKey = addDaysToDateKey(todayKey, -6);
    return {
      key: range,
      label: 'Last 7 Days',
      comparisonLabel: 'vs prior 7 days',
      startDateKey,
      endDateKey: todayKey,
      daysCount: 7,
      includesToday: true,
      currentDateFormatted,
    };
  }

  if (range === 'thisMonth') {
    const startDateKey = `${todayKey.slice(0, 7)}-01`;
    return {
      key: range,
      label: 'This Month',
      comparisonLabel: 'vs previous month',
      startDateKey,
      endDateKey: todayKey,
      daysCount: diffDaysInclusive(startDateKey, todayKey),
      includesToday: true,
      currentDateFormatted,
    };
  }

  if (range === 'last30') {
    const startDateKey = addDaysToDateKey(todayKey, -29);
    return {
      key: range,
      label: 'Last 30 Days',
      comparisonLabel: 'vs prior 30 days',
      startDateKey,
      endDateKey: todayKey,
      daysCount: 30,
      includesToday: true,
      currentDateFormatted,
    };
  }

  if (range === 'lastMonth') {
    const [year, month] = todayKey.split('-').map(Number);
    const firstOfPrevMonth = new Date(Date.UTC(year, month - 2, 1));
    const lastOfPrevMonth = new Date(Date.UTC(year, month - 1, 0));
    const startDateKey = firstOfPrevMonth.toISOString().slice(0, 10);
    const endDateKey = lastOfPrevMonth.toISOString().slice(0, 10);
    return {
      key: range,
      label: 'Last Month',
      comparisonLabel: 'vs prior month',
      startDateKey,
      endDateKey,
      daysCount: diffDaysInclusive(startDateKey, endDateKey),
      includesToday: false,
      currentDateFormatted,
    };
  }

  const validStart = /^\d{4}-\d{2}-\d{2}$/.test(customStartDate) ? customStartDate : todayKey;
  const validEnd = /^\d{4}-\d{2}-\d{2}$/.test(customEndDate) ? customEndDate : todayKey;
  const startDateKey = validStart <= validEnd ? validStart : validEnd;
  const endDateKey = validStart <= validEnd ? validEnd : validStart;

  return {
    key: 'custom',
    label: 'Custom Range',
    comparisonLabel: 'vs previous period',
    startDateKey,
    endDateKey,
    daysCount: diffDaysInclusive(startDateKey, endDateKey),
    includesToday: todayKey >= startDateKey && todayKey <= endDateKey,
    currentDateFormatted,
  };
}

/**
 * Parses common date formats used across existing Jevan datasets into YYYY-MM-DD.
 * Supports: "2026-12-09", "11 Dec 2026", "12 Dec, 00:32 AM", "09-12-2026 20:40:29".
 */
export function parseRecordDateKey(raw: string, fallbackYear = 2026): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // YYYY-MM-DD
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // DD-MM-YYYY ...
  const dmyDashMatch = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})/);
  if (dmyDashMatch) {
    return `${dmyDashMatch[3]}-${dmyDashMatch[2]}-${dmyDashMatch[1]}`;
  }

  // "11 Dec 2026" or "12 Dec, 00:32 AM"
  const textMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]{3})(?:\s+(\d{4}))?/);
  if (textMatch) {
    const day = textMatch[1].padStart(2, '0');
    const monthNum = MONTHS[textMatch[2].toLowerCase()];
    if (monthNum !== undefined) {
      const year = textMatch[3] ?? String(fallbackYear);
      const month = String(monthNum + 1).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
  }

  return null;
}

export function isRecordInWindow(
  rawDate: string | null | undefined,
  window: DateRangeWindow
): boolean {
  if (!rawDate) return false;
  const key = parseRecordDateKey(rawDate);
  if (!key) return false;
  return key >= window.startDateKey && key <= window.endDateKey;
}

function parseTimeToMinutes(timeStr: string): number | null {
  const m = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let hours = Number(m[1]);
  const minutes = Number(m[2]);
  const meridiem = m[3].toUpperCase();
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

/**
 * Evaluates outlet Open/Closed status from configured opening hours in Asia/Kolkata.
 */
export function evaluateOutletOperationalStatus(
  openingHours: string,
  now: Date = new Date()
): { isOpen: boolean; label: 'Open' | 'Closed'; hoursText: string } {
  const parts = openingHours.split(/[–-]/);
  if (parts.length !== 2) {
    return { isOpen: true, label: 'Open', hoursText: openingHours };
  }
  const openMins = parseTimeToMinutes(parts[0]);
  const closeMins = parseTimeToMinutes(parts[1]);
  if (openMins === null || closeMins === null) {
    return { isOpen: true, label: 'Open', hoursText: openingHours };
  }

  const nowMins = getKolkataMinutesOfDay(now);
  const isOpen =
    closeMins >= openMins
      ? nowMins >= openMins && nowMins <= closeMins
      : nowMins >= openMins || nowMins <= closeMins;

  return {
    isOpen,
    label: isOpen ? 'Open' : 'Closed',
    hoursText: openingHours,
  };
}
