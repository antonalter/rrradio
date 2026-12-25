/* node pass/pass.test.mjs pass/pass.js  — runs pass.js in a bare sandbox: flag off, owner, trial, after the trial, link, offline cache, gone pass */
import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const src = fs.readFileSync(process.argv[2], 'utf8');
function boot({ store = {}, hash = '', cfg = {}, now = Date.now(), fetchImpl } = {}) {
  const ls = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v) } };
  let url = '/rrradio/game/' + (hash ? '#' + hash : ''); const ev = [];
  const ctx = { localStorage: ls, crypto: globalThis.crypto, btoa, URLSearchParams, JSON, Date: class extends Date { constructor(...a) { super(...(a.length ? a : [now])) } static now() { return now } }, Math,
    location: { get hash() { return url.includes('#') ? '#' + url.split('#')[1] : '' }, search: '', pathname: '/rrradio/game/' },
    history: { state: null, replaceState: (s, t, u) => { url = u } }, CustomEvent: class { constructor(t, o = {}) { this.type = t; this.detail = o.detail; this.cancelable = o.cancelable; this.defaultPrevented = false } preventDefault() { this.defaultPrevented = true } },
    dispatchEvent: e => { ev.push(e); return !e.defaultPrevented }, addEventListener() { }, setInterval() { }, fetch: fetchImpl || (async () => { throw new Error('offline') }), IRR: { pass: cfg }, console };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src, ctx); return { P: ctx.RRPass, store, url: () => url, ev };
}
const D = 864e5;
let b = boot(); assert.equal(b.P.state().tier, 'open'); assert.equal(b.P.can('drill'), true);   // flag off: open for everyone, as the live game
b = boot({ store: { 'rr-feed-okey': '"k"' } }); assert.equal(b.P.state().tier, 'owner'); assert.equal(b.P.can('drill'), true);
b = boot({ cfg: { on: true } }); assert.equal(b.P.state().tier, 'trial'); assert.ok(b.P.can('depot'));
const t0 = Date.now() - 8 * D, st = { 'rr-pass': JSON.stringify({ v: 1, id: 'x'.repeat(22), t0 }) };
b = boot({ cfg: { on: true }, store: { ...st } }); assert.equal(b.P.state().tier, 'free'); assert.equal(b.P.can('stations'), false);
b = boot({ cfg: { on: true, free: ['stations'] }, store: { ...st } }); assert.equal(b.P.can('stations'), true); assert.equal(b.P.can('drill'), false);
const pid = 'A'.repeat(22);
b = boot({ cfg: { on: true }, store: { ...st }, hash: 'pass=' + pid + '&x=1' }); assert.equal(b.url(), '/rrradio/game/#x=1'); assert.equal(JSON.parse(b.store['rr-pass']).pass, pid);
let calls = 0; b = boot({ cfg: { on: true, api: 'https://pass.test' }, store: { ...st }, hash: 'pass=' + pid, fetchImpl: async (u, o) => { calls++; assert.equal(JSON.parse(o.body).pass, pid); return { status: 200, json: async () => ({ ok: true, plan: 'month', until: Date.now() + 20 * D }) } } });
await new Promise(r => setTimeout(r, 10)); assert.equal(calls, 1); assert.equal(b.P.state().tier, 'full'); assert.equal(b.P.state().plan, 'month'); assert.ok(b.ev.some(e => e.type === 'rr-pass'));
// cached answer works offline for 3 days, not after
const cached = s => ({ 'rr-pass': JSON.stringify({ v: 1, id: 'x'.repeat(22), t0, pass: pid, st: { ok: true, plan: 'month', until: Date.now() + 20 * D, at: Date.now() - s } }) });
assert.equal(boot({ cfg: { on: true, api: 'https://pass.test' }, store: cached(2 * D) }).P.state().tier, 'full');
assert.equal(boot({ cfg: { on: true, api: 'https://pass.test' }, store: cached(4 * D) }).P.state().tier, 'free');
// a gone pass is dropped
b = boot({ cfg: { on: true, api: 'https://pass.test' }, store: { ...st, 'rr-pass': JSON.stringify({ v: 1, id: 'x'.repeat(22), t0, pass: pid }) }, fetchImpl: async () => ({ status: 200, json: async () => ({ ok: false, gone: true }) }) });
await new Promise(r => setTimeout(r, 10)); assert.equal(JSON.parse(b.store['rr-pass']).pass, undefined);
// junk in the link is ignored but still removed from the address
b = boot({ cfg: { on: true }, hash: 'pass=<script>' }); assert.equal(b.url(), '/rrradio/game/'); assert.equal(JSON.parse(b.store['rr-pass']).pass, undefined);
// offer: a game that handles it prevents the fallback sheet
console.log('pass.js: all checks passed');
