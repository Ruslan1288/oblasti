import { fetchAlarms, fetchAlarmEvents, fetchWeather, fetchCurfews } from '@/lib/api';
import UkraineAlarmMap from '@/components/UkraineAlarmMap';
import { AutoRefresh } from '@/components/AutoRefresh';

export const revalidate = 15;

const WEATHER_ICONS: Record<number, string> = {
  0: '☀️', 1: '🌤️', 2: '🌥️', 3: '☁️',
  45: '🌫️', 48: '🌫️',
  51: '🌦️', 53: '🌦️', 55: '🌦️', 56: '🌨️', 57: '🌨️',
  61: '🌧️', 63: '🌧️', 65: '🌧️', 66: '🌨️', 67: '🌨️',
  71: '🌨️', 73: '🌨️', 75: '❄️', 77: '❄️',
  80: '🌧️', 81: '🌧️', 82: '🌧️', 85: '🌨️', 86: '🌨️',
  95: '⛈️', 96: '⛈️', 99: '⛈️',
};

const WEATHER_LABELS: Record<number, string> = {
  0: 'Ясно', 1: 'Переважно ясно', 2: 'Хмарно', 3: 'Похмуро',
  45: 'Туман', 48: 'Туман',
  51: 'Мряка', 53: 'Мряка', 55: 'Сильна мряка',
  61: 'Слабкий дощ', 63: 'Дощ', 65: 'Сильний дощ',
  71: 'Слабкий снігопад', 73: 'Снігопад', 75: 'Сильний снігопад',
  80: 'Злива', 81: 'Злива', 82: 'Сильна злива',
  95: 'Гроза', 96: 'Гроза з градом', 99: 'Гроза з градом',
};

function kyivNow(): Date {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' }));
}

function formatDayHeader(): { weekday: string; date: string; time: string } {
  const now = kyivNow();
  const weekday = now.toLocaleDateString('uk-UA', { weekday: 'long', timeZone: 'Europe/Kyiv' }).toUpperCase();
  const date = now.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', timeZone: 'Europe/Kyiv' }).toUpperCase();
  const time = now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' });
  return { weekday, date, time };
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('uk-UA', {
    timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit',
  });
}

function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleString('uk-UA', {
    timeZone: 'Europe/Kyiv', day: 'numeric', month: 'long',
    hour: '2-digit', minute: '2-digit',
  });
}

