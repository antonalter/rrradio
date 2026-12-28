/* longread.js, v36 · 26.12.2026 (Anton: a seamless longread over the whole page, with the cover; the booklet slides out of the sleeve).
   The page of the record (levels.js #lvsheet) becomes one page with no frames: the cover over the whole width at the top, the title on it
   in the type of the brand, and the booklet that slides up out of the sleeve with what is known of the record, where it plays here, and
   the way to its vinyl on Discogs. Nothing is taken from Discogs yet: that needs a token on a server (see V36.md); until then a link
   searches Discogs for the record. */
(function () {
  'use strict';
  const st = document.createElement('style'); st.textContent = `
#lvsheet.lp{padding:0;background:#070708}#lvsheet.lp .col{max-width:none;margin:0}
#lvsheet .lphero{position:relative;height:min(100vw,86vh);min-height:320px;overflow:hidden;background:#000}
#lvsheet.lp .lphero canvas{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none;margin:0;aspect-ratio:auto;object-fit:cover;border-radius:0!important;box-shadow:none;transform:scale(1.06);transition:transform 1.4s cubic-bezier(.2,.7,.2,1)}
#lvsheet.lp.on .lphero canvas{transform:none}
#lvsheet .lphero::after{content:"";position:absolute;inset:0;background:linear-gradient(#07070800 35%,#070708b3 72%,#070708 100%);pointer-events:none}
#lvsheet .lptitle{position:absolute;left:clamp(20px,6vw,72px);right:clamp(20px,6vw,72px);bottom:clamp(22px,5vh,56px);z-index:1;text-shadow:0 2px 24px #000a}
#lvsheet .lptitle small{display:block;margin-bottom:10px;font:400 12px/1.2 'Martian Mono',ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:color-mix(in srgb,var(--ring,#eab54e) 70%,#fff)}
#lvsheet.lp h2{margin:0;font:680 clamp(34px,7.4vw,104px)/.95 'Roboto Flex',Geologica,sans-serif;font-stretch:140%;letter-spacing:-.035em;text-wrap:balance}
#lvsheet.lp .sub{margin:12px 0 0;font:300 clamp(16px,1.9vw,22px)/1.3 Geologica,system-ui,sans-serif;color:#f3eee5e6}
#lvsheet .booklet{position:relative;max-width:720px;margin:0 auto;padding:34px clamp(20px,6vw,40px) 60px;transform:translateY(80px);opacity:0;transition:transform 1s cubic-bezier(.2,.7,.2,1) .25s,opacity .8s .25s}
#lvsheet.lp.on .booklet{transform:none;opacity:1}
#lvsheet .booklet::before{content:"";position:absolute;left:50%;top:0;width:64px;height:3px;margin-left:-32px;border-radius:2px;background:color-mix(in srgb,var(--ring,#eab54e) 60%,#0000)}
#lvsheet.lp p{font:300 17px/1.62 Geologica,system-ui,sans-serif}#lvsheet.lp h3{font:400 12px/1.2 'Martian Mono',ui-monospace,Menlo,monospace;letter-spacing:.14em;color:color-mix(in srgb,var(--ring,#eab54e) 70%,#fff);margin:34px 0 10px}
#lvsheet .lpwhere b{font-weight:400}#lvsheet .lpvinyl a{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:22px;background:#ffffff14;text-decoration:none;font:400 15px Geologica,sans-serif}#lvsheet .lpvinyl a:hover{background:#ffffff26}
@media(prefers-reduced-motion:reduce){#lvsheet.lp .lphero canvas,#lvsheet .booklet{transition:none;transform:none}}`; document.head.append(st);
  let TX = {}; fetch('../game-next/places.json?v=31').then(r => r.json()).then(j => TX = j).catch(() => { });
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
  function shape(sheet) {
    const col = sheet.querySelector('.col'); if (!col || col.dataset.lp) return; col.dataset.lp = 1; sheet.classList.add('lp');
    const pic = col.querySelector('canvas'), h = col.querySelector('h2'), sub = col.querySelector('.sub'), C = window.CRUISE, n = C && C.rec;
    const hero = el('div', 'lphero'), tit = el('div', 'lptitle'); if (pic) hero.append(pic);
    const where = n && n.p && window.RRGrow && RRGrow.place(n.p), stn = n && C.names && C.names[(n.p || C.ch || '').split('/')[0]];
    tit.append(el('small', '', [where && where.name, stn].filter(Boolean).join(' · ') || 'Now playing')); if (h) tit.append(h); if (sub) tit.append(sub); hero.append(tit);
    const book = el('div', 'booklet'); while (col.firstChild) book.append(col.firstChild);
    if (n) { const tx = TX[n.p] || {}, lore = tx.lore && (tx.lore.en || tx.lore.ru), music = tx.music && (tx.music.en || tx.music.ru); if (where) { const w = el('section', 'lpwhere'); w.append(el('h3', '', 'Where it plays')); const p = el('p'); p.append(el('b', '', where.name + (stn ? ', ' + stn : '')), document.createTextNode(music ? '. ' + music : where.idea ? '. ' + where.idea[0].toUpperCase() + where.idea.slice(1) + '.' : '')); w.append(p); if (lore) w.append(el('p', '', lore)); book.prepend(w) }
      const v = el('section', 'lpvinyl'), a = el('a', '', 'Look for it on vinyl at Discogs'); v.append(el('h3', '', 'On vinyl')); a.href = 'https://www.discogs.com/search/?type=release&q=' + encodeURIComponent([n.a, n.t].filter(Boolean).join(' ')); a.target = '_blank'; a.rel = 'noopener'; v.append(a); const hint = book.querySelector('.hint'); book.insertBefore(v, hint) }
    col.append(hero, book);
    /* v38 finds the release itself (MusicBrainz, then Discogs): when its link is there, the plain search link goes */
    const own = () => { const v = book.querySelector('.lpvinyl'); if (v) v.hidden = !!book.querySelector('a[href*="discogs.com/release"],a[href*="discogs.com/master"],a[href*="discogs.com/"][href*="/release/"],a[href*="discogs.com/"][href*="/master/"]') }; own(); new MutationObserver(own).observe(book, { childList: true, subtree: true });
  }
  const go = () => { const s = document.getElementById('lvsheet'); if (!s) return setTimeout(go, 500); new MutationObserver(() => shape(s)).observe(s, { childList: true }); shape(s) };
  go();
})();
