export interface OblastCoords {
  lat: number;
  lon: number;
  label: string;
}

export const OBLAST_COORDS: Record<string, OblastCoords> = {
  kyiv_city:       { lat: 50.45,  lon: 30.52,  label: 'Київ' },
  kyiv_oblast:     { lat: 50.30,  lon: 30.90,  label: 'Київська обл.' },
  vinnytsia:       { lat: 49.23,  lon: 28.47,  label: 'Вінниця' },
  volyn:           { lat: 50.75,  lon: 25.34,  label: 'Луцьк' },
  dnipro:          { lat: 48.46,  lon: 35.04,  label: 'Дніпро' },
  donetsk:         { lat: 47.99,  lon: 37.80,  label: 'Донецька обл.' },
  zhytomyr:        { lat: 50.25,  lon: 28.66,  label: 'Житомир' },
  zakarpattia:     { lat: 48.62,  lon: 22.29,  label: 'Ужгород' },
  zaporizhzhia:    { lat: 47.84,  lon: 35.14,  label: 'Запоріжжя' },
  ivano_frankivsk: { lat: 48.92,  lon: 24.71,  label: 'Івано-Франківськ' },
  kropyvnytskyi:   { lat: 48.51,  lon: 32.27,  label: 'Кропивницький' },
  luhansk:         { lat: 48.57,  lon: 39.31,  label: 'Луганська обл.' },
  lviv:            { lat: 49.84,  lon: 24.03,  label: 'Львів' },
  mykolaiv:        { lat: 46.97,  lon: 31.99,  label: 'Миколаїв' },
  odesa:           { lat: 46.48,  lon: 30.73,  label: 'Одеса' },
  poltava:         { lat: 49.59,  lon: 34.55,  label: 'Полтава' },
  rivne:           { lat: 50.62,  lon: 26.25,  label: 'Рівне' },
  sumy:            { lat: 50.91,  lon: 34.80,  label: 'Суми' },
  ternopil:        { lat: 49.55,  lon: 25.59,  label: 'Тернопіль' },
  kharkiv:         { lat: 49.99,  lon: 36.23,  label: 'Харків' },
  kherson:         { lat: 46.64,  lon: 32.62,  label: 'Херсон' },
  khmelnytskyi:    { lat: 49.42,  lon: 26.98,  label: 'Хмельницький' },
  cherkasy:        { lat: 49.44,  lon: 32.06,  label: 'Черкаси' },
  chernivtsi:      { lat: 48.29,  lon: 25.94,  label: 'Чернівці' },
  chernihiv:       { lat: 51.50,  lon: 31.30,  label: 'Чернігів' },
};

export const DEFAULT_COORDS: OblastCoords = OBLAST_COORDS.kyiv_city;
