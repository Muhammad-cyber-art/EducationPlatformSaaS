import { useEffect, useState } from 'react';
import api from '../../tokenUpdater/updater';

/**
 * Yangi foydalanuvchi kiritilayotganda username bandligini bazadan (debounce bilan) tekshiradi.
 */
export function useUsernameAvailability(username, excludeId = null) {
  const [result, setResult] = useState({ username: '', status: 'idle', message: '' });
  const trimmed = (username || '').trim();
  const hasWhitespace = /\s/.test(trimmed);

  useEffect(() => {
    if (!trimmed || trimmed.length < 2 || hasWhitespace) return undefined;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = { username: trimmed };
        if (excludeId) params.exclude_id = excludeId;
        const res = await api.get('/register/users/check-username/', {
          params,
          signal: controller.signal,
        });
        const exists = Boolean(res.data?.exists);
        setResult({
          username: trimmed,
          status: exists ? 'taken' : 'available',
          message: exists
            ? (res.data?.message || 'Bu username allaqachon mavjud.')
            : 'Username bo‘sh (foydalanish mumkin).',
        });
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
        setResult({ username: trimmed, status: 'error', message: '' });
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, hasWhitespace, excludeId]);

  if (!trimmed || trimmed.length < 2) {
    return { status: 'idle', message: '' };
  }
  if (hasWhitespace) {
    return { status: 'invalid', message: "Username ichida bo'sh joy bo'lmasligi kerak." };
  }
  if (result.username !== trimmed) {
    return { status: 'checking', message: 'Tekshirilmoqda...' };
  }
  return { status: result.status, message: result.message };
}
