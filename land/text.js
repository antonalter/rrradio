/* All words: Russian and English here, the other languages in text/<code>.js. Facts: STATIONS.md (share of new per depth),
   release_v1/focus_v1 (what needs a key). {start} {month} {year} {life} {found} are filled from pricing.js by country. */
window.WORDS = {
ru: {
  nav: { start: 'Начало', depth: 'Глубина', try: 'Попробовать', city: 'Город', where: 'Где слушать', price: 'Цена' },
  title: 'rrradio · музыка, которую вы ещё не знаете', lang: 'Язык', map: 'Карта', close: 'Закрыть', sound: 'Звук', soundOn: 'Это синтезатор для примера, не эфир', look: 'Цвет', looks: { black: 'Чёрный', light: 'Светлый', contrast: 'Контраст', bright: 'Яркий' }, flat: 'Открыть простой страницей', deep: 'Вернуться в сеть', back: 'Назад', next: 'Дальше',
  hintK: 'по линии', hintD: 'вглубь', hintE: 'вся карта', hintT: 'Листайте или нажмите на узел',
  start: { h: 'Музыка, которую вы ещё не знаете', p: 'Радио, которое ищет то, что вы вряд ли слышали, но, скорее всего, полюбите.', a: 'Слушать бесплатно', b: 'Как это работает' },
  depth: { h: 'Как далеко поедем?', lv: [['Core', 'Рядом с тем, что вы любите.', 'Новое: примерно каждый третий трек'], ['Orbit', 'Соседи ваших артистов.', 'Нового больше половины'], ['Drift', 'Два шага в сторону.', 'Новое: примерно четыре трека из пяти'], ['Void', 'Дальше всего от знакомого. Открывается ключом Deepot.', 'Почти всё новое']], lab: 'Глубина поиска' },
  learn: { n: 'Чему оно учится', h: 'Три ваших ответа', li: [['Сердце', 'весит больше всего'], ['Быстрый пропуск', 'ясное «нет»'], ['Дослушали', 'тихое «да»']] },
  taste: { n: 'Где хранится вкус', h: 'Вкус остаётся у вас', p: 'Он лежит в вашем браузере. Без аккаунта, без слежки. Стереть можно в любой момент.' },
  try: { h: 'Попробуйте', skip: 'Пропустить урок', again: 'Ещё раз', sample: 'Демо: треки и артисты придуманы', st: [
    ['Включите', 'Большая кнопка.', 'Space'], ['Не зацепило? Дальше', 'Чем раньше пропуск, тем яснее ответ.', 'N'], ['Нравится? Сердце', 'Радио начнёт копать вокруг этого артиста.', 'L'],
    ['Настроение не то? Волна', 'Сменит настроение, вкус не тронет.', 'M'], ['Хочется неизвестного? Глубина', 'Чем правее, тем дальше от знакомого.', ']'], ['Обложки в тоннеле это очередь', 'Нажмите на любую.', ''],
    ['Выйдите на станцию', 'У каждой есть своё место.', ''], ['Вот и всё', 'Остальные кнопки найдутся сами.', '']],
    b: { lk: 'Нравится', bn: 'Никогда этого артиста', pv: 'Назад', pp: 'Играть или пауза', nx: 'Дальше', vb: 'Не то настроение', fc: 'Фокус: держаться этого трека', fl: 'Не та станция' }, inside: 'Выйти на станцию', outside: 'На платформу',
    say: { lk: 'Запомнили. Копаем вокруг этого артиста', bn: 'Этого артиста больше не будет', vb: 'Другое настроение, вкус тот же', fc: 'Фокус держит радио вокруг трека. Открывается ключом Deepot', fl: 'Спасибо, проверим станцию', void: 'Void открывается ключом Deepot' } },
  city: { h: 'Семь станций, одна линия', dance: 'Здесь танцуют', danceK: 'удерживайте', danceT: 'удерживайте картинку', st: {
    fresh: ['Arrivals', 'Всё, что вышло за последние месяцы.'], tube: ['Lakefield', 'Психоделия, фолк и гитары у воды.'], global: ['Global', 'Весь мир в двух остановках.'], club: ['Union Sq', 'Только танцевальная музыка.'], clock: ['Library', 'Тихая волна, чтобы работать и читать.'], cellar: ['Powerhouse', 'Тёмное, тяжёлое, экспериментальное.'], taste: ['Deepot', 'Сюда сходится всё, что вы сохранили.'] } },
  where: { h: 'Где слушать', lab: 'Устройство', o: { phone: ['Телефон', 'Общий эфир в Telegram или в браузере.', 'Открыть в Telegram'], laptop: ['Компьютер', 'Своё радио в Chrome, с управлением.', 'Скачать расширение'], platform: ['На платформе', 'Так афиша выглядит в самом городе.', ''] } },
  install: { n: 'Поставить за две минуты', h: 'Четыре шага', li: [['Скачайте', 'и распакуйте архив'], ['Откройте', 'chrome://extensions и включите режим разработчика'], ['Загрузите', 'распакованную папку'], ['Нажмите', 'значок rrradio']] },
  price: { h: 'Слушать можно всегда бесплатно', free: ['Радио', '0 €', 'Эфир, своё радио, семь станций'], paid: ['Deepot', '{start}', 'За первые три месяца, потом от {month} в месяц'], note: 'Ключ Deepot пока нельзя купить: продажи ещё не открыты.', a: 'Начать бесплатно' },
  incl: { n: 'Что входит', h: 'Музыка бесплатно, инструменты по ключу', a: 'Бесплатно', b: 'С ключом Deepot', al: ['Семь станций и эфир', 'Глубина Core, Orbit, Drift', 'Сердце, пропуск, «никогда»', 'Смена настроения: 3 раза в день'], bl: ['Void, самая дальняя глубина', 'Фокус вокруг одного трека', 'Смена настроения без счёта', 'Жанры и теги вручную'] },
  year: { n: 'Год и навсегда', h: 'Можно реже платить', li: [['{year}', 'за год'], ['{life}', 'один раз и навсегда'], ['{found}', 'навсегда для первых ста']], p: 'Цена за год зависит от страны. Продажи ещё не открыты.' },
  music: { n: 'Откуда музыка', h: 'Музыка играет через YouTube', p: 'Обычный плеер YouTube, со своей рекламой. Мы музыку не продаём. Ключ открывает инструменты, а не песни.' },
  vow: { n: 'Обещания', h: 'Что не изменится', li: [['Без рекламы от нас', 'нигде и никогда'], ['Бесплатное', 'останется бесплатным'], ['Уйти', 'можно в один шаг']] },
  about: { n: 'О проекте', h: 'Всё остальное', lk: ['Эфир в браузере', 'Телеграм', 'Расширение для Chrome', 'Страница /radio/', 'Прежняя главная', 'Условия', 'Приватность', 'Правовая информация'], p: 'Сайт помнит язык и цвет в вашем браузере. Без слежки и рекламных cookie.' },
  shared: { n: 'Станция друга', h: 'Вам прислали станцию', of: 'Станция: {n}', on: 'Построена на: {a}', tags: 'Поднятые теги: {t}', a: 'Скачать расширение' },
  foot: 'Независимый проект, не связан с YouTube, Spotify и Apple.'
},
en: {
  nav: { start: 'Start', depth: 'Depth', try: 'Try it', city: 'City', where: 'Where', price: 'Price' },
  title: 'rrradio · music you don’t know yet', lang: 'Language', map: 'Map', close: 'Close', sound: 'Sound', soundOn: 'A sample synth, not the live air', look: 'Colour', looks: { black: 'Black', light: 'Light', contrast: 'Contrast', bright: 'Bright' }, flat: 'Open as a plain page', deep: 'Back to the network', back: 'Back', next: 'Next',
  hintK: 'along the line', hintD: 'go deeper', hintE: 'whole map', hintT: 'Swipe, or tap a node',
  start: { h: 'Music you don’t know yet', p: 'A radio that looks for what you probably haven’t heard and will probably love.', a: 'Listen free', b: 'How it works' },
  depth: { h: 'How far shall we go?', lv: [['Core', 'Close to what you love.', 'About one track in three is new'], ['Orbit', 'The neighbours of your artists.', 'More than half is new'], ['Drift', 'Two steps to the side.', 'About four tracks in five are new'], ['Void', 'Farthest from anything you know. Opens with a Deepot key.', 'Almost everything is new']], lab: 'Search depth' },
  learn: { n: 'What it learns from', h: 'Three answers you give', li: [['A heart', 'counts most'], ['A quick skip', 'is a clear no'], ['Heard to the end', 'is a quiet yes']] },
  taste: { n: 'Where your taste lives', h: 'Your taste stays with you', p: 'It is kept in your browser. No account, no tracking. Delete it whenever you like.' },
  try: { h: 'Try it', skip: 'Skip the lesson', again: 'Once more', sample: 'Demo: tracks and artists are invented', st: [
    ['Press play', 'The big button.', 'Space'], ['Not for you? Next', 'The sooner you skip, the clearer the answer.', 'N'], ['Love it? Heart', 'The radio starts digging around this artist.', 'L'],
    ['Wrong mood? The wave', 'Changes the mood, leaves your taste alone.', 'M'], ['Want the unknown? Depth', 'Farther right is farther from home.', ']'], ['The covers in the tunnel are the queue', 'Press any of them.', ''],
    ['Step out at the station', 'Each one has its own place.', ''], ['That’s all', 'You’ll find the other buttons by yourself.', '']],
    b: { lk: 'Love it', bn: 'Never this artist', pv: 'Back', pp: 'Play or pause', nx: 'Next', vb: 'Not the vibe', fc: 'Focus: stay with this track', fl: 'Wrong station' }, inside: 'Go inside', outside: 'To the platform',
    say: { lk: 'Noted. Digging around this artist', bn: 'You won’t hear this artist again', vb: 'Another mood, the same taste', fc: 'Focus keeps the radio around this track. It opens with a Deepot key', fl: 'Thank you, we’ll check the station', void: 'Void opens with a Deepot key' } },
  city: { h: 'Seven stations, one line', dance: 'People dance here', danceK: 'hold', danceT: 'hold the picture', st: {
    fresh: ['Arrivals', 'Everything that came out in the last months.'], tube: ['Lakefield', 'Psych, folk and guitars by the water.'], global: ['Global', 'The whole world, two stops apart.'], club: ['Union Sq', 'Dance music only.'], clock: ['Library', 'A quiet wave for work and reading.'], cellar: ['Powerhouse', 'Dark, heavy, experimental.'], taste: ['Deepot', 'Whatever you keep ends up here.'] } },
  where: { h: 'Where to listen', lab: 'Device', o: { phone: ['Phone', 'The shared live air, in Telegram or a browser.', 'Open in Telegram'], laptop: ['Computer', 'Your own radio in Chrome, with controls.', 'Download the extension'], platform: ['On the platform', 'How the poster looks in the city itself.', ''] } },
  install: { n: 'Set up in two minutes', h: 'Four steps', li: [['Download', 'and unzip the file'], ['Open', 'chrome://extensions and turn on Developer mode'], ['Load', 'the unzipped folder'], ['Press', 'the rrradio icon']] },
  price: { h: 'Listening is always free', free: ['Radio', '€0', 'Live air, your own radio, seven stations'], paid: ['Deepot', '{start}', 'For your first three months, then from {month} a month'], note: 'You can’t buy a Deepot key yet: sales are not open.', a: 'Start free' },
  incl: { n: 'What you get', h: 'Music is free, the tools take a key', a: 'Free', b: 'With a Deepot key', al: ['Seven stations and the live air', 'Depth: Core, Orbit, Drift', 'Heart, skip, never', 'Change of mood: 3 a day'], bl: ['Void, the farthest depth', 'Focus around one track', 'Change of mood, no limit', 'Genres and tags by hand'] },
  year: { n: 'Year and for life', h: 'Pay less often', li: [['{year}', 'for a year'], ['{life}', 'once, for life'], ['{found}', 'for life, first hundred people']], p: 'The yearly price depends on the country. Sales are not open yet.' },
  music: { n: 'Where the music is from', h: 'Music plays through YouTube', p: 'The ordinary YouTube player, with its own ads. We don’t sell music. A key opens tools, not songs.' },
  vow: { n: 'Promises', h: 'What won’t change', li: [['No ads from us', 'anywhere, ever'], ['What is free', 'stays free'], ['Leaving', 'takes one step']] },
  about: { n: 'About', h: 'Everything else', lk: ['Live air in the browser', 'Telegram', 'Chrome extension', 'The /radio/ page', 'The previous home page', 'Terms', 'Privacy', 'Legal notice'], p: 'This site remembers your language and colour in your browser. No tracking, no ad cookies.' },
  shared: { n: 'A friend’s station', h: 'A station was shared with you', of: 'Station: {n}', on: 'Built on: {a}', tags: 'Lifted tags: {t}', a: 'Download the extension' },
  foot: 'An independent project, not affiliated with YouTube, Spotify or Apple.'
} };
