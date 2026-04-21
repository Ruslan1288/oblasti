'use client';

import { useState, useEffect } from 'react';
import WebPushSubscriber from '@/components/WebPushSubscriber';
import { RAIONS_BY_OBLAST } from '@/lib/raions';
import { getOperator } from '@/lib/operator-links';

const CITY_GROUPS = ['1.1','1.2','2.1','2.2','3.1','3.2','4.1','4.2','5.1','5.2','6.1','6.2'];

interface OblastOption { id: string; label: string; }

const OBLASTS: OblastOption[] = [
  { id: 'kyiv_city',       label: 'Київ (місто)' },
  { id: 'kyiv_oblast',     label: 'Київська область' },
  { id: 'vinnytsia',       label: 'Вінницька область' },
  { id: 'volyn',           label: 'Волинська область' },
  { id: 'dnipro',          label: 'Дніпропетровська область' },
  { id: 'donetsk',         label: 'Донецька область' },
  { id: 'zhytomyr',        label: 'Житомирська область' },
  { id: 'zakarpattia',     label: 'Закарпатська область' },
  { id: 'zaporizhzhia',    label: 'Запорізька область' },
  { id: 'ivano_frankivsk', label: 'Івано-Франківська область' },
  { id: 'kropyvnytskyi',   label: 'Кіровоградська область' },
  { id: 'luhansk',         label: 'Луганська область' },
  { id: 'lviv',            label: 'Львівська область' },
  { id: 'mykolaiv',        label: 'Миколаївська область' },
  { id: 'odesa',           label: 'Одеська область' },
  { id: 'poltava',         label: 'Полтавська область' },
  { id: 'rivne',           label: 'Рівненська область' },
  { id: 'sumy',            label: 'Сумська область' },
  { id: 'ternopil',        label: 'Тернопільська область' },
  { id: 'kharkiv',         label: 'Харківська область' },
  { id: 'kherson',         label: 'Херсонська область' },
  { id: 'khmelnytskyi',    label: 'Хмельницька область' },
  { id: 'cherkasy',        label: 'Черкаська область' },
  { id: 'chernivtsi',      label: 'Чернівецька область' },
  { id: 'chernihiv',       label: 'Чернігівська область' },
];

interface DistrictOption { id: string; label: string; }

interface Settings {
  theme: 'dark' | 'light';
  region: OblastOption | null;
  district: DistrictOption | null;
  outageGroup: string;
  notifyAlarm: boolean;
  notifyCurfew: boolean;
  notifyOutage: boolean;
}

