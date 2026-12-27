// Serialises work per key so two devices cannot update the same table / booking slot at once.
// Works for a single backend instance (run exactly one).
const chains = new Map();
function withLock(key, fn) {
  const prev = chains.get(key) || Promise.resolve();
  const run = prev.then(fn, fn);
  const tail = run.then(() => {}, () => {});
  chains.set(key, tail);
  tail.then(() => { if (chains.get(key) === tail) chains.delete(key); });
  return run;
}
module.exports = { withLock };
