# Let's Go Fly: flights and hotels booking site

A booking website for an Iraqi travel agency. Customers search flights and hotels from Baghdad, Erbil, Basra, Najaf and Sulaymaniyah, pick an offer, and send a booking request. **eWAY pay-later is the main payment option**: the customer splits the price over 2 to 12 months. Cash, Zain Cash, FastPay or bank transfer are also offered.

- Arabic first (right-to-left), with an English switch
- Works on phones and desktops
- No framework and no build step: plain HTML, CSS and JavaScript, plus four small Netlify Functions

> **Current status: demo.** Prices, flight times and hotel rates are generated in the browser so the site can be shown before any supplier contract exists. Airline names, airline logos and destination photos are real. Hotel photos are generic room photos. The office address and phone are placeholders, and no WhatsApp number is set yet.

Live demo: https://letsgofly-travel.netlify.app

---

## Contents

1. [How it works](#how-it-works)
2. [Project structure](#project-structure)
3. [Run it on your computer](#run-it-on-your-computer)
4. [Where real flights and hotels come from](#where-real-flights-and-hotels-come-from)
5. [Payment: eWAY pay-later](#payment-eway-pay-later)
6. [Go-live checklist](#go-live-checklist)
7. [Switch from demo to real prices](#switch-from-demo-to-real-prices)
8. [Deploying](#deploying)
9. [What's not built yet](#whats-not-built-yet)
10. [Costs](#costs)

---

## How it works

```
Customer                     Website                          Office
────────                     ───────                          ──────
Search flight / hotel  ──▶   Shows offers (demo or live)
                             + "or from $X a month" (eWAY)
Pick an offer          ──▶   Booking form: name, phone,
                             payment method (eWAY first,
                             months slider, payment dates)
Send request           ──▶   Reference LGF-XXXXXX
                             eWAY: link to eWAY approval  ──▶  eWAY confirms the first
                             Other: one tap to WhatsApp        payment; staff check the
                                                              price, issue ticket / book
                                                              room, reply on WhatsApp
```

This model is called **request to book**. It can launch before any card gateway. Instant online booking with payment is a later step (see [What's not built yet](#whats-not-built-yet)).

## Project structure

```
public/                    The website (what Netlify serves)
  index.html
  css/style.css
  js/config.js             ← settings you edit: demo/live, WhatsApp, phone, office, IQD rate
  js/data.js               airports, airlines, destinations, demo hotels, photo IDs
  js/i18n.js               all Arabic and English text
  js/api.js                data layer: demo generator, or calls to the functions below
  js/app.js                page logic: search, filters, results, booking form
netlify/functions/
  flights.js               live flight search through Duffel
  hotels.js                live hotel search through LiteAPI
  book.js                  saves booking requests (Netlify Blobs)
  eway-order.js            creates the eWAY pay-later order, returns the approval link
netlify.toml               Netlify settings
serve.cjs                  local preview server (demo mode only)
```

## Run it on your computer

Demo mode (no keys needed):

```bash
node serve.cjs
# open http://localhost:8150
```

With the live APIs (needs the keys from the next section):

```bash
npm install
npm install -g netlify-cli
netlify dev          # reads DUFFEL_TOKEN, LITEAPI_KEY, MARKUP_PCT from your Netlify site or a local .env
```

## Where real flights and hotels come from

You can't get airline or hotel inventory for free from airlines directly. You connect to a supplier's API, and they pay you a commission or you add a markup.

### Flights

| Provider | How to get access | Notes |
|---|---|---|
| **Duffel** (recommended) | Sign up yourself at duffel.com, free test mode | One API for 300+ airlines. You sell on Duffel's IATA licence, so you don't need your own. Reported pricing is around $3 per booking + 1% (sources disagree, ask for a quote). Also sells hotels ("Duffel Stays"). |
| Amadeus Self-Service | **Closed in July 2026** | The free developer API was shut down. Only enterprise contracts remain. Don't plan on it. |
| Sabre / Travelport | Contract, usually IATA accreditation | Widest coverage, heavier setup and minimum volumes. Consider later. |

**Check these two things with Duffel before anything else:**
1. Does it sell the airlines your customers fly: Iraqi Airways, Fly Baghdad, Pegasus, flydubai, Turkish Airlines? Regional and low-cost carriers are often missing from aggregators. Search BGW → IST in test mode on day one.
2. Will it onboard a company registered in Iraq? If not, you may need to sign through a company registered elsewhere.

### Hotels

| Provider | How to get access | Notes |
|---|---|---|
| **LiteAPI** (recommended to start) | Sign up yourself at liteapi.travel, free sandbox | Search, book and cancel in one API, with each hotel's real photos and ratings. Already wired in `netlify/functions/hotels.js`. |
| Duffel Stays | Same Duffel account | One supplier for both flights and hotels. Pricing by quote. |
| RateHawk | Apply as a B2B travel agency | Net rates, you add your markup. Popular with Middle East agencies. |
| Hotelbeds | Apply, they expect volume | Largest wholesale hotel supplier, best net rates once you have volume. |

**Start with Duffel for flights and LiteAPI for hotels.** Both give free test keys, so the site can show real prices before you sign a contract.

## Payment: eWAY pay-later

eWAY (https://eway.now) is the main payment option. The customer picks 2 to 12 months, pays the first part at checkout, then the rest monthly.

What the site shows:
- On every result: "or from $X a month" (the total split over 12 months).
- In the booking form: eWAY is first and selected. A slider picks the months; the form shows today's payment, the monthly payment and every date.
- The split shows the price only. The page says eWAY shows any fee and the full cost before the customer agrees, and it shows no fee numbers itself.

How the money flow works with the eWAY engine:
1. The customer sends the booking with eWAY selected.
2. `netlify/functions/eway-order.js` calls `POST {EWAY_API_URL}/v1/orders` with the amount, the booking reference as the order id, the chosen months and a return link.
3. eWAY returns an approval link. The site shows an "Open eWAY" button.
4. The customer signs in to eWAY, confirms the plan, sees the full cost and pays the first part.
5. eWAY sends `order.approved` to the shop's webhook. The office then issues the ticket or books the room. eWAY pays the agency; the customer repays eWAY.

To turn it on:
- [ ] Merchant account and API key from the eWAY team
- [ ] Netlify environment variables: `EWAY_API_URL`, `EWAY_API_KEY`, `SITE_URL` (e.g. `https://letsgofly-travel.netlify.app`)
- [ ] In `public/js/config.js` set `eway.mode` to `"live"` (it works with flights/hotels still in demo)
- [ ] Confirm the field names in `eway-order.js` with the eWAY team: it follows the engine design and **has not been run against the engine yet**
- [ ] Build the webhook for `order.approved` (not written yet), so staff see which bookings are paid

In demo mode the form and plan work, but no eWAY order is created; the done screen says so.

## Go-live checklist

### 1. Business (the agency)
- [ ] Travel agency licence in Iraq (required to sell tickets legally)
- [ ] Company bank account or payment method to fund the Duffel balance and pay hotel suppliers
- [ ] Terms of sale, cancellation and refund policy, privacy policy (you collect names from passports and phone numbers)
- [ ] Choose your markup (for example 3–6% on flights, 8–15% on hotels)

### 2. Real details in `public/js/config.js`
- [ ] `whatsapp`: office WhatsApp in international format, digits only (964 + the number without its leading 0). It's empty now, and WhatsApp links stay hidden until it's set.
- [ ] `phoneDisplay`: the number as shown in the header (now `0770XXXXXXXX`)
- [ ] `office`: real address and opening hours, in Arabic and English
- [ ] `iqdPerUsd`: current market rate

### 3. Supplier accounts
- [ ] Duffel account → test token (`duffel_test_...`) → live token after approval
- [ ] LiteAPI account → sandbox key → production key after approval

### 4. Hosting
- [ ] Netlify site (already set up, see [Deploying](#deploying))
- [ ] Environment variables in Netlify → Site configuration → Environment variables:
  - `DUFFEL_TOKEN`
  - `LITEAPI_KEY`
  - `MARKUP_PCT` (e.g. `5`)
  - `EWAY_API_URL`, `EWAY_API_KEY`, `SITE_URL` (see [Payment: eWAY pay-later](#payment-eway-pay-later))
- [ ] Your own domain (e.g. `letsgofly.iq` or `.com`). HTTPS is automatic on Netlify.
- [ ] A 1200×630 share image so links look good on WhatsApp and Instagram; then uncomment the `og:image` line in `public/index.html`

### 5. Before taking real customers
- [ ] 20+ real searches in test mode, compared against Skyscanner and Booking.com
- [ ] A staff page to see booking requests. They are saved by `book.js` in Netlify Blobs, but nothing displays them yet.
- [ ] Notify staff of each new request (Telegram bot or email from `book.js`)
- [ ] Rate-limit the search functions so bots can't burn your supplier quota
- [ ] Error monitoring (e.g. Sentry free tier) and analytics

## Switch from demo to real prices

1. Get the Duffel test token and the LiteAPI sandbox key.
2. Add them as Netlify environment variables (`DUFFEL_TOKEN`, `LITEAPI_KEY`, `MARKUP_PCT`).
3. In `public/js/config.js` change `mode: "demo"` to `mode: "live"`.
4. Push to GitHub. Netlify redeploys automatically if the site is connected to the repo, or run `netlify deploy --prod`.
5. Search a few routes and check the results. The functions were written against the Duffel v2 and LiteAPI v3 docs but have **not been run against the real APIs yet**, so expect small field-name fixes. Errors appear in Netlify → Logs → Functions.

When `mode` is `live`, the yellow "sample prices" bar disappears and the results come from the suppliers. The page code doesn't change: demo and live return the same data shape (documented at the top of `public/js/api.js`).

## Deploying

The site is hosted on Netlify. Two ways to deploy:

**A. From your computer**

```bash
npm install
netlify deploy --prod
```

**B. Automatically from GitHub (recommended)**

Netlify → the site → Site configuration → Build & deploy → Link repository → choose this repo. Leave the build command empty: the publish directory (`public`) and functions folder are read from `netlify.toml`. After that, every push to `main` deploys.

## What's not built yet

| Item | Why it matters |
|---|---|
| Staff page for booking requests | Requests are saved but staff can't see them except through WhatsApp |
| Staff notifications | Office should get a ping for every request |
| eWAY webhook | `order.approved` should mark the booking as paid; the endpoint isn't written yet |
| Card payment | Shown as "coming soon". Options: Zain Cash, FastPay, a Visa/Mastercard acquirer |
| Issuing the booking by API | After payment: Duffel `POST /air/orders`, LiteAPI `prebook` + `book` |
| Automatic e-ticket / hotel voucher | Email or WhatsApp after booking |
| Customer accounts | "My booking" only finds requests made in the same browser |
| Search rate limiting | Protects supplier quotas |

## Costs

| Item | Rough cost |
|---|---|
| Netlify (hosting, functions, Blobs) | $0–19 / month |
| Domain | $1–4 / month |
| Duffel | No monthly fee, per-booking fee (get a quote) |
| LiteAPI | No monthly fee, you earn from markup or commission |
| WhatsApp Business app | Free (the WhatsApp API costs extra and isn't needed yet) |

## Credits and sources

- Destination and demo hotel photos: [Unsplash](https://unsplash.com) (free licence)
- Airline logos: Duffel public logo CDN
- Fonts: Noto Kufi Arabic and Readex Pro (Google Fonts)
- Amadeus self-service shutdown: [PhocusWire](https://www.phocuswire.com/amadeus-shut-down-self-service-apis-portal-developers)
- [Duffel pricing](https://duffel.com/pricing), [Duffel Stays](https://duffel.com/blog/introducing-duffel-stays-the-fastest-way-to-sell-accommodation)
- [LiteAPI docs](https://docs.liteapi.travel/reference), [RateHawk API](https://ratehawk.com/lp/en/API), [Hotelbeds API overview](https://www.altexsoft.com/blog/hotelbeds-api-integration/)
