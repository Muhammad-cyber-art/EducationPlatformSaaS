export const TENANT_ACCESS_DENIED_EVENT = 'tenant:access-denied';
export const TENANT_ACCESS_PATH = '/api/v1/public/tenants/access/';
export const TENANT_UNAVAILABLE_MESSAGE = 'Malumot olishda xatolik';

export function needsTenantAccessCheck(location, baseDomain = 'chronous.uz') {
  const host = location.hostname.toLowerCase();
  const local = ['localhost', '127.0.0.1', '[::1]', '::1'].includes(host);
  if (local) return Boolean(new URLSearchParams(location.search).get('subdomain'));
  const central = [baseDomain, ...['www', 'admin', 'app', 'ceo', 'api', 'mail'].map(sub => `${sub}.${baseDomain}`)];
  return !central.includes(host) && !['admin.localhost', 'ceo.localhost', 'api.localhost', 'www.localhost'].includes(host);
}

export function tenantAccessRequest(location) {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname.endsWith('.localhost');
  const headers = { Accept: 'application/json' };
  if (local) {
    const sub = new URLSearchParams(location.search).get('subdomain');
    headers['X-Tenant-Domain'] = sub ? `${sub}.localhost` : location.hostname;
  }
  return { url: local ? `http://127.0.0.1:8000${TENANT_ACCESS_PATH}` : TENANT_ACCESS_PATH, headers };
}

// Scope the offline admission to the exact host (and localhost tenant alias).
// Never cache a denial as an admission, or extend a grant while offline.
export function createTenantAccessCache({ storage, location, now = Date.now, maxAgeMs = 7 * 24 * 60 * 60 * 1000 }) {
  const key = `tenant-admission:v1:${location.host || location.hostname}:${new URLSearchParams(location.search).get('subdomain') || ''}`;
  let memoryGrant;
  return {
    read() {
      let grantedAt = memoryGrant;
      try {
        grantedAt = JSON.parse(storage?.getItem(key))?.grantedAt ?? memoryGrant;
      } catch { /* An online admission still works in this tab without storage. */ }
      const age = now() - grantedAt;
      return Number.isFinite(grantedAt) && age >= 0 && age < maxAgeMs;
    },
    grant() { memoryGrant = now(); try { storage?.setItem(key, JSON.stringify({ grantedAt: memoryGrant })); } catch { /* Storage may be unavailable. */ } },
    revoke() { memoryGrant = undefined; try { storage?.removeItem(key); } catch { /* Keep the in-memory denial authoritative. */ } },
  };
}

/** Owns admission state; stale in-flight checks cannot reopen a denied page. */
export function createTenantAccessMonitor({ check, onChange, events, visibility, cache, isOnline = () => true, timers = globalThis, intervalMs = 15000 }) {
  let stopped = true;
  let pending = false;
  let version = 0;
  let controller;
  let interval;
  let timeout;
  let admitted = false;
  let denied = false;

  function deny() {
    admitted = false;
    denied = true;
    cache?.revoke();
    version++;
    controller?.abort();
    timers.clearTimeout(timeout);
    pending = false;
    if (!stopped) onChange('unavailable');
  }

  function offline() {
    version++;
    controller?.abort();
    timers.clearTimeout(timeout);
    pending = false;
    if (!stopped) onChange(!denied && (cache ? cache.read() : admitted) ? 'offline' : 'unavailable');
  }

  async function verify() {
    if (stopped || pending) return;
    if (!isOnline()) { offline(); return; }
    pending = true;
    const current = ++version;
    controller = new AbortController();
    const signal = controller.signal;
    timeout = timers.setTimeout(() => { if (current === version) offline(); }, 8000);
    try {
      const allowed = await check(signal);
      if (!stopped && current === version) {
        if (allowed) {
          denied = false;
          admitted = true;
          cache?.grant();
          onChange('allowed');
        } else deny();
      }
    } catch {
      if (!stopped && current === version) offline();
    } finally {
      if (current === version) {
        pending = false;
        timers.clearTimeout(timeout);
      }
    }
  }

  const visible = () => { if (!visibility || visibility.visibilityState === 'visible') verify(); };
  return {
    start() {
      if (!stopped) return;
      stopped = false;
      onChange('checking');
      events.addEventListener(TENANT_ACCESS_DENIED_EVENT, deny);
      events.addEventListener('offline', offline);
      events.addEventListener('online', verify);
      events.addEventListener('focus', verify);
      visibility?.addEventListener('visibilitychange', visible);
      interval = timers.setInterval(verify, intervalMs);
      verify();
    },
    stop() {
      stopped = true;
      version++;
      controller?.abort();
      timers.clearTimeout(timeout);
      timers.clearInterval(interval);
      pending = false;
      events.removeEventListener(TENANT_ACCESS_DENIED_EVENT, deny);
      events.removeEventListener('offline', offline);
      events.removeEventListener('online', verify);
      events.removeEventListener('focus', verify);
      visibility?.removeEventListener('visibilitychange', visible);
    },
  };
}
