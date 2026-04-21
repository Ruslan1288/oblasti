'use client';

import { useState, useEffect } from 'react';
import { getOperator } from '@/lib/operator-links';
import { RAIONS_BY_OBLAST } from '@/lib/raions';

const OBLASTS = [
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

const GROUPS = ['1.1','1.2','2.1','2.2','3.1','3.2','4.1','4.2','5.1','5.2','6.1','6.2'];

function saveSettings(
  region: { id: string; label: string } | null,
  district: { id: string; label: string } | null,
  group: string | null,
) {
  try {
    const existing = JSON.parse(localStorage.getItem('app_settings') || '{}');
    const updated = {
      ...existing,
      region: region ?? undefined,
      district: district ?? undefined,
      outageGroup: group ?? undefined,
    };
    localStorage.setItem('app_settings', JSON.stringify(updated));

    if (group && region) {
      localStorage.setItem('outage_saved', JSON.stringify({ group, oblastId: region.id }));
      localStorage.setItem('outage_group', group);
    }

    localStorage.setItem('onboarded', '1');
  } catch {}
}

// ── Steps: 0=welcome, 1=region, 2=group ──────────────────────────────────

export function OnboardingModal() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0); // 0=welcome, 1=region, 2=district, 3=group
  const [region, setRegion] = useState<{ id: string; label: string } | null>(null);
  const [district, setDistrict] = useState<{ id: string; label: string } | null>(null);
  const [group, setGroup] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    try {
      if (!localStorage.getItem('onboarded')) setOpen(true);
    } catch {}
  }, []);

  if (!open) return null;

  const filtered = OBLASTS.filter((o) =>
    o.label.toLowerCase().includes(search.toLowerCase())
  );

  function finish() {
    saveSettings(region, district, group);
    setOpen(false);
  }

  const raions = region ? (RAIONS_BY_OBLAST[region.id] ?? []) : [];
  const hasRaions = raions.length > 0;
  const lookup = getOperator(region?.id);

  // Динамічний список кроків: district пропускаємо якщо немає районів
  const TITLES = hasRaions
    ? ['Вітаємо', 'Ваш регіон', 'Ваш район', 'Група відключень']
    : ['Вітаємо', 'Ваш регіон', 'Група відключень'];

  // Реальний номер кроку з урахуванням пропуску
  function nextStep() {
    if (step === 1 && !hasRaions) {
      setSearch('');
      setStep(3); // пропускаємо вибір району
    } else {
      setSearch('');
      setStep(step + 1);
    }
  }

  // Індекс для крапок
  const dotCount = hasRaions ? 4 : 3;
  const dotIndex = hasRaions ? step : (step >= 3 ? 2 : step);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-4 pb-24 sm:pb-0">
      <div className="w-full max-w-sm rounded-3xl bg-surface border border-border-ui overflow-hidden shadow-2xl">

        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-border-ui">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className="text-lg">🇺🇦</span>
              <p className="text-xs font-semibold uppercase tracking-widest text-text-3">Области</p>
            </div>
            <div className="flex gap-1.5">
              {Array.from({ length: dotCount }).map((_, i) => (
                <span
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${i === dotIndex ? 'bg-blue-400' : 'bg-border-ui'}`}
                />
              ))}
            </div>
          </div>
          <h2 className="text-xl font-bold text-text-1">
            {hasRaions ? TITLES[step] : (step >= 3 ? TITLES[2] : TITLES[step])}
          </h2>
        </div>

        {/* Step 0 — Welcome */}
        {step === 0 && (
          <div className="px-6 py-5 space-y-3 text-sm text-text-2 leading-relaxed">
            <p>
              <strong className="text-text-1">Області</strong> — платформа для громадян України.
              Повітряні тривоги, графіки відключення світла та комендантська година в одному місці.
            </p>
            <p>За хвилину налаштуємо додаток під ваш регіон.</p>
          </div>
        )}

        {/* Step 1 — Region */}
        {step === 1 && (
          <div className="px-4 py-3">
            <div className="relative mb-2">
              <input
                type="text"
                placeholder="Пошук регіону..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl bg-surface-2 border border-border-ui px-3 py-2 text-sm text-text-1 placeholder-text-4 outline-none focus:border-blue-500/50"
              />
            </div>
            <div className="max-h-56 overflow-y-auto rounded-2xl bg-surface-2 border border-border-ui divide-y divide-black/5 dark:divide-white/5">
              <button
                onClick={() => setRegion(null)}
                className={`w-full flex items-center justify-between px-4 py-3 text-sm text-left transition-colors ${
                  region === null ? 'text-blue-400 font-semibold' : 'text-text-2 hover:text-text-1'
                }`}
              >
                <span>Вся Україна</span>
                {region === null && <span className="text-blue-400">✓</span>}
              </button>
              {filtered.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setRegion(o)}
                  className={`w-full flex items-center justify-between px-4 py-3 text-sm text-left transition-colors ${
                    region?.id === o.id ? 'text-blue-400 font-semibold' : 'text-text-2 hover:text-text-1'
                  }`}
                >
                  <span>{o.label}</span>
                  {region?.id === o.id && <span className="text-blue-400">✓</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2 — District (raion) */}
        {step === 2 && hasRaions && (
          <div className="px-4 py-3">
            <div className="max-h-56 overflow-y-auto rounded-2xl bg-surface-2 border border-border-ui divide-y divide-black/5 dark:divide-white/5">
              <button
                onClick={() => setDistrict(null)}
                className={`w-full flex items-center justify-between px-4 py-3 text-sm text-left transition-colors ${
                  district === null ? 'text-blue-400 font-semibold' : 'text-text-2 hover:text-text-1'
                }`}
              >
                <span>Вся область</span>
                {district === null && <span className="text-blue-400">✓</span>}
              </button>
              {raions.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setDistrict({ id: r.id, label: r.label })}
                  className={`w-full flex items-center justify-between px-4 py-3 text-sm text-left transition-colors ${
                    district?.id === r.id ? 'text-blue-400 font-semibold' : 'text-text-2 hover:text-text-1'
                  }`}
                >
                  <span>{r.label}</span>
                  {district?.id === r.id && <span className="text-blue-400">✓</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3 — Outage group */}
        {step === 3 && (
          <div className="px-4 py-4">
            <p className="text-xs text-text-3 mb-3 px-1">
              Не знаєте свою групу?{' '}
              <a
                href={lookup.lookupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 underline underline-offset-2"
              >
                {lookup.label} →
              </a>
            </p>
            <div className="grid grid-cols-4 gap-2">
              {GROUPS.map((g) => (
                <button
                  key={g}
                  onClick={() => setGroup(g === group ? null : g)}
                  className={`py-3 rounded-2xl text-sm font-semibold transition-colors ${
                    group === g
                      ? 'bg-blue-500 text-white'
                      : 'bg-surface-2 border border-border-ui text-text-2 hover:text-text-1'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-4 flex gap-3">
          {step === 0 && (
            <>
              <button onClick={finish} className="flex-1 rounded-2xl border border-border-ui px-4 py-3 text-sm font-medium text-text-3 hover:text-text-1 transition-colors">
                Пропустити
              </button>
              <button onClick={() => setStep(1)} className="flex-1 rounded-2xl bg-blue-500 hover:bg-blue-400 px-4 py-3 text-sm font-semibold text-white transition-colors">
                Далі →
              </button>
            </>
          )}
          {step === 1 && (
            <button onClick={nextStep} className="w-full rounded-2xl bg-blue-500 hover:bg-blue-400 px-4 py-3 text-sm font-semibold text-white transition-colors">
              Далі →
            </button>
          )}
          {step === 2 && hasRaions && (
            <button onClick={nextStep} className="w-full rounded-2xl bg-blue-500 hover:bg-blue-400 px-4 py-3 text-sm font-semibold text-white transition-colors">
              Далі →
            </button>
          )}
          {step === 3 && (
            <button onClick={finish} className="w-full rounded-2xl bg-blue-500 hover:bg-blue-400 px-4 py-3 text-sm font-semibold text-white transition-colors">
              {group ? 'Готово' : 'Пропустити'}
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
