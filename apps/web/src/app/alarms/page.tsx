import { fetchAlarms, fetchAlarmEvents, fetchDistricts } from '@/lib/api';
import { AutoRefresh } from '@/components/AutoRefresh';
import { AlarmsClient } from './AlarmsClient';
import { AlarmHistory } from '@/components/AlarmHistory';

export const revalidate = 15;

const OCCUPIED = ['Кримська', 'Луганська', 'Донецька'];

export default async function AlarmsPage() {
  const [regions, events, districts] = await Promise.all([
    fetchAlarms().catch(() => []),
    fetchAlarmEvents().catch(() => []),
    fetchDistricts().catch(() => []),
  ]);

  const activeCount = regions.filter(
    (r) => r.is_active && !OCCUPIED.some((o) => r.oblast_name.includes(o))
  ).length;

  return (
    <main className="min-h-screen bg-background text-text-1 pb-24">
      <AutoRefresh intervalMs={15_000} />
      <div className="max-w-2xl mx-auto px-4 pt-14">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-text-3 mb-1">Тривоги</p>
            <h1 className="text-[32px] font-bold tracking-tight leading-tight">Повітряна тривога</h1>
          </div>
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

        {/* Map + district popup (client) */}
        <AlarmsClient regions={regions} events={events} districts={districts} />

        {/* History — filterable */}
        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-border-ui" />
          <span className="text-xs text-text-3 font-medium">Історія</span>
          <div className="flex-1 h-px bg-border-ui" />
        </div>
        <AlarmHistory events={events} />
      </div>
    </main>
  );
}
