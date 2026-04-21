'use client';

import { useState, useEffect } from 'react';
import type { RegionStatus, DistrictStatus } from '@/lib/api';
import { fetchDistricts } from '@/lib/api';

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
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [districts, setDistricts] = useState<DistrictStatus[]>([]);

  useEffect(() => {
    const load = () => {
      try {
        const s = JSON.parse(localStorage.getItem('app_settings') || '{}');
        const r = s.region;
        setSelectedRegion(r ? (typeof r === 'string' ? r : (r.label ?? null)) : null);
        const d = s.district;
        setSelectedDistrict(d ? (typeof d === 'string' ? d : (d.label ?? null)) : null);
      } catch {}
    };
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);

  // Fetch active districts client-side (refreshed with the card)
  useEffect(() => {
    fetchDistricts().then(setDistricts).catch(() => {});
  }, []);

  // Match region
  const region = selectedRegion
    ? regions.find((r) => r.oblast_name.includes(selectedRegion) || selectedRegion.includes(r.oblast_name))
    : null;

  const allActive = regions.filter((r) => r.is_active);

  // Active districts for selected oblast
  const activeDistricts = selectedRegion
    ? districts.filter((d) => d.oblast_name.includes(selectedRegion) || selectedRegion.includes(d.oblast_name))
    : [];

  // If specific district selected — check if it's in alarm
  const districtAlarm = selectedDistrict
    ? activeDistricts.find((d) => {
        const cleanApi = d.district_name.replace(' район', '').trim();
        const cleanSaved = selectedDistrict.replace(' район', '').trim();
        return (
          cleanApi === cleanSaved ||
          d.raion_name === selectedDistrict ||
          cleanApi.includes(cleanSaved) ||
          cleanSaved.includes(cleanApi)
        );
      }) ?? null
    : null;

  const oblastActive = region ? region.is_active : regions.some((r) => r.is_active);
  const isActive = selectedDistrict ? districtAlarm !== null : oblastActive;

  return (
    <div className={`rounded-3xl p-[5px] border mb-4 ${isActive ? 'bg-alarm-outer border-alarm-border' : 'bg-safe-outer border-safe-border'}`}>
      <div className={`rounded-[20px] px-5 py-4 ${isActive ? 'bg-alarm-inner' : 'bg-safe-inner'}`}>
        {/* Status dot + label */}
        <div className="flex items-center gap-2 mb-3">
          <span className="relative flex h-2 w-2 shrink-0">
            {isActive && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isActive ? 'bg-red-500' : 'bg-green-500'}`} />
          </span>
          <span className={`text-[11px] font-semibold uppercase tracking-widest ${isActive ? 'text-red-400' : 'text-green-400'}`}>
            {isActive ? 'Активна тривога' : 'Зараз спокійно'}
          </span>
        </div>

        {/* My region */}
        {selectedRegion ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-text-3 mb-1">
              {selectedDistrict ? `${selectedDistrict}` : (region?.oblast_name ?? selectedRegion)}
            </p>
            <p className={`text-xl font-bold mb-2 ${isActive ? 'text-red-300' : 'text-green-300'}`}>
              {selectedDistrict
                ? (districtAlarm ? 'Тривога в районі' : 'Район під захистом')
                : (isActive ? 'Тривога оголошена' : 'Загроз не виявлено')}
            </p>
            {/* Active districts within oblast (only when no specific district selected) */}
            {!selectedDistrict && isActive && activeDistricts.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {activeDistricts.map((d) => (
                  <span
                    key={d.district_uid}
                    className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/25 px-2.5 py-0.5 text-xs text-red-300"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                    {d.raion_name ?? d.district_name}
                  </span>
                ))}
              </div>
            )}
          </>
        ) : (
          /* All Ukraine */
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
