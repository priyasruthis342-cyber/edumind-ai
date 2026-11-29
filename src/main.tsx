// Suppress noisy third-party browser extension errors & warnings (e.g. McAfee WebAdvisor feature_collector.js)
if (typeof window !== 'undefined') {
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    if (
      typeof args[0] === 'string' &&
      (args[0].includes('using deprecated parameters for the initialization function') ||
       args[0].includes('feature_collector'))
    ) {
      return;
    }
    originalWarn.apply(console, args);
  };

  window.addEventListener('error', (event) => {
    if (
      (event.filename && event.filename.includes('feature_collector')) ||
      (event.message && event.message.includes('feature_collector'))
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });

  // ─────────────────────────────────────────────────────────────
  // Global Chunk Load Recovery: Uncaught dynamic import & bundle changes
  // ─────────────────────────────────────────────────────────────
  const isChunkError = (err: any) => {
    const msg = (err?.message || err?.reason?.message || String(err || '')).toLowerCase();
    return (
      msg.includes('failed to fetch dynamically imported module') ||
      msg.includes('loading chunk') ||
      msg.includes('importing a module script failed') ||
      msg.includes('error loading dynamically imported module')
    );
  };

  const handleGuardedChunkReload = async () => {
    const guardKey = 'edumind_chunk_reload_guard';
    const lastReload = parseInt(sessionStorage.getItem(guardKey) || '0', 10);
    if (Date.now() - lastReload < 30000) return;
    sessionStorage.setItem(guardKey, String(Date.now()));

    console.warn('🔄 Stale chunk/module detected. Unregistering service workers & refreshing cache...');

    if ('serviceWorker' in navigator) {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((r) => r.unregister()));
      } catch {}
    }

    if ('caches' in window) {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch {}
    }

    window.location.reload();
  };

  // 1. Vite's native preload error hook
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    void handleGuardedChunkReload();
  });

  // 2. Global runtime error handler
  window.addEventListener('error', (event) => {
    if (isChunkError(event.error || event.message)) {
      event.preventDefault();
      void handleGuardedChunkReload();
    }
  });

  // 3. Unhandled promise rejection handler
  window.addEventListener('unhandledrejection', (event) => {
    if (isChunkError(event.reason)) {
      event.preventDefault();
      void handleGuardedChunkReload();
    }
  });

  // 4. Clean up any stale legacy service workers for existing users
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const reg of registrations) {
        void reg.unregister();
      }
    }).catch(() => {});
  }
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { runSafeBoot } from '@/lib/safeBoot';
import { initVersionCheck } from '@/lib/versionCheck';
import './index.css';

// Perform defensive startup validation on stored data before React tree mounts
runSafeBoot();

// Initialize lightweight background version checking for seamless redeployment
initVersionCheck();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
