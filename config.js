/* Fill these in before publishing.
   radio:   public https address of your radio server (Cloudflare Tunnel or a VPS). Empty = page shows "off air".
   support: your Gumroad (or Ko-fi / Patreon) page where people support and get a Deepot key. */
window.IRR = { radio: "https://rrradio-radio.rrradio.workers.dev", support: "", newsletter: "", contact: "", founding: 0,
  /* Lemon Squeezy checkout links, filled at launch: start (€3 first 3 months), year, life (€59), founding (€39, first 100) */
  buy: { start: "", year: "", life: "", founding: "" },
  /* legal notice: who runs rrradio (required in the EU before taking payments) */
  legal: { name: "", address: "", email: "" },
  /* passes (pass/pass.js, branch claude/pass-architecture): on = free week + passes; api = the rrradio-pass worker; buy = checkout links.
     Off until Anton says yes: with on: false everything stays open, as in the live game. */
  pass: { on: false, api: "", trialDays: 7, free: [], prov: "polar", buy: { doner: "", month: "", yearS: "", supporter: "", yearL: "", life: "", tip: "" } } };
/* buy.doner: Polar checkout link of the Döner pass (€6, 3 months; a sale at Polar, "Donate your Döner" in the game).
   buy.tip: a plain tip page with nothing in return (Ko-fi), kept apart from Polar, which takes no donations. */
/* newsletter: a signup URL, e.g. https://buttondown.com/api/emails/embed-subscribe/<your-name> */
/* for testing: ?radio=http://localhost:8800 */
if (new URLSearchParams(location.search).get("radio")) IRR.radio = new URLSearchParams(location.search).get("radio");
/* on this Mac the page plays the local radio */
if (!IRR.radio && location.hostname === "localhost") IRR.radio = "http://localhost:8800";
