import { fetchAlarms, fetchAlarmEvents, fetchCurfews } from '@/lib/api';
import { AutoRefresh } from '@/components/AutoRefresh';
import { RegionAlarmCard } from '@/components/RegionAlarmCard';
import { LiveClock } from '@/components/LiveClock';
import { WeatherWidget } from '@/components/WeatherWidget';
import { AlarmHistory } from '@/components/AlarmHistory';

export const revalidate = 15;

function kyivNow(): Date {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' }));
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
  const [regionsResult, eventsResult, curfews] = await Promise.all([
    fetchAlarms().then((d) => ({ ok: true as const, data: d })).catch(() => ({ ok: false as const })),
    fetchAlarmEvents().then((d) => ({ ok: true as const, data: d })).catch(() => ({ ok: false as const })),
    fetchCurfews().catch(() => []),
  ]);

  const alarmsError = !regionsResult.ok;
  const regions = regionsResult.ok ? regionsResult.data : [];
  const events = eventsResult.ok ? eventsResult.data : [];

  const activeCurfew = Array.isArray(curfews) ? (curfews.find((c) => c.is_active) ?? null) : null;

  const updatedAt = new Date().toISOString();

  return (
    <main className="min-h-screen bg-background text-text-1 pb-24">
      <AutoRefresh intervalMs={15_000} />
      <div className="max-w-2xl mx-auto px-4 pt-14">
        {/* Live clock */}
        <LiveClock />

        {/* Alarm status card — filtered by selected region */}
        {alarmsError && (
          <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/25 rounded-2xl px-4 py-3 mb-4 text-sm text-red-400">
            <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24">
              <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" />
            </svg>
            Не вдалось завантажити стан тривог. Сторінка оновиться автоматично.
          </div>
        )}
        <RegionAlarmCard regions={regions} updatedAt={updatedAt} />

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
        {/* Weather — region-aware client component */}
        <WeatherWidget />

        {/* Events history — filterable client component */}
        <AlarmHistory events={events} />
      </div>
    </main>
  );
}
