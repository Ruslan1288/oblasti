const BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const LAT = 50.45;
const LON = 30.52;

export interface HourlyEntry {
  // Raw API format: "YYYY-MM-DDTHH:00" in Kyiv timezone
  // Extract hour in components via: parseInt(time.split('T')[1].slice(0, 2), 10)
  time: string;
  temperature: number;
  weatherCode: number;
}

export interface WeatherData {
  temperature: number;        // °C, rounded to integer
  apparentTemperature: number;
  weatherCode: number;
  windSpeed: number;          // km/h
  humidity: number;           // %
  updatedAt: string;          // UTC ISO 8601 — new Date().toISOString() at fetch time
  hourly: HourlyEntry[];      // pre-filtered: >= current Kyiv hour, every 3rd entry
}

export type WeatherErrorType = 'no-network' | 'api-error';

export class WeatherError extends Error {
  constructor(public readonly type: WeatherErrorType) {
    super(type);
  }
}

/** Current hour in Kyiv (0-23), deterministic across all locales */
function currentHourKyiv(): number {
  return new Date(
    new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' })
  ).getHours();
}

/** Filter and step hourly entries: only future hours, every 3rd */
function processHourly(
  times: string[],
  temps: number[],
  codes: number[],
): HourlyEntry[] {
  const hour = currentHourKyiv();
  const entries: HourlyEntry[] = [];

  for (let i = 0; i < times.length; i++) {
    const entryHour = parseInt(times[i].split('T')[1].slice(0, 2), 10);
    if (entryHour >= hour) {
      entries.push({ time: times[i], temperature: Math.round(temps[i]), weatherCode: Number(codes[i]) });
    }
  }

  // every 3rd entry (indices 0, 3, 6, ...)
  return entries.filter((_, i) => i % 3 === 0);
}

/** Format UTC ISO timestamp to Kyiv local time HH:MM */
export function formatUpdatedAt(iso: string): string {
  return new Date(iso).toLocaleTimeString('uk-UA', {
    timeZone: 'Europe/Kyiv',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function fetchWeather(): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: String(LAT),
    longitude: String(LON),
    timezone: 'Europe/Kyiv',
    forecast_days: '1',
    current: [
      'temperature_2m',
      'apparent_temperature',
      'weathercode',
      'windspeed_10m',
      'relativehumidity_2m',
    ].join(','),
    hourly: ['temperature_2m', 'weathercode'].join(','),
  });

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}?${params}`);
  } catch {
    // fetch() throws TypeError on network failure
    throw new WeatherError('no-network');
  }

  if (!response.ok) {
    throw new WeatherError('api-error');
  }

  const json = await response.json();
  const c = json?.current;
  const h = json?.hourly;
  if (!c || typeof c.temperature_2m !== 'number') throw new WeatherError('api-error');
  if (!h?.time || !h?.temperature_2m || !h?.weathercode) throw new WeatherError('api-error');

  return {
    temperature: Math.round(c.temperature_2m),
    apparentTemperature: Math.round(c.apparent_temperature),
    weatherCode: Number(c.weathercode),
    windSpeed: Math.round(c.windspeed_10m),
    humidity: Math.round(c.relativehumidity_2m),
    updatedAt: new Date().toISOString(),
    hourly: processHourly(h.time, h.temperature_2m, h.weathercode),
  };
}

export const WEATHER_QUERY_KEY = ['weather'] as const;
export const WEATHER_STALE_MS = 30 * 60 * 1000; // 30 minutes

export const weatherQueryOptions = {
  queryKey: WEATHER_QUERY_KEY,
  queryFn: fetchWeather,
  staleTime: WEATHER_STALE_MS,
  retry: (count: number, err: unknown) => {
    if (err instanceof WeatherError && err.type === 'no-network') return false;
    return count < 2;
  },
};
