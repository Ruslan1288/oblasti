'use client';

import { useState, useEffect } from 'react';
import type { RegionStatus } from '@/lib/api';

interface Props {
  regions: RegionStatus[];
  updatedAt: string;
}

function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleString('uk-UA', {
    timeZone: 'Europe/Kyiv', day: 'numeric', month: 'long',
    hour: '2-digit', minute: '2-digit',
  });
}

export function RegionAlarmCard({ regions, updatedAt }: Props) {
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);

  useEffect(() => {
    const load = () => {
      try {
        const s = JSON.parse(localStorage.getItem('app_settings') || '{}');
        // region can be a legacy string or an object { id, label }
        const r = s.region;
        if (!r) { setSelectedRegion(null); return; }
        setSelectedRegion(typeof r === 'string' ? r : (r.label ?? null));
      } catch {}
    };
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);

  // Match by oblast_name
  const region = selectedRegion
    ? regions.find((r) => r.oblast_name.includes(selectedRegion) || selectedRegion.includes(r.oblast_name))
    : null;

  const isActive = region ? region.is_active : regions.some((r) => r.is_active);
  const allActive = regions.filter((r) => r.is_active);

  return (
    <div className={`rounded-3xl p-[5px] border mb-4 ${isActive ? 'bg-alarm-outer border-alarm-border' : 'bg-safe-outer border-safe-border'}`}>
      <div className={`rounded-[20px] px-5 py-4 ${isActive ? 'bg-alarm-inner' : 'bg-safe-inner'}`}>
        <div className="flex items-center gap-2 mb-3">
          <span className="relative flex h-2 w-2 shrink-0">
            {isActive && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isActive ? 'bg-red-500' : 'bg-green-500'}`} />
          </span>
          <span className={`text-[11px] font-semibold uppercase tracking-widest ${isActive ? 'text-red-400' : 'text-green-400'}`}>
            {isActive ? 'Активна тривога' : 'Зараз спокійно'}
          </span>
        </div>

        {selectedRegion ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-text-3 mb-1">
              {region?.oblast_name ?? selectedRegion}
            </p>
            <p className={`text-xl font-bold mb-1 ${isActive ? 'text-red-300' : 'text-green-300'}`}>
              {isActive ? 'Тривога оголошена' : 'Загроз не виявлено'}
            </p>
          </>
        ) : (
          <>
            <p className={`text-xl font-bold mb-1 ${isActive ? 'text-red-300' : 'text-green-300'}`}>
              {allActive.length > 0
                ? `${allActive.length} ${allActive.length === 1 ? 'область' : allActive.length < 5 ? 'області' : 'областей'}`
                : 'Загроз не виявлено'}
            </p>
            {allActive.length > 0 && (
              <p className="text-sm text-text-2 mb-1">
                {allActive.map((r) => r.oblast_name).join(' · ')}
              </p>
            )}
          </>
        )}

        <p className="text-xs text-text-4">Оновлено {formatUpdated(updatedAt)}</p>
      </div>
    </div>
  );
}
