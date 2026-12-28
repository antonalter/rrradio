/* notes — v26 · 25.12.2026. Two things the ride had not got yet:
   1. the place, told: when you come into a place, a short card says what plays here and one story of it (places.json, from the review board).
      The card goes by itself; the button with the pin, or R, brings it back at any time, in English or in Russian.
   2. the effects, all at once: one switch in Settings for every effect of the station's own sounds. It works with the old ../app/rrident.js
      and with the new one: whatever RRIdent has (effects, record, crowd, ride, pass, who) is used, whatever it has not is left alone.
      Nothing here touches YouTube's sound or draws over its player. */
(async () => {
  'use strict';
  const $ = s => document.querySelector(s), NAME = { fresh: 'Arrivals', tube: 'Lakefield', global: 'Global Groove', club: 'Union Sq', clock: 'State Library', cellar: 'Haunted Powerhouse', taste: 'Deepot' };
  const TX = await fetch('../game-next/places.json?v=31').then(r => r.json()).catch(() => ({}));
  window.RRPlaceTags = Object.fromEntries(Object.entries(TX).filter(([k, v]) => v && v.tags).map(([k, v]) => [k, v.tags]));
  const get = k => { try { return localStorage.getItem(k) } catch (e) { return null } }, put = (k, v) => { try { localStorage.setItem(k, v) } catch (e) { } };
  let lang = get('rr-live-lang') || (/^ru|^uk|^be/i.test(navigator.language || '') ? 'ru' : 'en');
  const W = { en: { here: 'This place', music: 'What plays here', story: 'The story', close: 'Close', other: 'По-русски' }, ru: { here: 'Это место', music: 'Что здесь играет', story: 'История', close: 'Закрыть', other: 'In English' } };

  /* ---------- 1. the card of the place ---------- */
  const card = document.createElement('section'); card.id = 'place'; card.hidden = true; card.setAttribute('aria-label', 'About this place'); card.setAttribute('aria-live', 'polite');
  document.body.append(card);
  const btn = document.createElement('button'); btn.id = 'where2'; btn.title = 'About this place (R)'; btn.setAttribute('aria-label', 'About this place'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.200 7 13 7 13s7-7.800 7-13a7 7 0 0 0-7-7zm0 4.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z"/></svg>';
  const tools = $('#tools'); if (tools) tools.prepend(btn);
  let at = '', seen = new Set(), away = 0, held = false, open = false;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
  function draw(id) {
    const k = id.split('/')[0], T = TX[id] || TX[k]; card.textContent = ''; if (!T) return false; const p = typeof RRGrow !== 'undefined' && RRGrow.place(id), w = W[lang];
    const top = el('div', 'top'); top.append(el('small', '', `${w.here} · ${NAME[k] || k}`)); const x = el('button', 'x', '×'); x.setAttribute('aria-label', w.close); x.onclick = () => show(false, true); top.append(x); card.append(top);
    card.append(el('h2', '', p && TX[id] ? p.name : NAME[k] || k)); const tg = el('p', 'tags'); (T.tags || []).forEach(t => tg.append(el('span', '', t))); card.append(tg);
    if (T.music) card.append(el('h3', '', w.music), el('p', '', T.music[lang] || T.music.en)); if (T.lore) card.append(el('h3', '', w.story), el('p', 'lore', T.lore[lang] || T.lore.en));
    const l = el('button', 'lang', w.other); l.onclick = () => { lang = lang === 'ru' ? 'en' : 'ru'; put('rr-live-lang', lang); draw(at); held = true; clearTimeout(away) }; card.append(l); return true
  }
  function show(on, byHand) { clearTimeout(away); if (on && !draw(at)) on = false; if (on && byHand && info && !info.hidden) { const c = document.querySelector('#tools [aria-expanded=true]:not(#where2)') || $('#list'); if (c && c.getAttribute('aria-expanded') === 'true') c.click(); info.hidden = true } open = on; card.hidden = !on; card.classList.toggle('on', on); card.classList.toggle('hand', !!(on && (byHand || held))); btn.setAttribute('aria-expanded', on); if (on && !byHand && !held) away = setTimeout(() => { if (!card.matches(':hover')) show(false) }, 16000); if (!on) held = false }
  btn.onclick = () => { const L = window.RRLook; if (!at && L) at = L.place || L.camOf || ''; held = !open; show(!open, true) };
  card.addEventListener('pointerenter', () => clearTimeout(away));
  /* one card at a time: the place card and the panel of the record (#info) do not lie on each other */
  const info = $('#info'); if (info) new MutationObserver(() => { if (!info.hidden && open) show(false) }).observe(info, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.code === 'KeyR' && !e.repeat && $('#door.gone')) { e.preventDefault(); btn.click() } else if (e.code === 'Escape' && open) show(false, true) });
  /* a new place: the card comes once a visit, a moment after you are in, and only when the door of the ride is open */
  setInterval(() => { const L = window.RRLook, id = L && (L.place || L.camOf); if (!id || id === at || !$('#door.gone')) return; at = id; if (open) { draw(at); return } if (seen.has(id)) return; seen.add(id); setTimeout(() => { if (at === id && !open) show(true) }, 2200) }, 500);

  /* ---------- 2. the effects, all at once, and the scene sounds where the new rrident.js has them ---------- */
  const ID = window.RRIdent, PL = typeof RRPlay !== 'undefined' ? RRPlay : window.RRPlay; let fx = get('rr-live-fx') !== 'off', moves0 = ID ? ID.moves : true;
  const FX = window.RRFx = {
    get on() { return fx },
    set(on) { fx = !!on; put('rr-live-fx', fx ? 'on' : 'off'); if (!ID) return; if ('effects' in ID || ID.fx) ID.effects = fx; if (fx) ID.moves = moves0; else { moves0 = ID.moves; ID.moves = false; if (ID.crowd) ID.crowd(null, 0); if (ID.ride) ID.ride(null) } }
  };
  if (ID && !fx) FX.set(false);
  if (ID) {
    /* while YouTube plays a record the scene stays quiet; between records, on pause and on the station's own stream it is heard */
    setInterval(() => { try { const yt = PL && PL.kind === 'yt' && !PL.paused(); if ('record' in ID || ID.crowd) ID.record = !!yt; const L = window.RRLook, id = L && L.camOf; if (fx && ID.crowd && id && !yt) { const k = id.split('/')[0]; if (FX.was !== id) { FX.was = id; ID.crowd(k, Math.min(1, ((L.men || []).length) / 8)) } } } catch (e) { } }, 1000);
    addEventListener('rr-move', e => { if (!fx || !ID.ride) return; const s = e.detail && e.detail.step; try { if (s === 'train') ID.ride('train'); else if (s === 'arrive' || s === 'door') ID.ride(null) } catch (er) { } });
    /* somebody goes by close to you: a breath of it, from the side they are on; now and then they say a word */
    const near = new Map(), WORD = ['psst', 'sorry', 'careful', 'spare', 'hey', 'shh']; let last = 0;
    setInterval(() => { if (!fx || !ID.pass) return; const L = window.RRLook, c = L && L.cam, id = L && L.camOf; if (!c || !id || !L.men) return; const now = performance.now(), k = id.split('/')[0];
      L.men.forEach(([X, Z], i) => { const dx = X - c.x, dz = Z - c.z, d = Math.hypot(dx, dz), key = id + i; if (d < 1.4 && !near.has(key) && now - last > 2500) { near.set(key, now); last = now; const pan = Math.max(-1, Math.min(1, (dx * Math.cos(c.yaw || 0) - dz * Math.sin(c.yaw || 0)) / Math.max(.3, d))); try { ID.pass(k, pan); if (ID.who && !window.RRNear && Math.random() < .3) setTimeout(() => ID.who(k, WORD[Math.floor(Math.random() * WORD.length)], pan), 500) } catch (e) { } } else if (d > 2.4) near.delete(key) }) }, 250);
  }
})();
