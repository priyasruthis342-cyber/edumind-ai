import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/**
 * lazyWithRetry — Resilient dynamic chunk loader for React.lazy
 *
 * When a new production version is deployed, old chunk hashes on Vercel may become 404
 * if a user keeps the app open or loads from stale cache.
 *
 * This wrapper catches chunk-load failures, clears CacheStorage, and performs a single
 * guarded page reload to seamlessly load the latest version without triggering an ErrorBoundary.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): LazyExoticComponent<T> {
  return lazy(async () => {
    const retryKey = 'edumind_chunk_retry_occurred';
    const hasAlreadyRetried = sessionStorage.getItem(retryKey) === 'true';

    try {
      const component = await factory();
      // If load succeeds, reset retry flag so future deploys can retry once
      sessionStorage.removeItem(retryKey);
      return component;
    } catch (error: any) {
      const isChunkError =
        error?.name === 'ChunkLoadError' ||
        /loading chunk/i.test(error?.message || '') ||
        /failed to fetch dynamically imported module/i.test(error?.message || '') ||
        /importing a module script failed/i.test(error?.message || '');

      if (isChunkError && !hasAlreadyRetried) {
        console.warn('🔄 Detected new bundle deployment or chunk load failure. Reloading with fresh cache...');
        sessionStorage.setItem(retryKey, 'true');

        if ('caches' in window) {
          try {
            const cacheNames = await caches.keys();
            await Promise.all(cacheNames.map((name) => caches.delete(name)));
          } catch {}
        }

        window.location.reload();
        return new Promise(() => {}); // Wait for page to reload
      }

      sessionStorage.removeItem(retryKey);
      throw error;
    }
  });
}
