'use client';

import { useState, useEffect } from 'react';
import { fetchOutageCity, fetchOutageOblast, fetchOutage, todayDateStr } from '@/lib/api';

// ── Oblast config ─────────────────────────────────────────────────────────

type OutageSource = 'city' | 'oblast' | 'service';

interface OblastOption {
  id: string;
  label: string;
  source: OutageSource;
}

const OBLAST_OPTIONS: OblastOption[] = [
  { id: 'kyiv_city',          label: 'Київ (місто)',         source: 'city' },
  { id: 'kyiv_oblast',        label: 'Київська область',     source: 'oblast' },
  { id: 'vinnytsia',          label: 'Вінницька область',    source: 'service' },
  { id: 'volyn',              label: 'Волинська область',    source: 'service' },
  { id: 'dnipro',             label: 'Дніпропетровська область', source: 'service' },
  { id: 'donetsk',            label: 'Донецька область',     source: 'service' },
  { id: 'zhytomyr',           label: 'Житомирська область',  source: 'service' },
  { id: 'zakarpattia',        label: 'Закарпатська область', source: 'service' },
  { id: 'zaporizhzhia',       label: 'Запорізька область',   source: 'service' },
  { id: 'ivano_frankivsk',    label: 'Івано-Франківська область', source: 'service' },
  { id: 'kropyvnytskyi',      label: 'Кіровоградська область', source: 'service' },
  { id: 'luhansk',            label: 'Луганська область',    source: 'service' },
  { id: 'lviv',               label: 'Львівська область',    source: 'service' },
  { id: 'mykolaiv',           label: 'Миколаївська область', source: 'service' },
  { id: 'odesa',              label: 'Одеська область',      source: 'service' },
  { id: 'poltava',            label: 'Полтавська область',   source: 'service' },
  { id: 'rivne',              label: 'Рівненська область',   source: 'service' },
  { id: 'sumy',               label: 'Сумська область',      source: 'service' },
  { id: 'ternopil',           label: 'Тернопільська область', source: 'service' },
  { id: 'kharkiv',            label: 'Харківська область',   source: 'service' },
  { id: 'kherson',            label: 'Херсонська область',   source: 'service' },
  { id: 'khmelnytskyi',       label: 'Хмельницька область',  source: 'service' },
  { id: 'cherkasy',           label: 'Черкаська область',    source: 'service' },
  { id: 'chernivtsi',         label: 'Чернівецька область',  source: 'service' },
  { id: 'chernihiv',          label: 'Чернігівська область', source: 'service' },
];

// Kyiv city uses Yasno group keys (1.1–6.2); all others use the same grid
const CITY_GROUPS   = ['1.1','1.2','2.1','2.2','3.1','3.2','4.1','4.2','5.1','5.2','6.1','6.2'];
const OBLAST_GROUPS = ['1.1','1.2','2.1','2.2','3.1','3.2','4.1','4.2','5.1','5.2','6.1','6.2'];

