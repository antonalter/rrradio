/* rrradio · from the air to the artist
   For a record {a: artist, t: title}: the exact page of this very track on the streaming services, where to buy it so that the artist
   is paid, and plain facts about who made it. No layout here: app.js draws it, the game and the extension can use the same data.
     RRSupport.get({a, t}, more => ...)  ->  promise of D; `more` is called each time something new has come
     D = { add: [{id, name, url}], buy: [{id, name, note, url, direct}], look: [...], search: [...], facts: [{s, src, url, short}], rec, done }
   Rules: an address that does not lead to exactly this track is never called one: it goes to `search`. No guessing between namesakes.
   Sources: who/NN.json (MusicBrainz' open data, CC0, made by tools/links), and for everybody else ListenBrainz' id tables and
   MusicBrainz itself, asked from the listener's browser, one question a second, remembered for a month. */
const RRSupport = (() => {
  const LABS = 'https://labs.api.listenbrainz.org/', MB = 'https://musicbrainz.org/ws/2/', SHARDS = 64;
  let base = 'who/';
  const nm = s => String(s || '').toLowerCase().replace(/[([].*?[)\]]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const lead = a => String(a || '').split(/,\s|\s&\s|\sfeat\.?\s|\sft\.?\s|\sx\s/i)[0];
  const shard = k => { let h = 0; for (let i = 0; i < k.length; i++) h = (Math.imul(h, 31) + k.charCodeAt(i)) >>> 0; return h % SHARDS };
  const q = encodeURIComponent, host = u => { try { return new URL(u).hostname.replace(/^www\./, '') } catch (e) { return '' } };
  const safe = u => /^https?:\/\//i.test(u || '') ? u : '';
  const pause = ms => new Promise(r => setTimeout(r, ms));
  async function json(u) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
    try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) { const e = new Error(r.status); e.code = r.status; throw e } return await r.json() } finally { clearTimeout(t) }
  }
  /* MusicBrainz: one question a second, one more try when it is busy */
  let line = Promise.resolve();
  const mb = u => { const p = line.then(async () => { try { return await json(MB + u) } catch (e) { if (e.code !== 503 && e.code !== 429) throw e; await pause(2500); return json(MB + u) } }); line = p.catch(() => { }).then(() => pause(1100)); return p };
  const labs = (set, o) => json(LABS + set + '/json?' + Object.entries(o).map(([k, v]) => k + '=' + q(v)).join('&'));

  /* ---------- memory: only answers, never failures ---------- */
  const KEY = 'rr-own-1', MONTH = 2592e6; let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) { }
  const keep = (k, v) => { mem[k] = [Date.now(), v]; const ks = Object.keys(mem); if (ks.length > 400) ks.sort((a, b) => mem[a][0] - mem[b][0]).slice(0, 120).forEach(x => delete mem[x]); try { localStorage.setItem(KEY, JSON.stringify(mem)) } catch (e) { } return v };
  const had = k => mem[k] && Date.now() - mem[k][0] < MONTH ? mem[k][1] : undefined;
  const sh = {}, shardOf = k => { const n = String(shard(k)).padStart(2, '0'); return sh[n] = sh[n] || json(base + n + '.json').catch(() => { delete sh[n]; return {} }) };

  /* ---------- addresses ---------- */
  function track(u) {   /* the same test as exact() in tools/links/links.py */
    let m; if (m = /open\.spotify\.com\/track\/(\w{22})/.exec(u)) return ['sp', m[1]]; if (m = /tidal\.com\/(?:browse\/)?track\/(\d+)/.exec(u)) return ['td', m[1]]; if (m = /deezer\.com\/(?:\w\w\/)?track\/(\d+)/.exec(u)) return ['dz', m[1]];
    if ((m = /music\.apple\.com\/\w\w\/(song|album)\/(?:[^/?]+\/)?(?:\d+\?i=)?(\d+)$/.exec(u)) && !(m[1] === 'album' && !/\?i=/.test(u))) return ['am', m[2]];
    if (m = /^https?:\/\/([\w-]+\.bandcamp\.com\/track\/[^?#]+)/.exec(u)) return ['bt', m[1]]; if (m = /^https?:\/\/(?:www\.)?(soundcloud\.com\/[^/]+\/(?!sets\/)[^/?#]+)$/.exec(u)) return ['sc', m[1]];
    return null;
  }
  /* is a Bandcamp page called after the artist or the label? Edits and bootlegs are sold there too, those are never shown. As akin() in links.py */
  const flat = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const akin = (h, name) => { const a = h.split('.')[0].replace(/\W/g, ''), b = flat(name), c = b.replace(/(records|recordings|music|label|rec)$/, ''); return b.length > 2 && (a === b || c.length > 3 && a.includes(c) || a.length > 4 && b.includes(a)) };
  const PAGE = { sp: ['Spotify', v => 'https://open.spotify.com/track/' + v], am: ['Apple Music', v => 'https://music.apple.com/us/song/' + v], td: ['Tidal', v => 'https://tidal.com/browse/track/' + v], dz: ['Deezer', v => 'https://www.deezer.com/track/' + v], sc: ['SoundCloud', v => 'https://' + v] };
  const FIND = { sp: s => 'https://open.spotify.com/search/' + s, am: s => 'https://music.apple.com/us/search?term=' + s, td: s => 'https://tidal.com/search?q=' + s, dz: s => 'https://www.deezer.com/search/' + s };
  const list = (L, n = 3) => { L = L.slice(0, n); return L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] };

  /* ---------- the same shape out of MusicBrainz' own answers, for artists that are not in who/ ---------- */
  function fromRels(o, rels) {
    for (const r of rels || []) {
      if (r.ended || !r.url) continue; const u = r.url.resource, h = host(u), bare = u.replace(/^https?:\/\//, '').replace(/[?#].*$/, '').replace(/\/$/, '');
      if (/\.bandcamp\.com$/.test(h) && !bare.includes('/')) o.bc = o.bc || bare; else if (r.type === 'official homepage') o.site = o.site || u;
      else if (r.type === 'purchase for mail-order' && !/amazon|ebay/.test(h)) o.shop = o.shop || u; else if (r.type === 'patronage' || h === 'patreon.com' || h === 'ko-fi.com') o.pat = o.pat || u;
      else if (r.type === 'discogs') { const m = /\/artist\/(\d+)/.exec(u); if (m) o.dg = o.dg || +m[1] }
    }
    return o;
  }
  async function askArtist(id) {
    const j = await mb('artist/' + id + '?inc=url-rels+artist-rels&fmt=json'), f = {}, L = { mem: [], of: [], aka: [] }, ls = j['life-span'] || {}, y = s => s ? +String(s).slice(0, 4) : null;
    f.from = [j['begin-area'] || j.area].filter(Boolean).map(x => x.name); f.p = j.type === 'Person' ? 1 : 0; if (/Person|Group/.test(j.type) && (ls.begin || ls.end)) f.y = [y(ls.begin), y(ls.end)];
    for (const r of j.relations || []) { const n = r.artist && r.artist.name; if (!n) continue; const back = r.direction === 'backward'; if (r.type === 'member of band') (back ? L.mem : L.of).push(n); else if (r.type === 'is person' && !back) L.aka.push(n); else if (r.type === 'collaboration') (back ? L.mem : L.of).push(n) }
    for (const k in L) if (L[k].length) f[k] = [...new Set(L[k])].slice(0, 6);
    return { m: id, u: fromRels({}, (j.relations || []).filter(r => r.url)), f };
  }
  async function askRecord(id) {
    const j = await mb('release?recording=' + id + '&inc=release-groups+labels+media+url-rels&limit=50&fmt=json'); let best = null; const t = {};
    for (const r of j.releases || []) {
      const g = r['release-group'] || {}, z = { n: g.title || r.title, y: +String(g['first-release-date'] || r.date || '').slice(0, 4) || undefined }, fm = (r.media || []).map(m => m.format).filter(Boolean), v = fm.filter(x => /Vinyl/.test(x)).slice(0, 1).concat(fm.includes('Cassette') ? ['Cassette'] : [], fm.includes('CD') ? ['CD'] : []);
      if (v.length) z.f = v; const lb = ((r['label-info'] || [])[0] || {}).label; if (lb && !/^\[no label\]$/i.test(lb.name)) z.l = lb.name;
      for (const x of r.relations || []) { if (x.ended || !x.url) continue; const u = x.url.resource, m = /discogs\.com\/(?:\w\w\/)?release\/(\d+)/.exec(u); if (m) z.dr = z.dr || +m[1]; else if (/\.bandcamp\.com\/(album|track)\//.test(u)) z.bq = z.bq || u.replace(/^https?:\/\/|[?#].*$/g, ''); else if (x.type === 'purchase for mail-order' && !/amazon|ebay|cdjapan/.test(u)) z.mo = z.mo || u }
      const c = [(g['secondary-types'] || []).length ? 1 : 0, z.bq ? 0 : 1, z.dr || z.mo ? 0 : 1, z.y || 9999]; if (!best || c.reduce((s, v, i) => s || v - best.c[i], 0) < 0) best = { c, z };
    }
    return best ? { ...t, r: best.z } : t;
  }

  /* ---------- the answer ---------- */
  function shape(it, A, T, ids, done) {
    const both = q(it.a + ' ' + it.t), U = A && A.u || {}, R = T.r ? { ...T.r } : null, F = A && A.f || {}, X = { ...ids, ...T }, D = { a: it.a, t: it.t, add: [], buy: [], look: [], search: [], facts: [], rec: R, done };
    for (const k in PAGE) if (X[k]) D.add.push({ id: k, name: PAGE[k][0], url: PAGE[k][1](X[k]) }); else if (FIND[k]) D.search.push({ id: k, name: PAGE[k][0], url: FIND[k](both) });
    const about = R ? [R.f && R.f.map(x => x.replace(/"/g, '″')).join(', '), R.y, R.l].filter(Boolean).join(' · ') : '';
    if (R && R.bq) { const h = R.bq.split('/')[0]; if (h === U.bc || akin(h, lead(it.a))) R.bc = R.bq; else if (akin(h, R.l)) { R.bc = R.bq; R.bl = 1 } }
    const bc = T.bt || R && R.bc;
    if (bc) D.buy.push({ id: 'bc', name: 'Bandcamp', note: T.bt ? 'this track' : `“${R.n}”`, url: 'https://' + bc, direct: 1, label: R && R.bl });
    else if (U.bc) D.buy.push({ id: 'bc', name: 'Bandcamp', note: 'the artist’s own page', url: 'https://' + U.bc, direct: 1 });
    if (safe(U.shop)) D.buy.push({ id: 'shop', name: 'The artist’s shop', note: host(U.shop), url: U.shop, direct: 1 });
    if (safe(U.pat)) D.buy.push({ id: 'pat', name: 'Support page', note: host(U.pat), url: U.pat, direct: 1 });
    if (!bc && !U.bc && R && R.lb) D.buy.push({ id: 'lb', name: 'The label on Bandcamp', note: R.l, url: 'https://' + R.lb, direct: 1, label: 1 });
    if (R && safe(R.mo)) D.buy.push({ id: 'mo', name: host(R.mo), note: `“${R.n}”`, url: R.mo });
    if (R && (R.dm || R.dr)) D.buy.push({ id: 'dg', name: 'Discogs', note: `“${R.n}”` + (about ? ' · ' + about : ''), url: 'https://www.discogs.com/' + (R.dm ? 'master/' + R.dm : 'release/' + R.dr) });
    if (!bc && !U.bc) D.search.push({ id: 'bc', name: 'Bandcamp', url: 'https://bandcamp.com/search?q=' + both });
    if (!(R && (R.dm || R.dr))) D.search.push({ id: 'dg', name: 'Discogs', url: 'https://www.discogs.com/search/?type=release&q=' + both });
    if (safe(U.site)) D.look.push({ id: 'site', name: 'Official site', note: host(U.site), url: U.site });
    if (U.dg) D.look.push({ id: 'dga', name: 'Every record', note: 'the artist on Discogs', url: 'https://www.discogs.com/artist/' + U.dg });
    D.look.push({ id: 'web', name: 'Search the web', note: 'interviews, reviews, concerts', url: 'https://www.google.com/search?q=' + q(`"${it.a}" music interview`) });
    /* facts: short sentences, each true by the record it comes from */
    const src = 'MusicBrainz', url = A && A.m ? 'https://musicbrainz.org/artist/' + A.m : '', say = (s, short) => D.facts.push({ s, src, url, short: short || s });
    for (const [back, t, a] of T.s || []) say(back ? `${a} sampled this track in “${t}”.` : `This track samples “${t}” by ${a}.`);
    const from = (F.from || []).join(', '), y = F.y || [];
    if (from && y[0]) say(`${F.p ? 'Born in' : 'Started in'} ${from}, ${y[0]}.`); else if (from) say(`From ${from}.`);
    if (F.aka) say(`Also known as ${list(F.aka)}.`); if (F.mem) say(`${F.mem.length > 3 ? 'Among the people in it, now or before' : 'The people in it, now or before'}: ${list(F.mem)}.`); if (F.of) say(`Has also been part of ${list(F.of)}.`);
    if (R && R.y) say(`On “${R.n}”, ${R.y}${R.l ? ', ' + R.l : ''}.`);
    return D;
  }
  const run = {};
  async function find(it, more) {
    const a = nm(it.a), a1 = nm(lead(it.a)), t = nm(it.t), k = a + '|' + t, say = (...x) => { const d = shape(it, ...x); more && more(d); return d }; let A = null, T = {}, ids = {}, ok = true;
    for (const x of new Set([a, a1])) if (x && (A = (await shardOf(x))[x])) break;
    if (A) { T = { ...(A.t || {})[t] }; if (T.r != null) T.r = A.r[T.r] }
    say(A, T, ids, false);
    const old = had(k); if (old) { A = A || old.A || null; T = { ...old.T, ...T }; return say(A, T, old.ids, true) }
    const id = async (set, f, name) => { const r = await labs(set + '-id-from-metadata', { artist_name: it.a, release_name: T.r ? T.r.n : '', track_name: it.t }), g = async () => ((await labs(set + '-id-from-metadata', { artist_name: lead(it.a), release_name: '', track_name: it.t }))[0] || {})[f] || []; const v = ((r[0] || {})[f] || [])[0] || (await g())[0]; if (v) ids[name] = v };
    await Promise.all([T.sp || id('spotify', 'spotify_track_ids', 'sp').catch(() => { ok = false }), T.am || id('apple-music', 'apple_music_track_ids', 'am').catch(() => { ok = false })]); say(A, T, ids, false);
    /* ListenBrainz knows few Apple pages: Apple's own catalogue search, taken only when artist and title are the same */
    if (!T.am && !ids.am) try { const r = ((await json('https://itunes.apple.com/search?media=music&entity=song&limit=10&term=' + q(lead(it.a) + ' ' + it.t))).results || []).find(x => nm(x.trackName) === t && [a, a1].includes(nm(lead(x.artistName))) && !(/\b(live|remix|cover|karaoke)\b/i.test(x.trackName) && !/\b(live|remix|cover|karaoke)\b/i.test(it.t))); if (r) { ids.am = String(r.trackId); say(A, T, ids, false) } } catch (e) { }
    let nA = null, nT = {};
    if (!A || !T.r) try {
      const r = (await labs('acr-lookup', { artist_credit_name: it.a, recording_name: it.t }))[0];
      /* the table forgives small slips in writing, so both names are compared once more */
      if (r && nm(r.recording_name) === t && [a, a1].includes(nm(r.artist_credit_name)) || r && nm(r.recording_name) === t && nm(lead(r.artist_credit_name)) === a1) {
        if (!T.r) { nT = await askRecord(r.recording_mbid); T = { ...nT, ...T }; say(A, T, ids, false) }
        if (!A && r.artist_mbids) A = nA = await askArtist(r.artist_mbids[0]);
      }
    } catch (e) { ok = false }
    if (ok) keep(k, { A: nA, T: nT, ids }); return say(A, T, ids, true);
  }
  const get = (it, more) => { const k = nm(it.a) + '|' + nm(it.t), r = run[k]; if (r) { if (more) { r.last && more(r.last); r.f.push(more) } return r.p } const o = run[k] = { f: more ? [more] : [], last: null }; o.p = find(it, d => { o.last = d; o.f.forEach(f => f(d)) }).finally(() => { delete run[k] }); return o.p };

  /* ---------- sentences worth reading, out of the encyclopedia's own article ---------- */
  const GOOD = [[/\bnamed? (after|itself|themselves|himself|herself)|\bname (comes|came|refers|derives|is taken)|pseudonym|moniker/i, 5], [/\bself-taught|taught (him|her|them)self|built (his|her|their) own|home-?made|invented|pioneer/i, 5], [/\bfirst\b.{0,40}\b(ever|to|time|band|artist|woman|album|record)/i, 3], [/\bsampled?\b|\brecorded (in|at|on|with)\b|\bin (one|a single) (take|day|night|session)|field recording|tape|cassette|synthesi[sz]er|drum machine/i, 3], [/\binspired by|influenced by|influences? (include|on)|\bcited\b/i, 3], [/\bworked as|\bstudied\b|\bdropped out|\bgrew up|\bchildhood|\bmoved to/i, 2], [/\b(film|soundtrack|novel|painting|architect|mathemat|physic|ocean|space|myth)/i, 2], [/\bbanned|refused|secret|anonym|never (played|performed|gave|released)|only (one|two)|lost\b|rediscover|reissued?/i, 4]];
  function pick(w, n = 4) {   /* w = {text, url} */
    if (!w || !w.text) return []; const S = [];
    w.text.split(/\n={2,}\s*(?:References|External links|Notes|See also|Discography|Filmography|Awards)[^\n]*\n/i)[0].split(/\n+/).filter(p => p && !/^=/.test(p)).forEach((p, pi) => p.replace(/\b(Mr|Mrs|Dr|St|vs|feat|No|Vol|Jr|[A-Z])\. /g, '$1.\u0001').split(/(?<=[.!?]["”]?)\s+(?=[A-Z“"])/).forEach((s, i) => {
      s = s.replace(/\u0001/g, ' ').trim(); if (pi === 0 && i === 0 || s.length < 50 || s.length > 230 || /[:;,]$|\[\w+\]|^(However|But|This|These|That|It|They|He|She|His|Her|Their|Also|In addition|Then)\b(?=.{0,8}\b(was|is|were|had)\b)/.test(s) || /\b(abuse|arrest|suicid|overdose|assault|rape|convict|murder|cancer|died|death)/i.test(s)) return;
      const v = GOOD.reduce((k, [r, p]) => k + (r.test(s) ? p : 0), 0); if (v > 2) S.push({ s, v, o: S.length });
    }));
    return S.sort((a, b) => b.v - a.v || a.o - b.o).slice(0, n).sort((a, b) => a.o - b.o).map(x => ({ s: x.s, src: 'Wikipedia', url: w.url, short: '' }));
  }
  /* one or two words for the small button: what there is, the artist's own pocket first */
  function label(D) { const d = D.buy.find(b => b.direct), v = D.rec && D.rec.f && D.rec.f.find(x => /Vinyl/.test(x)); return d && !d.label ? 'buy direct' : v && D.buy.some(b => b.id === 'dg') ? 'on vinyl' : D.buy.length ? 'own it' : D.add.length ? 'add to library' : '' }
  return { get, pick, label, nm, shard, track, set base(v) { base = v } };
})();
if (typeof module !== 'undefined') module.exports = RRSupport;
