'use client';

import { UKRAINE_OBLASTS, findOblastByName } from '@/lib/ukraine-map';
import type { RegionStatus, AlarmEvent, DistrictStatus } from '@/lib/api';

interface Props {
  regions: RegionStatus[];
  events?: AlarmEvent[];
  districts?: DistrictStatus[];
  onOblastClick?: (oblastName: string, districts: DistrictStatus[]) => void;
}

export default function UkraineAlarmMap({ regions, events = [], districts = [], onOblastClick }: Props) {
  const fullAlarmIds = new Set<string>();
  for (const r of regions) {
    if (r.is_active) {
      const shape = findOblastByName(r.oblast_name);
      if (shape) fullAlarmIds.add(shape.id);
    }
  }

  const partialAlarmIds = new Set<string>();
  for (const d of districts) {
    const shape = findOblastByName(d.oblast_name);
    if (shape && !fullAlarmIds.has(shape.id)) partialAlarmIds.add(shape.id);
  }

  const recentIds = new Set<string>();
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  for (const ev of events) {
    if (ev.event_type === 'alarm' && new Date(ev.occurred_at).getTime() > cutoff) {
      const shape = findOblastByName(ev.oblast_name);
      if (shape && !fullAlarmIds.has(shape.id) && !partialAlarmIds.has(shape.id)) {
        recentIds.add(shape.id);
      }
    }
  }

  const handleClick = (oblast: typeof UKRAINE_OBLASTS[0]) => {
    if (!onOblastClick) return;
    if (!fullAlarmIds.has(oblast.id) && !partialAlarmIds.has(oblast.id)) return;
    const oblastDistricts = districts.filter(
      (d) => findOblastByName(d.oblast_name)?.id === oblast.id,
    );
    const name =
      regions.find((r) => findOblastByName(r.oblast_name)?.id === oblast.id)?.oblast_name ??
      oblast.nameUk;
    onOblastClick(name, oblastDistricts);
  };

  return (
    <svg viewBox="0 0 680 430" className="w-full h-auto" aria-label="Карта тривог України">
      {UKRAINE_OBLASTS.map((oblast) => {
        const isFull = fullAlarmIds.has(oblast.id);
        const isPartial = partialAlarmIds.has(oblast.id);
        const isRecent = recentIds.has(oblast.id);
        const clickable = isFull || isPartial;

        const fill = isFull ? '#C0392B' : isPartial ? '#8B4040' : isRecent ? '#E8A09A' : '#D0D0D8';
        const stroke = isFull ? '#FF3B30' : isPartial ? '#C07070' : isRecent ? '#E07070' : '#B0B0B8';
        const strokeWidth = clickable ? 1.5 : 0.5;
        const opacity = isFull ? 1 : isPartial ? 0.9 : isRecent ? 0.85 : 0.7;

        return (
          <g key={oblast.id}>
            <polygon
              points={oblast.points}
              fill={fill}
              stroke={stroke}
              strokeWidth={strokeWidth}
              opacity={opacity}
              className={clickable ? 'cursor-pointer transition-opacity hover:opacity-80' : 'transition-opacity'}
              onClick={() => handleClick(oblast)}
              aria-label={oblast.nameUk}
            />
            {isFull && (
              <circle cx={oblast.lx} cy={oblast.ly} r={4} fill="white" opacity={0.9} pointerEvents="none" />
            )}
            {isPartial && (
              <circle cx={oblast.lx} cy={oblast.ly} r={3} fill="#FFB0B0" opacity={0.9} pointerEvents="none" />
            )}
          </g>
        );
      })}
    </svg>
  );
}
