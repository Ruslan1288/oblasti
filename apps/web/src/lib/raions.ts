export interface Raion {
  id: string;
  label: string;
}

export const RAIONS_BY_OBLAST: Record<string, Raion[]> = {
  kyiv_city: [],

  kyiv_oblast: [
    { id: 'bila_tserkva',  label: 'Білоцерківський район' },
    { id: 'boryspil',      label: 'Бориспільський район' },
    { id: 'brovary',       label: 'Броварський район' },
    { id: 'bucha',         label: 'Бучанський район' },
    { id: 'fastiv',        label: 'Фастівський район' },
    { id: 'obukhiv',       label: 'Обухівський район' },
  ],

  vinnytsia: [
    { id: 'vinnytsia',     label: 'Вінницький район' },
    { id: 'haisyn',        label: 'Гайсинський район' },
    { id: 'zhmerynka',     label: 'Жмеринський район' },
    { id: 'mohyliv_podilskyi', label: 'Могилів-Подільський район' },
    { id: 'tulchyn',       label: 'Тульчинський район' },
    { id: 'khmilnyk',      label: 'Хмільницький район' },
  ],

  volyn: [
    { id: 'volodymyr',     label: 'Володимирський район' },
    { id: 'kamin_kashyrskyi', label: 'Камінь-Каширський район' },
    { id: 'kovel',         label: 'Ковельський район' },
    { id: 'lutsk',         label: 'Луцький район' },
  ],

  dnipro: [
    { id: 'dnipro',        label: 'Дніпровський район' },
    { id: 'kamianske',     label: 'Кам\'янський район' },
    { id: 'kryvyi_rih',    label: 'Криворізький район' },
    { id: 'nikopol',       label: 'Нікопольський район' },
    { id: 'novomoskovsk',  label: 'Новомосковський район' },
    { id: 'pavlohrad',     label: 'Павлоградський район' },
    { id: 'synelnykove',   label: 'Синельниківський район' },
  ],

  donetsk: [
    { id: 'bakhmut',       label: 'Бахмутський район' },
    { id: 'volnovakha',    label: 'Волноваський район' },
    { id: 'horlivka',      label: 'Горлівський район' },
    { id: 'donetsk',       label: 'Донецький район' },
    { id: 'kalmiuske',     label: 'Кальміуський район' },
    { id: 'kramatorsk',    label: 'Краматорський район' },
    { id: 'mariupol',      label: 'Маріупольський район' },
    { id: 'pokrovsk',      label: 'Покровський район' },
    { id: 'sloviansk',     label: 'Слов\'янський район' },
  ],

  zhytomyr: [
    { id: 'berdychiv',     label: 'Бердичівський район' },
    { id: 'brusyliv',      label: 'Брусилівський район' },
    { id: 'zhytomyr',      label: 'Житомирський район' },
    { id: 'korosten',      label: 'Коростенський район' },
    { id: 'novograd_volynsky', label: 'Новоград-Волинський район' },
  ],

  zakarpattia: [
    { id: 'berehove',      label: 'Берегівський район' },
    { id: 'vynohradiv',    label: 'Виноградівський район' },
    { id: 'volovets',      label: 'Воловецький район' },
    { id: 'irshava',       label: 'Іршавський район' },
    { id: 'mukacheve',     label: 'Мукачівський район' },
    { id: 'rakhiv',        label: 'Рахівський район' },
    { id: 'svaliava',      label: 'Свалявський район' },
    { id: 'tiachiv',       label: 'Тячівський район' },
    { id: 'uzhhorod',      label: 'Ужгородський район' },
    { id: 'khust',         label: 'Хустський район' },
  ],

  zaporizhzhia: [
    { id: 'berdiansk',     label: 'Бердянський район' },
    { id: 'vasylivka',     label: 'Василівський район' },
    { id: 'zaporizhzhia',  label: 'Запорізький район' },
    { id: 'melitopol',     label: 'Мелітопольський район' },
    { id: 'polohy',        label: 'Пологівський район' },
  ],

  ivano_frankivsk: [
    { id: 'verkhovyna',    label: 'Верховинський район' },
    { id: 'ivano_frankivsk', label: 'Івано-Франківський район' },
    { id: 'kalush',        label: 'Калуський район' },
    { id: 'kolomyia',      label: 'Коломийський район' },
    { id: 'kosiv',         label: 'Косівський район' },
    { id: 'nadvirna',      label: 'Надвірнянський район' },
  ],

  kropyvnytskyi: [
    { id: 'holovanivsk',   label: 'Голованівський район' },
    { id: 'kropyvnytskyi', label: 'Кропивницький район' },
    { id: 'novoukrainka',  label: 'Новоукраїнський район' },
    { id: 'oleksandriia',  label: 'Олександрійський район' },
  ],

  luhansk: [
    { id: 'alchevsk',      label: 'Алчевський район' },
    { id: 'dovzhansk',     label: 'Довжанський район' },
    { id: 'luhansk',       label: 'Луганський район' },
    { id: 'rovenky',       label: 'Ровеньківський район' },
    { id: 'sievierodonetsk', label: 'Сєвєродонецький район' },
    { id: 'starobilsk',    label: 'Старобільський район' },
    { id: 'shchastia',     label: 'Щастинський район' },
  ],

  lviv: [
    { id: 'horodok',       label: 'Городоцький район' },
    { id: 'drohobych',     label: 'Дрогобицький район' },
    { id: 'zolochiv',      label: 'Золочівський район' },
    { id: 'lviv',          label: 'Львівський район' },
    { id: 'sambir',        label: 'Самбірський район' },
    { id: 'stryi',         label: 'Стрийський район' },
    { id: 'chervonohrad',  label: 'Червоноградський район' },
    { id: 'yavoriv',       label: 'Яворівський район' },
  ],

  mykolaiv: [
    { id: 'bashtanka',     label: 'Баштанський район' },
    { id: 'voznesensk',    label: 'Вознесенський район' },
    { id: 'mykolaiv',      label: 'Миколаївський район' },
    { id: 'pervomaisk',    label: 'Первомайський район' },
  ],

  odesa: [
    { id: 'berezivka',     label: 'Березівський район' },
    { id: 'bilhorod_dnistrovskyi', label: 'Білгород-Дністровський район' },
    { id: 'bolhrad',       label: 'Болградський район' },
    { id: 'izmail',        label: 'Ізмаїльський район' },
    { id: 'odesa',         label: 'Одеський район' },
    { id: 'podilsk',       label: 'Подільський район' },
    { id: 'rozdilna',      label: 'Роздільнянський район' },
  ],

  poltava: [
    { id: 'horishni_plavni', label: 'Горішньоплавнівський район' },
    { id: 'kremenchuk',    label: 'Кременчуцький район' },
    { id: 'lubny',         label: 'Лубенський район' },
    { id: 'myrhorod',      label: 'Миргородський район' },
    { id: 'poltava',       label: 'Полтавський район' },
  ],

  rivne: [
    { id: 'varash',        label: 'Варашський район' },
    { id: 'dubno',         label: 'Дубенський район' },
    { id: 'rivne',         label: 'Рівненський район' },
    { id: 'sarne',         label: 'Сарненський район' },
  ],

  sumy: [
    { id: 'hlukhiv',       label: 'Глухівський район' },
    { id: 'konotop',       label: 'Конотопський район' },
    { id: 'okhtyrka',      label: 'Охтирський район' },
    { id: 'romny',         label: 'Роменський район' },
    { id: 'seredyna_buda', label: 'Середина-Будський район' },
    { id: 'sumy',          label: 'Сумський район' },
    { id: 'shostka',       label: 'Шосткинський район' },
  ],

  ternopil: [
    { id: 'chortkiv',      label: 'Чортківський район' },
    { id: 'kremenetsk',    label: 'Кременецький район' },
    { id: 'ternopil',      label: 'Тернопільський район' },
    { id: 'zbarazh',       label: 'Збаразький район' },
  ],

  kharkiv: [
    { id: 'bohodukhiv',    label: 'Богодухівський район' },
    { id: 'izium',         label: 'Ізюмський район' },
    { id: 'kharkiv',       label: 'Харківський район' },
    { id: 'krasnohrad',    label: 'Красноградський район' },
    { id: 'kupyansk',      label: 'Куп\'янський район' },
    { id: 'lozova',        label: 'Лозівський район' },
    { id: 'chuhuiv',       label: 'Чугуївський район' },
  ],

  kherson: [
    { id: 'berislav',      label: 'Бериславський район' },
    { id: 'henichevsk',    label: 'Генічеський район' },
    { id: 'kakhovka',      label: 'Каховський район' },
    { id: 'kherson',       label: 'Херсонський район' },
    { id: 'skadovsk',      label: 'Скадовський район' },
  ],

  khmelnytskyi: [
    { id: 'khmelnytskyi',  label: 'Хмельницький район' },
    { id: 'kamianets_podilskyi', label: 'Кам\'янець-Подільський район' },
    { id: 'shepetivka',    label: 'Шепетівський район' },
  ],

  cherkasy: [
    { id: 'cherkasy',      label: 'Черкаський район' },
    { id: 'chyhyryn',      label: 'Чигиринський район' },
    { id: 'zolotonosha',   label: 'Золотоніський район' },
    { id: 'uman',          label: 'Уманський район' },
  ],

  chernivtsi: [
    { id: 'vyzhnytsia',    label: 'Вижницький район' },
    { id: 'dnistrovsk',    label: 'Дністровський район' },
    { id: 'chernivtsi',    label: 'Чернівецький район' },
  ],

  chernihiv: [
    { id: 'chernihiv',     label: 'Чернігівський район' },
    { id: 'koriukivka',    label: 'Корюківський район' },
    { id: 'nizhyn',        label: 'Ніжинський район' },
    { id: 'novhorod_siverskyi', label: 'Новгород-Сіверський район' },
    { id: 'pryluky',       label: 'Прилуцький район' },
  ],
};
