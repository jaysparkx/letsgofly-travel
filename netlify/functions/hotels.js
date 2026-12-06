// Live hotel search through LiteAPI (https://docs.liteapi.travel).
// Needs env var LITEAPI_KEY (sandbox key first). Optional MARKUP_PCT, e.g. 6 for 6%.
// Step 1: hotel list for the city (name, stars, rating, photo).
// Step 2: rates for those hotels on the chosen dates.
// Field names follow LiteAPI v3; check them against the docs when you get your key.

const BASE = "https://api.liteapi.travel/v3.0";
const okDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const key = process.env.LITEAPI_KEY;
  if (!key) return Response.json({ error: "LITEAPI_KEY not set" }, { status: 500 });

  let q;
  try { q = await req.json(); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
  if (!okDate(q.checkin) || !okDate(q.checkout) || !q.cityName || !/^[A-Z]{2}$/.test(q.countryCode || "")) {
    return Response.json({ error: "bad query" }, { status: 400 });
  }
  const adults = Math.min(Math.max(parseInt(q.adults, 10) || 2, 1), 8);
  const rooms = Math.min(Math.max(parseInt(q.rooms, 10) || 1, 1), 5);
  const headers = { "X-API-Key": key, Accept: "application/json", "Content-Type": "application/json" };

  // 1) Hotels in the city
  const listUrl = `${BASE}/data/hotels?countryCode=${q.countryCode}&cityName=${encodeURIComponent(q.cityName)}&limit=60`;
  const listRes = await fetch(listUrl, { headers });
  if (!listRes.ok) {
    console.error("LiteAPI hotels", listRes.status, (await listRes.text()).slice(0, 500));
    return Response.json({ error: "supplier error" }, { status: 502 });
  }
  const hotels = (await listRes.json()).data || [];
  if (!hotels.length) return Response.json({ offers: [] });
  const byId = Object.fromEntries(hotels.map((h) => [h.id, h]));

  // 2) Rates
  const rateRes = await fetch(`${BASE}/hotels/rates`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      hotelIds: hotels.map((h) => h.id),
      checkin: q.checkin,
      checkout: q.checkout,
      currency: "USD",
      guestNationality: "IQ",
      occupancies: Array.from({ length: rooms }, () => ({ adults: Math.ceil(adults / rooms) })),
      timeout: 8
    })
  });
  if (!rateRes.ok) {
    console.error("LiteAPI rates", rateRes.status, (await rateRes.text()).slice(0, 500));
    return Response.json({ error: "supplier error" }, { status: 502 });
  }
  const rates = (await rateRes.json()).data || [];

  const nights = Math.max(1, Math.round((new Date(q.checkout) - new Date(q.checkin)) / 86400000));
  const markup = 1 + (parseFloat(process.env.MARKUP_PCT || "0") / 100);

  const offers = rates.map((r) => {
    const h = byId[r.hotelId] || {};
    // Cheapest room type for this hotel
    const best = (r.roomTypes || [])
      .map((rt) => ({ rt, amount: +(rt.offerRetailRate?.amount ?? rt.rates?.[0]?.retailRate?.total?.[0]?.amount ?? Infinity) }))
      .sort((a, b) => a.amount - b.amount)[0];
    if (!best || !isFinite(best.amount)) return null;
    const total = Math.ceil(best.amount * markup);
    const refundable = (best.rt.rates || []).some((x) => x.cancellationPolicies?.refundableTag === "RFN");
    return {
      id: `${r.hotelId}:${best.rt.offerId || ""}`,
      hotelId: r.hotelId,
      offerId: best.rt.offerId || null,
      name: h.name || r.hotelId,
      stars: Math.round(h.stars || 0),
      area: { ar: h.address || h.city || "", en: h.address || h.city || "" },
      score: h.rating ? +h.rating : null,
      pricePerNight: Math.ceil(total / nights),
      nights,
      total,
      currency: best.rt.offerRetailRate?.currency || "USD",
      amen: [],
      refundable,
      image: h.main_photo || h.thumbnail || null
    };
  }).filter(Boolean);

  return Response.json({ offers });
};
