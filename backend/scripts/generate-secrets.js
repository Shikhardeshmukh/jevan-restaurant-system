const crypto = require('crypto');

console.log('# Copy these strong random secrets into your backend/.env and Render/Railway dashboard:\n');
console.log(`JWT_SECRET=${crypto.randomBytes(32).toString('hex')}`);
console.log(`QR_SECRET=${crypto.randomBytes(32).toString('hex')}`);
console.log(`PRINT_RELAY_KEY=${crypto.randomBytes(24).toString('hex')}`);
