interface WeatherMeta {
  icon: string;
  label: string;
}

const FALLBACK: WeatherMeta = { icon: '🌡️', label: 'Невідомо' };

// WMO codes that Open-Meteo returns for Kyiv Oblast forecasts.
// Gaps (49, 50, 68-70, 78-79, 83-84, 87-94) are intentional — not returned by Open-Meteo.
// Any unmapped code silently returns FALLBACK.
const MAP: Record<number, WeatherMeta> = {
  0:  { icon: '☀️',  label: 'Ясно' },
  1:  { icon: '🌤️', label: 'Переважно ясно' },
  2:  { icon: '🌥️', label: 'Хмарно' },
  3:  { icon: '☁️',  label: 'Похмуро' },
  45: { icon: '🌫️', label: 'Туман' },
  48: { icon: '🌫️', label: 'Туман з ожеледдю' },
  51: { icon: '🌦️', label: 'Мряка' },
  53: { icon: '🌦️', label: 'Мряка' },
  55: { icon: '🌦️', label: 'Сильна мряка' },
  56: { icon: '🌨️', label: 'Мряка з льодом' },
  57: { icon: '🌨️', label: 'Сильна мряка з льодом' },
  61: { icon: '🌧️', label: 'Слабкий дощ' },
  63: { icon: '🌧️', label: 'Дощ' },
  65: { icon: '🌧️', label: 'Сильний дощ' },
  66: { icon: '🌨️', label: 'Крижаний дощ' },
  67: { icon: '🌨️', label: 'Сильний крижаний дощ' },
  71: { icon: '🌨️', label: 'Слабкий снігопад' },
  73: { icon: '🌨️', label: 'Снігопад' },
  75: { icon: '❄️',  label: 'Сильний снігопад' },
  77: { icon: '❄️',  label: 'Снігові зерна' },
  80: { icon: '🌧️', label: 'Злива' },
  81: { icon: '🌧️', label: 'Злива' },
  82: { icon: '🌧️', label: 'Сильна злива' },
  85: { icon: '🌨️', label: 'Снігова злива' },
  86: { icon: '🌨️', label: 'Сильна снігова злива' },
  95: { icon: '⛈️',  label: 'Гроза' },
  96: { icon: '⛈️',  label: 'Гроза з градом' },
  99: { icon: '⛈️',  label: 'Гроза з сильним градом' },
};

export function weatherMeta(code: number): WeatherMeta {
  return MAP[code] ?? FALLBACK;
}
