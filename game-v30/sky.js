/* sky.js — v30 · 26.12.2026. The weather and the sky of where the listener is, at their own hour.
   The hour and the place come from the browser itself: its clock and its time zone (Europe/Berlin, Asia/Jerusalem …). Nothing is asked,
   nothing is kept. The time zone gives a city, and from it the sun and the moon are worked out here, with no network at all.
   For the weather, one request every half an hour goes to Open-Meteo (open-meteo.com, free, no key) with the city of the time zone,
   never with anything of the listener; if it does not answer, the weather comes from presets that follow the season and the hour.
   The layer lies over the picture and under everything else, never over the YouTube player. "All effects: off" and reduced motion
   leave only the light of the hour and the sun or the moon, without anything falling.
     RRSky.mode            'auto' | 'clear' | 'cloud' | 'rain' | 'storm' | 'fog' | 'snow' | 'heat' | 'off'   (Settings: Weather)
     RRSky.now()           { kind, from, sun: { alt, az }, moon: { alt, az, phase }, city, temp } */
(function (G) {
  'use strict';
  const D2R = Math.PI / 180, R2D = 180 / Math.PI, S = Math.sin, K = Math.cos;
  /* the city of a time zone: [latitude, longitude]. Only the big ones; any other zone falls back to its own offset */
  const TZ = {
    'Asia/Jerusalem': [31.8, 35.2], 'Asia/Tel_Aviv': [32.1, 34.8], 'Europe/Berlin': [52.5, 13.4], 'Europe/London': [51.5, -.1], 'Europe/Paris': [48.9, 2.4], 'Europe/Madrid': [40.4, -3.7], 'Europe/Rome': [41.9, 12.5], 'Europe/Amsterdam': [52.4, 4.9],
    'Europe/Brussels': [50.8, 4.4], 'Europe/Vienna': [48.2, 16.4], 'Europe/Zurich': [47.4, 8.5], 'Europe/Prague': [50.1, 14.4], 'Europe/Warsaw': [52.2, 21], 'Europe/Stockholm': [59.3, 18.1], 'Europe/Oslo': [59.9, 10.8], 'Europe/Copenhagen': [55.7, 12.6],
    'Europe/Helsinki': [60.2, 24.9], 'Europe/Lisbon': [38.7, -9.1], 'Europe/Dublin': [53.3, -6.3], 'Europe/Athens': [38, 23.7], 'Europe/Istanbul': [41, 29], 'Europe/Kiev': [50.5, 30.5], 'Europe/Kyiv': [50.5, 30.5], 'Europe/Moscow': [55.8, 37.6],
    'Europe/Budapest': [47.5, 19], 'Europe/Bucharest': [44.4, 26.1], 'Europe/Belgrade': [44.8, 20.5], 'Europe/Riga': [56.9, 24.1], 'Europe/Vilnius': [54.7, 25.3], 'Europe/Tallinn': [59.4, 24.8], 'Europe/Minsk': [53.9, 27.6], 'Asia/Tbilisi': [41.7, 44.8], 'Asia/Yerevan': [40.2, 44.5],
    'America/New_York': [40.7, -74], 'America/Chicago': [41.9, -87.6], 'America/Denver': [39.7, -105], 'America/Los_Angeles': [34.1, -118.2], 'America/Toronto': [43.7, -79.4], 'America/Vancouver': [49.3, -123.1], 'America/Mexico_City': [19.4, -99.1],
    'America/Sao_Paulo': [-23.6, -46.6], 'America/Buenos_Aires': [-34.6, -58.4], 'America/Argentina/Buenos_Aires': [-34.6, -58.4], 'America/Bogota': [4.7, -74.1], 'America/Lima': [-12, -77], 'America/Santiago': [-33.4, -70.7], 'America/Havana': [23.1, -82.4],
    'Asia/Tokyo': [35.7, 139.7], 'Asia/Seoul': [37.6, 127], 'Asia/Shanghai': [31.2, 121.5], 'Asia/Hong_Kong': [22.3, 114.2], 'Asia/Singapore': [1.35, 103.8], 'Asia/Bangkok': [13.8, 100.5], 'Asia/Kolkata': [22.6, 88.4], 'Asia/Calcutta': [22.6, 88.4],
    'Asia/Dubai': [25.2, 55.3], 'Asia/Tehran': [35.7, 51.4], 'Asia/Almaty': [43.2, 76.9], 'Asia/Tashkent': [41.3, 69.3], 'Asia/Jakarta': [-6.2, 106.8], 'Asia/Manila': [14.6, 121], 'Africa/Cairo': [30, 31.2], 'Africa/Lagos': [6.5, 3.4],
    'Africa/Accra': [5.6, -.2], 'Africa/Nairobi': [-1.3, 36.8], 'Africa/Johannesburg': [-26.2, 28], 'Africa/Casablanca': [33.6, -7.6], 'Australia/Sydney': [-33.9, 151.2], 'Australia/Melbourne': [-37.8, 145], 'Australia/Perth': [-31.9, 115.9], 'Pacific/Auckland': [-36.8, 174.8]
  };
  let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch (e) { }
  const where = TZ[zone] || [/^(Australia|Pacific\/Auckland|America\/(Sao|Buenos|Argentina|Santiago|Lima|Montevideo)|Africa\/(Johannesburg|Maputo|Harare))/.test(zone) ? -33 : 45, -new Date().getTimezoneOffset() / 4];
  const city = (zone.split('/').pop() || '').replace(/_/g, ' ');

  /* ---- the sun and the moon, from the hour alone (good to a degree or two, which is all a picture needs) ---- */
  const days = t => t / 864e5 - 10957.5;                                    /* days since 2000 January 1.5 */
  function place(ra, dec, d) { const [la, lo] = where, lst = ((280.46061837 + 360.98564736629 * d + lo) % 360 + 360) % 360, H = (lst - ra) * D2R, φ = la * D2R, δ = dec * D2R; const alt = Math.asin(S(φ) * S(δ) + K(φ) * K(δ) * K(H)), az = Math.atan2(-S(H), Math.tan(δ) * K(φ) - S(φ) * K(H)); return { alt: alt * R2D, az: (az * R2D + 360) % 360 } }
  function eq(l, b, e) { const L = l * D2R, B = b * D2R, E = e * D2R; return [((Math.atan2(S(L) * K(E) - Math.tan(B) * S(E), K(L)) * R2D) + 360) % 360, Math.asin(S(B) * K(E) + K(B) * S(E) * S(L)) * R2D] }
  function sun(t) { const d = days(t), g = (357.529 + .98560028 * d) * D2R, q = 280.459 + .98564736 * d, l = q + 1.915 * S(g) + .02 * S(2 * g), [ra, dec] = eq(l, 0, 23.439 - 3.6e-7 * d); return Object.assign(place(ra, dec, d), { l }) }
  function moon(t) { const d = days(t), L = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * D2R, F = (93.272 + 13.22935 * d) * D2R, l = L + 6.289 * S(M), b = 5.128 * S(F), [ra, dec] = eq(l, b, 23.439 - 3.6e-7 * d), s = sun(t); const el = ((l - s.l) % 360 + 360) % 360; return Object.assign(place(ra, dec, d), { phase: el / 360 }) }

  /* ---- the weather: what Open-Meteo says, or else a preset of the season and the hour ---- */
  const KINDS = ['auto', 'clear', 'cloud', 'rain', 'storm', 'fog', 'snow', 'heat', 'off'];
  let mode = 'auto'; try { mode = localStorage.getItem('rr-live-sky') || 'auto' } catch (e) { } if (!KINDS.includes(mode)) mode = 'auto';
  let live = null, asked = 0;
  const wmo = (c, temp) => c == null ? null : c >= 95 ? 'storm' : c >= 71 && c <= 77 || c === 85 || c === 86 ? 'snow' : c >= 51 && c <= 67 || c >= 80 && c <= 82 ? 'rain' : c === 45 || c === 48 ? 'fog' : c >= 2 ? 'cloud' : temp > 29 ? 'heat' : 'clear';
  async function ask() {
    if (mode !== 'auto' || Date.now() - asked < 18e5 || document.hidden) return; asked = Date.now();
    try { const c = new AbortController(), tm = setTimeout(() => c.abort(), 6000); const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${where[0].toFixed(1)}&longitude=${where[1].toFixed(1)}&current=weather_code,temperature_2m,cloud_cover,wind_speed_10m`, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); clearTimeout(tm); const j = await r.json(), q = j && j.current; if (q) live = { kind: wmo(q.weather_code, q.temperature_2m), temp: q.temperature_2m, wind: q.wind_speed_10m || 8, cloud: q.cloud_cover, at: Date.now() } } catch (e) { }
  }
  /* a preset: the same for everybody in one city for two hours, then the next one. Winter snows, summer bakes, dawn is foggy */
  function preset(t) {
    const d = new Date(t), m = d.getMonth(), h = d.getHours(), south = where[0] < 0, win = south ? m >= 5 && m <= 7 : m === 11 || m <= 1, sum = south ? m === 11 || m <= 1 : m >= 5 && m <= 7, hot = Math.abs(where[0]) < 34;
    let n = Math.floor(t / 72e5) * 7 + city.length; n = (n * 48271) % 2147483647; const u = (n % 1000) / 1000;
    if (h >= 5 && h <= 8 && u < .35) return 'fog'; if (win && !hot) return u < .35 ? 'snow' : u < .6 ? 'cloud' : u < .72 ? 'fog' : 'clear';
    if (sum) return h >= 11 && h <= 17 && u < .4 ? 'heat' : u < .1 ? 'storm' : u < .25 ? 'cloud' : 'clear'; return u < .25 ? 'rain' : u < .33 ? 'storm' : u < .55 ? 'cloud' : 'clear';
  }
  function now() {
    const t = Date.now(), k = mode === 'auto' ? live && Date.now() - live.at < 36e5 ? live.kind : preset(t) : mode;
    return { kind: k, from: mode !== 'auto' ? 'chosen' : live && Date.now() - live.at < 36e5 ? 'open-meteo' : 'preset', sun: sun(t), moon: moon(t), city, temp: live && live.temp, wind: live ? live.wind : 10 };
  }

  /* ---- the picture: one canvas inside the stage, over its pictures and under every button ---- */
  const cv = document.createElement('canvas'); cv.id = 'sky'; cv.setAttribute('aria-hidden', 'true');
  const host = document.getElementById('stage') || document.body; host.appendChild(cv); const g = cv.getContext('2d');
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || (G.RRFx && !G.RRFx.on);
  let W = 0, H = 0, P = [], kind = '', blend = { k: '', a: 0 }, flash = 0, last = 0, t0 = performance.now();
  const fit = () => { const r = Math.min(1.5, devicePixelRatio || 1) * (innerWidth < 700 ? .8 : 1); W = cv.width = Math.round(innerWidth * r); H = cv.height = Math.round(innerHeight * r) }; fit(); addEventListener('resize', fit);
  const RND = Math.random;
  function seed(k) {
    const n = { rain: 260, storm: 380, snow: 170, fog: 9, cloud: 6, heat: 26 }[k] || 0, A = []; for (let i = 0; i < n * (W * H / 1.5e6 > 1 ? 1 : Math.max(.45, W * H / 1.5e6)); i++) A.push({ x: RND(), y: RND(), z: .3 + .7 * RND(), p: RND() * 6.3 }); return A;
  }
  /* the light of the hour over the whole picture: night deep blue, dawn and dusk warm, noon nothing */
  function light(s) {
    const a = s.alt; if (a > 12) return null; if (a > -1) { const u = (12 - a) / 13; return [`rgba(255,${Math.round(150 - 30 * u)},90,${.1 * u})`, 'soft-light'] }
    const u = Math.min(1, (-a + 1) / 13); return [`rgba(${Math.round(30 - 18 * u)},${Math.round(38 - 14 * u)},${Math.round(90 - 20 * u)},${.18 + .2 * u})`, 'multiply'];
  }
  function disc(x, y, r, col, glow) { const gr = g.createRadialGradient(x, y, 0, x, y, r * glow); gr.addColorStop(0, col.replace('A', '.5')); gr.addColorStop(.18, col.replace('A', '.22')); gr.addColorStop(1, col.replace('A', '0')); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * glow, 0, 6.3); g.fill() }
  function body(b, isMoon, dim) {
    if (b.alt < -2) return; const rel = ((b.az - 90) % 360 + 360) % 360; if (rel > 180) return;    /* east on the left, south in the middle, west on the right */
    const x = W * (.08 + .84 * rel / 180), y = H * (.46 - .4 * Math.min(1, Math.max(0, b.alt) / 62)), r = Math.min(W, H) * (isMoon ? .018 : .02), o = .7 * Math.min(1, (b.alt + 2) / 6) * dim;
    g.save(); g.globalAlpha = o; if (!isMoon) { disc(x, y, r, 'rgba(255,214,150,A)', 3.2); g.fillStyle = 'rgba(255,236,200,.4)'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill() }
    else { disc(x, y, r, 'rgba(200,215,255,A)', 3); const p = b.phase, lit = .5 - .5 * K(p * 6.2832), dir = (p < .5) === (where[0] >= 0) ? -1 : 1; g.fillStyle = 'rgba(232,236,245,.8)'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); if (lit < .97) { g.save(); g.beginPath(); g.arc(x, y, r * 1.02, 0, 6.3); g.clip(); g.fillStyle = 'rgba(14,18,32,.9)'; g.beginPath(); g.arc(x + dir * 2 * r * lit, y, r * 1.04, 0, 6.3); g.fill(); g.restore() } }
    g.restore();
  }
  function frame(ms) {
    requestAnimationFrame(frame); if (document.hidden || ms - last < 33) return; const dt = Math.min(.1, (ms - last) / 1000); last = ms;
    const N = now(), off = mode === 'off', still = calm(); g.clearRect(0, 0, W, H); if (off) return;
    if (N.kind !== kind) { blend = { k: kind, a: 1, P }; kind = N.kind; P = seed(kind) } if (blend.a > 0) blend.a = Math.max(0, blend.a - dt / 4);
    /* v30: sun, moon and weather only where the place is open to the sky (or has big windows); inside, only a little of the hour's light */
    const L0 = G.RRLook, id = L0 && L0.camOf, RS = G.RRSites, inside = !!(id && G.CRUISE && G.CRUISE.micro === id && RS && RS.outdoor && RS.outdoor(id) === false && !(G.RRSky && G.RRSky.WINDOWS[id]));
    const L = light(N.sun); if (L) { g.globalAlpha = inside ? .35 : 1; g.fillStyle = L[0]; g.fillRect(0, 0, W, H); g.globalAlpha = 1 } if (inside) return;
    const overcast = /cloud|rain|storm|fog|snow/.test(kind) ? .35 : 1; body(N.sun, false, overcast); if (N.sun.alt < 4) body(N.moon, true, overcast * (N.sun.alt < -6 ? 1 : .5));
    const T = (ms - t0) / 1000; draw(kind, P, 1 - blend.a, T, dt, still, N); if (blend.a > 0 && blend.k) draw(blend.k, blend.P, blend.a, T, dt, still, N);
  }
  function draw(k, A, a, T, dt, still, N) {
    if (a <= 0) return; g.save(); const wind = Math.min(40, N.wind || 10) / 40;
    if (k === 'cloud' || k === 'storm' || k === 'rain') { g.globalAlpha = a * (k === 'cloud' ? .22 : .3); g.fillStyle = 'rgba(40,44,56,1)'; g.fillRect(0, 0, W, H) }
    if (k === 'cloud') for (const p of A) { const x = ((p.x + T * .004 * p.z) % 1.2 - .1) * W, y = H * (.04 + .2 * p.y), r = H * (.18 + .12 * p.z); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(190,196,210,.16)'); gr.addColorStop(1, 'rgba(190,196,210,0)'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r) }
    if (k === 'rain' || k === 'storm') { g.globalAlpha = a * .5; g.strokeStyle = 'rgba(200,214,235,.55)'; g.lineWidth = Math.max(1, W / 1400); g.beginPath(); const sl = .12 + .35 * wind; for (const p of A) { if (!still) { p.y += dt * (1.4 + 1.2 * p.z) * (k === 'storm' ? 1.3 : 1); p.x += dt * sl * .5; if (p.y > 1) { p.y -= 1.05; p.x = RND() } if (p.x > 1) p.x -= 1 } const x = p.x * W, y = p.y * H, l = H * .035 * p.z; g.moveTo(x, y); g.lineTo(x - l * sl, y - l) } g.stroke();
      if (k === 'storm' && !still) { if (flash <= 0 && RND() < dt / 9) flash = 1; if (flash > 0) { g.globalAlpha = a * .38 * flash * (S(flash * 40) > 0 ? 1 : .4); g.fillStyle = '#dfe6ff'; g.fillRect(0, 0, W, H); flash -= dt * 2.4 } } }
    if (k === 'snow') { g.globalAlpha = a * .55; g.fillStyle = 'rgba(245,247,252,.85)'; for (const p of A) { if (!still) { p.y += dt * (.05 + .07 * p.z); p.x += dt * (.02 * S(T * .7 + p.p) + .03 * wind); if (p.y > 1) { p.y -= 1.02; p.x = RND() } p.x = (p.x + 1) % 1 } g.beginPath(); g.arc(p.x * W, p.y * H, Math.max(1, H * .0028 * (.5 + p.z)), 0, 6.3); g.fill() } }
    if (k === 'fog') for (const p of A) { const x = ((p.x + T * .006 * (p.z - .5)) % 1.4 + 1.4) % 1.4 * W - .2 * W, y = H * (.35 + .55 * p.y), r = H * (.35 + .25 * p.z); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(205,210,215,.2)'); gr.addColorStop(1, 'rgba(205,210,215,0)'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r) }
    if (k === 'heat') { g.globalAlpha = a * .09; g.fillStyle = 'rgba(255,170,80,1)'; g.fillRect(0, 0, W, H); if (!still) { g.globalAlpha = a * .07; g.strokeStyle = 'rgba(255,240,220,1)'; g.lineWidth = Math.max(1, H / 500); for (const p of A) { const y = H * (1 - ((p.y + T * .03 * p.z) % 1) * .5); g.beginPath(); for (let i = 0; i <= 24; i++) { const x = W * (p.x - .15 + i * .015); g.lineTo(x, y + S(i * .8 + T * 2 + p.p) * H * .004) } g.stroke() } } }
    g.restore();
  }
  requestAnimationFrame(frame); ask(); setInterval(ask, 6e4); document.addEventListener('visibilitychange', ask);

  const NAME = { auto: 'by your sky', clear: 'clear', cloud: 'cloudy', rain: 'rain', storm: 'storm', fog: 'fog', snow: 'snow', heat: 'heat', off: 'off' };
  G.RRSky = {
    get mode() { return mode }, set mode(m) { if (!KINDS.includes(m)) return; mode = m; try { localStorage.setItem('rr-live-sky', m) } catch (e) { } if (m === 'auto') { asked = 0; ask() } },
    next() { this.mode = KINDS[(KINDS.indexOf(mode) + 1) % KINDS.length] },
    label() { const N = now(); return mode === 'auto' ? `${NAME.auto} (${NAME[N.kind]}${N.city ? ', ' + N.city : ''})` : NAME[mode] },
    now,
    WINDOWS: { 'fresh/layover': 1, 'fresh/gate-a': 1, 'fresh/gate-b': 1, 'fresh/gate-c': 1, 'fresh/gate-d': 1 }   /* halls with glass walls: the sky shows */
  };
})(window);
