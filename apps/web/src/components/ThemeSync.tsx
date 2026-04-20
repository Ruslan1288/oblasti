'use client';

import { useEffect } from 'react';

export function ThemeSync() {
  useEffect(() => {
    const apply = () => {
      try {
        const s = JSON.parse(localStorage.getItem('app_settings') || '{}');
        if (s.theme === 'light') {
          document.documentElement.classList.remove('dark');
        } else {
          document.documentElement.classList.add('dark');
        }
      } catch {}
    };

    apply();
    window.addEventListener('storage', apply);
    return () => window.removeEventListener('storage', apply);
  }, []);

  return null;
}
