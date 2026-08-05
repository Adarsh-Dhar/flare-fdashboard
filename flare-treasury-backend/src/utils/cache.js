// ---------------------------------------------------------------------------
// Minimal in-memory TTL cache. Good enough for a single-process API server --
// no external dependency needed. Keys never expire proactively, they're just
// treated as stale once past `expires` and recomputed on next access.
// ---------------------------------------------------------------------------

const store = new Map();

/**
 * Returns the cached value for `key` if still fresh, otherwise calls `fn`,
 * caches the result for `ttlMs`, and returns it.
 *
 * @param {string} key
 * @param {number} ttlMs   Time-to-live in milliseconds
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
export async function cached(key, ttlMs, fn) {
  const hit = store.get(key);
  if (hit && Date.now() < hit.expires) return hit.value;

  const value = await fn();
  store.set(key, { value, expires: Date.now() + ttlMs });
  return value;
}

/**
 * Removes a single key (or the whole cache if no key given).
 * Mostly useful for tests / manual invalidation.
 */
export function cacheClear(key) {
  if (key) store.delete(key);
  else store.clear();
}
