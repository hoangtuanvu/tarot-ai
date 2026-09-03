import { useEffect, useReducer } from 'react';

export function parseCurrentUser(): { is_admin?: boolean; email?: string } | null {
  const raw = localStorage.getItem('user_data');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { is_admin?: boolean; email?: string };
  } catch {
    return null;
  }
}

export function useIsAdmin(): boolean {
  const [, forceRerender] = useReducer((c: number) => c + 1, 0);

  useEffect(() => {
    const recheck = () => forceRerender();
    window.addEventListener('storage', recheck);
    window.addEventListener('focus', recheck);
    return () => {
      window.removeEventListener('storage', recheck);
      window.removeEventListener('focus', recheck);
    };
  }, []);

  return Boolean(parseCurrentUser()?.is_admin);
}
