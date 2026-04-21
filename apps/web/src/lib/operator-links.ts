export interface OperatorInfo {
  /** Посилання на графік відключень оператора */
  scheduleUrl: string;
  /** Посилання для пошуку своєї групи — пряме (Yasno) або Google Search */
  lookupUrl: string;
  /** true = є пряма сторінка пошуку за адресою; false = Google Search */
  hasDirectLookup: boolean;
  /** Назва оператора */
  label: string;
}

/** Генерує Google Search URL для пошуку групи відключень по назві області */
function googleLookup(oblastName: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`моя група відключень світла ${oblastName}`)}`;
}

export const OPERATOR_INFO: Record<string, OperatorInfo> = {
  kyiv_city: {
    scheduleUrl:     'https://yasno.ua/graph-vidklyuchen',
    lookupUrl:       googleLookup('Київ місто Yasno'),
    hasDirectLookup: false,
    label: 'Yasno',
  },
  kyiv_oblast: {
    scheduleUrl:     'https://www.dtek-krem.com.ua/ua/shutdowns',
    lookupUrl:       googleLookup('Київська область'),
    hasDirectLookup: false,
    label: 'ДТЕК КРЕМ',
  },
  dnipro: {
    scheduleUrl:     'https://www.dtek-kem.com.ua/ua/vidklyuchennya',
    lookupUrl:       googleLookup('Дніпропетровська область'),
    hasDirectLookup: false,
    label: 'ДТЕК ДЕМ',
  },
  donetsk: {
    scheduleUrl:     'https://www.dtek-kem.com.ua/ua/vidklyuchennya',
    lookupUrl:       googleLookup('Донецька область'),
    hasDirectLookup: false,
    label: 'ДТЕК ДЕМ',
  },
  zaporizhzhia: {
    scheduleUrl:     'https://www.dtek-kem.com.ua/ua/vidklyuchennya',
    lookupUrl:       googleLookup('Запорізька область'),
    hasDirectLookup: false,
    label: 'ДТЕК ДЕМ',
  },
  lviv: {
    scheduleUrl:     'https://loe.lviv.ua/consumers/power-cuts',
    lookupUrl:       googleLookup('Львівська область'),
    hasDirectLookup: false,
    label: 'Львівобленерго',
  },
  vinnytsia: {
    scheduleUrl:     'https://voe.com.ua/disconnection',
    lookupUrl:       googleLookup('Вінницька область'),
    hasDirectLookup: false,
    label: 'Вінницяобленерго',
  },
  volyn: {
    scheduleUrl:     'https://voe.lutsk.ua',
    lookupUrl:       googleLookup('Волинська область'),
    hasDirectLookup: false,
    label: 'Волиньобленерго',
  },
  zhytomyr: {
    scheduleUrl:     'https://zhytomyroblenergo.com.ua',
    lookupUrl:       googleLookup('Житомирська область'),
    hasDirectLookup: false,
    label: 'Житомиробленерго',
  },
  zakarpattia: {
    scheduleUrl:     'https://zoe.zakarpattia.ua',
    lookupUrl:       googleLookup('Закарпатська область'),
    hasDirectLookup: false,
    label: 'Закарпаттяобленерго',
  },
  ivano_frankivsk: {
    scheduleUrl:     'https://ifolenergo.if.ua',
    lookupUrl:       googleLookup('Івано-Франківська область'),
    hasDirectLookup: false,
    label: 'Прикарпаттяобленерго',
  },
  kropyvnytskyi: {
    scheduleUrl:     'https://kirovograd.energy',
    lookupUrl:       googleLookup('Кіровоградська область'),
    hasDirectLookup: false,
    label: 'Кіровоградобленерго',
  },
  luhansk: {
    scheduleUrl:     'https://yasno.ua/graph-vidklyuchen',
    lookupUrl:       googleLookup('Луганська область'),
    hasDirectLookup: false,
    label: 'Yasno',
  },
  mykolaiv: {
    scheduleUrl:     'https://moe.mk.ua',
    lookupUrl:       googleLookup('Миколаївська область'),
    hasDirectLookup: false,
    label: 'Миколаївобленерго',
  },
  odesa: {
    scheduleUrl:     'https://odessa.energy',
    lookupUrl:       googleLookup('Одеська область'),
    hasDirectLookup: false,
    label: 'Одесаобленерго',
  },
  poltava: {
    scheduleUrl:     'https://poe.pl.ua',
    lookupUrl:       googleLookup('Полтавська область'),
    hasDirectLookup: false,
    label: 'Полтаваобленерго',
  },
  rivne: {
    scheduleUrl:     'https://roe.rv.ua',
    lookupUrl:       googleLookup('Рівненська область'),
    hasDirectLookup: false,
    label: 'Рівнеобленерго',
  },
  sumy: {
    scheduleUrl:     'https://soe.sm.ua',
    lookupUrl:       googleLookup('Сумська область'),
    hasDirectLookup: false,
    label: 'Сумиобленерго',
  },
  ternopil: {
    scheduleUrl:     'https://te.energy',
    lookupUrl:       googleLookup('Тернопільська область'),
    hasDirectLookup: false,
    label: 'Тернопільобленерго',
  },
  kharkiv: {
    scheduleUrl:     'https://kharkivoblenergo.com',
    lookupUrl:       googleLookup('Харківська область'),
    hasDirectLookup: false,
    label: 'Харківобленерго',
  },
  kherson: {
    scheduleUrl:     'https://khersonoblenergo.ks.ua',
    lookupUrl:       googleLookup('Херсонська область'),
    hasDirectLookup: false,
    label: 'Херсонобленерго',
  },
  khmelnytskyi: {
    scheduleUrl:     'https://khmelnytskaoblenergo.com.ua',
    lookupUrl:       googleLookup('Хмельницька область'),
    hasDirectLookup: false,
    label: 'Хмельницькобленерго',
  },
  cherkasy: {
    scheduleUrl:     'https://cherkasyoblenergo.com',
    lookupUrl:       googleLookup('Черкаська область'),
    hasDirectLookup: false,
    label: 'Черкасиобленерго',
  },
  chernivtsi: {
    scheduleUrl:     'https://chernivtsioblenergo.com.ua',
    lookupUrl:       googleLookup('Чернівецька область'),
    hasDirectLookup: false,
    label: 'Чернівціобленерго',
  },
  chernihiv: {
    scheduleUrl:     'https://chernihivoblenergo.com.ua',
    lookupUrl:       googleLookup('Чернігівська область'),
    hasDirectLookup: false,
    label: 'Чернігівобленерго',
  },
};

export const DEFAULT_OPERATOR: OperatorInfo = {
  scheduleUrl:     'https://yasno.ua/graph-vidklyuchen',
  lookupUrl:       googleLookup('Київ місто Yasno'),
  hasDirectLookup: false,
  label: 'Yasno',
};

export function getOperator(oblastId: string | null | undefined): OperatorInfo {
  if (!oblastId) return DEFAULT_OPERATOR;
  return OPERATOR_INFO[oblastId] ?? DEFAULT_OPERATOR;
}
