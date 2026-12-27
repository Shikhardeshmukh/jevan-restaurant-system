const {
  signTableToken,
  verifyTableToken,
  buildQrUrl,
  generateTableQrBundle,
} = require('../../src/services/qrService');

describe('qrService (table-wise signed QR codes)', () => {
  test('signs and verifies a valid table token', () => {
    const token = signTableToken('T08', 'test-secret');
    const result = verifyTableToken('T08', token, 'test-secret');
    expect(result.valid).toBe(true);
    expect(result.tableId).toBe('T08');
  });

  test('rejects tampered signature', () => {
    const token = signTableToken('T08', 'test-secret');
    const tampered = token.slice(0, -1) + (token.endsWith('a') ? 'b' : 'a');
    expect(verifyTableToken('T08', tampered, 'test-secret').valid).toBe(false);
  });

  test('rejects token reused on a different table', () => {
    const token = signTableToken('T08', 'test-secret');
    const check = verifyTableToken('T02', token, 'test-secret');
    expect(check.valid).toBe(false);
    expect(check.reason).toBe('TABLE_MISMATCH');
  });

  test('builds signed QR menu URL', () => {
    const { token, url } = buildQrUrl('T05', 'https://qr-menu-ordering-app.vercel.app', 'test-secret');
    expect(url).toContain('https://qr-menu-ordering-app.vercel.app/?table=T05&token=');
    expect(verifyTableToken('T05', token, 'test-secret').valid).toBe(true);
  });

  test('generates real scannable PNG data URL and SVG for a table', async () => {
    const bundle = await generateTableQrBundle(
      { tableId: 'T01', zone: 'AC', floor: 'Ground Floor', seats: 4 },
      { qrMenuUrl: 'https://qr-menu-ordering-app.vercel.app', geofence: { enabled: true, radiusMeters: 300 } }
    );
    expect(bundle.pngDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(bundle.svg).toContain('<svg');
    expect(bundle.geofenceRadiusMeters).toBe(300);
  });
});