const OPERATOR_LINKS: Record<string, { url: string; label: string }> = {
  kyiv_city:       { url: 'https://yasno.com.ua/check-address',              label: 'Yasno' },
  kyiv_oblast:     { url: 'https://www.dtek-krem.com.ua/ua/shutdowns',       label: 'ДТЕК КРЕМ' },
  dnipro:          { url: 'https://www.dtek-kem.com.ua/ua/vidklyuchennya',   label: 'ДТЕК ДЕМ' },
  donetsk:         { url: 'https://dtek-dem.com.ua/ua/vidklyuchennya',       label: 'ДТЕК ДЕМ' },
  zaporizhzhia:    { url: 'https://kem.dtek.com/ua/vidklyuchennya',          label: 'ДТЕК' },
  kharkiv:         { url: 'https://kharkivoblenergo.com/grafik/',             label: 'Харківобленерго' },
  lviv:            { url: 'https://loe.lviv.ua/consumers/power-cuts',        label: 'Львівобленерго' },
  odesa:           { url: 'https://odesaoblenergo.com.ua/grafik/',           label: 'Одесаобленерго' },
  vinnytsia:       { url: 'https://voe.com.ua/disconnection',                label: 'Вінницяобленерго' },
  poltava:         { url: 'https://pek.ua/grafik-vidklyuchen/',              label: 'Полтаваобленерго' },
  cherkasy:        { url: 'https://cherkasyoblenergo.com/grafik/',           label: 'Черкасиобленерго' },
  chernihiv:       { url: 'https://chernigivoblenergo.com.ua/grafik/',       label: 'Чернігівобленерго' },
  chernivtsi:      { url: 'https://chernivtsioblenergo.com.ua/grafik/',      label: 'Чернівціобленерго' },
  zhytomyr:        { url: 'https://ztoe.com.ua/grafik-vidklyuchen/',         label: 'Житомиробленерго' },
  zakarpattia:     { url: 'https://zoe.zakarpattia.ua/grafik/',              label: 'Закарпаттяобленерго' },
  ivano_frankivsk: { url: 'https://ifolenergo.if.ua/grafik/',                label: 'Прикарпаттяобленерго' },
  kropyvnytskyi:   { url: 'https://kirovograd.energy/grafik/',               label: 'Кіровоградобленерго' },
  mykolaiv:        { url: 'https://noe.mk.ua/grafik/',                       label: 'Миколаївобленерго' },
  rivne:           { url: 'https://roe.rivne.ua/grafik/',                    label: 'Рівнеобленерго' },
  sumy:            { url: 'https://soe.sumy.ua/grafik/',                     label: 'Сумиобленерго' },
  ternopil:        { url: 'https://toe.te.ua/grafik/',                       label: 'Тернопільобленерго' },
  kherson:         { url: 'https://khoe.kh.ua/grafik/',                      label: 'Херсонобленерго' },
  khmelnytskyi:    { url: 'https://hmoe.km.ua/grafik/',                      label: 'Хмельницькобленерго' },
  volyn:           { url: 'https://voe.lutsk.ua/grafik/',                    label: 'Волиньобленерго' },
  luhansk:         { url: 'https://www.google.com/search?q=%D0%BB%D1%83%D0%B3%D0%B0%D0%BD%D1%81%D1%8C%D0%BA%D0%B0+%D0%BE%D0%B1%D0%BB%D0%B5%D0%BD%D0%B5%D1%80%D0%B3%D0%BE+%D0%B3%D1%80%D0%B0%D1%84%D1%96%D0%BA', label: 'Пошук' },
};

