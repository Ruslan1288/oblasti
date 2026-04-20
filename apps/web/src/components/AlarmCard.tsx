'use client';

import type { RegionStatus, AlertType } from '@/lib/api';

const ALERT_LABEL: Record<AlertType, string> = {
  AIR: 'Повітряна тривога',
  ARTILLERY: 'Загроза обстрілу',
  URBAN_FIGHTS: 'Вуличні бої',
  CHEMICAL: 'Хімічна загроза',
  NUCLEAR: 'Ядерна загроза',
  INFO: 'Інформаційне сповіщення',
};

function formatDuration(startedAt: string): string {
  const diff = Date.now() - new Date(startedAt).getTime();
  if (diff < 0) return '';
  const totalMin = Math.floor(diff / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  // if more than 24h — show date instead
  if (h > 24) {
    return new Date(startedAt).toLocaleString('uk-UA', {
      timeZone: 'Europe/Kyiv',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  if (h > 0) return `${h} год ${m} хв`;
  return `${m} хв`;
}

interface Props {
  region: RegionStatus;
}

export default function AlarmCard({ region }: Props) {
  const label = region.alert_type ? ALERT_LABEL[region.alert_type] : '';

  return (
    <div className="rounded-3xl bg-surface p-1 border border-border-ui/30 shadow-lg">
      <div className="rounded-[20px] bg-surface-3 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
          </span>
          <span className="text-text-1 font-medium text-sm truncate">{region.oblast_name}</span>
        </div>
        <div className="text-right shrink-0">
          <div className="text-red-400 text-xs font-semibold uppercase tracking-wide">{label}</div>
          {region.started_at && (
            <div className="text-text-3 text-xs mt-0.5">{formatDuration(region.started_at)}</div>
          )}
        </div>
      </div>
    </div>
  );
}
