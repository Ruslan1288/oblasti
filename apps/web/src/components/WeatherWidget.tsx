'use client';

import { useState, useEffect } from 'react';
import { fetchWeather } from '@/lib/api';
import { OBLAST_COORDS, DEFAULT_COORDS } from '@/lib/oblast-coords';

const WEATHER_ICONS: Record<number, string> = {
  0: '☀️', 1: '🌤️', 2: '🌥️', 3: '☁️',
  45: '🌫️', 48: '🌫️',
  51: '🌦️', 53: '🌦️', 55: '🌦️',
  61: '🌧️', 63: '🌧️', 65: '🌧️',
  71: '🌨️', 73: '🌨️', 75: '❄️', 77: '❄️',
  80: '🌧️', 81: '🌧️', 82: '🌧️',
  95: '⛈️', 96: '⛈️', 99: '⛈️',
};

const WEATHER_LABELS: Record<number, string> = {
  0: 'Ясно', 1: 'Переважно ясно', 2: 'Хмарно', 3: 'Похмуро',
  45: 'Туман', 48: 'Туман',
  51: 'Мряка', 53: 'Мряка', 55: 'Сильна мряка',
  61: 'Слабкий дощ', 63: 'Дощ', 65: 'Сильний дощ',
  71: 'Слабкий снігопад', 73: 'Снігопад', 75: 'Сильний снігопад',
  80: 'Злива', 81: 'Злива', 82: 'Сильна злива',
  95: 'Гроза', 96: 'Гроза з градом', 99: 'Гроза з градом',
};

interface WeatherData {
  temperature: number;
  apparentTemperature: number;
  weatherCode: number;
  windSpeed: number;
  humidity: number;
}

export function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [cityLabel, setCityLabel] = useState('Київ');

  useEffect(() => {
    let coords = DEFAULT_COORDS;
    try {
      const settings = JSON.parse(localStorage.getItem('app_settings') || '{}');
      if (settings.region?.id && OBLAST_COORDS[settings.region.id]) {
        coords = OBLAST_COORDS[settings.region.id];
      }
    } catch {}
    setCityLabel(coords.label);
    fetchWeather(coords.lat, coords.lon)
      .then(setWeather)
      .catch(() => {});
  }, []);

  if (!weather) return null;

  return (
    <div className="rounded-3xl bg-surface p-[5px] border border-border-ui mb-4">
      <div className="rounded-[20px] bg-surface-2 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-text-3 mb-3">
          Погода · {cityLabel}
        </p>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-4xl font-bold">{weather.temperature}°</p>
            <p className="text-sm text-text-3 mt-0.5">Відчувається як {weather.apparentTemperature}°</p>
            <p className="text-sm text-text-1 mt-1">{WEATHER_LABELS[weather.weatherCode] ?? 'Невідомо'}</p>
          </div>
          <span className="text-5xl">{WEATHER_ICONS[weather.weatherCode] ?? '🌡️'}</span>
        </div>
        <div className="flex items-center gap-4 mt-3 text-xs text-text-4">
          <span>💨 {weather.windSpeed} км/год</span>
          <span>💧 {weather.humidity}%</span>
        </div>
      </div>
    </div>
  );
}
