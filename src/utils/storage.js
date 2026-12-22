export const STORAGE_KEYS = {
  transactions: 'ledgerly_transactions_v1',
  budgets: 'ledgerly_budgets_v1',
  goals: 'ledgerly_goals_v1',
  settings: 'ledgerly_settings_v1',
  recurring: 'ledgerly_recurring_v1',
  initialized: 'ledgerly_initialized_v1',
};

export function isStorageAvailable() {
  try {
    const testKey = '__ledgerly_storage_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function readStorage(key, fallback) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return { value: fallback, corrupted: false };
    const raw = window.localStorage.getItem(key);
    if (raw === null) return { value: fallback, corrupted: false };
    const parsed = JSON.parse(raw);
    return { value: parsed, corrupted: false };
  } catch (err) {
    console.warn(`Corrupted LocalStorage key "${key}", falling back safely:`, err);
    return { value: fallback, corrupted: true };
  }
}

export function writeStorage(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, error: 'Browser LocalStorage is unavailable.' };
    }
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true, error: null };
  } catch (err) {
    const isQuota =
      err?.name === 'QuotaExceededError' ||
      err?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err?.code === 22;
    console.warn(`Failed to write LocalStorage key "${key}":`, err);
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage quota exceeded. Export a CSV backup and remove old records.'
        : 'Could not save changes to LocalStorage.',
    };
  }
}

export function getStorageStats() {
  let totalBytes = 0;
  const breakdown = {};
  Object.entries(STORAGE_KEYS).forEach(([name, key]) => {
    try {
      const value = window.localStorage.getItem(key) || '';
      const bytes = (key.length + value.length) * 2;
      breakdown[name] = bytes;
      totalBytes += bytes;
    } catch {
      breakdown[name] = 0;
    }
  });
  return {
    totalBytes,
    totalKB: (totalBytes / 1024).toFixed(2),
    breakdown,
  };
}

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
