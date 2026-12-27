const EARTH_RADIUS_METERS = 6371000;

const toRadians = (deg) => (deg * Math.PI) / 180;

/**
 * Calculate great-circle distance in meters between two GPS coordinates
 * using the Haversine formula.
 */
function calculateDistanceMeters(lat1, lng1, lat2, lng2) {
  const nLat1 = Number(lat1);
  const nLng1 = Number(lng1);
  const nLat2 = Number(lat2);
  const nLng2 = Number(lng2);

  if (
    !Number.isFinite(nLat1) ||
    !Number.isFinite(nLng1) ||
    !Number.isFinite(nLat2) ||
    !Number.isFinite(nLng2)
  ) {
    throw new Error('Invalid latitude or longitude coordinates.');
  }

  if (nLat1 < -90 || nLat1 > 90 || nLat2 < -90 || nLat2 > 90) {
    throw new Error('Latitude must be between -90 and 90 degrees.');
  }
  if (nLng1 < -180 || nLng1 > 180 || nLng2 < -180 || nLng2 > 180) {
    throw new Error('Longitude must be between -180 and 180 degrees.');
  }

  const dLat = toRadians(nLat2 - nLat1);
  const dLng = toRadians(nLng2 - nLng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(nLat1)) *
      Math.cos(toRadians(nLat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c * 100) / 100;
}

/**
 * Validate whether a guest's GPS position is within the configured geofence radius
 * (default: 300 meters for Jevan Restaurant).
 */
function verifyGeofence(userLat, userLng, geofenceConfig, accuracyMeters = 0) {
  const enabled = geofenceConfig?.enabled !== false;
  const radiusMeters = Number(geofenceConfig?.radiusMeters) || 300;
  const maxAccuracyBuffer = Number(geofenceConfig?.accuracyBufferMeters) || 0;

  if (!enabled) {
    return {
      allowed: true,
      bypassed: true,
      distanceMeters: 0,
      radiusMeters,
      message: 'Geofencing is currently disabled in restaurant settings.',
    };
  }

  if (userLat === undefined || userLat === null || userLng === undefined || userLng === null) {
    return {
      allowed: false,
      bypassed: false,
      distanceMeters: null,
      radiusMeters,
      reason: 'LOCATION_REQUIRED',
      message: `Location permission is required. Please enable GPS to order within ${radiusMeters}m of the restaurant.`,
    };
  }

  const distanceMeters = calculateDistanceMeters(
    userLat,
    userLng,
    geofenceConfig.lat,
    geofenceConfig.lng
  );

  // Allow small capped GPS accuracy drift (never more than configured buffer)
  const rawAccuracy = Math.max(0, Number(accuracyMeters) || 0);
  const effectiveBuffer = Math.min(rawAccuracy, maxAccuracyBuffer);
  const allowed = distanceMeters <= radiusMeters + effectiveBuffer;

  return {
    allowed,
    bypassed: false,
    distanceMeters: Math.round(distanceMeters),
    radiusMeters,
    accuracyMeters: Math.round(rawAccuracy),
    effectiveBufferMeters: Math.round(effectiveBuffer),
    reason: allowed ? 'WITHIN_GEOFENCE' : 'OUTSIDE_GEOFENCE',
    message: allowed
      ? `Verified! You are ${Math.round(distanceMeters)}m from the restaurant (within ${radiusMeters}m).`
      : `You are ${Math.round(distanceMeters)}m away from the restaurant. QR ordering is only available within ${radiusMeters}m.`,
  };
}

module.exports = {
  calculateDistanceMeters,
  verifyGeofence,
};
