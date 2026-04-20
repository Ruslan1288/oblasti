'use client';

import { useState } from 'react';
import UkraineAlarmMap from '@/components/UkraineAlarmMap';
import type { RegionStatus, AlarmEvent, DistrictStatus } from '@/lib/api';

interface Props {
  regions: RegionStatus[];
  events: AlarmEvent[];
  districts: DistrictStatus[];
}

interface PopupState {
  oblastName: string;
  districts: DistrictStatus[];
}

export function AlarmsClient({ regions, events, districts }: Props) {
  const [popup, setPopup] = useState<PopupState | null>(null);

  return (
    <>
      {/* Map — Double Bezel */}
      <div className="rounded-3xl bg-surface p-[5px] border border-border-ui mb-4">
        <div className="rounded-[20px] bg-surface-2 p-3">
          <UkraineAlarmMap
            regions={regions}
            events={events}
            districts={districts}
            onOblastClick={(name, ds) => setPopup({ oblastName: name, districts: ds })}
          />
        </div>
      </div>

      {/* District popup */}
      {popup && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          onClick={() => setPopup(null)}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative w-full max-w-lg mx-4 mb-8 rounded-3xl bg-surface border border-border-ui overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-border-ui" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-text-3 mb-0.5">
                  Тривога
                </p>
                <h2 className="text-xl font-bold">{popup.oblastName}</h2>
              </div>
              <button
                onClick={() => setPopup(null)}
                className="w-8 h-8 rounded-full bg-surface-3 flex items-center justify-center text-text-3 hover:bg-border-ui"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Districts list */}
            <div className="px-3 pb-5 max-h-72 overflow-y-auto">
              {popup.districts.length === 0 ? (
                <p className="text-sm text-text-3 px-2 py-3">Тривога на рівні всієї області</p>
              ) : (
                <div className="rounded-2xl bg-surface-2 divide-y divide-black/5 dark:divide-white/5 overflow-hidden">
                  {popup.districts.map((d) => (
                    <div key={d.district_uid} className="flex items-center gap-3 px-4 py-3">
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-text-1">{d.district_name}</p>
                        {d.raion_name && (
                          <p className="text-xs text-text-4">{d.raion_name} район</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
