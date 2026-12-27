/* rrradio · listening booth · 27.12.2026
   Every station's shelf (game/tracks.json and game/more.json), 30 seconds a record, from Apple's public Search API.
   No account and no key: the Search API gives each song's 30-second preview and its page on Apple Music.

   Apple's rules for these previews (performance-partners.apple.com/search-api, read 27.12.2026), kept here:
   - they promote the record on Apple's store, not entertainment of their own: one record at a time, started by a tap,
     never one after another by itself, never under the game or its pictures (App Review 5.2.5 says the same: not as a
     game's soundtrack). So this page is a shelf, not a radio, and the game does not use it.
   - each preview sits next to Apple's badge, which links to the record's own page on Apple Music.
   - "provided courtesy of iTunes" is said (the footer), and no other service is offered next to a preview
     (YouTube only where Apple has no record).
   - the sound is streamed from Apple, never downloaded, saved or cached; only the search answers are kept on the device.
   - about 20 searches a minute: one search per tap, spaced, and the answers kept.
   BOOTH.at: an Apple affiliate token (Performance Partners) once Anton has one; empty until then. */
'use strict';
(function () {
  const BOOTH = Object.assign({ at: '' }, window.BOOTH_CFG || {});
  const $ = s => document.querySelector(s);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e };

  /* ---------- names (the same rules as game/players.js) ---------- */
  const nm = s => String(s || '').toLowerCase().replace(/[([].*?[)\]]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const first = a => String(a || '').split(/,\s|\s&\s|\sfeat\.?\s|\sx\s/i)[0];
  const artistOk = (have, want) => { const h = nm(have), w = nm(first(want)); return !!w && (h === w || h.includes(w) || (w.includes(h) && h.length > 2)) };
  const titleOk = (have, want) => { const h = nm(have), w = nm(want); return !!w && (h === w || h.startsWith(w + ' ') || w.startsWith(h + ' ')) };
  /* the Search API's songs: artist and title have to agree, a preview has to be there, the closest length wins */
  function pick(list, t) {
    const off = x => t.d > 0 && x.trackTimeMillis ? Math.abs(x.trackTimeMillis / 1000 - t.d) : 0;
    const ok = (list || []).filter(x => x && x.previewUrl && x.trackViewUrl && artistOk(x.artistName, t.a) && titleOk(x.trackName, t.t)
      && !(t.d > 0 && x.trackTimeMillis && off(x) > Math.max(30, t.d * .15)));
    ok.sort((x, y) => off(x) - off(y));
    return ok[0] || null;
  }

  /* ---------- the store: the listener's own country, else the US one ---------- */
  const country = (() => {
    for (const l of navigator.languages || [navigator.language || '']) { const m = /-([A-Za-z]{2})$/.exec(l || ''); if (m) return m[1].toLowerCase() }
    return 'us';
  })();

  /* ---------- the Search API (JSONP, as Apple's documentation asks for cross-site searches) ---------- */
  const K = 'rr-booth-';
  const kept = (() => { try { return JSON.parse(localStorage.getItem(K + 'found') || '{}') } catch (e) { return {} } })();
  const keep = () => { try { const ks = Object.keys(kept); if (ks.length > 2000) ks.slice(0, 400).forEach(k => delete kept[k]); localStorage.setItem(K + 'found', JSON.stringify(kept)) } catch (e) { } };
  let gate = 0, seq = 0;
  const jsonp = url => new Promise((ok, no) => {
    const cb = 'rrBooth' + (++seq) + Date.now(), s = document.createElement('script');
    const done = () => { delete window[cb]; s.remove(); clearTimeout(T) };
    const T = setTimeout(() => { done(); no(new Error('timeout')) }, 9000);
    window[cb] = j => { done(); ok(j) };
    s.onerror = () => { done(); no(new Error('load')) };
    s.src = url + '&callback=' + cb; document.head.append(s);
  });
  async function search(t, cc) {
    const wait = Math.max(0, gate - Date.now()); gate = Math.max(Date.now(), gate) + 3200;   /* under 20 a minute */
    if (wait) await new Promise(r => setTimeout(r, wait));
    const q = new URLSearchParams({ term: first(t.a) + ' ' + t.t, media: 'music', entity: 'song', limit: '15', country: cc });
    const j = await jsonp('https://itunes.apple.com/search?' + q);
    return pick(j && j.results, t);
  }
  async function find(t) {
    const key = nm(first(t.a)) + '|' + nm(t.t) + '|' + country;
    if (key in kept) return kept[key];
    let hit = await search(t, country), cc = country;
    if (!hit && country !== 'us') { hit = await search(t, 'us'); cc = 'us' }
    const v = hit ? { u: hit.previewUrl, link: hit.trackViewUrl, art: (hit.artworkUrl100 || '').replace('100x100', '200x200'), name: hit.trackName, by: hit.artistName, cc } : null;
    kept[key] = v; keep(); return v;
  }
  const storeLink = link => { const u = new URL(link); u.searchParams.set('app', 'music'); if (BOOTH.at) u.searchParams.set('at', BOOTH.at); u.searchParams.delete('uo'); return u.toString() };
  const badgeSrc = lang => 'https://tools.applemediaservices.com/api/badges/listen-on-apple-music/badge/' + lang + '?size=250x83';

  /* ---------- one preview at a time ---------- */
  const audio = new Audio(); audio.preload = 'none';
  let open = null;   /* { li, box, t } */
  function close() {
    audio.pause(); audio.removeAttribute('src'); audio.load();
    if (open) { open.box.remove(); open.li.querySelector('.rec').setAttribute('aria-expanded', 'false') }
    open = null;
  }
  audio.addEventListener('timeupdate', () => { if (open && open.bar && audio.duration) open.bar.style.width = (100 * audio.currentTime / audio.duration) + '%' });
  audio.addEventListener('play', () => { if (open && open.tog) open.tog.textContent = 'Pause' });
  audio.addEventListener('pause', () => { if (open && open.tog) open.tog.textContent = audio.ended ? 'Again' : 'Play' });
  audio.addEventListener('ended', () => { if (open && open.note) open.note.textContent = 'That was the preview. The whole record is on Apple Music.' });

  async function toggle(li, t) {
    if (open && open.li === li) { close(); return }
    close();
    const box = el('div', 'open'), my = open = { li, box, t };
    li.querySelector('.rec').setAttribute('aria-expanded', 'true');
    box.append(el('div'), el('p', 'msg', 'Looking on Apple Music…')); li.append(box);
    let v = null, err = false;
    try { v = await find(t) } catch (e) { err = true }
    if (open !== my) return;
    box.textContent = '';
    const yt = t.yt ? Object.assign(el('a', 'alt', 'Watch on YouTube'), { href: 'https://www.youtube.com/watch?v=' + encodeURIComponent(t.yt), target: '_blank', rel: 'noopener' }) : null;
    if (!v) {
      box.append(el('div'), (() => { const d = el('div'); d.append(el('p', 'msg', err ? 'Apple Music did not answer just now. Try again in a moment.' : 'Not in Apple Music\'s catalog, as far as the search can tell.')); if (yt) d.append(yt); return d })());
      return;
    }
    const img = Object.assign(el('img', 'cover'), { src: v.art, alt: '', loading: 'lazy' });
    const side = el('div');
    side.append(el('div', 'who', v.by), el('div', 'what', v.name));
    const bar = el('div', 'bar'), fill = el('i'); bar.append(fill);
    const row = el('div', 'row');
    const tog = el('button', 'toggle', 'Play'); tog.type = 'button';
    tog.onclick = () => audio.paused ? audio.play().catch(() => { }) : audio.pause();
    const lang = (navigator.language || 'en-us').toLowerCase();
    const badge = Object.assign(el('a', 'badge'), { href: storeLink(v.link), target: '_blank', rel: 'noopener' });
    const bimg = Object.assign(document.createElement('img'), { src: badgeSrc(/^[a-z]{2}-[a-z]{2}$/.test(lang) ? lang : 'en-us'), alt: 'Listen on Apple Music' });
    bimg.onerror = () => { if (!bimg.dataset.en) { bimg.dataset.en = 1; bimg.src = badgeSrc('en-us') } else { badge.textContent = 'Listen on Apple Music'; badge.classList.add('text') } };
    badge.append(bimg);
    row.append(tog, badge);   /* no other service next to Apple's preview: the rules say it may not promote anything else */
    const note = el('p', 'note', '30-second preview from Apple Music.');
    side.append(bar, row, note); box.append(img, side);
    Object.assign(my, { bar: fill, tog, note });
    /* the tap that opened the record starts its preview; phones that want a fresh tap after the search get the Play button */
    audio.src = v.u; audio.play().catch(() => { if (open === my) note.textContent = 'Tap Play to hear the 30-second preview.' });
  }

  /* ---------- the shelves ---------- */
  const pretty = id => id.split('/').map(s => s.replace(/-/g, ' ').replace(/\b\p{L}/gu, c => c.toUpperCase())).join(' · ');
  Promise.all(['tracks.json', 'more.json', 'places.json'].map(f => fetch('../game/' + f).then(r => r.json()).catch(() => ({}))))
    .then(([a, b, txt]) => {
      const shelves = {};
      for (const src of [a, b]) for (const id in src) {
        if (id.startsWith('_') || !Array.isArray(src[id])) continue;
        const L = shelves[id] = shelves[id] || [], seen = new Set(L.map(t => nm(first(t.a)) + '|' + nm(t.t)));
        for (const t of src[id]) { const k = nm(first(t.a)) + '|' + nm(t.t); if (t && t.a && t.t && !seen.has(k)) { seen.add(k); L.push(t) } }
      }
      const ids = Object.keys(shelves).sort(), nav = $('#places'), groups = {};
      for (const id of ids) (groups[id.split('/')[0]] = groups[id.split('/')[0]] || []).push(id);
      const buttons = {};
      for (const g in groups) {
        nav.append(el('div', 'group', pretty(g)));
        for (const id of groups[g]) { const bt = el('button', '', pretty(id.split('/')[1] || id)); bt.type = 'button'; bt.onclick = () => show(id); buttons[id] = bt; nav.append(bt) }
      }
      function show(id) {
        close();
        for (const k in buttons) buttons[k].setAttribute('aria-pressed', String(k === id));
        $('#place-name').textContent = pretty(id);
        const tags = (txt[id] && txt[id].tags) || []; $('#place-tags').textContent = tags.join(' · ');
        const ol = $('#shelf'); ol.textContent = '';
        shelves[id].forEach((t, i) => {
          const li = el('li'), b = el('button', 'rec'); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
          const mid = el('span'); mid.append(el('span', 'who', first(t.a)), document.createTextNode(' '), el('span', 'what', t.t));
          b.append(el('span', 'n', String(i + 1)), mid, el('span', 'yr', t.y ? String(t.y) : ''));
          b.onclick = () => toggle(li, t);
          li.append(b); ol.append(li);
        });
        try { history.replaceState(null, '', '#' + id) } catch (e) { }
      }
      const want = decodeURIComponent(location.hash.slice(1));
      show(shelves[want] ? want : (shelves['fresh/gate-a'] ? 'fresh/gate-a' : ids[0]));
    });

  window.RRBooth = { pick, artistOk, titleOk };   /* for musickit/test */
})();
