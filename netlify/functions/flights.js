// Live flight search through Duffel (https://duffel.com/docs/api).
// Needs env var DUFFEL_TOKEN (use a duffel_test_... token first). Optional MARKUP_PCT, e.g. 4 for 4%.
// Returns the same offer shape the page's demo mode produces (see js/api.js).

const DUFFEL = "https://api.duffel.com/air/offer_requests?return_offers=true&supplier_timeout=20000";

function isoDurationToMin(d) {
  const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/.exec(d || "") || [];
  return (+(m[1] || 0)) * 1440 + (+(m[2] || 0)) * 60 + (+(m[3] || 0));
}

const okDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
const okCode = (s) => /^[A-Z]{3}$/.test(s || "");

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const token = process.env.DUFFEL_TOKEN;
  if (!token) return Response.json({ error: "DUFFEL_TOKEN not set" }, { status: 500 });

  let q;
  try { q = await req.json(); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
  const adults = Math.min(Math.max(parseInt(q.adults, 10) || 1, 1), 9);
  if (!okCode(q.from) || !okCode(q.to) || !okDate(q.depart) || (q.ret && !okDate(q.ret))) {
    return Response.json({ error: "bad query" }, { status: 400 });
  }

  const slices = [{ origin: q.from, destination: q.to, departure_date: q.depart }];
  if (q.trip === "return" && q.ret) slices.push({ origin: q.to, destination: q.from, departure_date: q.ret });

  const res = await fetch(DUFFEL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Duffel-Version": "v2",
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify({
      data: {
        slices,
        passengers: Array.from({ length: adults }, () => ({ type: "adult" })),
        cabin_class: q.cabin === "business" ? "business" : "economy",
        max_connections: 1
      }
    })
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("Duffel error", res.status, text.slice(0, 500));
    return Response.json({ error: "supplier error" }, { status: 502 });
  }

  const { data } = await res.json();
  const markup = 1 + (parseFloat(process.env.MARKUP_PCT || "0") / 100);

  const offers = (data.offers || [])
    .sort((a, b) => +a.total_amount - +b.total_amount)
    .slice(0, 60)
    .map((o) => {
      const total = Math.ceil(+o.total_amount * markup);
      const firstSeg = o.slices[0]?.segments[0];
      const bag = (firstSeg?.passengers?.[0]?.baggages || []).some((b) => b.type === "checked" && b.quantity > 0);
      return {
        id: o.id,
        airline: {
          code: o.owner.iata_code,
          name: { ar: o.owner.name, en: o.owner.name },
          color: "#0b2a3c",
          logo: o.owner.logo_symbol_url || null
        },
        pricePerPerson: Math.ceil(total / adults),
        total,
        currency: o.total_currency,
        legs: o.slices.map((s) => {
          const segs = s.segments;
          return {
            from: s.origin.iata_code,
            to: s.destination.iata_code,
            dep: segs[0].departing_at.slice(0, 16),
            arr: segs[segs.length - 1].arriving_at.slice(0, 16),
            durationMin: isoDurationToMin(s.duration),
            stops: segs.length - 1,
            via: segs.slice(0, -1).map((g) => g.destination.iata_code)
          };
        }),
        bag,
        refundable: !!o.conditions?.refund_before_departure?.allowed,
        expiresAt: o.expires_at
      };
    });

  return Response.json({ offers });
};
