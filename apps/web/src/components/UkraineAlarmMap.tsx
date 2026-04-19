'use client';

import { UKRAINE_OBLASTS, findOblastByName } from '@/lib/ukraine-map';
import type { RegionStatus, AlarmEvent } from '@/lib/api';

interface Props {
  regions: RegionStatus[];
  events?: AlarmEvent[];
  onOblastClick?: (uid: string) => void;
}

export default function UkraineAlarmMap({ regions, events = [], onOblastClick }: Props) {
  // Active oblasts
  const activeIds = new Set<string>();
  for (const r of regions) {
    if (r.is_active) {
      const shape = findOblastByName(r.oblast_name);
      if (shape) activeIds.add(shape.id);
    }
  }

  // Recently alarmed (last 24h, not currently active)
  const recentIds = new Set<string>();
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  for (const ev of events) {
    if (ev.event_type === 'alarm' && new Date(ev.occurred_at).getTime() > cutoff) {
      const shape = findOblastByName(ev.oblast_name);
      if (shape && !activeIds.has(shape.id)) recentIds.add(shape.id);
    }
  }

  return (
    <svg viewBox="0 0 680 430" className="w-full h-auto" aria-label="Карта тривог України">
      {UKRAINE_OBLASTS.map((oblast) => {
        const isActive = activeIds.has(oblast.id);
        const isRecent = recentIds.has(oblast.id);

        const fill = isActive ? '#C0392B' : isRecent ? '#E8A09A' : '#D0D0D8';
        const stroke = isActive ? '#FF3B30' : isRecent ? '#E07070' : '#B0B0B8';
        const strokeWidth = isActive ? 1.5 : 0.5;
        const opacity = isActive ? 1 : isRecent ? 0.85 : 0.7;

        return (
          <g key={oblast.id}>
            <polygon
              points={oblast.points}
              fill={fill}
              stroke={stroke}
              strokeWidth={strokeWidth}
              opacity={opacity}
              className="cursor-pointer transition-opacity hover:opacity-90"
              onClick={() => onOblastClick?.(oblast.id)}
              aria-label={oblast.nameUk}
            />
            {isActive && (
              <circle cx={oblast.lx} cy={oblast.ly} r={4} fill="white" opacity={0.9} pointerEvents="none" />
            )}
          </g>
        );
      })}
    </svg>
  );
}
