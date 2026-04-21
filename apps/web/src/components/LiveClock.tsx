'use client';

import { useState, useEffect } from 'react';

function kyivTime(): { weekday: string; date: string; time: string } {
  const now = new Date();
  const weekday = now.toLocaleDateString('uk-UA', { weekday: 'long', timeZone: 'Europe/Kyiv' }).toUpperCase();
  const date = now.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', timeZone: 'Europe/Kyiv' }).toUpperCase();
  const time = now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' });
  return { weekday, date, time };
}

export function LiveClock() {
  const [display, setDisplay] = useState<{ weekday: string; date: string; time: string } | null>(null);

  useEffect(() => {
    setDisplay(kyivTime());
    const id = setInterval(() => setDisplay(kyivTime()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!display) return null;

  return (
    <div className="mb-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-text-3 mb-0.5">
        {display.weekday}, {display.date}
      </p>
      <h1 className="text-[40px] font-bold tracking-tight leading-none tabular-nums">{display.time}</h1>
    </div>
  );
}
