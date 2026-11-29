/**
 * storageCleanup.ts — Long-term performance & durability maintenance
 *
 * 1. Evicts stale localStorage cache items older than 30 days (TTL).
 * 2. Purges orphaned or excessively large base64 image strings (>500KB) from localStorage
 *    to prevent quota exhaustion on mobile browsers.
 * 3. Monitors fetch network requests and logs warnings for any request taking >2s.
 */

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_ITEM_SIZE_BYTES = 500 * 1024; // 500KB

export function performStorageCleanup(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    const now = Date.now();
    const keysToRemove: string[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;

      // Never remove critical auth/pass keys
      if (
        key === 'edumind_is_logged_in' ||
        key === 'edumind_custom_user' ||
        key === 'edumind_user' ||
        key === 'edumind_payment_pass_v3' ||
        key === 'edumind_selected_curriculum' ||
        key === 'edumind_user_dept'
      ) {
        continue;
      }

      const val = localStorage.getItem(key);
      if (!val) continue;

      // 1. Guard against massive base64 strings accidentally put into localStorage
      if (val.length > MAX_ITEM_SIZE_BYTES && val.startsWith('data:image/')) {
        keysToRemove.push(key);
        continue;
      }

      // 2. TTL check for timestamped cache keys
      if (key.includes('_ts') || key.includes('_cached_') || key.includes('_job_')) {
        try {
          const parsed = JSON.parse(val);
          if (parsed && typeof parsed === 'object' && parsed.timestamp) {
            if (now - parsed.timestamp > THIRTY_DAYS_MS) {
              keysToRemove.push(key);
            }
          }
        } catch {
          // Ignore JSON parse errors
        }
      }
    }

    keysToRemove.forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {}
    });

    if (keysToRemove.length > 0) {
      console.info(`🧹 EDU Mind AI cleaned ${keysToRemove.length} expired/oversized cache entries.`);
    }
  } catch (e) {
    console.warn('Storage cleanup non-critical error:', e);
  }
}

/**
 * Initializes global fetch performance monitor that warns if any API call takes >2s
 */
export function initSlowRequestLogging(): void {
  if (typeof window === 'undefined' || !window.fetch) return;

  const originalFetch = window.fetch;
  window.fetch = async function (...args) {
    const start = performance.now();
    const url = typeof args[0] === 'string' ? args[0] : args[0] instanceof Request ? args[0].url : 'unknown';

    try {
      const response = await originalFetch.apply(this, args);
      const duration = performance.now() - start;
      if (duration > 2000) {
        console.warn(`⏱️ [Slow Request] ${url} took ${(duration / 1000).toFixed(2)}s (>2s threshold)`);
      }
      return response;
    } catch (err) {
      const duration = performance.now() - start;
      if (duration > 2000) {
        console.warn(`⏱️ [Slow Request Failed] ${url} took ${(duration / 1000).toFixed(2)}s`);
      }
      throw err;
    }
  };
}
