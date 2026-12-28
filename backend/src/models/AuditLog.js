const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, default: 'default', index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    username: { type: String, default: 'system' },
    role: { type: String, default: 'system' },
    action: { type: String, required: true, index: true },
    entity: { type: String, required: true, index: true },
    entityId: { type: String, default: '' },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    ip: { type: String, default: '' },
  },
  { timestamps: true }
);

auditLogSchema.index({ restaurantId: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