const DEFAULTS: Settings = {
  theme: 'dark',
  region: null,
  district: null,
  outageGroup: '',
  notifyAlarm: true,
  notifyCurfew: true,
  notifyOutage: true,
};

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`w-12 h-7 rounded-full transition-colors relative shrink-0 overflow-hidden ${on ? 'bg-blue-500' : 'bg-border-ui'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative w-full sm:max-w-sm bg-surface rounded-t-3xl sm:rounded-3xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-5 pt-5 pb-4 shrink-0">
          <h2 className="text-lg font-semibold text-text-1">{title}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-border-ui flex items-center justify-center">
            <svg className="w-4 h-4 text-text-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto pb-[max(24px,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  );
}

function IconCircle({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
      {children}
    </div>
  );
}

function SettingRow({
  icon, label, value, onPress, chevron = true,
}: {
  icon: React.ReactNode; label: string; value?: string; onPress?: () => void; chevron?: boolean;
}) {
  return (
    <button
      onClick={onPress}
      disabled={!onPress}
      className="flex items-center gap-3 px-4 py-3.5 w-full text-left"
    >
      {icon}
      <span className="flex-1 text-sm text-text-1">{label}</span>
      {value && <span className="text-sm text-text-3 mr-1">{value}</span>}
      {chevron && onPress && (
        <svg className="w-4 h-4 text-text-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      )}
    </button>
  );
}

export default function ProfileClient() {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [showRegion, setShowRegion] = useState(false);
  const [showDistrict, setShowDistrict] = useState(false);
  const [showGroup, setShowGroup] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('app_settings');
      if (raw) {
        const parsed = JSON.parse(raw);
        // Normalize legacy string region → OblastOption object
        if (typeof parsed.region === 'string') {
          const match = OBLASTS.find((o) => o.label.includes(parsed.region) || parsed.region.includes(o.label.replace(' область', '')));
          parsed.region = match ?? null;
        }
        setS({ ...DEFAULTS, ...parsed });
      }
    } catch {}
    const g = localStorage.getItem('outage_group');
    if (g) setS((prev) => ({ ...prev, outageGroup: g }));
    setLoaded(true);
  }, []);

  function update<K extends keyof Settings>(key: K, val: Settings[K]) {
    setS((prev) => {
      // When region changes, reset district
      const next = key === 'region'
        ? { ...prev, [key]: val, district: null }
        : { ...prev, [key]: val };
      localStorage.setItem('app_settings', JSON.stringify(next));
      if (key === 'outageGroup') localStorage.setItem('outage_group', val as string);
      if (key === 'theme') {
        if (val === 'light') document.documentElement.classList.remove('dark');
        else document.documentElement.classList.add('dark');
      }
      window.dispatchEvent(new Event('storage'));
      return next;
    });
  }

  const raions = s.region ? (RAIONS_BY_OBLAST[s.region.id] ?? []) : [];
  const hasRaions = raions.length > 0;

  if (!loaded) return null;

  return (
    <div className="space-y-6">

      {/* ── ЗОВНІШНІЙ ВИГЛЯД ── */}
      <section>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-text-3 px-1 mb-2">Зовнішній вигляд</p>
        <div className="rounded-3xl bg-surface p-[5px] border border-border-ui">
          <div className="rounded-[20px] bg-surface-2 px-4 py-3.5 flex items-center gap-3">
            <IconCircle color="bg-yellow-500/20">
              <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.166a.75.75 0 00-1.06-1.06l-1.591 1.59a.75.75 0 101.06 1.061l1.591-1.59zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.834 18.894a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 10-1.061 1.06l1.59 1.591zM12 18a.75.75 0 01.75.75V21a.75.75 0 01-1.5 0v-2.25A.75.75 0 0112 18zM7.758 17.303a.75.75 0 00-1.061-1.06l-1.591 1.59a.75.75 0 001.06 1.061l1.592-1.59zM6 12a.75.75 0 01-.75.75H3a.75.75 0 010-1.5h2.25A.75.75 0 016 12zM6.697 7.757a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 00-1.061 1.06l1.59 1.592z" />
              </svg>
            </IconCircle>
            <span className="flex-1 text-sm text-text-1">{s.theme === 'light' ? 'Світла тема' : 'Темна тема'}</span>
            <div className="flex bg-surface-3 rounded-xl p-1 gap-1">
              <button
                onClick={() => update('theme', 'light')}
                className={`w-9 h-8 rounded-lg flex items-center justify-center transition-colors ${s.theme === 'light' ? 'bg-blue-500' : ''}`}
              >
                <svg className={`w-4 h-4 ${s.theme === 'light' ? 'text-text-1' : 'text-text-3'}`} fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.166a.75.75 0 00-1.06-1.06l-1.591 1.59a.75.75 0 101.06 1.061l1.591-1.59zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.834 18.894a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 10-1.061 1.06l1.59 1.591zM12 18a.75.75 0 01.75.75V21a.75.75 0 01-1.5 0v-2.25A.75.75 0 0112 18zM7.758 17.303a.75.75 0 00-1.061-1.06l-1.591 1.59a.75.75 0 001.06 1.061l1.592-1.59zM6 12a.75.75 0 01-.75.75H3a.75.75 0 010-1.5h2.25A.75.75 0 016 12zM6.697 7.757a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 00-1.061 1.06l1.59 1.592z" />
                </svg>
              </button>
              <button
                onClick={() => update('theme', 'dark')}
                className={`w-9 h-8 rounded-lg flex items-center justify-center transition-colors ${s.theme === 'dark' ? 'bg-blue-500' : ''}`}
              >
                <svg className={`w-4 h-4 ${s.theme === 'dark' ? 'text-text-1' : 'text-text-3'}`} fill="currentColor" viewBox="0 0 24 24">
                  <path fillRule="evenodd" d="M9.528 1.718a.75.75 0 01.162.819A8.97 8.97 0 009 6a9 9 0 009 9 8.97 8.97 0 003.463-.69.75.75 0 01.981.98 10.503 10.503 0 01-9.694 6.46c-5.799 0-10.5-4.701-10.5-10.5 0-4.368 2.667-8.112 6.46-9.694a.75.75 0 01.818.162z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── МІЙ РЕГІОН ── */}
      <section>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-text-3 px-1 mb-2">Мій регіон</p>
        <div className="rounded-3xl bg-surface p-[5px] border border-border-ui">
          <div className="rounded-[20px] bg-surface-2 divide-y divide-black/5 dark:divide-white/5">
            <SettingRow
              icon={<IconCircle color="bg-blue-500/20"><svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"/></svg></IconCircle>}
              label="Область"
              value={s.region?.label ?? 'Не обрано'}
              onPress={() => setShowRegion(true)}
            />
            {hasRaions && (
              <SettingRow
                icon={<IconCircle color="bg-blue-400/20"><svg className="w-5 h-5 text-blue-300" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" /></svg></IconCircle>}
                label="Район"
                value={s.district?.label ?? 'Вся область'}
                onPress={() => setShowDistrict(true)}
              />
            )}
            <SettingRow
              icon={<IconCircle color="bg-orange-500/20"><svg className="w-5 h-5 text-orange-400" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M14.615 1.595a.75.75 0 01.359.852L12.982 9.75h7.268a.75.75 0 01.548 1.262l-10.5 11.25a.75.75 0 01-1.272-.71l1.992-7.302H3.818a.75.75 0 01-.548-1.262l10.5-11.25a.75.75 0 01.845-.143z" clipRule="evenodd"/></svg></IconCircle>}
              label="Група відключень"
              value={s.outageGroup ? `Група ${s.outageGroup}` : 'Не обрано'}
              onPress={() => setShowGroup(true)}
            />
          </div>
        </div>
      </section>

      {/* ── СПОВІЩЕННЯ ── */}
      <section>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-text-3 px-1 mb-2">Сповіщення</p>
        <div className="rounded-3xl bg-surface p-[5px] border border-border-ui">
          <div className="rounded-[20px] bg-surface-2 divide-y divide-black/5 dark:divide-white/5">
            <WebPushSubscriber region={s.region?.label ?? ''} />
            {[
              {
                key: 'notifyAlarm' as const,
                label: 'Повітряна тривога',
                desc: 'Критичний звуковий сигнал',
                icon: <IconCircle color="bg-red-500/20"><svg className="w-5 h-5 text-red-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/></svg></IconCircle>,
              },
              {
                key: 'notifyCurfew' as const,
                label: 'Комендантська година',
                desc: 'Нагадування за 30 хвилин',
                icon: <IconCircle color="bg-indigo-500/20"><svg className="w-5 h-5 text-indigo-400" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M9.528 1.718a.75.75 0 01.162.819A8.97 8.97 0 009 6a9 9 0 009 9 8.97 8.97 0 003.463-.69.75.75 0 01.981.98 10.503 10.503 0 01-9.694 6.46c-5.799 0-10.5-4.701-10.5-10.5 0-4.368 2.667-8.112 6.46-9.694a.75.75 0 01.818.162z" clipRule="evenodd"/></svg></IconCircle>,
              },
              {
                key: 'notifyOutage' as const,
                label: 'Графік відключень',
                desc: 'Нагадування перед відключенням',
                icon: <IconCircle color="bg-orange-500/20"><svg className="w-5 h-5 text-orange-400" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M14.615 1.595a.75.75 0 01.359.852L12.982 9.75h7.268a.75.75 0 01.548 1.262l-10.5 11.25a.75.75 0 01-1.272-.71l1.992-7.302H3.818a.75.75 0 01-.548-1.262l10.5-11.25a.75.75 0 01.845-.143z" clipRule="evenodd"/></svg></IconCircle>,
              },
            ].map(({ key, label, desc, icon }) => (
              <div key={key} className="flex items-center gap-3 px-4 py-3.5">
                {icon}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-1">{label}</p>
                  <p className="text-xs text-text-4 mt-0.5">{desc}</p>
                </div>
                <Toggle on={s[key] as boolean} onToggle={() => update(key, !s[key])} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ПРО ЗАСТОСУНОК ── */}
      <section>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-text-3 px-1 mb-2">Про застосунок</p>
        <div className="rounded-3xl bg-surface p-[5px] border border-border-ui">
          <div className="rounded-[20px] bg-surface-2 divide-y divide-black/5 dark:divide-white/5">
            <SettingRow
              chevron={false}
              icon={<IconCircle color="bg-blue-500/20"><svg className="w-5 h-5 text-blue-400" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm8.706-1.442c1.146-.573 2.437.463 2.126 1.706l-.709 2.836.042-.02a.75.75 0 01.67 1.34l-.04.022c-1.147.573-2.438-.463-2.127-1.706l.71-2.836-.042.02a.75.75 0 11-.671-1.34l.041-.022zM12 9a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd"/></svg></IconCircle>}
              label="Версія"
              value="1.0.0"
            />
            <SettingRow
              chevron={false}
              icon={<IconCircle color="bg-green-500/20"><svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M12.516 2.17a.75.75 0 00-1.032 0 11.209 11.209 0 01-7.877 3.08.75.75 0 00-.722.515A12.74 12.74 0 002.25 9.75c0 5.942 4.064 10.933 9.563 12.348a.749.749 0 00.374 0c5.499-1.415 9.563-6.406 9.563-12.348 0-1.39-.223-2.73-.635-3.985a.75.75 0 00-.722-.516l-.143.001c-2.996 0-5.717-1.17-7.734-3.08z" clipRule="evenodd"/></svg></IconCircle>}
              label="Області"
              value="Слава Україні"
            />
          </div>
        </div>
      </section>

      {/* ── ДЖЕРЕЛА ДАНИХ ── */}
      <p className="text-xs text-text-4 px-1 pb-2">
        Дані про тривоги надаються alerts.in.ua. Погода — Open-Meteo.
      </p>

      {/* ── MODAL: Регіон ── */}
      {showRegion && (
        <Modal title="Оберіть область" onClose={() => setShowRegion(false)}>
          {OBLASTS.map((o) => (
            <button
              key={o.id}
              onClick={() => { update('region', o); setShowRegion(false); }}
              className="flex items-center justify-between w-full px-5 py-3.5 border-b border-white/5 last:border-0"
            >
              <span className={`text-base ${s.region?.id === o.id ? 'text-blue-400 font-semibold' : 'text-text-1'}`}>
                {o.label}
              </span>
              {s.region?.id === o.id && (
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              )}
            </button>
          ))}
        </Modal>
      )}

      {/* ── MODAL: Район ── */}
      {showDistrict && hasRaions && (
        <Modal title="Оберіть район" onClose={() => setShowDistrict(false)}>
          <button
            onClick={() => { update('district', null); setShowDistrict(false); }}
            className="flex items-center justify-between w-full px-5 py-3.5 border-b border-white/5"
          >
            <span className={`text-base ${s.district === null ? 'text-blue-400 font-semibold' : 'text-text-1'}`}>
              Вся область
            </span>
            {s.district === null && (
              <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            )}
          </button>
          {raions.map((r) => (
            <button
              key={r.id}
              onClick={() => { update('district', { id: r.id, label: r.label }); setShowDistrict(false); }}
              className="flex items-center justify-between w-full px-5 py-3.5 border-b border-white/5 last:border-0"
            >
              <span className={`text-base ${s.district?.id === r.id ? 'text-blue-400 font-semibold' : 'text-text-1'}`}>
                {r.label}
              </span>
              {s.district?.id === r.id && (
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              )}
            </button>
          ))}
        </Modal>
      )}

      {/* ── MODAL: Група відключень ── */}
      {showGroup && (
        <Modal title="Група відключень" onClose={() => setShowGroup(false)}>
          <div className="px-5 pt-2">
            <p className="text-xs text-text-3 mb-4">Виберіть вашу групу відключень</p>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {CITY_GROUPS.map((g) => (
                <button
                  key={g}
                  onClick={() => { update('outageGroup', g); setShowGroup(false); }}
                  className={`py-3 rounded-2xl text-sm font-semibold transition-colors ${s.outageGroup === g ? 'bg-blue-500 text-text-1' : 'bg-surface-3 text-text-3'}`}
                >
                  {g}
                </button>
              ))}
            </div>
            {(() => {
              const op = getOperator(s.region?.id);
              return (
                <a
                  href={op.lookupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 text-sm text-blue-400 py-2"
                >
                  {op.hasDirectLookup ? (
                    <>{op.label} — дізнатись групу →</>
                  ) : (
                    <>
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                      Знайти групу через Google →
                    </>
                  )}
                </a>
              );
            })()}
          </div>
        </Modal>
      )}
    </div>
  );
}
