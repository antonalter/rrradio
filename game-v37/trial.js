/* trial — v27 · 25.12.2026. Who may use what, without knowing who anybody is.
   A browser gets one random number the first time it opens the ride (crypto.randomUUID, kept in localStorage rr-id) and the day it came
   (rr-first). Nothing else is read or sent: no fingerprint, no account, no address. Clearing the browser makes a new number.
   The first week everything is open: all stations, Deepot, the branch of your own. After the week the full version is meant for those who
   paid; that check belongs to the payments side (window.RRPay.full(id), when it exists). Until Anton switches GATE on, nobody is stopped:
   the page only says how many free days are left.
     RRTrial.id   RRTrial.days() → free days left (0 … 7)   RRTrial.full() → may use the full version now   RRTrial.status() → words for the ticket */
(function (G) {
  'use strict';
  const GATE = false, WEEK = 7, DAY = 864e5, get = k => { try { return localStorage.getItem(k) } catch (e) { return null } }, put = (k, v) => { try { localStorage.setItem(k, v) } catch (e) { } };
  let id = get('rr-id'), first = +get('rr-first');
  if (!id) { id = G.crypto && crypto.randomUUID ? crypto.randomUUID() : 'b' + Math.random().toString(36).slice(2) + Date.now().toString(36); put('rr-id', id) }
  if (!first) { first = Date.now(); put('rr-first', String(first)) }
  const days = () => G.RRPass && G.RRPass.state ? Math.max(0, Math.ceil((G.RRPass.state().trialLeft || 0) / DAY)) : Math.max(0, Math.ceil(WEEK - (Date.now() - first) / DAY)), paid = () => { try { if (G.RRPass && G.RRPass.state) return /full|owner/.test(G.RRPass.state().tier || ''); return !!(G.RRPay && G.RRPay.full && G.RRPay.full(id)) } catch (e) { return false } };
  G.RRTrial = {
    id, first, GATE, days,
    full: () => !GATE || days() > 0 || paid(),
    /* the payments side (pass/pass.js, window.RRPass) decides once it is loaded: features 'stations', 'depot', 'drill', 'tune'.
       Without it nobody is stopped while GATE is off */
    can: f => { try { if (G.RRPass && G.RRPass.can) return !!G.RRPass.can(f) } catch (e) { } return !GATE || days() > 0 || paid() },
    paid,
    status: () => paid() ? 'Full version' : days() > 0 ? `Free week: ${days()} ${days() === 1 ? 'day' : 'days'} left of everything` : GATE ? 'Free ride. The full version opens with a subscription' : 'Everything is open for now'
  };
})(window);
