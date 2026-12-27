const crypto = require('crypto');
const QRCode = require('qrcode');
const config = require('../config/env');

function signTableToken(tableId, secret = config.qrSecret) {
  const cleanId = String(tableId || '').trim().toUpperCase();
  const payload = Buffer.from(JSON.stringify({ t: cleanId, v: 1 })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url').slice(0, 24);
  return `${payload}.${sig}`;
}

function verifyTableToken(tableId, token, secret = config.qrSecret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return { valid: false, reason: 'MISSING_OR_MALFORMED_TOKEN' };
  }
  const [payload, sig] = token.split('.');
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url')
    .slice(0, 24);

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'INVALID_SIGNATURE' };
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (decoded.t !== String(tableId || '').trim().toUpperCase()) {
      return { valid: false, reason: 'TABLE_MISMATCH' };
    }
    return { valid: true, tableId: decoded.t };
  } catch {
    return { valid: false, reason: 'INVALID_PAYLOAD' };
  }
}

function buildQrUrl(tableId, qrMenuBaseUrl, secret = config.qrSecret) {
  const cleanId = String(tableId || '').trim().toUpperCase();
  const base = (qrMenuBaseUrl || config.qrMenuUrl).replace(/\/+$/, '');
  const token = signTableToken(cleanId, secret);
  const url = `${base}/?table=${encodeURIComponent(cleanId)}&token=${encodeURIComponent(token)}`;
  return { token, url };
}

async function generateTableQrBundle(table, settings) {
  const qrMenuBaseUrl = settings?.qrMenuUrl || config.qrMenuUrl;
  const radiusMeters = settings?.geofence?.radiusMeters || 300;
  const { token, url } = buildQrUrl(table.tableId, qrMenuBaseUrl);

  const [pngDataUrl, svgString] = await Promise.all([
    QRCode.toDataURL(url, {
      errorCorrectionLevel: 'M',
      width: 420,
      margin: 2,
      color: {
        dark: '#521317', // Jevan signature maroon
        light: '#FFFFFF',
      },
    }),
    QRCode.toString(url, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 2,
      color: {
        dark: '#521317',
        light: '#FFFFFF',
      },
    }),
  ]);

  return {
    tableId: table.tableId,
    zone: table.zone,
    floor: table.floor,
    seats: table.seats,
    token,
    url,
    geofenceRadiusMeters: radiusMeters,
    geofenceEnabled: settings?.geofence?.enabled !== false,
    pngDataUrl,
    svg: svgString,
    restaurantName: settings?.restaurantName || 'जेवण फॅमिली रेस्टॉरंट',
  };
}

function buildStandeeHtml(bundle, settings) {
  const restaurantName = settings?.restaurantName || 'जेवण फॅमिली रेस्टॉरंट';
  const englishName = settings?.restaurantEnglishName || 'Jevan Family Restaurant';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Table ${bundle.tableId} QR Standee — ${englishName}</title>
<style>
  body { margin:0; padding:24px; background:#f4efe6; font-family:'Segoe UI',system-ui,sans-serif; display:flex; justify-content:center; align-items:center; min-height:100vh; }
  .card { width:360px; background:#fff; border:3px solid #681d1c; border-radius:24px; padding:28px 24px; text-align:center; box-shadow:0 20px 50px rgba(82,19,23,.18); }
  .brand { font-size:22px; font-weight:800; color:#521317; margin:0; }
  .sub { font-size:12px; color:#8b5e34; letter-spacing:1.2px; text-transform:uppercase; margin:4px 0 18px; font-weight:700; }
  .qr-wrap { display:inline-block; padding:12px; border:2px dashed #c89d54; border-radius:18px; background:#fffdfa; }
  .qr-wrap img { width:240px; height:240px; display:block; }
  .table-badge { display:inline-block; margin-top:16px; background:#521317; color:#fef3c7; font-size:22px; font-weight:800; padding:8px 26px; border-radius:999px; letter-spacing:1px; }
  .meta { font-size:12px; color:#57534e; margin-top:10px; }
  .geo { display:inline-block; margin-top:10px; background:#ecfdf5; color:#065f46; border:1px solid #6ee7b7; border-radius:999px; padding:4px 12px; font-size:11px; font-weight:600; }
  .actions { margin-top:18px; }
  button { background:#681d1c; color:#fff; border:none; padding:10px 22px; border-radius:10px; font-weight:700; cursor:pointer; }
  @media print { body { background:#fff; padding:0; } .card { box-shadow:none; } .actions { display:none; } }
</style>
</head>
<body>
  <div class="card">
    <h1 class="brand">${restaurantName}</h1>
    <div class="sub">${englishName}</div>
    <div class="qr-wrap">
      <img src="${bundle.pngDataUrl}" alt="QR Code for Table ${bundle.tableId}" />
    </div>
    <div><span class="table-badge">TABLE ${bundle.tableId}</span></div>
    <p class="meta">${bundle.floor || bundle.zone} · ${bundle.seats} Seats<br/>Scan with your phone camera to view menu &amp; order</p>
    <div class="geo">📍 Dine-in Geofence Active (${bundle.geofenceRadiusMeters}m radius)</div>
    <div class="actions"><button onclick="window.print()">Print Table Standee</button></div>
  </div>
</body>
</html>`;
}

module.exports = {
  signTableToken,
  verifyTableToken,
  buildQrUrl,
  generateTableQrBundle,
  buildStandeeHtml,
};