function getOperatorLink(oblastId: string, oblastLabel: string): { url: string; label: string } {
  return OPERATOR_LINKS[oblastId] ?? {
    url: `https://www.google.com/search?q=${encodeURIComponent(`графік відключень світла ${oblastLabel} група`)}`,
    label: 'Пошук',
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function kyivHour(): number {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' })).getHours();
}

function tomorrowDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

type Cell = 'definite' | 'possible' | 'on';

interface DaySchedule {
  group: string;
  date: string;
  windows: { start_time: string; end_time: string; type: 'definite' | 'possible' }[];
}

function buildCells(schedule: DaySchedule | null): Cell[] {
  return Array.from({ length: 24 }, (_, h) => {
    if (!schedule) return 'on';
    for (const w of schedule.windows) {
      const s = timeToMinutes(w.start_time);
      const e = timeToMinutes(w.end_time);
      if (h * 60 >= s && h * 60 < e) return w.type;
    }
    return 'on';
  });
}

// ── HourGrid ──────────────────────────────────────────────────────────────

function HourGrid({ cells, currentHour, showCurrent }: { cells: Cell[]; currentHour: number; showCurrent: boolean }) {
  return (
    <div className="grid grid-cols-12 gap-0.5">
      {cells.map((status, h) => {
        const isPast = showCurrent && h < currentHour;
        const isCurrent = showCurrent && h === currentHour;
        const bg =
          isCurrent ? 'bg-blue-500' :
          status === 'definite' ? 'bg-red-500' :
          status === 'possible' ? 'bg-orange-400' :
          'bg-border-ui';
        return (
          <div
            key={h}
            title={`${String(h).padStart(2, '0')}:00`}
            className={`h-7 rounded flex items-center justify-center ${bg} ${isPast ? 'opacity-35' : ''}`}
          >
            <span className={`text-[9px] font-bold ${isCurrent ? 'text-text-1' : status === 'on' ? 'text-text-4' : 'text-text-1'}`}>
              {String(h).padStart(2, '0')}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ── Saved state ───────────────────────────────────────────────────────────

interface SavedOutage {
  group: string;
  oblastId: string;
}

// ── Main component ────────────────────────────────────────────────────────

export default function OutageClient() {
  const [saved, setSaved] = useState<SavedOutage | null>(null);
  const [selectedOblastId, setSelectedOblastId] = useState('kyiv_city');
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'today' | 'tomorrow'>('today');
  const [todaySchedule, setTodaySchedule] = useState<DaySchedule | null>(null);
  const [tomorrowSchedule, setTomorrowSchedule] = useState<DaySchedule | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('outage_saved');
      if (raw) {
        const s = JSON.parse(raw) as SavedOutage;
        setSaved(s);
        loadSchedule(s.group, s.oblastId);
        setLoaded(true);
        return;
      }
    } catch {}
    // Fallback: pre-select oblast from app_settings.region
    try {
      const settings = JSON.parse(localStorage.getItem('app_settings') || '{}');
      const r = settings.region;
      if (r?.id) {
        const match = OBLAST_OPTIONS.find((o) => o.id === r.id);
        if (match) setSelectedOblastId(match.id);
      }
    } catch {}
    setLoaded(true);
  }, []);

  async function loadSchedule(group: string, oblastId: string) {
    setLoading(true);
    setError(false);
    const source = OBLAST_OPTIONS.find((o) => o.id === oblastId)?.source ?? 'service';
    const today = todayDateStr();
    const tomorrow = tomorrowDateStr();

    const fetchDay = (date: string): Promise<DaySchedule | null> => {
      if (source === 'city') return fetchOutageCity(group, date).catch(() => null);
      if (source === 'oblast') return fetchOutageOblast(group, date).catch(() => null);
      return fetchOutage(group, date).catch(() => null);
    };

    const [t, tm] = await Promise.all([fetchDay(today), fetchDay(tomorrow)]);
    setTodaySchedule(t);
    setTomorrowSchedule(tm);
    if (!t && !tm) setError(true);
    setLoading(false);
  }

  function handleSave() {
    if (!selectedGroup) return;
    const s: SavedOutage = { group: selectedGroup, oblastId: selectedOblastId };
    localStorage.setItem('outage_saved', JSON.stringify(s));
    // keep legacy key in sync for profile page
    localStorage.setItem('outage_group', selectedGroup);
    setSaved(s);
    loadSchedule(selectedGroup, selectedOblastId);
  }

  function handleReset() {
    localStorage.removeItem('outage_saved');
    localStorage.removeItem('outage_group');
    setSaved(null);
    setTodaySchedule(null);
    setTomorrowSchedule(null);
    setSelectedGroup(null);
    setError(false);
  }

  if (!loaded) return null;

  const currentHour = kyivHour();
  const schedule = activeTab === 'today' ? todaySchedule : tomorrowSchedule;
  const cells = buildCells(schedule);
  const outageNow = saved ? cells[currentHour] !== 'on' : false;
  const savedOblast = OBLAST_OPTIONS.find((o) => o.id === saved?.oblastId);

  // ── Schedule view ────────────────────────────────────────────────────────

  if (saved) {
    return (
      <div>
        {/* Status card */}
        <div className={`rounded-3xl p-[5px] border mb-4 ${outageNow ? 'bg-alarm-outer border-alarm-border' : 'bg-safe-outer border-safe-border'}`}>
          <div className={`rounded-[20px] px-5 py-4 ${outageNow ? 'bg-alarm-inner' : 'bg-safe-inner'}`}>
            <div className="flex items-center gap-2 mb-2">
              <span className={`relative flex h-2 w-2 shrink-0`}>
                {outageNow && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${outageNow ? 'bg-red-500' : 'bg-green-500'}`} />
              </span>
              <span className={`text-[11px] font-semibold uppercase tracking-widest ${outageNow ? 'text-red-400' : 'text-green-400'}`}>
                Група {saved.group} · {savedOblast?.label ?? saved.oblastId}
              </span>
            </div>
            <p className={`text-2xl font-bold ${outageNow ? 'text-red-300' : 'text-green-300'}`}>
              {outageNow ? 'Зараз немає світла' : 'Світло є'}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          {(['today', 'tomorrow'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${activeTab === tab ? 'bg-blue-500 text-text-1' : 'bg-surface text-text-3'}`}
            >
              {tab === 'today' ? 'Сьогодні' : 'Завтра'}
            </button>
          ))}
        </div>

        {/* Grid */}
        <div className="rounded-3xl bg-surface p-[5px] border border-border-ui mb-3">
          <div className="rounded-[20px] bg-surface-2 px-4 py-4">
            {loading ? (
              <div className="h-7 rounded bg-border-ui animate-pulse" />
            ) : error ? (
              <p className="text-sm text-text-4 text-center py-2">Немає даних для цієї області</p>
            ) : (
              <HourGrid cells={cells} currentHour={currentHour} showCurrent={activeTab === 'today'} />
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mb-4 text-xs text-text-4 px-1">
          <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-4 rounded-sm bg-border-ui" />Є світло</span>
          <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-4 rounded-sm bg-red-500" />Точно</span>
          <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-4 rounded-sm bg-orange-400" />Можливо</span>
          <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-4 rounded-sm bg-blue-500" />Зараз</span>
        </div>

        <button
          onClick={handleReset}
          className="w-full py-3 rounded-2xl bg-surface border border-border-ui text-sm text-text-3 hover:text-text-1 transition-colors"
        >
          Змінити групу
        </button>
      </div>
    );
  }

  // ── Wizard ────────────────────────────────────────────────────────────────

  const selectedOblast = OBLAST_OPTIONS.find((o) => o.id === selectedOblastId)!;
  const groups = selectedOblastId === 'kyiv_city' ? CITY_GROUPS : OBLAST_GROUPS;

  return (
    <div>
      {/* Oblast picker */}
      <div className="rounded-3xl bg-surface p-[5px] border border-border-ui mb-4">
        <div className="rounded-[20px] bg-surface-2 px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-text-3 mb-3">Область</p>
          <div className="relative">
            <select
              value={selectedOblastId}
              onChange={(e) => { setSelectedOblastId(e.target.value); setSelectedGroup(null); }}
              className="w-full bg-surface-3 text-text-1 text-sm rounded-xl px-4 py-3 border border-border-ui appearance-none pr-10"
            >
              {OBLAST_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
            <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </div>
        </div>
      </div>

      {/* Group picker */}
      <div className="rounded-3xl bg-surface p-[5px] border border-border-ui mb-4">
        <div className="rounded-[20px] bg-surface-2 px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-text-3">Група</p>
            {(() => {
              const op = getOperatorLink(selectedOblast.id, selectedOblast.label);
              return (
                <a
                  href={op.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                >
                  {op.label} →
                </a>
              );
            })()}
          </div>
          <div className="grid grid-cols-6 gap-2">
            {groups.map((g) => (
              <button
                key={g}
                onClick={() => setSelectedGroup(g === selectedGroup ? null : g)}
                className={`py-2.5 rounded-xl text-xs font-semibold transition-colors ${selectedGroup === g ? 'bg-blue-500 text-text-1' : 'bg-surface-3 text-text-3 hover:text-text-1'}`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={!selectedGroup}
        className={`w-full py-3.5 rounded-2xl text-sm font-semibold transition-colors ${selectedGroup ? 'bg-blue-500 text-text-1' : 'bg-surface text-text-4 cursor-not-allowed'}`}
      >
        {selectedGroup ? `Зберегти · Група ${selectedGroup}` : 'Оберіть групу'}
      </button>
    </div>
  );
}
