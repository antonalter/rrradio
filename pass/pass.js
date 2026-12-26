/* rrradio pass · who may open what, in this browser. window.RRPass. No accounts, no fingerprinting.
   The first visit keeps a random number and the start time in localStorage (rr-pass) and nowhere else: the free week is counted
   here and never sent anywhere. A personal link (…/game/#pass=<id>) is checked with the pass server (IRR.pass.api) and the
   answer kept for 3 days, so the game also works offline. The owner's admin key always counts as the full game.

   Contract with the game (agreed with the game thread, 25.12.2026):
     RRPass.can(f)     f: 'stations' | 'depot' | 'drill' | 'tune'  -> true / false
     RRPass.state()    { tier: 'owner'|'open'|'full'|'trial'|'free', trialLeft, until, plan }
     RRPass.on(fn)     and window event 'rr-pass', when the state changes
     RRPass.offer(f)   window event 'rr-pass-offer' {detail:{feature}}; a game that draws its own sheet calls e.preventDefault(),
                       otherwise a small sheet of its own opens
   Switch: IRR.pass = { on: false, api: '', trialDays: 7, free: [], buy: { doner: '', month: '', supporter: '', life: '', tip: '' }, prov: 'polar' }.
   With on: false everything is open (tier 'open'), as the game is today while payments don't exist (agreed with the game thread).
   With on: true and no api, the free week works and links wait. */
