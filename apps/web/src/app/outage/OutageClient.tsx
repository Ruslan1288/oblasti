'use client';

import { useState, useEffect } from 'react';
import { fetchOutageCity, todayDateStr } from '@/lib/api';

const CITY_GROUPS = ['1.1','1.2','2.1','2.2','3.1','3.2','4.1','4.2','5.1','5.2','6.1','6.2'];

const OBLASTS = [
  'Київ (місто)',
  'Вінницька','Волинська','Дніпропетровська','Донецька','Житомирська',
  'Закарпатська','Запорізька','Івано-Франківська','Київська','Кіровоградська',
  'Луганська','Львівська','Миколаївська','Одеська','Полтавська','Рівненська',
  'Сумська','Тернопільська','Харківська','Херсонська','Хмельницька',
  'Черкаська','Чернівецька','Чернігівська',
];

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function kyivHour(): number {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' })).getHours();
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

function tomorrowDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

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
          'bg-[#3A3A3C]';
        return (
          <div
            key={h}
            title={`${String(h).padStart(2, '0')}:00`}
            className={`h-6 rounded-sm flex items-center justify-center ${bg} ${isPast ? 'opacity-35' : ''}`}
          >
            <span className={`text-[8px] font-bold ${isCurrent ? 'text-white' : status === 'on' ? 'text-[#8E8E93]' : 'text-white'}`}>
              {h}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function OutageClient() {
  const [savedGroup, setSavedGroup] = useState<string | null>(null);
  const [selectedOblast, setSelectedOblast] = useState('Київ (місто)');
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'today' | 'tomorrow'>('today');
  const [todaySchedule, setTodaySchedule] = useState<DaySchedule | null>(null);
  const [tomorrowSchedule, setTomorrowSchedule] = useState<DaySchedule | null>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const g = localStorage.getItem('outage_group');
    if (g) {
      setSavedGroup(g);
      loadSchedule(g);
    }
    setLoaded(true);
  }, []);

  async function loadSchedule(group: string) {
    setLoading(true);
    const today = todayDateStr();
    const tomorrow = tomorrowDateStr();
    const [t, tm] = await Promise.all([
      fetchOutageCity(group, today).catch(() => null),
      fetchOutageCity(group, tomorrow).catch(() => null),
    ]);
    setTodaySchedule(t);
    setTomorrowSchedule(tm);
    setLoading(false);
  }

  function handleSave() {
    if (!selectedGroup) return;
    localStorage.setItem('outage_group', selectedGroup);
    setSavedGroup(selectedGroup);
    loadSchedule(selectedGroup);
  }

  function handleReset() {
    localStorage.removeItem('outage_group');
    setSavedGroup(null);
    setTodaySchedule(null);
    setTomorrowSchedule(null);
    setSelectedGroup(null);
  }

  if (!loaded) return null;

  const currentHour = kyivHour();
  const schedule = activeTab === 'today' ? todaySchedule : tomorrowSchedule;
  const cells = buildCells(schedule);
  const outageNow = savedGroup ? (cells[currentHour] !== 'on') : false;

  if (savedGroup) {
    return (
      <div>
        {/* Legend */}
        <div className="flex items-center gap-4 mb-4 text-xs text-[#8E8E93]">
          <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-5 rounded-sm bg-[#3A3A3C]" />Є світло</span>
          <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-5 rounded-sm bg-red-500" />Точно</span>
          <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-5 rounded-sm bg-orange-400" />Можливо</span>
          <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-5 rounded-sm bg-blue-500" />Зараз</span>
        </div>

        {/* Status card */}
        <div className={`rounded-3xl p-[5px] border mb-4 ${outageNow ? 'bg-[#2D0F0D] border-[#5C1A17]' : 'bg-[#0D2B14] border-[#1A5C2A]'}`}>
          <div className={`rounded-[20px] px-5 py-4 ${outageNow ? 'bg-[#3A1510]' : 'bg-[#112218]'}`}>
            <p className={`text-[11px] font-semibold uppercase tracking-widest mb-1 ${outageNow ? 'text-red-400' : 'text-green-400'}`}>
              Група {savedGroup}
            </p>
            <p className={`text-2xl font-bold ${outageNow ? 'text-red-300' : 'text-green-300'}`}>
              {outageNow ? 'Немає світла' : 'Світло є'}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          {(['today', 'tomorrow'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${activeTab === tab ? 'bg-blue-500 text-white' : 'bg-[#1C1C1E] text-[#8E8E93]'}`}
            >
              {tab === 'today' ? 'Сьогодні' : 'Завтра'}
            </button>
          ))}
        </div>

        {/* Schedule grid */}
        <div className="rounded-3xl bg-[#1C1C1E] p-[5px] border border-[#3A3A3C] mb-4">
          <div className="rounded-[20px] bg-[#141414] px-4 py-4">
            {loading ? (
              <div className="h-6 rounded bg-[#3A3A3C] animate-pulse" />
            ) : (
              <HourGrid cells={cells} currentHour={currentHour} showCurrent={activeTab === 'today'} />
            )}
          </div>
        </div>

        {/* Change group */}
        <button
          onClick={handleReset}
          className="w-full py-3 rounded-2xl bg-[#1C1C1E] border border-[#3A3A3C] text-sm text-[#8E8E93]"
        >
          Змінити групу
        </button>
      </div>
    );
  }

  // Wizard
  return (
    <div>
      <div className="rounded-3xl bg-[#1C1C1E] p-[5px] border border-[#3A3A3C] mb-4">
        <div className="rounded-[20px] bg-[#141414] px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8E8E93] mb-3">Область</p>
          <select
            value={selectedOblast}
            onChange={(e) => setSelectedOblast(e.target.value)}
            className="w-full bg-[#2C2C2E] text-white text-sm rounded-xl px-4 py-3 border border-[#3A3A3C] appearance-none"
          >
            {OBLASTS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
      </div>

      <div className="rounded-3xl bg-[#1C1C1E] p-[5px] border border-[#3A3A3C] mb-4">
        <div className="rounded-[20px] bg-[#141414] px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8E8E93]">Група</p>
            <a
              href="https://yasno.ua/graph-vidklyuchen"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-400"
            >
              Дізнатись групу →
            </a>
          </div>
          <div className="grid grid-cols-6 gap-2">
            {CITY_GROUPS.map((g) => (
              <button
                key={g}
                onClick={() => setSelectedGroup(g)}
                className={`py-2 rounded-xl text-xs font-semibold transition-colors ${selectedGroup === g ? 'bg-blue-500 text-white' : 'bg-[#2C2C2E] text-[#8E8E93]'}`}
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
        className={`w-full py-3.5 rounded-2xl text-sm font-semibold transition-colors ${selectedGroup ? 'bg-blue-500 text-white' : 'bg-[#1C1C1E] text-[#636366]'}`}
      >
        Зберегти
      </button>
    </div>
  );
}
