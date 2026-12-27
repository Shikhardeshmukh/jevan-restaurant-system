const { calculateDistanceMeters, verifyGeofence } = require('../../src/services/geofenceService');

const RESTAURANT = {
  enabled: true,
  lat: 18.5204,
  lng: 73.8567,
  radiusMeters: 300,
  accuracyBufferMeters: 0,
};

describe('geofenceService (300m radius)', () => {
  test('returns 0m for identical coordinates', () => {
    expect(calculateDistanceMeters(18.5204, 73.8567, 18.5204, 73.8567)).toBe(0);
  });

  test('allows guest standing inside restaurant (0m)', () => {
    const res = verifyGeofence(18.5204, 73.8567, RESTAURANT);
    expect(res.allowed).toBe(true);
    expect(res.distanceMeters).toBe(0);
    expect(res.reason).toBe('WITHIN_GEOFENCE');
  });

  test('allows guest ~222m away (within 300m geofence)', () => {
    // 0.002 deg latitude ≈ 222.4 m
    const res = verifyGeofence(18.5224, 73.8567, RESTAURANT);
    expect(res.allowed).toBe(true);
    expect(res.distanceMeters).toBeGreaterThan(200);
    expect(res.distanceMeters).toBeLessThan(250);
  });

  test('blocks guest ~333m away (outside strict 300m geofence)', () => {
    // 0.003 deg latitude ≈ 333.6 m
    const res = verifyGeofence(18.5234, 73.8567, RESTAURANT);
    expect(res.allowed).toBe(false);
    expect(res.reason).toBe('OUTSIDE_GEOFENCE');
    expect(res.message).toMatch(/300m/);
  });

  test('blocks guest ~667m away', () => {
    const res = verifyGeofence(18.5264, 73.8567, RESTAURANT);
    expect(res.allowed).toBe(false);
    expect(res.distanceMeters).toBeGreaterThan(600);
  });

  test('caps GPS accuracy drift buffer to configured max', () => {
    const cfg = { ...RESTAURANT, accuracyBufferMeters: 50 };
    // Even if phone claims 5000m inaccuracy, buffer is capped at 50m
    const res = verifyGeofence(18.5264, 73.8567, cfg, 5000);
    expect(res.allowed).toBe(false);
    expect(res.effectiveBufferMeters).toBe(50);
  });

  test('rejects missing GPS location when geofence is enabled', () => {
    const res = verifyGeofence(null, null, RESTAURANT);
    expect(res.allowed).toBe(false);
    expect(res.reason).toBe('LOCATION_REQUIRED');
  });

  test('bypasses check when geofencing is explicitly disabled', () => {
    const res = verifyGeofence(null, null, { ...RESTAURANT, enabled: false });
    expect(res.allowed).toBe(true);
    expect(res.bypassed).toBe(true);
  });

  test('throws on invalid coordinates', () => {
    expect(() => calculateDistanceMeters(999, 73.8, 18.5, 73.8)).toThrow();
    expect(() => calculateDistanceMeters('abc', 73.8, 18.5, 73.8)).toThrow();
  });
});
