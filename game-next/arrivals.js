/* arrivals.js — v30, Arrivals after Anton's board notes (26 Dec 2026).
     names       Gate A, Waiting Hall, Baggage Claim (the board's names; the others stay)
     pace        the Waiting Hall rides at half speed: long, slow drifts (cruise.js asks RRArrivals.pace)
     Duty Free   the covers of the place hang on shelves in the air, readable from afar. A tap brings one close, a second tap plays it.
                 Below them a stack of more covers: a tap on the stack turns it to the next one.
   The shelves never cover the YouTube player: they sit under it (z-index) and on the other side of the picture. Nothing is stored. */
(function () {
  'use strict';
  const G = window, $ = s => document.querySelector(s);
  /* ---- names ---- */
  const NAMES = { 'fresh/gate-a': ['Gate A', 'selector electronics, boarding now'], 'fresh/layover': ['Waiting Hall', 'jazz and ambient while the flight is delayed'], 'fresh/gate-d': ['Baggage Claim', 'new records from all over the world, on one belt'] };
  try { for (const id in NAMES) { const p = G.RRGrow && RRGrow.place(id); if (p) { p.name = NAMES[id][0]; p.idea = NAMES[id][1] } } } catch (e) { }
  const PACE = { 'fresh/layover': .5 };
  G.RRArrivals = { pace: id => PACE[id] || 1 };

  /* ---- Duty Free shelves ---- */
  const HERE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, ''), DF = 'fresh/dutyfree';
  let top = [], pile = [], at = 0;
  Promise.all(['tracks.json', 'more.json'].map(f => fetch(HERE + f).then(r => r.json()).catch(() => ({})))).then(([a, b]) => { top = (a[DF] || []).slice(0, 7); pile = (b[DF] || []).concat((a[DF] || []).slice(7)); build() });
  const img = q => `https://i.ytimg.com/vi/${q.yt}/hqdefault.jpg`;
  const row = q => ({ id: q.yt, a: q.a, t: q.t, y: q.y, yt: q.yt, dur: q.d, p: DF, from: 'crate' });
  const css = document.createElement('style'); css.textContent = `
#df{position:fixed;left:calc(18px + env(safe-area-inset-left));top:calc(120px + env(safe-area-inset-top));z-index:4;display:none;perspective:900px;pointer-events:none}
body.atdf #df{display:block}body.lv1 #df,body.lv2 #df{display:none!important}
#df .shelf{position:relative;display:flex;gap:10px;align-items:flex-end;padding:0 10px 7px;transform:rotateY(16deg);transform-origin:0 50%}
#df .shelf::after{content:"";position:absolute;left:0;right:0;bottom:0;height:5px;border-radius:2px;background:linear-gradient(#ffffff38,#ffffff10);box-shadow:0 6px 18px #000a}
#df .c{pointer-events:auto;width:66px;height:66px;padding:0;border-radius:3px;overflow:hidden;background:#111 center/cover no-repeat;box-shadow:0 8px 22px #000b,0 0 0 1px #ffffff1f;animation:dfbob 6s ease-in-out infinite;transition:transform .25s}
#df .c:hover,#df .c:focus-visible{transform:translateY(-6px) scale(1.12)}
#df .c:nth-child(2n){animation-delay:-2s}#df .c:nth-child(3n){animation-delay:-4s}
@keyframes dfbob{50%{translate:0 -5px}}@media(prefers-reduced-motion:reduce){#df .c{animation:none}}
#df .low{margin-top:26px;width:max-content}
#df .pile{pointer-events:auto;position:relative;width:86px;height:86px;padding:0;background:none}
#df .pile i{position:absolute;inset:0;border-radius:3px;background:#111 center/cover no-repeat;box-shadow:0 0 0 1px #ffffff1f,0 6px 16px #000a}
#df .pile i:nth-child(1){transform:translate(8px,8px) rotate(4deg);filter:brightness(.55)}#df .pile i:nth-child(2){transform:translate(4px,4px) rotate(-3deg);filter:brightness(.75)}
#df .pile.go i:last-child{animation:dfflip .35s ease}@keyframes dfflip{from{transform:translateY(-30px) rotate(-8deg);opacity:0}}
#df small{display:block;margin:10px 0 0;color:var(--soft,#aaa);font-size:12px;max-width:260px;text-shadow:0 1px 6px #000}
#dfbig{position:fixed;left:calc(130px + env(safe-area-inset-left));top:calc(220px + env(safe-area-inset-top));z-index:8;display:none;width:min(36vmin,300px);padding:0;background:none;text-align:left}
#dfbig.on{display:block}#dfbig img{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:4px;box-shadow:0 20px 70px #000d,0 0 0 1px #ffffff26}
#dfbig b{display:block;margin-top:12px;font-size:18px;color:var(--ink,#eee)}#dfbig span{display:block;color:var(--soft,#aaa);font-size:14px}#dfbig em{display:block;margin-top:8px;font-style:normal;font-size:13px;color:var(--ring,#fc0)}
@media(max-width:699px){#dfbig{left:16px;top:calc(220px + env(safe-area-inset-top));width:46vw}#df{top:calc(150px + env(safe-area-inset-top))}#df .c{width:48px;height:48px}#df .shelf{gap:7px}#df .pile{width:64px;height:64px}}`;
  document.head.append(css);
  const box = document.createElement('div'); box.id = 'df'; box.setAttribute('aria-label', 'Duty Free shelves'); document.body.append(box);
  const big = document.createElement('button'); big.id = 'dfbig'; big.innerHTML = '<img alt=""><b></b><span></span><em>Tap again to hear it</em>'; document.body.append(big);
  let open = null;
  function show(q) { open = q; big.querySelector('img').src = img(q); big.querySelector('b').textContent = q.t; big.querySelector('span').textContent = q.a; big.classList.add('on') }
  function shut() { open = null; big.classList.remove('on') }
  big.onclick = e => { e.stopPropagation(); const C = G.CRUISE; if (open && C && C.play) C.play(row(open)); shut() };
  addEventListener('keydown', e => { if (e.code === 'Escape' && open) shut() });
  addEventListener('pointerdown', e => { if (open && !big.contains(e.target) && !box.contains(e.target)) shut() }, true);
  function build() {
    box.textContent = ''; if (!top.length) return; const s = document.createElement('div'); s.className = 'shelf';
    for (const q of top) { const b = document.createElement('button'); b.className = 'c'; b.style.backgroundImage = `url(${img(q)})`; b.title = `${q.t}, ${q.a}`; b.setAttribute('aria-label', `Look at ${q.t} by ${q.a}`); b.onclick = e => { e.stopPropagation(); open && open.yt === q.yt ? big.click() : show(q) }; s.append(b) }
    box.append(s); if (!pile.length) return;
    const lo = document.createElement('div'); lo.className = 'shelf low'; const p = document.createElement('button'); p.className = 'pile'; p.setAttribute('aria-label', 'Flip through the stack'); for (let i = 0; i < 3; i++) p.append(document.createElement('i'));
    const tag = document.createElement('small'); const paint = () => { const L = [2, 1, 0].map(j => pile[(at + j) % pile.length]); [...p.children].forEach((el, j) => el.style.backgroundImage = `url(${img(L[j])})`); const q = pile[at % pile.length]; tag.textContent = `${q.t}, ${q.a}. Tap the stack for the next one, the cover to look closer`; p.title = `${q.t}, ${q.a}` };
    p.onclick = e => { e.stopPropagation(); const q = pile[at % pile.length]; if (e.offsetY < 40 && e.offsetX < 40 && open && open.yt === q.yt) return big.click(); at = (at + 1) % pile.length; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); paint(); show(pile[at % pile.length]) };
    paint(); lo.append(p); box.append(lo, tag);
  }
  setInterval(() => { const C = G.CRUISE, on = !!(C && C.micro === DF && document.querySelector('#door.gone')); document.body.classList.toggle('atdf', on); if (!on && open) shut() }, 500);
})();
