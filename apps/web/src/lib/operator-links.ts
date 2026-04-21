export interface OperatorInfo {
  /** Посилання на графік відключень оператора */
  scheduleUrl: string;
  /** Посилання для пошуку своєї групи (може бути те саме) */
  lookupUrl: string;
  /** Назва оператора */
  label: string;
}

export const OPERATOR_INFO: Record<string, OperatorInfo> = {
  kyiv_city: {
    scheduleUrl: 'https://yasno.ua/graph-vidklyuchen',
    lookupUrl:   'https://yasno.ua/check-address',
    label: 'Yasno',
  },
  kyiv_oblast: {
    scheduleUrl: 'https://www.dtek-krem.com.ua/ua/shutdowns',
    lookupUrl:   'https://www.dtek-krem.com.ua/ua/shutdowns',
    label: 'ДТЕК КРЕМ',
  },
  dnipro: {
    scheduleUrl: 'https://www.dtek-kem.com.ua/ua/vidklyuchennya',
    lookupUrl:   'https://www.dtek-kem.com.ua/ua/vidklyuchennya',
    label: 'ДТЕК ДЕМ',
  },
  donetsk: {
    scheduleUrl: 'https://www.dtek-kem.com.ua/ua/vidklyuchennya',
    lookupUrl:   'https://www.dtek-kem.com.ua/ua/vidklyuchennya',
    label: 'ДТЕК ДЕМ',
  },
  zaporizhzhia: {
    scheduleUrl: 'https://www.dtek-kem.com.ua/ua/vidklyuchennya',
    lookupUrl:   'https://www.dtek-kem.com.ua/ua/vidklyuchennya',
    label: 'ДТЕК ДЕМ',
  },
  lviv: {
    scheduleUrl: 'https://loe.lviv.ua/consumers/power-cuts',
    lookupUrl:   'https://loe.lviv.ua/consumers/power-cuts',
    label: 'Львівобленерго',
  },
  vinnytsia: {
    scheduleUrl: 'https://voe.com.ua/disconnection',
    lookupUrl:   'https://voe.com.ua/disconnection',
    label: 'Вінницяобленерго',
  },
  volyn: {
    scheduleUrl: 'https://voe.lutsk.ua',
    lookupUrl:   'https://voe.lutsk.ua',
    label: 'Волиньобленерго',
  },
  zhytomyr: {
    scheduleUrl: 'https://zhytomyroblenergo.com.ua',
    lookupUrl:   'https://zhytomyroblenergo.com.ua',
    label: 'Житомиробленерго',
  },
  zakarpattia: {
    scheduleUrl: 'https://zoe.zakarpattia.ua',
    lookupUrl:   'https://zoe.zakarpattia.ua',
    label: 'Закарпаттяобленерго',
  },
  ivano_frankivsk: {
    scheduleUrl: 'https://ifolenergo.if.ua',
    lookupUrl:   'https://ifolenergo.if.ua',
    label: 'Прикарпаттяобленерго',
  },
  kropyvnytskyi: {
    scheduleUrl: 'https://kirovograd.energy',
    lookupUrl:   'https://kirovograd.energy',
    label: 'Кіровоградобленерго',
  },
  luhansk: {
    scheduleUrl: 'https://yasno.ua/graph-vidklyuchen',
    lookupUrl:   'https://yasno.ua/graph-vidklyuchen',
    label: 'Yasno',
  },
  mykolaiv: {
    scheduleUrl: 'https://moe.mk.ua',
    lookupUrl:   'https://moe.mk.ua',
    label: 'Миколаївобленерго',
  },
  odesa: {
    scheduleUrl: 'https://odessa.energy',
    lookupUrl:   'https://odessa.energy',
    label: 'Одесаобленерго',
  },
  poltava: {
    scheduleUrl: 'https://poe.pl.ua',
    lookupUrl:   'https://poe.pl.ua',
    label: 'Полтаваобленерго',
  },
  rivne: {
    scheduleUrl: 'https://roe.rv.ua',
    lookupUrl:   'https://roe.rv.ua',
    label: 'Рівнеобленерго',
  },
  sumy: {
    scheduleUrl: 'https://soe.sm.ua',
    lookupUrl:   'https://soe.sm.ua',
    label: 'Сумиобленерго',
  },
  ternopil: {
    scheduleUrl: 'https://te.energy',
    lookupUrl:   'https://te.energy',
    label: 'Тернопільобленерго',
  },
  kharkiv: {
    scheduleUrl: 'https://kharkivoblenergo.com',
    lookupUrl:   'https://kharkivoblenergo.com',
    label: 'Харківобленерго',
  },
  kherson: {
    scheduleUrl: 'https://khersonoblenergo.ks.ua',
    lookupUrl:   'https://khersonoblenergo.ks.ua',
    label: 'Херсонобленерго',
  },
  khmelnytskyi: {
    scheduleUrl: 'https://khmelnytskaoblenergo.com.ua',
    lookupUrl:   'https://khmelnytskaoblenergo.com.ua',
    label: 'Хмельницькобленерго',
  },
  cherkasy: {
    scheduleUrl: 'https://cherkasyoblenergo.com',
    lookupUrl:   'https://cherkasyoblenergo.com',
    label: 'Черкасиобленерго',
  },
  chernivtsi: {
    scheduleUrl: 'https://chernivtsioblenergo.com.ua',
    lookupUrl:   'https://chernivtsioblenergo.com.ua',
    label: 'Чернівціобленерго',
  },
  chernihiv: {
    scheduleUrl: 'https://chernihivoblenergo.com.ua',
    lookupUrl:   'https://chernihivoblenergo.com.ua',
    label: 'Чернігівобленерго',
  },
};

export const DEFAULT_OPERATOR: OperatorInfo = {
  scheduleUrl: 'https://yasno.ua/graph-vidklyuchen',
  lookupUrl:   'https://yasno.ua/check-address',
  label: 'Yasno',
};

export function getOperator(oblastId: string | null | undefined): OperatorInfo {
  if (!oblastId) return DEFAULT_OPERATOR;
  return OPERATOR_INFO[oblastId] ?? DEFAULT_OPERATOR;
}
