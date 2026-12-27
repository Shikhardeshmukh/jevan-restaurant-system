/**
 * Jevan Local LAN Print Relay Agent
 * ------------------------------------------------------------
 * Run this tiny script on ANY Windows/Linux PC connected to
 * your restaurant's Wi-Fi / LAN when the backend is hosted on
 * the cloud (Render / Railway / AWS / VPS).
 *
 * It polls the cloud API for queued 80mm Bill/KOT jobs and sends
 * raw ESC/POS bytes directly to the thermal printer IP:9100!
 *
 * Usage:
 *   API_URL=https://your-backend.onrender.com \
 *   PRINT_RELAY_KEY=your-secret-key \
 *   node print-relay/relay.js
 */
const net = require('net');

try {
  require('dotenv').config(); // a .env in the current folder wins
  require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
} catch {
  // dotenv is optional when the variables are already set
}

const API_URL = (process.env.API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const RELAY_KEY = process.env.PRINT_RELAY_KEY || (process.env.NODE_ENV === 'production' ? '' : 'jevan-print-relay-dev-only');
const POLL_MS = Math.max(500, Number(process.env.POLL_INTERVAL_MS) || 1500);
const FETCH_TIMEOUT_MS = Number(process.env.FETCH_TIMEOUT_MS) || 10000;

if (!RELAY_KEY) {
  console.error('[Relay] PRINT_RELAY_KEY is required. Set it in .env before starting the relay.');
  process.exit(1);
}

function sendTcp(ip, port, buffer, timeoutMs = 4500) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let done = false;
    const finish = (err) => {
      if (done) return;
      done = true;
      socket.destroy();
      err ? reject(err) : resolve();
    };
    socket.setTimeout(timeoutMs);
    socket.on('connect', () => socket.write(buffer, (err) => { socket.end(); finish(err); }));
    socket.on('timeout', () => finish(new Error(`Timeout connecting to ${ip}:${port}`)));
    socket.on('error', (err) => finish(err));
    socket.connect(Number(port) || 9100, ip);
  });
}

let busy = false;
const printed = [];
const printedSet = new Set(); // already on paper; never print again if only the acknowledgement failed
function markPrinted(id) {
  if (printedSet.has(id)) return;
  printedSet.add(id);
  printed.push(id);
  if (printed.length > 500) printedSet.delete(printed.shift());
}

async function poll() {
  if (busy) return; // a slow printer must not cause the same ticket to print twice
  busy = true;
  try {
    const res = await fetch(`${API_URL}/api/print/relay/pending`, {
      headers: { 'x-relay-key': RELAY_KEY },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.warn(`[Relay] Poll HTTP ${res.status}`);
      return;
    }
    const { jobs = [] } = await res.json();
    for (const job of jobs) {
      const buf = Buffer.from(job.rawBase64, 'base64');
      try {
        console.log(`[Relay] Printing ${job.jobType.toUpperCase()} (${job.referenceNo}) -> ${job.printerIp}:${job.printerPort}`);
        if (!printedSet.has(job._id)) await sendTcp(job.printerIp, job.printerPort, buf);
        markPrinted(job._id);
        await fetch(`${API_URL}/api/print/relay/${job._id}/ack`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-relay-key': RELAY_KEY },
          body: JSON.stringify({ success: true }),
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });
        console.log(`[Relay] Printed OK: ${job.referenceNo}`);
      } catch (err) {
        console.error(`[Relay] Print FAILED (${job.referenceNo}):`, err.message);
        await fetch(`${API_URL}/api/print/relay/${job._id}/ack`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-relay-key': RELAY_KEY },
          body: JSON.stringify({ success: false, errorMessage: err.message }),
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        }).catch(() => {});
      }
    }
  } catch (err) {
    console.error('[Relay] Network error:', err.message);
  } finally {
    busy = false;
  }
}

console.log('==============================================');
console.log('  Jevan 80mm Thermal Print Relay Started');
console.log(`  Cloud API: ${API_URL}`);
console.log(`  Polling every ${POLL_MS}ms...`);
console.log('==============================================');
const timer = setInterval(poll, POLL_MS);
const stop = () => {
  clearInterval(timer);
  console.log('[Relay] Stopped cleanly.');
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
poll();
