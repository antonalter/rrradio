/* rrradio · the curator's desk. Every small station's taste, changed here, plays in the shared air for everybody (radio/curate.py).
   The page itself knows nothing: names, tracks and figures come from the radio server and only with the owner's key. */
(() => {
  'use strict';
  const WORKER = 'https://rrradio-radio.rrradio.workers.dev', $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const mem = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch (e) { return null } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  const nf = n => Number(n).toLocaleString('ru-RU'), many = (n, a, b, c) => nf(n) + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c), len = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const tr = n => many(n, 'трек', 'трека', 'треков');
  const W = [[0, 'Выкл', 'cold'], [.5, 'Реже', ''], [1, 'Обычно', ''], [2, 'Чаще', 'hot']], DAY = [['morning', 'Утро'], ['afternoon', 'День'], ['evening', 'Вечер'], ['night', 'Ночь']];
  const pct = v => Math.round(v * 100) + '%';
  /* key: title, from, to, step, the histogram's span, how a value is said, the two ends */
  const R = {
    years: ['Годы', 1950, 2030, 1, [1950, 2030], v => v], bpm: ['Темп', 60, 200, 1, [60, 200], v => v + ' BPM'], energy: ['Энергия', 0, 1, .02, [0, 1], pct, 'тихо', 'мощно'],
    inst: ['Вокал или инструментал', 0, 1, .02, [0, 1], pct, 'поют', 'без слов'], dance: ['Танцевальность', 0, 1, .02, [0, 1], pct, 'слушать', 'танцевать'], sec: ['Длина', 60, 720, 5, [60, 720], len], fame: ['Известность артиста', 0, 9, 1, [0, 10], v => v, 'никто не знает', 'знают все']
  };
  const LIMIT = { years: [1900, 2100], bpm: [40, 220], sec: [60, 1200] };       // an end of the slider means "no border" for the server
  let BASE = '', KEY = (mem('rrd_adm') || {}).key || '', S = null, st = mem('rrc_st') || 'club', E = null, eq = '', busy = 0, draftT = 0, allArt = false, view = 'place', MINE = null, skew = 0;

  // ---- the server
  async function where() {
    if (BASE) return BASE;
    const own = new URLSearchParams(location.search).get('api'); if (own && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(own)) return BASE = own;
    try { const j = await fetch(WORKER + '/_where', { cache: 'no-store' }).then(r => r.json()); if (j.url) return BASE = j.url } catch (e) { }
    return WORKER
  }
  async function api(p, body) {
    let r; const o = { cache: 'no-store', headers: { 'X-Key': KEY, 'Content-Type': 'application/json' }, ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}) };
    try { r = await fetch(await where() + '/api/admin/curate' + p, o) } catch (e) { BASE = ''; throw new Error('Радио не отвечает. Проверь, что Mac включён.') }
    if (r.status === 401) { KEY = ''; gate('Ключ не подошёл.'); throw new Error('Ключ не подошёл') }
    const j = await r.json().catch(() => ({}));
    if (r.status === 404 && p === '') throw new Error('На радиосервере ещё нет админки станций.');
    if (!r.ok) throw Object.assign(new Error(r.status === 409 ? 'YouTube не даёт играть это видео в наших странах.' : r.status === 500 ? 'Не сохранилось: сервер не смог записать файл.' : r.status === 503 ? 'Админка на сервере выключена.' : 'Сервер не понял правку: ' + (j.error || r.status)), { code: r.status });
    return j
  }
  function gate(err) { $('#app').hidden = true; $('#gate').hidden = false; $('#gerr').textContent = err || ''; $('#gk').focus() }
  $('#gate').onsubmit = e => { e.preventDefault(); KEY = $('#gk').value.trim(); if (!KEY) return; keep('rrd_adm', { ...(mem('rrd_adm') || {}), key: KEY }); $('#gate').hidden = true; start() };
  let msgT; function say(t, undo, err) { const m = $('#msg'); m.innerHTML = `<span>${esc(t)}</span>${undo ? `<button data-undo="${undo}">Вернуть</button>` : ''}`; m.className = 'on' + (err ? ' err' : ''); clearTimeout(msgT); msgT = setTimeout(() => m.className = '', undo ? 6000 : 4000) }
  const oops = e => say(e.message, 0, true);
  async function load() {
    try { S = await api(''); skew = S.at - Date.now() / 1e3; if (!S.stations.some(s => s.id === st)) st = S.stations[0].id; $('#conn').textContent = S.saves ? (S.share ? 'Эфир идёт' : 'База выключена, играют только твои треки') : 'Правки не сохраняются: файл на сервере повреждён'; $('#conn').className = S.saves ? '' : 'bad'; $('#app').hidden = false; draw() }
    catch (e) { $('#conn').textContent = e.message; $('#conn').className = 'bad'; if (KEY) { $('#app').hidden = false; if (!S) $('#live').innerHTML = `<p>${esc(e.message)}</p>` } }
  }
  const cur = () => S.stations.find(s => s.id === st), place = id => S.stations.flatMap(s => s.places).find(p => p.id === id);

  // ---- the station
  const img = t => t.yt ? `https://i.ytimg.com/vi/${encodeURIComponent(t.yt)}/hqdefault.jpg` : `${BASE || WORKER}/api/cover/${encodeURIComponent(t.id)}`;
  const from = t => t.place ? (place(t.place) || {}).name || t.place : t.yt ? 'поставлено вручную' : 'твоя библиотека';
  function draw() { tabs(); live(); places() }
  function tabs() { const x = $('#tabs').scrollLeft; $('#tabs').innerHTML = S.stations.map(s => `<button data-st="${s.id}" aria-current="${s.id === st}">${esc(s.name)}</button>`).join(''); $('#tabs').scrollLeft = x }
  function live() {
    if (document.activeElement && document.activeElement.id === 'share') return;
    const s = cur(), n = s.now, sh = s.cur.share == null ? S.share : s.cur.share;
    $('#live').innerHTML = `<div class="now">${n ? `<img src="${esc(img(n))}" alt="" onerror="this.replaceWith(document.createElement('i'))"><div><h2>${esc(n.t)}</h2><p class="by">${esc(n.a)}</p><p class="mut sm">Сейчас в эфире, ${esc(from(n))}</p><div class="pr"><i></i></div></div>` : '<i></i><p>Станция молчит: нечего играть.</p>'}</div>
      <div><h3>Дальше</h3><ul class="q">${s.next.map(t => `<li>${line(t.a, t.t, from(t))}${t.place ? `<button class="x" data-open="${esc(t.place)}">Место</button>` : ''}<button class="x no" data-skip="${esc(t.id)}">Убрать</button></li>`).join('') || '<li class="mut">Очередь собирается</li>'}</ul></div>
      <div class="mix"><label><span>Новое из базы</span><input type="range" id="share" min="0" max="100" step="5" value="${Math.round(sh * 100)}" ${S.share ? '' : 'disabled'}><span class="num">${Math.round(sh * 100)}%</span></label><button class="gh" data-mine>Мои треки: ${nf(s.mine)}</button></div>`;
    tick()
  }
  const line = (a, t, sub) => `<div class="tx"><b>${esc(a)} · ${esc(t)}</b><span>${esc(sub)}</span></div>`;
  function tick() { const n = S && cur().now, i = $('.pr i'); if (i && n) i.style.transform = `scaleX(${Math.min(1, Math.max(0, (Date.now() / 1e3 + skew - n.started) / n.dur))})` }
  const seg = (w, id) => { const near = W.reduce((a, b) => Math.abs(b[0] - w) < Math.abs(a[0] - w) ? b : a); return `<div class="seg" role="group" aria-label="Как часто играет">${W.map(x => `<button data-w="${x[0]}" data-id="${esc(id)}" class="${x[2]}" aria-pressed="${x === near}">${x[1]}</button>`).join('')}</div>` };
  function places() {
    const s = cur(), q = $('#pq').value.trim().toLowerCase(), L = (q ? S.stations.flatMap(x => x.places) : s.places).filter(p => !q || (p.name + ' ' + p.line + ' ' + p.ru + ' ' + p.tags.join(' ')).toLowerCase().includes(q)).sort((a, b) => b.game - a.game);
    $('#ph').textContent = q ? 'Найдено: ' + L.length : 'Места: ' + s.places.length;
    $('#places').innerHTML = L.map(p => `<li class="${p.w ? '' : 'off'} ${E && E.id === p.id ? 'sel' : ''}"><button class="o" data-open="${esc(p.id)}"><b>${esc(p.name)}</b>${p.wide ? `<small class="num">${tr(p.wide)}</small>` : '<small class="z">пусто, добавь стиль или артиста</small>'}${p.game ? '<small>есть в игре</small>' : ''}${p.touched ? '<small class="t">настроено тобой</small>' : ''}<span>${esc(p.ru || p.line || p.tags.join(', '))}</span></button>${seg(p.w, p.id)}</li>`).join('') || '<li>Ничего не нашлось.</li>'
  }

  // ---- the profile of a place
  async function open(id) { view = 'place'; eq = ''; allArt = false; try { E = await api('/place?id=' + encodeURIComponent(id)) } catch (e) { return oops(e) } show(); profile(); places(); $('#ed').scrollTop = 0; $('#ed').focus({ preventScroll: true }) }
  function show() { $('#ed').hidden = false; document.body.classList.add('ed') }
  function close() { const id = E && E.id; E = MINE = null; $('#ed').hidden = true; document.body.classList.remove('ed'); if (S) places(); const b = id && $(`#places [data-open="${CSS.escape(id)}"]`); if (b) b.focus() }
  const state = (list, no, x) => (E.cur[list] || []).includes(x) ? 'y' : (E.cur[no] || []).includes(x) ? 'n' : '';
  const chip = (kind, x, n) => { const s = kind === 'style' ? state('yes', 'not', x) : state('more', 'no', x); return `<button data-${kind}="${esc(x)}" class="${s}" aria-label="${esc(x)}: ${s === 'y' ? 'чаще' : s === 'n' ? 'не ставить' : 'обычно'}">${esc(x)}${n ? `<small>${nf(n)}</small>` : ''}</button>` };
  const fitLine = () => { const n = E.wide; return `<p class="fit num ${n < 40 ? 'low' : ''}">В эфир проходит <b>${nf(n)}</b> ${E.own ? `(своих ${nf(E.fit)} из ${nf(E.own)})` : ''}${n < 40 ? '. Мало, треки будут повторяться' : ''}</p>` };
  function profile() {
    const p = place(E.id) || { name: E.cur.name || E.id, tags: [], ru: '', line: '' }, c = E.cur, A = E.artists, extraS = [...(c.yes || []), ...(c.not || [])].filter(x => !E.styles.some(s => s[0] === x)), extraA = [...(c.more || []), ...(c.no || [])].filter(x => !A.some(a => a[0] === x));
    $('#ed').innerHTML = `<div class="hd"><div><h2>${esc(p.name)}</h2><button class="gh" data-close>Закрыть</button></div>${fitLine()}</div>
      <section><p>${esc(p.ru || p.line)}</p><p class="mut">${esc(p.tags.join(', '))}</p><div class="row">${seg(c.w == null ? 1 : c.w, E.id)}</div>
        <div class="row ch" role="group" aria-label="Когда играет">${DAY.map(d => `<button data-day="${d[0]}" class="${(c.parts || DAY.map(x => x[0])).includes(d[0]) ? 'y' : ''}" aria-pressed="${(c.parts || DAY.map(x => x[0])).includes(d[0])}">${d[1]}</button>`).join('')}</div></section>
      <section><h3>Стили</h3><p class="mut">Нажми раз: чаще. Два: не ставить. Три: как было.</p><div class="ch">${extraS.map(x => chip('style', x)).join('')}${E.styles.map(s => chip('style', s[0], s[1])).join('')}</div>
        <form class="row" data-f="style"><input type="text" list="sty" placeholder="Добавить стиль из всей базы" aria-label="Стиль"><button class="gh">Добавить</button></form></section>
      <section><h3>Артисты</h3><p class="mut">Работает так же. Добавленный артист приходит из всей базы.</p><div class="ch">${extraA.map(x => chip('artist', x)).join('')}${(allArt ? A : A.slice(0, 30)).map(a => chip('artist', a[0], a[1])).join('')}</div>
        ${A.length > 30 && !allArt ? '<div class="row"><button class="gh" data-allart>Показать ещё</button></div>' : ''}<form class="row" data-f="artist"><input type="text" placeholder="Имя артиста" aria-label="Артист"><button class="gh">Добавить</button></form></section>
      <section><h3>Звук и время</h3><p class="mut">Тяни края. Столбики показывают, сколько там треков. Звук измерен у ${nf(E.measured)} из ${nf(E.of)}.</p>${Object.keys(R).map(range).join('')}
        <label class="ck"><input type="checkbox" id="unk" ${c.unk ? 'checked' : ''}>Пускать и треки без замера звука</label></section>
      <section><h3>Треки</h3><p class="mut" id="tsub"></p><input type="search" id="eq" placeholder="Найти артиста или трек" aria-label="Найти трек" value="${esc(eq)}"><ul class="tr" id="etr"></ul>
        <form class="row" data-f="link"><input type="text" placeholder="Ссылка на YouTube" aria-label="Ссылка на YouTube"><button class="gh">Добавить трек</button></form></section>
      <section><h3>Заметка</h3><p class="mut">Идея места, что искать дальше. Видна только тебе.</p><textarea id="note" aria-label="Заметка">${esc(c.note || '')}</textarea>
        <div class="row"><button class="gh" data-reset>Сбросить все правки места</button></div></section>`;
    if (!$('#sty')) { const d = document.createElement('datalist'); d.id = 'sty'; d.innerHTML = S.styles.map(x => `<option value="${esc(x)}">`).join(''); document.body.append(d) }
    tracks()
  }
  const at = k => { const r = R[k], v = E.cur[k]; return v ? [Math.max(r[1], v[0]), Math.min(r[2], v[1])] : [r[1], r[2]] };
  function range(k) {
    const r = R[k], [a, b] = at(k), H = E.hist[k], m = Math.max(1, ...H);
    return `<div class="rg" data-r="${k}"><div class="t"><b style="font-weight:400">${r[0]}</b><span class="num"></span></div><div class="hi" aria-hidden="true">${H.map(n => `<i style="height:${Math.round(Math.sqrt(n / m) * 100)}%"></i>`).join('')}</div>
      <div class="dr">${[a, b].map((v, i) => `<input type="range" min="${r[1]}" max="${r[2]}" step="${r[3]}" value="${v}" aria-label="${r[0]}, ${i ? 'до' : 'от'}">`).join('')}</div>${r[6] ? `<div class="t sm"><span>${r[6]}</span><span>${r[7]}</span></div>` : ''}</div>`
  }
  function paint(el) {
    const k = el.dataset.r, r = R[k], [a, b] = [...el.querySelectorAll('input')].map(i => +i.value), full = a <= r[1] && b >= r[2], t = el.querySelector('.t .num'), B = [...el.querySelectorAll('.hi i')], [lo, hi] = r[4], w = (hi - lo) / B.length;
    t.textContent = full ? 'любые' : `${r[5](a)} – ${r[5](b)}`; t.className = 'num' + (full ? '' : ' set'); B.forEach((x, i) => x.classList.toggle('in', lo + (i + 1) * w > a && lo + i * w < b + (k === 'fame' || k === 'years' ? .5 : 0)))
  }
  function tracks() {
    $$('.rg').forEach(paint); const hand = new Set((E.cur.add || []).map(a => a.v));
    $('#tsub').textContent = eq ? `Найдено: ${E.tracks.length}` : 'Случайные из тех, что проходят. Убранный трек сюда не вернётся.';
    const li = (t, inn) => `<li class="${inn ? '' : 'dim'}"><button class="p" data-play="${esc(t.v)}" aria-label="Послушать ${esc(t.a)}, ${esc(t.t)}"></button>${line(t.a, t.t, [t.y || '', (t.st || []).slice(0, 2).join(', '), t.snd ? Math.round(t.snd[0]) + ' BPM' : '', hand.has(t.v) ? 'добавлен тобой' : inn ? '' : 'не проходит'].filter(Boolean).join(', '))}<button class="x" data-next="${esc(t.v)}">Следующим</button>${inn ? `<button class="x no" data-off="${esc(t.v)}">Убрать</button>` : `<button class="x" data-back="${esc(t.v)}">Вернуть</button>`}</li>`;
    const shown = new Set(E.tracks.map(t => t.v)), add = eq ? [] : (E.cur.add || []).filter(a => !shown.has(a.v)), off = eq ? [] : E.off.filter(t => !shown.has(t.v));
    $('#etr').innerHTML = [...add.map(t => li(t, !(E.cur.off || []).includes(t.v))), ...E.tracks.map(t => li(t, t.in)), ...off.map(t => li(t, false))].join('') || '<li class="mut">Ничего не нашлось.</li>'
  }
  /* a change goes on the air at once; the answer brings the new figures. Changes to one place leave in order, one after another */
  let chain = Promise.resolve();
  function save(id, set, note, redraw = true) {
    return chain = chain.then(async () => {
      const r = await api('', { id, set, q: E && E.id === id ? eq : '' }); if (r.place && E && E.id === id && view === 'place') { E = r.place; if (redraw) redrawEd(); else { $('#ed .fit').outerHTML = fitLine(); tracks() } }
      await load(); const top = S.log[0]; if (note) say(note, top && top.n === r.rev && !top.undo ? r.rev : 0); return r
    }).catch(oops)
  }
  function redrawEd() { const y = $('#ed').scrollTop, a = document.activeElement, sel = a && a.dataset && ['style', 'artist', 'day', 'w'].map(k => a.dataset[k] && `#ed [data-${k}="${CSS.escape(a.dataset[k])}"]`).find(Boolean); profile(); $('#ed').scrollTop = y; const b = sel && $(sel); if (b) b.focus({ preventScroll: true }) }
  const cycle = (x, yes, no) => { const Y = (E.cur[yes] || []).filter(a => a !== x), N = (E.cur[no] || []).filter(a => a !== x), s = state(yes, no, x); if (s === '') Y.push(x); else if (s === 'y') N.push(x); return { [yes]: Y, [no]: N } };

  // ---- his own tracks and the list of changes, in the same panel
  async function mine(q = '') { try { MINE = await api(`/mine?id=${st}&q=${encodeURIComponent(q)}`) } catch (e) { return oops(e) } view = 'mine'; E = null; show();
    const s = cur(); if (!$('#mq')) $('#ed').innerHTML = `<div class="hd"><div><h2>Мои треки: ${esc(s.name)}</h2><button class="gh" data-close>Закрыть</button></div><p class="mut">Снять со станции можно в любой момент вернуть. Файл остаётся в библиотеке.</p></div><section><input type="search" id="mq" placeholder="Найти артиста или трек" aria-label="Найти трек"><ul class="tr" id="mtr"></ul></section>`;
    $('#mtr').innerHTML = MINE.tracks.map(t => `<li class="${t.off ? 'dim' : ''}">${line(t.a, t.t, [len(t.sec), t.r ? 'оценка ' + t.r : ''].filter(Boolean).join(', '))}${t.off ? `<button class="x" data-mon="${esc(t.id)}">Вернуть</button>` : `<button class="x" data-mnext="${esc(t.id)}">Следующим</button><button class="x no" data-moff="${esc(t.id)}">Снять</button>`}</li>`).join('') + (MINE.count > MINE.tracks.length ? `<li class="mut">Показаны первые ${MINE.tracks.length} из ${nf(MINE.count)}, остальные через поиск.</li>` : '') || '<li class="mut">Ничего не нашлось.</li>'; places() }
  const F = { w: 'частота', parts: 'время дня', more: 'артисты чаще', no: 'артисты убраны', yes: 'стили чаще', not: 'стили убраны', years: 'годы', bpm: 'темп', energy: 'энергия', inst: 'вокал', dance: 'танцевальность', sec: 'длина', fame: 'известность', unk: 'треки без замера', add: 'добавленные треки', off: 'убранные треки', note: 'заметка', share: 'доля новой музыки', name: 'название', line: 'описание', new: 'новое место' };
  function log() { view = 'log'; E = null; show(); $('#ed').innerHTML = `<div class="hd"><div><h2>Изменения</h2><button class="gh" data-close>Закрыть</button></div></div><ul class="tr">${S.log.map(e => `<li>${line((place(e.id) || S.stations.find(s => s.id === e.id) || { name: e.id }).name, Object.keys(e.now).map(k => F[k] || k).join(', ') + (e.undo ? ', возврат' : ''), new Date(e.at * 1e3).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))}<button class="x" data-undo="${e.n}">Вернуть</button></li>`).join('') || '<li class="mut">Правок ещё не было.</li>'}</ul>`; places() }
  function fresh() { view = 'new'; E = null; show(); $('#ed').innerHTML = `<div class="hd"><div><h2>Новое место</h2><button class="gh" data-close>Закрыть</button></div><p class="mut">Станция: ${esc(cur().name)}. Начни со стиля или артиста, остальное настроишь дальше.</p></div><section><form data-f="new" style="display:grid;gap:12px"><input type="text" name="n" maxlength="40" required placeholder="Название" aria-label="Название"><input type="text" name="s" list="sty" placeholder="Стиль, например Dub Techno" aria-label="Стиль"><input type="text" name="a" placeholder="Артист" aria-label="Артист"><button class="go">Создать</button></form></section>`; if (!$('#sty')) { const d = document.createElement('datalist'); d.id = 'sty'; d.innerHTML = S.styles.map(x => `<option value="${esc(x)}">`).join(''); document.body.append(d) } $('#ed input').focus() }

  // ---- hands
  const pick = v => (E.tracks.concat(E.off, E.cur.add || [])).find(t => t.v === v);
  const style = x => S.styles.find(s => s.toLowerCase() === x.trim().toLowerCase());
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.type === 'submit' && b.form) return; const d = b.dataset;
    if (d.st) { st = d.st; keep('rrc_st', st); $('#pq').value = ''; close(); draw(); scrollTo(0, 0) }
    else if (d.w != null) save(d.id, { w: +d.w }, `${(place(d.id) || {}).name}: ${W.find(w => w[0] === +d.w)[1].toLowerCase()}`);
    else if (d.open) open(d.open);
    else if ('close' in d) close();
    else if (d.undo) { try { await api('/undo', { n: +d.undo }); await load(); if (view === 'log' && !$('#ed').hidden) log(); else if (E) { E = await api('/place?id=' + encodeURIComponent(E.id)); redrawEd() } else if (MINE) mine(($('#mq') || {}).value); say('Вернул как было') } catch (x) { oops(x) } }
    else if (d.style) save(E.id, cycle(d.style, 'yes', 'not'), 'Стиль изменён');
    else if (d.artist) save(E.id, cycle(d.artist, 'more', 'no'), 'Артист изменён');
    else if (d.day) { const all = DAY.map(x => x[0]), c = E.cur.parts || all, n = c.includes(d.day) ? c.filter(x => x !== d.day) : [...c, d.day]; if (n.length) save(E.id, { parts: n }, 'Время дня изменено'); else say('Чтобы место молчало, выбери «Выкл»') }
    else if ('allart' in d) { allArt = true; redrawEd() }
    else if (d.play) { $('#pv').hidden = false; $('#pvf').innerHTML = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(d.play)}?autoplay=1&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture" title="YouTube" referrerpolicy="strict-origin-when-cross-origin"></iframe>` }
    else if (b.id === 'pvx') { $('#pv').hidden = true; $('#pvf').innerHTML = '' }
    else if (d.off) save(E.id, { off: [...(E.cur.off || []), d.off] }, 'Трек убран');
    else if (d.back) { const c = E.cur; if ((c.off || []).includes(d.back)) save(E.id, { off: c.off.filter(v => v !== d.back) }, 'Трек вернулся'); else { const t = pick(d.back); save(E.id, { add: [...(c.add || []), { v: t.v, a: t.a, t: t.t, sec: t.sec }] }, 'Трек добавлен в обход границ') } }
    else if (d.next || d.mnext) { b.disabled = true; try { const s = d.next ? E.id.split('/')[0] : st; await api('/next', d.next ? { st: s, v: d.next, place: E.id } : { st: s, id: d.mnext }); say('Прозвучит следующим для всех') } catch (x) { oops(x) } b.disabled = false; load() }
    else if (d.skip) { const t = cur().next.find(x => x.id === d.skip); if (t.yt && t.place) { try { const p = await api('/place?id=' + encodeURIComponent(t.place)); await save(t.place, { off: [...(p.cur.off || []), t.yt] }, 'Трек убран') } catch (x) { oops(x) } } else save(st, { off: [...(cur().cur.off || []), t.id] }, 'Трек снят со станции') }
    else if ('mine' in d) { $('#ed').innerHTML = ''; mine() }
    else if (d.moff) { await save(st, { off: [...(cur().cur.off || []), d.moff] }, 'Трек снят со станции'); mine($('#mq').value) }
    else if (d.mon) { const c = cur().cur; if ((c.off || []).includes(d.mon)) { await save(st, { off: c.off.filter(x => x !== d.mon) }, 'Трек вернулся'); mine($('#mq').value) } }
    else if ('reset' in d) { const keepIt = ['new', 'name', 'line', 'note'], set = {}; for (const k in E.cur) if (!keepIt.includes(k)) set[k] = null; if (Object.keys(set).length) save(E.id, set, 'Место снова как было'); else say('Здесь ещё нет правок') }
    else if (b.id === 'logb') log(); else if (b.id === 'newp') fresh()
  });
  document.addEventListener('submit', async e => {
    const k = e.target.dataset.f; if (!k) return; e.preventDefault(); const i = e.target.querySelector('input'), x = i.value.trim(); if (!x) return;
    if (k === 'style') { const s = style(x); if (!s) return say('Такого стиля в базе нет, выбери из списка', 0, true); save(E.id, { yes: [...(E.cur.yes || []).filter(a => a !== s), s] }, `Добавлен стиль ${s}`) }
    if (k === 'artist') { try { const n = E.wide, r = await save(E.id, { more: [...(E.cur.more || []).filter(a => a !== x), x] }); if (r) say(r.place.groups.some(g => g[0] === 'more') && r.place.wide >= n ? `${x}: добавлен` : `${x}: в базе такого артиста не нашлось, добавь трек ссылкой`, S.log[0].n) } catch (y) { oops(y) } }
    if (k === 'link') { const B = e.target.querySelector('button'); B.disabled = true; try { const t = await api('/video', { url: x }); if (t.ok === false) say('YouTube не даёт играть это видео в наших странах', 0, true); else await save(E.id, { add: [...(E.cur.add || []).filter(a => a.v !== t.v), { v: t.v, a: t.a, t: t.t, sec: t.sec }] }, `${t.a} · ${t.t}: добавлен`) } catch (y) { say(y.code === 400 ? 'Это не похоже на ссылку YouTube' : y.message, 0, true) } B.disabled = false }
    if (k === 'new') { const f = e.target.elements, s = f.s.value.trim() && style(f.s.value), a = f.a.value.trim(); if (f.s.value.trim() && !s) return say('Такого стиля в базе нет, выбери из списка', 0, true); if (!s && !a) return say('Нужен стиль или артист', 0, true);
      const id = `${st}/my-${Date.now().toString(36)}`, r = await save(id, { new: true, name: x, ...(s ? { yes: [s] } : {}), ...(a ? { more: [a] } : {}) }, `${x}: место в эфире`); if (r) open(id) }
  });
  let qT; document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'share') t.nextElementSibling.textContent = t.value + '%';
    if (t.id === 'pq') places();
    if (t.id === 'mq') { clearTimeout(qT); qT = setTimeout(() => mine(t.value), 250) }
    if (t.id === 'eq') { clearTimeout(qT); qT = setTimeout(async () => { eq = t.value.trim(); const id = E.id; try { const r = await api(`/place?id=${encodeURIComponent(id)}&q=${encodeURIComponent(eq)}`); if (E && E.id === id && eq === t.value.trim()) { E = r; tracks() } } catch (x) { oops(x) } }, 250) }
    const g = t.closest('.rg'); if (g) { const [a, b] = g.querySelectorAll('input'); if (+a.value > +b.value) { if (t === a) a.value = b.value; else b.value = a.value } paint(g);
      clearTimeout(draftT); draftT = setTimeout(async () => { const n = ++busy, id = E.id; try { const r = await api('/try', { id, set: { [g.dataset.r]: value(g) } }); if (n === busy && E && E.id === id) { const f = $('#ed .fit'), old = E; E = r; f.outerHTML = fitLine(); E = old } } catch (x) { } }, 120) }
  });
  const value = g => { const k = g.dataset.r, r = R[k], L = LIMIT[k] || [r[1], r[2]], [a, b] = [...g.querySelectorAll('input')].map(i => +i.value); return [a <= r[1] ? L[0] : a, b >= r[2] ? L[1] : b] };
  document.addEventListener('change', e => {
    const t = e.target, g = t.closest('.rg');
    if (g) { clearTimeout(draftT); busy++; save(E.id, { [g.dataset.r]: value(g) }, R[g.dataset.r][0] + ': в эфире', false) }
    if (t.id === 'share') { t.blur(); save(st, { share: +t.value / 100 }, 'Доля новой музыки изменена') }
    if (t.id === 'unk') save(E.id, { unk: t.checked }, 'Сохранено', false);
    if (t.id === 'note') save(E.id, { note: t.value }, 'Заметка сохранена', false)
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#ed').hidden) close() });
  setInterval(() => { if (!document.hidden && S && KEY) load() }, 10000); setInterval(tick, 1000);
  async function start() { await load(); if (S) document.title = 'rrradio · админка станций' }
  KEY ? start() : gate()
})();
