/**
 * Lightweight version check for EduMind AI
 * Fetches /version.json with cache: 'no-store' on focus, visibility change, and every 10 min.
 * If a newer build is detected, safely prepares and reloads on the next route change.
 */

let initialBuildId: string | null = null;
let pendingNewBuild = false;

async function checkVersion() {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch(`/version.json?_t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    });

    if (!res.ok) return;
    const data = await res.json();
    if (!data?.buildId) return;

    if (!initialBuildId) {
      initialBuildId = data.buildId;
      return;
    }

    if (data.buildId !== initialBuildId) {
      console.log('✨ New version detected on server:', data.buildId, '(current:', initialBuildId, ')');
      pendingNewBuild = true;
    }
  } catch {
    // Network offline or fetch failed; ignore silently
  }
}

async function triggerSafeReload() {
  const guardKey = 'edumind_version_reload_guard';
  const lastReload = parseInt(sessionStorage.getItem(guardKey) || '0', 10);
  if (Date.now() - lastReload < 30000) return;
  sessionStorage.setItem(guardKey, String(Date.now()));

  if ('caches' in window) {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch {}
  }

  window.location.reload();
}

export function initVersionCheck() {
  if (typeof window === 'undefined') return;

  // Initial check on load
  void checkVersion();

  // Check on tab focus / visibility
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkVersion();
    }
  });

  window.addEventListener('focus', () => {
    void checkVersion();
  });

  // Check every 10 minutes
  setInterval(() => {
    void checkVersion();
  }, 10 * 60 * 1000);

  // If a new version was detected, apply it smoothly on next navigation
  window.addEventListener('hashchange', () => {
    if (pendingNewBuild) {
      void triggerSafeReload();
    }
  });
}
