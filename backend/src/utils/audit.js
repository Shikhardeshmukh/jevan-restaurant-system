const AuditLog = require('../models/AuditLog');
const logger = require('./logger');

async function logAudit(req, action, entity, entityId = '', details = {}) {
  try {
    const user = req?.user || {};
    await AuditLog.create({
      restaurantId: user.restaurantId || req?.restaurantId || 'default',
      userId: user.sub || null,
      username: user.username || details.username || 'system',
      role: user.role || 'system',
      action,
      entity,
      entityId: entityId ? String(entityId) : '',
      details: logger.redact(details),
      ip: req?.ip || req?.socket?.remoteAddress || '',
    });
  } catch (err) {
    logger.warn('Failed to write audit log', { action, entity, err: err.message });
  }
}

module.exports = { logAudit };
