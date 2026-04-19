'use client';

import { useState, useEffect } from 'react';

const CITY_GROUPS = ['1.1','1.2','2.1','2.2','3.1','3.2','4.1','4.2','5.1','5.2','6.1','6.2'];

const OBLASTS = [
  'Вінницька','Волинська','Дніпропетровська','Донецька','Житомирська',
  'Закарпатська','Запорізька','Івано-Франківська','Київська','Кіровоградська',
  'Луганська','Львівська','Миколаївська','Одеська','Полтавська','Рівненська',
  'Сумська','Тернопільська','Харківська','Херсонська','Хмельницька',
  'Черкаська','Чернівецька','Чернігівська',
];

interface Settings {
  theme: 'dark' | 'light';
  region: string;
  outageGroup: string;
  notifyAlarm: boolean;
  notifyCurfew: boolean;
  notifyOutage: boolean;
}

const DEFAULTS: Settings = {
  theme: 'dark',
  region: 'Київська',
  outageGroup: '',
  notifyAlarm: true,
  notifyCurfew: false,
  notifyOutage: false,
};

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${on ? 'bg-blue-500' : 'bg-[#3A3A3C]'}`}
    >
      <span
        className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : 'translate-x-0.5'}`}
      />
    </button>
  );
}

export default function ProfileClient() {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('app_settings');
      if (raw) setS({ ...DEFAULTS, ...JSON.parse(raw) });
    } catch {}
    setLoaded(true);
  }, []);

  function update<K extends keyof Settings>(key: K, val: Settings[K]) {
    setS((prev) => {
      const next = { ...prev, [key]: val };
      localStorage.setItem('app_settings', JSON.stringify(next));
      return next;
    });
  }

  if (!loaded) return null;

  return (
    <div className="space-y-4">
      {/* Theme */}
      <div className="rounded-3xl bg-[#1C1C1E] p-[5px] border border-[#3A3A3C]">
        <div className="rounded-[20px] bg-[#141414] px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8E8E93] mb-3">Вигляд</p>
          <div className="flex gap-2">
            {(['dark', 'light'] as const).map((t) => (
              <button
                key={t}
                onClick={() => update('theme', t)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${s.theme === t ? 'bg-blue-500 text-white' : 'bg-[#2C2C2E] text-[#8E8E93]'}`}
              >
                {t === 'dark' ? '🌙 Темна' : '☀️ Світла'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* My region */}
      <div className="rounded-3xl bg-[#1C1C1E] p-[5px] border border-[#3A3A3C]">
        <div className="rounded-[20px] bg-[#141414] divide-y divide-white/5">
          <div className="px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8E8E93] mb-3">Мій регіон</p>
            <select
              value={s.region}
              onChange={(e) => update('region', e.target.value)}
              className="w-full bg-[#2C2C2E] text-white text-sm rounded-xl px-4 py-3 border border-[#3A3A3C] appearance-none"
            >
              {OBLASTS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
          <div className="px-4 py-3">
            <p className="text-xs text-[#8E8E93] mb-2">Група відключень</p>
            <div className="grid grid-cols-6 gap-1.5">
              {CITY_GROUPS.map((g) => (
                <button
                  key={g}
                  onClick={() => update('outageGroup', s.outageGroup === g ? '' : g)}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${s.outageGroup === g ? 'bg-blue-500 text-white' : 'bg-[#2C2C2E] text-[#8E8E93]'}`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="rounded-3xl bg-[#1C1C1E] p-[5px] border border-[#3A3A3C]">
        <div className="rounded-[20px] bg-[#141414] divide-y divide-white/5">
          <div className="px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8E8E93] mb-1">Сповіщення</p>
          </div>
          {[
            { key: 'notifyAlarm' as const, label: 'Повітряна тривога', desc: 'Push при початку та кінці тривоги' },
            { key: 'notifyCurfew' as const, label: 'Комендантська година', desc: 'Нагадування о 22:00' },
            { key: 'notifyOutage' as const, label: 'Графік відключень', desc: 'За 30 хв до відключення' },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="text-sm text-white">{label}</p>
                <p className="text-xs text-[#636366] mt-0.5">{desc}</p>
              </div>
              <Toggle on={s[key] as boolean} onToggle={() => update(key, !s[key])} />
            </div>
          ))}
        </div>
      </div>

      {/* About */}
      <div className="rounded-3xl bg-[#1C1C1E] p-[5px] border border-[#3A3A3C]">
        <div className="rounded-[20px] bg-[#141414] divide-y divide-white/5">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 24 24">
                  <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm8.706-1.442c1.146-.573 2.437.463 2.126 1.706l-.709 2.836.042-.02a.75.75 0 01.67 1.34l-.04.022c-1.147.573-2.438-.463-2.127-1.706l.71-2.836-.042.02a.75.75 0 11-.671-1.34l.041-.022zM12 9a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="text-sm text-white">Версія</span>
            </div>
            <span className="text-sm text-[#8E8E93]">1.0.0</span>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 24 24">
                  <path fillRule="evenodd" d="M12.516 2.17a.75.75 0 00-1.032 0 11.209 11.209 0 01-7.877 3.08.75.75 0 00-.722.515A12.74 12.74 0 002.25 9.75c0 5.942 4.064 10.933 9.563 12.348a.749.749 0 00.374 0c5.499-1.415 9.563-6.406 9.563-12.348 0-1.39-.223-2.73-.635-3.985a.75.75 0 00-.722-.516l-.143.001c-2.996 0-5.717-1.17-7.734-3.08z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-white">Області</p>
                <p className="text-xs text-[#636366]">Слава Україні</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Data sources */}
      <div className="rounded-3xl bg-[#1C1C1E] p-[5px] border border-[#3A3A3C]">
        <div className="rounded-[20px] bg-[#141414] px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8E8E93] mb-3">Джерела даних</p>
          <div className="space-y-2">
            {[
              { name: 'alerts.in.ua', desc: 'Повітряні тривоги' },
              { name: 'Open-Meteo', desc: 'Погода' },
              { name: 'Yasno (ДТЕК КЕМ)', desc: 'Графік відключень Київ' },
            ].map((s) => (
              <div key={s.name} className="flex items-center justify-between">
                <span className="text-sm text-white">{s.name}</span>
                <span className="text-xs text-[#636366]">{s.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
