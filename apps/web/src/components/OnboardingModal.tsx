'use client';

import { useState, useEffect } from 'react';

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

function saveSettings(region: { id: string; label: string } | null) {
  try {
    const existing = JSON.parse(localStorage.getItem('app_settings') || '{}');
    const updated = { ...existing, region: region ?? undefined };
    localStorage.setItem('app_settings', JSON.stringify(updated));
    localStorage.setItem('onboarded', '1');
  } catch {}
}

export function OnboardingModal() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0); // 0=welcome, 1=region, 2=done
  const [selected, setSelected] = useState<{ id: string; label: string } | null>(null);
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
    saveSettings(selected);
    setOpen(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-4 pb-24 sm:pb-0">
      <div className="w-full max-w-sm rounded-3xl bg-surface border border-border-ui overflow-hidden shadow-2xl">

        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-border-ui">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">🇺🇦</span>
            <p className="text-xs font-semibold uppercase tracking-widest text-text-3">Области</p>
          </div>
          <h2 className="text-xl font-bold text-text-1">
            {step === 0 && 'Вітаємо'}
            {step === 1 && 'Ваш регіон'}
          </h2>
        </div>

        {/* Step 0 — Welcome */}
        {step === 0 && (
          <div className="px-6 py-5 space-y-3 text-sm text-text-2 leading-relaxed">
            <p>
              <strong className="text-text-1">Області</strong> — платформа для громадян України.
              Повітряні тривоги, графіки відключення світла та комендантська година в одному місці.
            </p>
            <p>Оберіть свій регіон, щоб бачити актуальну інформацію саме для вас.</p>
          </div>
        )}

        {/* Step 1 — Region */}
        {step === 1 && (
          <div className="px-4 py-3">
            {/* Search */}
            <div className="relative mb-2">
              <input
                type="text"
                placeholder="Пошук регіону..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl bg-surface-2 border border-border-ui px-3 py-2 text-sm text-text-1 placeholder-text-4 outline-none focus:border-blue-500/50"
              />
            </div>
            {/* List */}
            <div className="max-h-56 overflow-y-auto rounded-2xl bg-surface-2 border border-border-ui divide-y divide-black/5 dark:divide-white/5">
              <button
                onClick={() => setSelected(null)}
                className={`w-full flex items-center justify-between px-4 py-3 text-sm text-left transition-colors ${
                  selected === null ? 'text-blue-400 font-semibold' : 'text-text-2 hover:text-text-1'
                }`}
              >
                <span>Вся Україна</span>
                {selected === null && <span className="text-blue-400">✓</span>}
              </button>
              {filtered.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setSelected(o)}
                  className={`w-full flex items-center justify-between px-4 py-3 text-sm text-left transition-colors ${
                    selected?.id === o.id ? 'text-blue-400 font-semibold' : 'text-text-2 hover:text-text-1'
                  }`}
                >
                  <span>{o.label}</span>
                  {selected?.id === o.id && <span className="text-blue-400">✓</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-4 flex gap-3">
          {step === 0 && (
            <>
              <button
                onClick={finish}
                className="flex-1 rounded-2xl border border-border-ui px-4 py-3 text-sm font-medium text-text-3 hover:text-text-1 transition-colors"
              >
                Пропустити
              </button>
              <button
                onClick={() => setStep(1)}
                className="flex-1 rounded-2xl bg-blue-500 hover:bg-blue-400 px-4 py-3 text-sm font-semibold text-white transition-colors"
              >
                Обрати регіон →
              </button>
            </>
          )}
          {step === 1 && (
            <button
              onClick={finish}
              className="w-full rounded-2xl bg-blue-500 hover:bg-blue-400 px-4 py-3 text-sm font-semibold text-white transition-colors"
            >
              Готово
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
