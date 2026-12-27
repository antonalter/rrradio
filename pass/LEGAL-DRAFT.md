# Drafts for terms, privacy and refunds · NOT published

Written 25.12.2026 for the pass model (free week, €1 first month then €3, supporter once). Nothing here is live and
nothing here is legal advice: a lawyer reads it before it replaces terms.html / privacy.html (see the architecture doc).
Decided by Anton 25.12.2026: Polar as merchant of record, supporter €49 for 12 months + one merch item, for life €99 + two items, up to 3 browsers per link, one price everywhere. Placeholders: [Provider] = Polar (Paddle if Polar says no), [Shop] = Fourthwall or Spreadshop.

## terms.html, section 3 (replaces "Deepot: price, payment, cancellation")

- **Free week.** The first time you open the game in a browser, everything is open for 7 days. No card, no account.
  The week is counted in that browser only.
- **Free for good.** The six main stations, the live air, Focus, Not the vibe and Remove stay free.
- **The pass.** Small stations, Depot, your own branches and deep tuning open with a pass:
  - *Monthly:* €1 for the first month, then €3 a month. It renews by itself until you cancel. Cancel any time from the
    receipt or [Provider]'s customer page; the pass stays open to the end of the month you paid for.
  - *Döner (in the game: "Donate your Döner"):* a single payment of €6 for 3 months of the pass. It does not renew. Another
    Döner from the same browser adds 3 more months. Despite the name, it is a purchase of access, not a donation.
  - *Year packs:* a single payment for 12 months of the pass plus a code for one item from [Shop]: €39 with a sticker sheet,
    €49 with a tee, €79 with a hoodie. They do not renew. Code ALREADYPAYING takes 20% off a year pack; nobody checks it.
  - *Supporter for life:* a single payment of €99 for the pass for as long as rrradio runs, plus codes for two items from [Shop].
    If rrradio ever stops, the game's last version is left open for everyone. "For life" covers rrradio's own features; it
    cannot promise that any record stays on YouTube or another service. [Lawyer: wording of "for life".]
- **Who sells it.** Passes are sold by our reseller and merchant of record, [Provider], under its buyer terms. Prices include
  VAT where it applies.
- **Your link.** After paying you get a personal link. It is your pass: keep it private. It works in up to 3 of your own
  browsers. We can replace a leaked link with a new one.
- **Merch.** The merch item is a thank-you. [Shop] sells, prints and ships it under its own terms; you give your address to
  [Shop], not to us. Shipping limits of [Shop] apply.
- **Not for music.** Paying for a pass pays for the game and the work of curating, not for music. Every record also plays
  free on its main station.

- **Tips.** A tip ("Just ayran") goes through Ko-fi to the operator directly. It buys nothing and opens nothing.

## terms.html, section 4 (refunds)

- We refund any payment you ask about within 14 days, no questions. For a supporter whose merch code has been used, we
  refund the payment minus [the item's cost]. [Lawyer: check this against the EU right of withdrawal.]
- EU/UK consumers have a legal 14-day right of withdrawal. The pass is digital content that starts at once; at checkout you
  agree to that and confirm you know the legal right then ends. Our own 14-day refund stays.

## privacy.html, new rows for the table

| When | What is processed | Why | Kept |
|---|---|---|---|
| You open the game the first time | A random number and the start time, in your browser's storage only. Nothing is sent. | To count your free week (needed for the service you asked for) | Until you clear the site's data |
| You open a personal link | The pass number from the link, and, to count browsers, a random browser number. Our pass server (Cloudflare) keeps the pass's plan, end date, the provider's order number and a salted hash of up to 3 browser numbers. | To give you what you paid for (Art. 6(1)(b) GDPR) | Until 90 days after the pass ends |
| You pay | [Provider] processes your name, email, country and payment details as merchant of record and tells our server only that an order or subscription with a given number was paid, renewed, cancelled or refunded. | Contract (Art. 6(1)(b)); [Provider]'s own legal duties | By [Provider], per its policy |
| You ask for a lost link | The order number and email you type are sent to [Provider] to check that they match. We don't keep the email. | Contract | Not stored; a count of tries per order for one day |
| You redeem the merch code | [Shop] processes your name and address to ship the item. We only know which code went to which pass. | Contract, by [Shop] | By [Shop], per its policy |

## imprint.html

Operator name, postal address and email go into `config.js → legal`. Required in the EU before the first payment.
