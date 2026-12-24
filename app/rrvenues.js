/* rrradio · presets for places of business (no DOM: page, extension and Node). Needs rrgrow.js for the small stations.
   A venue is a day cut into parts. Every part is a mix of small stations (small station: share) and a sound gate, the same two
   things as a moment place in rrgrow.js. ru / en: names; want: what the owner is after; h: hours, "22-02" runs over midnight.
   No venue may play this from YouTube, Spotify or Apple Music: their terms are for private listening. The presets and the track base
   (catalog/) are made first, a source with a public performance licence is joined later by ISRC (see catalog/README.md). */
(function (root) {
  'use strict';
  const p = (h, mix, energy, bpm, inst) => ({ h, mix, gate: { energy, ...(bpm && { bpm }), ...(inst && { inst }) } });
  const V = [
    /* hotels */
    { id: 'hotel-lobby', group: 'hotel', ru: 'Отель: лобби', en: 'Hotel lobby', want: 'a calm arrival, a reason to sit down', parts: [
      p('06-11', { 'clock/courtyard': 3, 'clock/desk': 2, 'clock/garden': 2 }, [.08, .45], [60, 115]), p('11-18', { 'club/terrace': 2, 'global/tropic': 2, 'clock/film': 2, 'taste/smoke': 1 }, [.2, .6], [75, 118]), p('18-24', { 'taste/smoke': 3, 'taste/fusion': 2, 'club/mirror': 1, 'taste/loft': 1 }, [.3, .7], [80, 120]), p('00-06', { 'clock/archive': 3, 'clock/desk': 2 }, [0, .35])] },
    { id: 'hotel-lift', group: 'hotel', ru: 'Отель: лифт и коридоры', en: 'Hotel lift and corridors', want: 'thirty seconds that make sense without a beginning', parts: [
      p('00-24', { 'clock/film': 4, 'clock/courtyard': 2, 'clock/garden': 1 }, [.05, .45], [60, 120], .6)] },
    { id: 'hotel-breakfast', group: 'hotel', ru: 'Отель: завтрак', en: 'Hotel breakfast', want: 'awake, not loud, easy to talk over', parts: [
      p('06-12', { 'clock/courtyard': 3, 'global/tropic': 2, 'global/zinc': 2, 'clock/desk': 2 }, [.12, .5], [70, 120])] },
    { id: 'hotel-roof', group: 'hotel', ru: 'Отель: крыша и бассейн', en: 'Hotel rooftop and pool', want: 'afternoon into sunset, a second drink', parts: [
      p('11-17', { 'club/terrace': 3, 'global/malecon': 2, 'global/tropic': 2 }, [.3, .7], [80, 120]), p('17-24', { 'club/terrace': 2, 'club/kiosk': 3, 'club/jacks': 2, 'taste/melodic': 2 }, [.45, .85], [100, 125])] },
    { id: 'hotel-room', group: 'hotel', ru: 'Отель: номер перед сном', en: 'Hotel room at night', want: 'sleep in a strange bed', parts: [p('21-07', { 'clock/archive': 4, 'clock/dome': 2, 'clock/reading': 2 }, [0, .28], null, .7)] },
    { id: 'spa', group: 'care', ru: 'Спа и массаж', en: 'Spa and massage', want: 'an hour without a sharp edge', parts: [p('09-22', { 'clock/garden': 4, 'clock/archive': 2, 'clock/raga': 2, 'clock/oud': 1 }, [0, .35], null, .7)] },
    /* food and drink */
    { id: 'coffee', group: 'food', ru: 'Кофейня', en: 'Coffee shop', want: 'regulars, laptops, a queue in the morning', parts: [
      p('07-11', { 'tube/jangle': 2, 'taste/soul': 2, 'global/tropic': 2 }, [.3, .7], [85, 130]), p('11-17', { 'taste/lofi': 2, 'clock/film': 2, 'taste/loft': 2, 'tube/reeds': 1 }, [.15, .55], [70, 115]), p('17-21', { 'taste/smoke': 2, 'taste/velvet': 2, 'global/addis': 2 }, [.25, .65], [75, 115])] },
    { id: 'bistro', group: 'food', ru: 'Ресторан: обед и ужин', en: 'Restaurant', want: 'longer tables in the evening, faster ones at noon', parts: [
      p('12-16', { 'global/malecon': 2, 'global/tropic': 2, 'taste/soul': 2 }, [.35, .7], [90, 125]), p('18-24', { 'taste/fusion': 2, 'global/addis': 2, 'taste/velvet': 2, 'clock/desk': 2 }, [.15, .55], [65, 105])] },
    { id: 'kitchen-world', group: 'food', ru: 'Ресторан национальной кухни', en: 'Restaurant with one cuisine', want: 'the country on the menu; put its Global place in the mix', pick: 'global', parts: [p('12-24', { 'global/tehran': 1, 'global/caucasus': 1, 'global/plaza': 1, 'global/bosphorus': 1, 'global/mekong': 1 }, [.2, .75], [70, 130])] },
    { id: 'wine', group: 'food', ru: 'Винный бар', en: 'Wine bar', want: 'conversation, a better bottle', parts: [p('17-24', { 'clock/desk': 3, 'global/fado': 2, 'global/zinc': 2, 'clock/film': 2 }, [.08, .5], [60, 115])] },
    { id: 'cocktail', group: 'food', ru: 'Коктейльный бар', en: 'Cocktail bar', want: 'dark, warm, no hits', parts: [
      p('18-22', { 'taste/smoke': 3, 'taste/siding': 2, 'taste/loft': 2 }, [.25, .65], [70, 115]), p('22-03', { 'club/mirror': 3, 'club/jacks': 2, 'club/terrace': 2, 'global/lagos': 1 }, [.5, .85], [100, 124])] },
    { id: 'beer', group: 'food', ru: 'Пивной бар', en: 'Beer bar', want: 'loud tables, guitars', parts: [p('16-02', { 'tube/garage9': 2, 'tube/barge': 2, 'tube/college': 3, 'tube/flannel': 2 }, [.5, .95], [90, 170])] },
    { id: 'bakery', group: 'food', ru: 'Пекарня', en: 'Bakery', want: 'morning light, thirty seconds in the queue', parts: [p('07-20', { 'global/zinc': 2, 'tube/baroque': 2, 'clock/courtyard': 2, 'taste/soul': 1 }, [.2, .65], [80, 130])] },
    /* care */
    { id: 'barber', group: 'care', ru: 'Барбершоп', en: 'Barber shop', want: 'a chair for forty minutes and a talk', parts: [p('10-21', { 'taste/breaks': 3, 'taste/soul': 2, 'taste/turntable': 1, 'taste/siding': 2 }, [.4, .8], [75, 112])] },
    { id: 'hair', group: 'care', ru: 'Салон красоты', en: 'Hair salon', want: 'fresh, over the hair dryers, liked by every age', parts: [p('09-13', { 'taste/sugar': 2, 'taste/velvet': 2, 'club/terrace': 2 }, [.35, .7], [85, 120]), p('13-21', { 'club/mirror': 3, 'club/jacks': 2, 'taste/sugar': 2 }, [.5, .85], [100, 126])] },
    { id: 'nails', group: 'care', ru: 'Маникюр и косметолог', en: 'Nails and beauty', want: 'light, sitting still, small talk', parts: [p('09-21', { 'taste/velvet': 3, 'taste/smoke': 2, 'clock/courtyard': 1, 'taste/sugar': 2 }, [.2, .6], [70, 115])] },
    { id: 'clinic', group: 'care', ru: 'Стоматология и клиника', en: 'Dentist and clinic', want: 'less fear in the waiting room', parts: [p('08-20', { 'clock/courtyard': 3, 'clock/reading': 2, 'clock/garden': 2 }, [.03, .4], [55, 110], .5)] },
    { id: 'tattoo', group: 'care', ru: 'Тату-студия', en: 'Tattoo studio', want: 'a needle, three hours, nerves', parts: [p('11-21', { 'taste/smoke': 2, 'tube/quay': 2, 'taste/nightcar': 2, 'club/dungeon': 1 }, [.35, .85], [70, 130])] },
    /* culture and shops */
    { id: 'gallery', group: 'culture', ru: 'Галерея', en: 'Gallery', want: 'the sound of the room, never louder than the work', parts: [p('10-20', { 'cellar/rust': 2, 'clock/archive': 3, 'clock/micro': 2, 'cellar/patch': 2 }, [0, .35], null, .8)] },
    { id: 'opening', group: 'culture', ru: 'Галерея: вечер открытия', en: 'Gallery opening night', want: 'two hundred people and warm wine', parts: [p('18-23', { 'club/echo': 2, 'club/lens': 2, 'tube/motorik': 2, 'cellar/dynamo': 2 }, [.4, .8], [95, 128])] },
    { id: 'books', group: 'culture', ru: 'Книжный магазин', en: 'Bookshop', want: 'reading the first chapter standing up', parts: [p('10-21', { 'clock/reading': 3, 'clock/desk': 2, 'clock/stacks': 1, 'tube/boathouse': 2 }, [.03, .42], [55, 115])] },
    { id: 'boutique', group: 'shop', ru: 'Бутик одежды', en: 'Fashion boutique', want: 'an own face, not the chain next door', parts: [p('10-21', { 'club/silvercity': 2, 'club/mirror': 2, 'taste/loft': 2, 'tube/pier': 1 }, [.4, .8], [95, 124])] },
    { id: 'street', group: 'shop', ru: 'Кроссовки и стритвир', en: 'Sneakers and streetwear', want: 'people under 30, bass', parts: [p('10-21', { 'taste/breaks': 2, 'club/pressure': 2, 'club/overpass': 2, 'taste/trap': 2 }, [.5, .95], [85, 140])] },
    { id: 'interior', group: 'shop', ru: 'Мебель и шоурум', en: 'Furniture and showroom', want: 'slow walking, trying the sofa', parts: [p('10-20', { 'clock/film': 3, 'global/kissa': 2, 'club/terrace': 1, 'clock/garden': 1 }, [.12, .55], [70, 115])] },
    { id: 'flowers', group: 'shop', ru: 'Цветочный магазин', en: 'Flower shop', want: 'green, light, a little old', parts: [p('09-21', { 'tube/baroque': 2, 'global/kissa': 2, 'clock/courtyard': 3 }, [.12, .55], [70, 125])] },
    { id: 'grocery', group: 'shop', ru: 'Магазин у дома', en: 'Neighbourhood grocery', want: 'for everybody, no gaps', parts: [p('08-22', { 'taste/soul': 3, 'taste/sugar': 2, 'global/tropic': 2, 'tube/jangle': 1 }, [.35, .75], [85, 125])] },
    /* movement and work */
    { id: 'gym', group: 'move', ru: 'Тренажёрный зал', en: 'Gym', want: 'one more set', parts: [p('06-10', { 'club/wire': 2, 'club/jacks': 2, 'club/pressure': 2 }, [.6, .95], [118, 140]), p('10-23', { 'club/hangar': 3, 'club/press': 2, 'taste/trap': 2, 'club/pressure': 2 }, [.7, 1], [120, 178])] },
    { id: 'yoga', group: 'move', ru: 'Йога-студия', en: 'Yoga studio', want: 'breath, a class that ends lying down', parts: [p('07-22', { 'clock/garden': 3, 'clock/raga': 3, 'clock/archive': 2, 'taste/smoke': 1 }, [0, .4], null, .5)] },
    { id: 'cowork', group: 'work', ru: 'Коворкинг и офис', en: 'Coworking and office', want: 'covers the voices, asks for nothing', parts: [p('08-19', { 'clock/film': 2, 'club/echo': 2, 'taste/lofi': 2, 'clock/reading': 1, 'taste/loft': 1 }, [.12, .58], [70, 125], .6)] }
  ];
  const GROUPS = { hotel: 'Отели', food: 'Еда и напитки', care: 'Красота и здоровье', culture: 'Культура', shop: 'Магазины', move: 'Спорт', work: 'Работа' };
  const get = id => V.find(v => v.id === id) || null, span = h => { const [a, b] = h.split('-').map(Number); return b > a ? b - a : b + 24 - a };
  /* what plays at this hour: the part, or null while the venue is shut */
  const at = (id, hour) => { const v = get(id); return v && v.parts.find(q => { const [a, b] = q.h.split('-').map(Number); return b > a ? hour >= a && hour < b : hour >= a || hour < b }) || null };
  const API = { VENUES: V, GROUPS, get, at, span };
  if (typeof module === 'object' && module.exports) module.exports = API; else root.RRVenues = API;
})(typeof globalThis === 'object' ? globalThis : this);
