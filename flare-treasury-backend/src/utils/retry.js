// ---------------------------------------------------------------------------
// Retry helper with jittered exponential backoff, for transient RPC failures
// (timeouts, connection resets, provider rate limits, 429/502/503).
// Non-transient errors (e.g. bad input, contract reverts) are rethrown
// immediately without retrying.
// ---------------------------------------------------------------------------

const TRANSIENT_PATTERN = /timeout|ETIMEDOUT|ECONNRESET|ENOTFOUND|EAI_AGAIN|rate limit|429|502|503|504/i;

/**
 * Runs `fn` and retries on transient network/RPC errors using jittered
 * exponential backoff.
 *
 * @param {() => Promise<T>} fn            Async function to run (and retry on failure)
 * @param {object} [opts]
 * @param {number} [opts.retries=3]        Max number of retries after the first attempt
 * @param {number} [opts.baseDelayMs=300]  Base delay for backoff (doubles each retry)
 * @returns {Promise<T>}
 */
export async function withRetry(fn, { retries = 3, baseDelayMs = 300 } = {}) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const transient = TRANSIENT_PATTERN.test(err?.message || "");
      if (i === retries || !transient) throw err;
      const delay = baseDelayMs * 2 ** i + Math.random() * 100; // jittered exponential backoff
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}
