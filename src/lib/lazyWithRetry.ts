import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/**
 * lazyWithRetry — Resilient dynamic chunk loader for React.lazy
 *
 * When a new production version is deployed, old chunk hashes on Vercel may become 404
 * if a user keeps the app open or loads from stale cache.
 *
 * On import failure:
 * 1. Automatically retries once after a brief 250ms pause.
 * 2. If it still fails and is a chunk error, does ONE guarded hard reload
 *    after unregistering service workers and clearing Cache Storage (preserving user data).
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): LazyExoticComponent<T> {
  return lazy(async () => {
    const retryGuardKey = 'edumind_chunk_retry_guard';

    try {
      return await factory();
    } catch (firstErr: any) {
      console.warn('⚠️ Chunk import failed on 1st attempt. Retrying once...', firstErr?.message);

      // 1. Retry once after a brief pause
      try {
        await new Promise((res) => setTimeout(res, 250));
        return await factory();
      } catch (secondErr: any) {
        const error = secondErr || firstErr;
        const msg = String(error?.message || error || '').toLowerCase();
        const isChunkError =
          error?.name === 'ChunkLoadError' ||
          msg.includes('failed to fetch dynamically imported module') ||
          msg.includes('loading chunk') ||
          msg.includes('importing a module script failed') ||
          msg.includes('error loading dynamically imported module');

        const lastReload = parseInt(sessionStorage.getItem(retryGuardKey) || '0', 10);
        const canReload = Date.now() - lastReload > 30000;

        if (isChunkError && canReload) {
          console.warn('🔄 Detected new bundle deployment. Clearing caches and reloading app...');
          sessionStorage.setItem(retryGuardKey, String(Date.now()));

          // Unregister any active service workers
          if ('serviceWorker' in navigator) {
            try {
              const registrations = await navigator.serviceWorker.getRegistrations();
              await Promise.all(registrations.map((r) => r.unregister()));
            } catch {}
          }

          // Clear cache storage only (NOT localStorage or user credentials)
          if ('caches' in window) {
            try {
              const cacheNames = await caches.keys();
              await Promise.all(cacheNames.map((name) => caches.delete(name)));
            } catch {}
          }

          // Hard reload with cache bypass
          window.location.reload();
          // Keep Suspense active (showing small spinner) until reload completes
          return new Promise(() => {});
        }

        // If not a chunk error or already reloaded recently, re-throw
        throw error;
      }
    }
  });
}
