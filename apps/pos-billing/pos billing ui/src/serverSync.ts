import { apiRequest } from './api';
import { Table, Reservation, SystemAlert } from './types/pos';

// Screens hand back a whole new list; these send only what changed to the server.
const fail = (what: string) => (err: Error) => alert(`${what} was not saved: ${err.message}`);
const send = (path: string, method: string, body?: unknown) =>
  apiRequest(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

export function saveTableChanges(before: Table[], after: Table[]): void {
  for (const t of after.filter((a) => !before.some((b) => b.id === a.id))) {
    send('/api/tables', 'POST', { tableId: t.id, zone: t.zone, seats: t.guests || 4 }).catch(fail(`Table ${t.id}`));
  }
  for (const t of before.filter((b) => !after.some((a) => a.id === b.id))) {
    send(`/api/tables/${encodeURIComponent(t.id)}`, 'DELETE').catch(fail(`Deleting table ${t.id}`));
  }
}

export function saveReservationChanges(before: Reservation[], after: Reservation[]): void {
  for (const r of after) {
    const old = before.find((b) => b.id === r.id);
    if (!old) send('/api/reservations', 'POST', r).catch(fail('Booking'));
    else if (old.status !== r.status) send(`/api/reservations/${r.id}/status`, 'PATCH', { status: r.status }).catch(fail('Booking status'));
  }
}

export function saveAlertChanges(before: SystemAlert[], after: SystemAlert[]): void {
  for (const b of before) {
    const a = after.find((x) => x.id === b.id);
    if (!a) send(`/api/alerts/${b.id}`, 'DELETE').catch(fail('Alert'));
    else if (a.isRead !== b.isRead || a.isResolved !== b.isResolved) {
      send(`/api/alerts/${b.id}`, 'PATCH', { isRead: a.isRead, isResolved: a.isResolved }).catch(fail('Alert'));
    }
  }
}

export const toPosAlert = (a: any): SystemAlert => ({
  id: a._id,
  title: a.title,
  description: a.description,
  category: a.category,
  severity: a.severity,
  timestamp: new Date(a.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  sourceLabel: a.sourceLabel,
  tableId: a.tableId || undefined,
  isRead: a.isRead,
  isResolved: a.isResolved,
});