export default async function HomePage() {
  const [regions, events, weather, curfews] = await Promise.all([
    fetchAlarms().catch(() => []),
    fetchAlarmEvents().catch(() => []),
    fetchWeather().catch(() => null),
    fetchCurfews().catch(() => []),
  ]);

  const activeCurfew = curfews.find((c) => c.is_active) ?? null;

  const active = regions.filter((r) => r.is_active);
  const activeCount = active.length;
  const updatedAt = new Date().toISOString();
  const { weekday, date, time } = formatDayHeader();

  // Individual event rows grouped by date (no clustering)
  const rows: { time: string; oblast: string; type: 'alarm' | 'allclear'; iso: string }[] = [];
  for (const ev of events) {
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
    <main className="min-h-screen bg-[#0A0A0A] text-white pb-24">
      <AutoRefresh intervalMs={15_000} />
      <div className="max-w-2xl mx-auto px-4 pt-14">
        {/* Date/time header */}
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8E8E93] mb-0.5">
            {weekday}, {date}
          </p>
          <h1 className="text-[40px] font-bold tracking-tight leading-none tabular-nums">{time}</h1>
        </div>

        {/* Alarm status card */}
        <div className={`rounded-3xl p-[5px] border mb-4 ${activeCount > 0 ? 'bg-[#2D0F0D] border-[#5C1A17]' : 'bg-[#0D2B14] border-[#1A5C2A]'}`}>
          <div className={`rounded-[20px] px-5 py-4 ${activeCount > 0 ? 'bg-[#3A1510]' : 'bg-[#112218]'}`}>
            <div className="flex items-center gap-2 mb-3">
              <span className="relative flex h-2 w-2 shrink-0">
                {activeCount > 0 && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${activeCount > 0 ? 'bg-red-500' : 'bg-green-500'}`} />
              </span>
              <span className={`text-[11px] font-semibold uppercase tracking-widest ${activeCount > 0 ? 'text-red-400' : 'text-green-400'}`}>
                {activeCount > 0 ? 'Активна тривога' : 'Зараз спокійно'}
              </span>
            </div>
            <p className={`text-xl font-bold mb-1 ${activeCount > 0 ? 'text-red-300' : 'text-green-300'}`}>
              {activeCount > 0 ? `${activeCount} ${activeCount === 1 ? 'область' : activeCount < 5 ? 'області' : 'областей'}` : 'Загроз не виявлено'}
            </p>
            {activeCount > 0 && (
              <p className="text-sm text-[#AEAEB2] mb-1">{active.map((r) => r.oblast_name).join(' · ')}</p>
            )}
            <p className="text-xs text-[#636366]">Оновлено {formatUpdated(updatedAt)}</p>
          </div>
        </div>

        {/* Curfew banner */}
        {activeCurfew && (() => {
          const start = new Date(activeCurfew.starts_at).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' });
          const end = activeCurfew.ends_at ? new Date(activeCurfew.ends_at).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' }) : null;
          const label = end ? `${start} – ${end}` : `з ${start}`;
          return (
            <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/25 rounded-full px-4 py-2 mb-4 self-start">
              <svg className="w-3.5 h-3.5 text-amber-400 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                <path fillRule="evenodd" d="M9.528 1.718a.75.75 0 01.162.819A8.97 8.97 0 009 6a9 9 0 009 9 8.97 8.97 0 003.463-.69.75.75 0 01.981.98 10.503 10.503 0 01-9.694 6.46c-5.799 0-10.5-4.701-10.5-10.5 0-4.368 2.667-8.112 6.46-9.694a.75.75 0 01.818.162z" clipRule="evenodd"/>
              </svg>
              <span className="text-xs font-medium text-amber-400">Комендантська година: {label}</span>
            </div>
          );
        })()}

        {/* Weather widget */}
        {weather && (
          <div className="rounded-3xl bg-[#1C1C1E] p-[5px] border border-[#3A3A3C] mb-4">
            <div className="rounded-[20px] bg-[#141414] px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8E8E93] mb-3">Погода · Київ</p>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-4xl font-bold">{weather.temperature}°</p>
                  <p className="text-sm text-[#8E8E93] mt-0.5">Відчувається як {weather.apparentTemperature}°</p>
                  <p className="text-sm text-white mt-1">{WEATHER_LABELS[weather.weatherCode] ?? 'Невідомо'}</p>
                </div>
                <span className="text-5xl">{WEATHER_ICONS[weather.weatherCode] ?? '🌡️'}</span>
              </div>
              <div className="flex items-center gap-4 mt-3 text-xs text-[#636366]">
                <span>💨 {weather.windSpeed} км/год</span>
                <span>💧 {weather.humidity}%</span>
              </div>
            </div>
          </div>
        )}

        {/* Map */}
        <div className="rounded-3xl bg-[#1C1C1E] p-[5px] border border-[#3A3A3C] mb-4">
          <div className="rounded-[20px] bg-[#141414] p-3">
            <UkraineAlarmMap regions={regions} events={events} />
          </div>
        </div>

        {/* Events history — individual rows */}
        {Object.entries(grouped).map(([dateLabel, dateRows]) => (
          <section key={dateLabel} className="mb-4">
            <p className="text-xs font-semibold text-[#8E8E93] uppercase tracking-widest mb-2 px-1">{dateLabel}</p>
            <div className="rounded-3xl bg-[#1C1C1E] border border-[#3A3A3C] overflow-hidden divide-y divide-white/5">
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
                    <p className="text-sm font-semibold text-white">{row.type === 'alarm' ? 'Тривога' : 'Відбій'}</p>
                    <p className="text-xs text-[#8E8E93] truncate">{row.oblast}</p>
                  </div>
                  <span className="text-xs text-[#636366] shrink-0">{row.time}</span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
