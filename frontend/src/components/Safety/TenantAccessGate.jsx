import { useEffect, useState } from 'react';
import { createTenantAccessCache, createTenantAccessMonitor, needsTenantAccessCheck, tenantAccessRequest } from '../../utils/tenantAccess';

export default function TenantAccessGate({ children }) {
  const [required] = useState(() => needsTenantAccessCheck(window.location, import.meta.env.VITE_TENANT_BASE_DOMAIN || 'chronous.uz'));
  const [state, setState] = useState('checking');

  useEffect(() => {
    if (!required) return;
    let storage;
    try { storage = window.localStorage; } catch { /* Private browsers may deny storage access. */ }
    const monitor = createTenantAccessMonitor({
      events: window,
      visibility: document,
      onChange: setState,
      cache: createTenantAccessCache({ storage, location: window.location }),
      isOnline: () => navigator.onLine,
      async check(signal) {
        const { url, headers } = tenantAccessRequest(window.location);
        const response = await fetch(url, { headers, signal, cache: 'no-store', credentials: 'omit' });
        if (response.status === 204) return true;
        if (response.status === 403 || response.status === 404) return false;
        throw new Error('Tenant admission temporarily unavailable');
      },
    });
    monitor.start();
    return () => monitor.stop();
  }, [required]);

  if (!required || state === 'allowed' || state === 'offline') return (
    <>
      {state === 'offline' && <div role="status" className="sticky top-0 z-50 bg-amber-100 px-4 py-2 text-center text-sm text-amber-950">Oflayn rejim. Saqlangan ma’lumotlar bilan ishlayapsiz. Internet tiklanganda o‘zgarishlar yuboriladi.</div>}
      {children}
    </>
  );
  return (
    <main className="min-h-screen flex items-center justify-center px-6" style={{ background: 'var(--bg-primary, #f8fafc)', color: 'var(--text-primary, #0f172a)' }}>
      {state === 'checking' ? (
        <p role="status">Yuklanmoqda...</p>
      ) : (
        <div className="text-center" role="alert">
          <h1 className="text-xl font-semibold">Markazga ulanish imkoni bo‘lmadi</h1>
          <p className="mt-3">Oflayn ishlash uchun avval internet bilan ushbu markazga kiring. Markaz bloklangan bo‘lsa, administratorga murojaat qiling.</p>
          <button type="button" className="mt-5 underline" onClick={() => window.location.reload()}>Qayta urinish</button>
        </div>
      )}
    </main>
  );
}
