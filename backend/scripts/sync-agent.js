/**
 * Outbound Cloud-to-Local Synchronization Agent
 * Runs on the restaurant's local PC (never exposes the PC to the public internet).
 * Pulls pending cloud SyncEvents (e.g., QR / website orders) using X-Relay-Key
 * and forwards them to the local backend with duplicate protection & retries.
 */
try {
  require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
} catch {}

const CLOUD_API_URL = (process.env.CLOUD_API_URL || '').replace(/\/+$/, '');
const LOCAL_API_URL = (process.env.LOCAL_API_URL || 'http://127.0.0.1:5000').replace(/\/+$/, '');
const RELAY_KEY = process.env.PRINT_RELAY_KEY || '';
const POLL_MS = Math.max(1000, Number(process.env.SYNC_INTERVAL_MS) || 3000);

if (!CLOUD_API_URL || !RELAY_KEY) {
  console.error('[SyncAgent] CLOUD_API_URL and PRINT_RELAY_KEY are required.');
  process.exit(1);
}

let busy = false;
async function poll() {
  if (busy) return;
  busy = true;
  try {
    const res = await fetch(`${CLOUD_API_URL}/api/sync/pending`, {
      headers: { 'x-relay-key': RELAY_KEY },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.warn(`[SyncAgent] Cloud poll HTTP ${res.status}`);
      return;
    }
    const { events = [] } = await res.json();
    for (const evt of events) {
      try {
        const localRes = await fetch(`${LOCAL_API_URL}/api/sync/events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-relay-key': RELAY_KEY },
          body: JSON.stringify({ eventId: evt.eventId, type: evt.type, payload: evt.payload, restaurantId: evt.restaurantId }),
          signal: AbortSignal.timeout(10000),
        });
        if (!localRes.ok) throw new Error(`Local sync HTTP ${localRes.status}`);
        await fetch(`${CLOUD_API_URL}/api/sync/${encodeURIComponent(evt.eventId)}/ack`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-relay-key': RELAY_KEY },
          body: JSON.stringify({ success: true }),
          signal: AbortSignal.timeout(10000),
        });
        console.log(`[SyncAgent] Synced ${evt.eventId} (${evt.type})`);
      } catch (err) {
        console.error(`[SyncAgent] Failed ${evt.eventId}:`, err.message);
        await fetch(`${CLOUD_API_URL}/api/sync/${encodeURIComponent(evt.eventId)}/ack`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-relay-key': RELAY_KEY },
          body: JSON.stringify({ success: false, errorMessage: err.message }),
          signal: AbortSignal.timeout(10000),
        }).catch(() => {});
      }
    }
  } catch (err) {
    console.error('[SyncAgent] Network error:', err.message);
  } finally {
    busy = false;
  }
}

console.log(`[SyncAgent] Started: ${CLOUD_API_URL} -> ${LOCAL_API_URL} (every ${POLL_MS}ms)`);
const timer = setInterval(poll, POLL_MS);
process.on('SIGINT', () => { clearInterval(timer); process.exit(0); });
process.on('SIGTERM', () => { clearInterval(timer); process.exit(0); });
poll();