(function () {
  'use strict';
  const C = Object.assign({ on: false, api: '', trialDays: 7, free: [], buy: {}, prov: 'polar', page: '' }, (window.IRR && IRR.pass) || {});
  const FEATURES = ['stations', 'depot', 'drill', 'tune'], DAY = 864e5, FRESH = 6 * 36e5, OFFLINE = 3 * DAY, K = 'rr-pass';
  const rnd = () => { const b = crypto.getRandomValues(new Uint8Array(16)); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };
  const okId = s => typeof s === 'string' && /^[A-Za-z0-9_-]{22}$/.test(s);
  let m; try { m = JSON.parse(localStorage.getItem(K)) } catch (e) { }
  if (!m || !m.id) m = { v: 1, id: rnd(), t0: Date.now() };
  const save = () => { try { localStorage.setItem(K, JSON.stringify(m)) } catch (e) { } };
  save();

  /* the link: take it out of the address at once, so it does not end up in a screenshot, a bookmark or a shared tab */
  (function readLink() {
    const h = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search), p = h.get('pass') || q.get('pass');
    if (!p) return;
    if (okId(p) && p !== m.pass) { m.pass = p; m.st = null; save() }
    h.delete('pass'); q.delete('pass');
    const rest = h.toString(), qs = q.toString();
    try { history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + (rest ? '#' + rest : '')) } catch (e) { }
  })();

  const owner = () => { try { return !!(JSON.parse(localStorage.getItem('rr-feed-okey') || '""') || JSON.parse(localStorage.getItem('rrd_adm') || '{}').key) } catch (e) { return false } };
  const paidUntil = () => m.st && m.st.ok && Date.now() - m.st.at < OFFLINE ? m.st.until : 0;
  function state() {
    if (owner()) return { tier: 'owner', trialLeft: 0, until: null, plan: null };
    if (!C.on) return { tier: 'open', trialLeft: 0, until: null, plan: null };
    const u = paidUntil(); if (u > Date.now()) return { tier: 'full', trialLeft: 0, until: u, plan: m.st.plan };
    const left = m.t0 + C.trialDays * DAY - Date.now();
    return left > 0 ? { tier: 'trial', trialLeft: left, until: m.t0 + C.trialDays * DAY, plan: null } : { tier: 'free', trialLeft: 0, until: null, plan: null };
  }
  const can = f => { const s = state(); return s.tier !== 'free' || (C.on && (C.free || []).includes(f)) };

  const subs = []; let last = JSON.stringify(state());
  function changed() { const s = state(), j = JSON.stringify({ ...s, trialLeft: s.trialLeft > 0 }); if (j === last) return; last = j; for (const f of subs) try { f(s) } catch (e) { } dispatchEvent(new CustomEvent('rr-pass', { detail: s })) }
  last = JSON.stringify({ ...state(), trialLeft: state().trialLeft > 0 });

  async function check(force) {
    if (!C.on || !C.api || !m.pass) return;
    if (!force && m.st && Date.now() - m.st.at < FRESH) return;
    try {
      const r = await fetch(C.api.replace(/\/$/, '') + '/status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pass: m.pass, dev: m.id }), cache: 'no-store' });
      if (r.status === 503) return;   /* server switched off: keep what we had */
      const j = await r.json();
      if (j.gone) { delete m.pass; m.st = null } else m.st = { ok: !!j.ok, plan: j.plan || null, until: j.until || 0, merch: j.merch || null, full: !!j.full, at: Date.now() };
      save(); changed();
    } catch (e) { /* offline: the last answer stays good for 3 days */ }
  }

  /* the fallback sheet, for pages that do not draw their own. Plain DOM, no styles beyond what it needs */
  function sheet(feature) {
    let d = document.getElementById('rr-pass-sheet'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'rr-pass-sheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'rrradio pass');
    d.style.cssText = 'position:fixed;inset:auto 16px 16px auto;max-width:360px;z-index:99;padding:18px 20px;border-radius:14px;background:#17191D;color:#eee;font:15px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px #0008';
    const s = state(), el = (t, x) => { const e = document.createElement(t); if (x != null) e.textContent = x; return e };
    d.append(el('b', 'The whole city'), el('p', s.tier === 'trial' ? `Your free week has ${Math.ceil(s.trialLeft / DAY)} days left.` : 'Small stations, Depot, your own branches and deep tuning open with a pass. The six main stations stay free.'));
    const row = el('div'); row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';
    const go = (label, url) => { if (!url) return; const a = el('a', label); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = 'padding:8px 12px;border-radius:99px;background:#E6B93A;color:#111;text-decoration:none'; a.onclick = () => { m.claim = m.claim || rnd(); save() }; row.append(a) };
    go('Donate your Döner: €6, 3 months', link(C.buy.doner)); go('€1 first month, then €3', link(C.buy.month)); go('Supporter: €49 once, a year and merch', link(C.buy.supporter)); go('For life: €99 once, two merch items', link(C.buy.life));
    if (!row.children.length) row.append(el('small', 'Passes open soon.'));
    if (C.buy.tip) { const t = el('a', 'Just a tip, nothing in return'); t.href = C.buy.tip; t.target = '_blank'; t.rel = 'noopener'; t.style.cssText = 'display:block;margin-top:10px;color:#aaa'; d.append(t) }
    const have = el('button', 'I have a link'); have.style.cssText = 'padding:8px 12px;border-radius:99px;border:1px solid #555;background:none;color:inherit';
    have.onclick = () => { const v = prompt('Paste your rrradio link'); const p = v && (v.match(/pass=([A-Za-z0-9_-]{22})/) || [])[1]; if (p) { m.pass = p; m.st = null; save(); check(true).then(() => d.remove()) } };
    const x = el('button', '×'); x.setAttribute('aria-label', 'Close'); x.style.cssText = 'position:absolute;top:6px;right:10px;background:none;border:0;color:inherit;font-size:20px'; x.onclick = () => d.remove();
    row.append(have); d.append(row, x); document.body.append(d);
  }
  /* our claim id rides along to the webhook (Polar: reference_id, Lemon Squeezy: custom data), so the pass page in this browser
     finds the pass even if the buyer closes the tab before the redirect; Polar also sends the buyer back with its checkout id */
  function link(u) { if (!u) return ''; m.claim = m.claim || rnd(); save(); const j = u.includes('?') ? '&' : '?'; return u + j + (C.prov === 'lemonsqueezy' ? 'checkout[custom][claim]=' : 'reference_id=') + m.claim }
  function offer(feature) { const e = new CustomEvent('rr-pass-offer', { detail: { feature, state: state() }, cancelable: true }); if (dispatchEvent(e)) sheet(feature) }

  window.RRPass = { can, state, offer, check, on: f => subs.push(f), features: FEATURES, get claim() { return m.claim || null }, get pass() { return m.pass || null }, get config() { return C } };
  check(); setInterval(changed, 60e3); setInterval(() => check(), FRESH); addEventListener('storage', e => { if (e.key === K || e.key === 'rr-feed-okey') { try { m = JSON.parse(localStorage.getItem(K)) || m } catch (x) { } changed() } });
})();
