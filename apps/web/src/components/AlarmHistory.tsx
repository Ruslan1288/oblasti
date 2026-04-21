'use client';

import { useState, useEffect } from 'react';

// Регіони, що постійно під окупацією — ховаємо з дефолту
const OCCUPIED = ['Кримська', 'Луганська', 'Донецька', 'Автономна Республіка Крим', 'Крим'];

function isOccupied(name: string) {
  return OCCUPIED.some((o) => name.includes(o));
}

// Маппінг oblast ID → можливі значення oblast_name з API
const OBLAST_API_NAMES: Record<string, string[]> = {
  kyiv_city:       ['м. Київ'],
  kyiv_oblast:     ['Київська'],
  vinnytsia:       ['Вінницька'],
  volyn:           ['Волинська'],
  dnipro:          ['Дніпропетровська'],
  donetsk:         ['Донецька'],
  zhytomyr:        ['Житомирська'],
  zakarpattia:     ['Закарпатська'],
  zaporizhzhia:    ['Запорізька'],
  ivano_frankivsk: ['Івано-Франківська'],
  kropyvnytskyi:   ['Кіровоградська'],
  luhansk:         ['Луганська'],
  lviv:            ['Львівська'],
  mykolaiv:        ['Миколаївська'],
  odesa:           ['Одеська'],
  poltava:         ['Полтавська'],
  rivne:           ['Рівненська'],
  sumy:            ['Сумська'],
  ternopil:        ['Тернопільська'],
  kharkiv:         ['Харківська'],
  kherson:         ['Херсонська'],
  khmelnytskyi:    ['Хмельницька'],
  cherkasy:        ['Черкаська'],
  chernivtsi:      ['Чернівецька'],
  chernihiv:       ['Чернігівська'],
};

function regionMatchesById(apiName: string, oblastId: string | null): boolean {
  if (!oblastId) return false;
  const variants = OBLAST_API_NAMES[oblastId];
  if (!variants) return false;
  return variants.some((v) => apiName === v || apiName.startsWith(v + ' '));
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('uk-UA', {
    timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit',
  });
}

function kyivNow() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' }));
}

interface Event {
  id: number;
  oblast_name: string;
  event_type: 'alarm' | 'allclear';
  occurred_at: string;
}

interface Props {
  events: Event[];
}

type Filter = 'all' | 'mine';

export function AlarmHistory({ events }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const [myRegionId, setMyRegionId] = useState<string | null>(null);
  const [myRegionLabel, setMyRegionLabel] = useState<string | null>(null);
  const [myDistrictLabel, setMyDistrictLabel] = useState<string | null>(null);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem('app_settings') || '{}');
      const r = s.region;
      if (r) {
        setMyRegionId(typeof r === 'string' ? null : (r.id ?? null));
        setMyRegionLabel(typeof r === 'string' ? r : (r.label ?? null));
      }
      const d = s.district;
      if (d) setMyDistrictLabel(typeof d === 'string' ? d : (d.label ?? null));
    } catch {}
  }, []);

  // Фільтрація
  const filtered = events.filter((ev) => {
    if (filter === 'mine') {
      if (!myRegionId && !myRegionLabel) return false;
      return regionMatchesById(ev.oblast_name, myRegionId);
    }
    // 'all' — ховаємо окуповані
    return !isOccupied(ev.oblast_name);
  });

  // Групуємо по даті
  const rows: { time: string; oblast: string; type: 'alarm' | 'allclear'; iso: string }[] = [];
  for (const ev of filtered) {
    rows.push({ time: formatTime(ev.occurred_at), oblast: ev.oblast_name, type: ev.event_type, iso: ev.occurred_at });
    if (rows.length >= 50) break;
  }

  const grouped: Record<string, typeof rows> = {};
  for (const row of rows) {
    const d = new Date(row.iso);
    const today = kyivNow();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    let label = d.toLocaleDateString('uk-UA', { timeZone: 'Europe/Kyiv', day: 'numeric', month: 'long' });
    if (d.toDateString() === today.toDateString()) label = 'Сьогодні';
    else if (d.toDateString() === yesterday.toDateString()) label = 'Вчора';
    if (!grouped[label]) grouped[label] = [];
    grouped[label].push(row);
  }

  return (
    <div>
      {/* Filter toggle */}
      <div className="flex items-center gap-2 mb-4">
        <div className="flex rounded-xl bg-surface border border-border-ui p-1 gap-1">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'all'
                ? 'bg-surface-2 text-text-1'
                : 'text-text-3 hover:text-text-2'
            }`}
          >
            Вся Україна
          </button>
          <button
            onClick={() => setFilter('mine')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'mine'
                ? 'bg-surface-2 text-text-1'
                : 'text-text-3 hover:text-text-2'
            }`}
          >
            {myDistrictLabel ?? myRegionLabel ?? 'Мій регіон'}
          </button>
        </div>
        {filter === 'all' && (
          <p className="text-xs text-text-4">без окупованих регіонів</p>
        )}
      </div>

      {/* Events */}
      {Object.keys(grouped).length === 0 ? (
        <p className="text-sm text-text-3 text-center py-8">Подій не знайдено</p>
      ) : (
        Object.entries(grouped).map(([dateLabel, dateRows]) => (
          <section key={dateLabel} className="mb-4">
            <p className="text-xs font-semibold text-text-3 uppercase tracking-widest mb-2 px-1">{dateLabel}</p>
            <div className="rounded-3xl bg-surface border border-border-ui overflow-hidden divide-y divide-black/5 dark:divide-white/5">
              {dateRows.map((row, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${row.type === 'alarm' ? 'bg-red-500/20' : 'bg-green-500/20'}`}>
                    {row.type === 'alarm' ? (
                      <svg className="w-4 h-4 text-red-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 24 24">
                        <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-text-1">{row.type === 'alarm' ? 'Тривога' : 'Відбій'}</p>
                    <p className="text-xs text-text-3 truncate">{row.oblast}</p>
                  </div>
                  <span className="text-xs text-text-4 shrink-0">{row.time}</span>
                </div>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
