import { fetchAlarms, fetchAlarmEvents } from '@/lib/api';
import UkraineAlarmMap from '@/components/UkraineAlarmMap';
import { AutoRefresh } from '@/components/AutoRefresh';

export const revalidate = 15;

function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleString('uk-UA', {
    timeZone: 'Europe/Kyiv', day: 'numeric', month: 'long',
    hour: '2-digit', minute: '2-digit',
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('uk-UA', {
    timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit',
  });
}

export default async function AlarmsPage() {
  const [regions, events] = await Promise.all([
    fetchAlarms().catch(() => []),
    fetchAlarmEvents().catch(() => []),
  ]);

  const active = regions.filter((r) => r.is_active);
  const activeCount = active.length;
  const updatedAt = new Date().toISOString();

  // History rows (same clustering logic)
  const historyRows: { time: string; oblasts: string[]; type: 'alarm' | 'allclear' }[] = [];
  const seen = new Set<number>();
  for (const ev of events) {
    if (seen.has(ev.id)) continue;
    seen.add(ev.id);
    const cluster = events.filter(
      (e) => !seen.has(e.id) &&
        e.event_type === ev.event_type &&
        Math.abs(new Date(e.occurred_at).getTime() - new Date(ev.occurred_at).getTime()) < 5000
    );
    cluster.forEach((e) => seen.add(e.id));
    historyRows.push({
      time: formatTime(ev.occurred_at),
      oblasts: [ev.oblast_name, ...cluster.map((e) => e.oblast_name)],
      type: ev.event_type,
    });
    if (historyRows.length >= 20) break;
  }

  return (
    <main className="min-h-screen bg-[#0A0A0A] text-white pb-24">
      <AutoRefresh intervalMs={15_000} />
      <div className="max-w-2xl mx-auto px-4 pt-14">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8E8E93] mb-1">Тривоги</p>
            <h1 className="text-[32px] font-bold tracking-tight leading-tight">Повітряна тривога</h1>
          </div>
          {/* Badge */}
          <div className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 border mt-2 ${activeCount > 0 ? 'bg-red-500/10 border-red-500/30' : 'bg-green-500/10 border-green-500/30'}`}>
            <span className="relative flex h-2 w-2">
              {activeCount > 0 && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${activeCount > 0 ? 'bg-red-500' : 'bg-green-500'}`} />
            </span>
            <span className={`text-xs font-semibold ${activeCount > 0 ? 'text-red-400' : 'text-green-400'}`}>
              {activeCount > 0 ? `${activeCount} тривог` : 'Спокійно'}
            </span>
          </div>
        </div>

        {/* Map — Double Bezel */}
        <div className="rounded-3xl bg-[#1C1C1E] p-[5px] border border-[#3A3A3C] mb-4">
          <div className="rounded-[20px] bg-[#141414] p-3">
            <UkraineAlarmMap regions={regions} events={events} />
          </div>
        </div>

        {/* Status block — Double Bezel */}
        <div className={`rounded-3xl p-[5px] border mb-4 ${activeCount > 0 ? 'bg-[#2D0F0D] border-[#5C1A17]' : 'bg-[#0D2B14] border-[#1A5C2A]'}`}>
          <div className={`rounded-[20px] px-5 py-4 ${activeCount > 0 ? 'bg-[#3A1510]' : 'bg-[#112218]'}`}>
            <div className="flex items-center gap-2 mb-2">
              <span className="relative flex h-2 w-2 shrink-0">
                {activeCount > 0 && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${activeCount > 0 ? 'bg-red-500' : 'bg-green-500'}`} />
              </span>
              <span className={`text-[11px] font-semibold uppercase tracking-widest ${activeCount > 0 ? 'text-red-400' : 'text-green-400'}`}>
                {activeCount > 0 ? 'Активна тривога' : 'Зараз спокійно'}
              </span>
            </div>
            <p className={`text-2xl font-bold mb-1 ${activeCount > 0 ? 'text-red-300' : 'text-green-300'}`}>
              {activeCount > 0
                ? `${activeCount} ${activeCount === 1 ? 'область' : activeCount < 5 ? 'області' : 'областей'}`
                : 'Загроз не виявлено'}
            </p>
            {activeCount > 0 && (
              <p className="text-sm text-[#AEAEB2] mb-1">{active.map((r) => r.oblast_name).join(' · ')}</p>
            )}
            <p className="text-xs text-[#636366]">Оновлено {formatUpdated(updatedAt)}</p>
          </div>
        </div>

        {/* History */}
        {historyRows.length > 0 && (
          <section>
            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-[#3A3A3C]" />
              <span className="text-xs text-[#8E8E93] font-medium">Історія</span>
              <div className="flex-1 h-px bg-[#3A3A3C]" />
            </div>
            <div className="rounded-3xl bg-[#1C1C1E] border border-[#3A3A3C] overflow-hidden divide-y divide-white/5">
              {historyRows.map((row, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-3">
                  <div className={`mt-0.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${row.type === 'alarm' ? 'bg-red-500/20' : 'bg-green-500/20'}`}>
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
                    <p className="text-xs text-[#8E8E93] mb-0.5">{row.time}</p>
                    <p className="text-sm text-white leading-snug">{row.oblasts.join(', ')}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
