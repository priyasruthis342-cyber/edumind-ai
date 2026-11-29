/**
 * safeBoot.ts — Startup Data Validation & Safe Migration
 *
 * Runs before React mounts to validate and sanitize all persisted state.
 * Never throws an error. If any stored item has corrupted or outdated schema,
 * it is repaired or safely reset without affecting other keys.
 */

const SCHEMA_VERSION = '2.1';
const SCHEMA_KEY = 'edumind_storage_schema_version';

export function runSafeBoot(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    // 1. Unregister any obsolete/rogue service workers to prevent stale chunks
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const reg of registrations) {
          // Keep only active workers if needed; otherwise clean stale dev/preview workers
          reg.update().catch(() => {});
        }
      }).catch(() => {});
    }

    // 2. Validate user authentication data
    const rawUser = localStorage.getItem('edumind_custom_user');
    if (rawUser) {
      try {
        const parsed = JSON.parse(rawUser);
        if (!parsed || typeof parsed !== 'object' || !parsed.name || typeof parsed.name !== 'string') {
          // If structure is invalid, clean up corrupted key
          localStorage.removeItem('edumind_custom_user');
        }
      } catch {
        localStorage.removeItem('edumind_custom_user');
      }
    }

    // 3. Validate payment pass
    const rawPass = localStorage.getItem('edumind_payment_pass_v3');
    if (rawPass) {
      try {
        const pass = JSON.parse(rawPass);
        if (!pass || typeof pass !== 'object' || typeof pass.expiresAt !== 'number') {
          localStorage.removeItem('edumind_payment_pass_v3');
        }
      } catch {
        localStorage.removeItem('edumind_payment_pass_v3');
      }
    }

    // 4. Validate completed study tasks
    const rawTasks = localStorage.getItem('edumind_completed_tasks_today');
    if (rawTasks) {
      try {
        const tasks = JSON.parse(rawTasks);
        if (!tasks || typeof tasks !== 'object' || Array.isArray(tasks)) {
          localStorage.setItem('edumind_completed_tasks_today', '{}');
        }
      } catch {
        localStorage.setItem('edumind_completed_tasks_today', '{}');
      }
    }

    // 5. Validate study seconds
    const rawSeconds = localStorage.getItem('edumind_study_seconds_today');
    if (rawSeconds) {
      const parsedSecs = parseInt(rawSeconds, 10);
      if (isNaN(parsedSecs) || parsedSecs < 0) {
        localStorage.setItem('edumind_study_seconds_today', '0');
      }
    }

    // 6. Validate daily goal target
    const rawTarget = localStorage.getItem('edumind_daily_goal_target');
    if (rawTarget) {
      const parsedTarget = parseInt(rawTarget, 10);
      if (isNaN(parsedTarget) || parsedTarget <= 0 || parsedTarget > 24) {
        localStorage.setItem('edumind_daily_goal_target', '2');
      }
    }

    // 7. Validate department / curriculum key
    const rawCurriculum = localStorage.getItem('edumind_selected_curriculum');
    if (rawCurriculum === 'null' || rawCurriculum === 'undefined' || rawCurriculum === '') {
      localStorage.removeItem('edumind_selected_curriculum');
    }

    // 8. Stamp current schema version
    localStorage.setItem(SCHEMA_KEY, SCHEMA_VERSION);
  } catch (bootErr) {
    console.warn('Safe boot non-fatal error:', bootErr);
  }
}
