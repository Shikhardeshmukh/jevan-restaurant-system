// Strips keys starting with '$' or containing '.' to mitigate NoSQL operator injection.
function cleanObject(obj) {
  if (obj == null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(cleanObject);
  const out = {};
  for (const [key, val] of Object.entries(obj)) {
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }
    out[key] = cleanObject(val);
  }
  return out;
}

function mongoSanitize(req, _res, next) {
  if (req.body && typeof req.body === 'object') req.body = cleanObject(req.body);
  if (req.query && typeof req.query === 'object') req.query = cleanObject(req.query);
  if (req.params && typeof req.params === 'object') req.params = cleanObject(req.params);
  next();
}

module.exports = { mongoSanitize, cleanObject };
