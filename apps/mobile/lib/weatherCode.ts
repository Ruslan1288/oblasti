interface WeatherMeta {
  icon: string;
  label: string;
  accentColor: string;
}

const FALLBACK: WeatherMeta = { icon: '🌡️', label: 'Невідомо', accentColor: '#94A3B8' };

// WMO codes that Open-Meteo returns for Kyiv Oblast forecasts.
// Gaps (49, 50, 68-70, 78-79, 83-84, 87-94) are intentional — not returned by Open-Meteo.
// Any unmapped code silently returns FALLBACK.
// accentColor: top border strip color on WeatherWidget (Condition-Reactive variant).
const MAP: Record<number, WeatherMeta> = {
  // Clear / Mostly clear → amber
  0:  { icon: '☀️',  label: 'Ясно',                    accentColor: '#F59E0B' },
  1:  { icon: '🌤️', label: 'Переважно ясно',           accentColor: '#F59E0B' },
  // Cloudy → slate
  2:  { icon: '🌥️', label: 'Хмарно',                  accentColor: '#94A3B8' },
  3:  { icon: '☁️',  label: 'Похмуро',                 accentColor: '#64748B' },
  // Fog → warm gray
  45: { icon: '🌫️', label: 'Туман',                   accentColor: '#9CA3AF' },
  48: { icon: '🌫️', label: 'Туман з ожеледдю',        accentColor: '#9CA3AF' },
  // Drizzle → blue
  51: { icon: '🌦️', label: 'Мряка',                   accentColor: '#3B82F6' },
  53: { icon: '🌦️', label: 'Мряка',                   accentColor: '#3B82F6' },
  55: { icon: '🌦️', label: 'Сильна мряка',            accentColor: '#3B82F6' },
  // Ice drizzle → light blue
  56: { icon: '🌨️', label: 'Мряка з льодом',          accentColor: '#BAE6FD' },
  57: { icon: '🌨️', label: 'Сильна мряка з льодом',   accentColor: '#BAE6FD' },
  // Rain → blue
  61: { icon: '🌧️', label: 'Слабкий дощ',             accentColor: '#3B82F6' },
  63: { icon: '🌧️', label: 'Дощ',                     accentColor: '#3B82F6' },
  65: { icon: '🌧️', label: 'Сильний дощ',             accentColor: '#2563EB' },
  // Freezing rain → light blue
  66: { icon: '🌨️', label: 'Крижаний дощ',            accentColor: '#BAE6FD' },
  67: { icon: '🌨️', label: 'Сильний крижаний дощ',    accentColor: '#BAE6FD' },
  // Snow → light blue
  71: { icon: '🌨️', label: 'Слабкий снігопад',        accentColor: '#BAE6FD' },
  73: { icon: '🌨️', label: 'Снігопад',                accentColor: '#BAE6FD' },
  75: { icon: '❄️',  label: 'Сильний снігопад',        accentColor: '#BAE6FD' },
  77: { icon: '❄️',  label: 'Снігові зерна',           accentColor: '#BAE6FD' },
  // Rain showers → blue
  80: { icon: '🌧️', label: 'Злива',                   accentColor: '#2563EB' },
  81: { icon: '🌧️', label: 'Злива',                   accentColor: '#2563EB' },
  82: { icon: '🌧️', label: 'Сильна злива',            accentColor: '#1D4ED8' },
  // Snow showers → light blue
  85: { icon: '🌨️', label: 'Снігова злива',           accentColor: '#BAE6FD' },
  86: { icon: '🌨️', label: 'Сильна снігова злива',    accentColor: '#BAE6FD' },
  // Thunderstorm → violet
  95: { icon: '⛈️',  label: 'Гроза',                  accentColor: '#7C3AED' },
  96: { icon: '⛈️',  label: 'Гроза з градом',         accentColor: '#7C3AED' },
  99: { icon: '⛈️',  label: 'Гроза з сильним градом', accentColor: '#6D28D9' },
};

export function weatherMeta(code: number): WeatherMeta {
  return MAP[code] ?? FALLBACK;
}
