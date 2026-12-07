// Data layer. The page only talks to LGF_API; it never knows whether prices are demo or live.
// Both modes return the same normalised shapes:
//
// Flight offer: { id, airline:{code,name,color,logo}, pricePerPerson, total, currency,
//                 legs:[{from,to,dep,arr,durationMin,stops,via:[]}], bag, refundable }
// Hotel offer:  { id, name, stars, area, score, pricePerNight, total, nights, currency,
//                 amen:[], color, refundable, image }

(function () {
  const CFG = window.LGF_CONFIG;
  const D = window.LGF_DATA;

  // Small seeded RNG so the same search gives the same demo results.
  function rng(seedStr) {
    let h = 1779033703 ^ seedStr.length;
    for (let i = 0; i < seedStr.length; i++) {
      h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
  }

  const pad = (n) => String(n).padStart(2, "0");
  function at(dateStr, minutes) {
    const d = new Date(dateStr + "T00:00:00");
    d.setMinutes(minutes);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- Demo flights ----------
  function demoLeg(r, al, from, to, date, dest) {
    const direct = al.routes.includes(dest.code);
    const stops = direct ? 0 : 1;
    const via = stops ? [al.hub || "IST"] : [];
    const flyMin = Math.round(dest.hours * 60 + (r() * 30 - 10));
    const layover = stops ? Math.round(70 + r() * 260) : 0;
    const depMin = Math.round((3 + r() * 19) * 60 / 5) * 5;
    const durationMin = flyMin + layover + (stops ? 50 : 0);
    return { from, to, dep: at(date, depMin), arr: at(date, depMin + durationMin), durationMin, stops, via };
  }

  async function demoFlights(q) {
    await delay(500);
    // Either end can be the foreign city (the swap button lets people search IST -> BGW too).
    const dest = D.destinations.find((d) => d.code === q.to) || D.destinations.find((d) => d.code === q.from) || D.destinations[0];
    const r = rng(`${q.from}-${q.to}-${q.depart}-${q.ret || ""}-${q.cabin}`);
    const offers = [];
    D.airlines.forEach((al) => {
      // Not every airline serves every route in the demo.
      const serves = al.routes.includes(dest.code) || al.hub;
      if (!serves) return;
      const n = 1 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) {
        const out = demoLeg(r, al, q.from, q.to, q.depart, dest);
        const legs = [out];
        if (q.trip === "return" && q.ret) legs.push(demoLeg(r, al, q.to, q.from, q.ret, dest));
        const stopsFactor = out.stops ? 0.88 : 1;
        let pp = dest.base * al.f * stopsFactor * (0.85 + r() * 0.4) * (legs.length === 2 ? 1.75 : 1);
        if (q.cabin === "business") pp *= 3.1;
        pp = Math.round(pp);
        offers.push({
          id: `${al.code}-${i}-${out.dep}`,
          airline: { code: al.code, name: { ar: al.ar, en: al.en }, color: al.color, logo: null },
          pricePerPerson: pp,
          total: pp * q.adults,
          currency: CFG.currency,
          legs,
          bag: al.code !== "PC" || r() > 0.5,
          refundable: r() > 0.7
        });
      }
    });
    return offers;
  }

  // ---------- Demo hotels ----------
  function nightsBetween(a, b) {
    return Math.max(1, Math.round((new Date(b) - new Date(a)) / 86400000));
  }

  async function demoHotels(q) {
    await delay(450);
    const dest = D.destinations.find((d) => d.city === q.city) || D.destinations[0];
    const list = D.hotels[q.city] || [];
    const nights = nightsBetween(q.checkin, q.checkout);
    const r = rng(`${q.city}-${q.checkin}-${q.checkout}-${q.adults}`);
    const pool = D.hotelPhotos;
    const offset = q.city.length;
    return list.map((h, i) => {
      const per = Math.round(h.base * (0.85 + r() * 0.35) * (q.adults > 2 ? 1.25 : 1));
      return {
        id: `${q.city}-${i}`,
        name: h.name,
        stars: h.stars,
        area: h.area,
        score: h.score,
        pricePerNight: per,
        nights,
        total: per * nights * q.rooms,
        currency: CFG.currency,
        amen: h.amen,
        refundable: r() > 0.45,
        image: window.LGF_IMG(pool[(i + offset) % pool.length], 480)
      };
    });
  }

  // ---------- Live (Netlify functions -> Duffel / LiteAPI) ----------
  async function post(url, body) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`${url} ${res.status}`);
    return res.json();
  }

  async function liveFlights(q) {
    const { offers } = await post(CFG.endpoints.flights, q);
    return offers;
  }

  async function liveHotels(q) {
    const dest = D.destinations.find((d) => d.city === q.city);
    const { offers } = await post(CFG.endpoints.hotels, { ...q, cityName: dest ? dest.en : q.city, countryCode: dest ? dest.country : "" });
    return offers;
  }

  // ---------- Booking requests ----------
  // Demo: stored in this browser only. Live: also POSTed to the book function, which should
  // save it (e.g. Netlify Blobs / a database) and notify the office.
  function makeRef() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return "LGF-" + s;
  }

  async function requestBooking(payload) {
    const ref = makeRef();
    const record = { ref, status: "pending", createdAt: new Date().toISOString(), ...payload };
    if (CFG.mode === "live") {
      try { await post(CFG.endpoints.book, record); } catch (e) { console.warn("book endpoint failed; kept locally", e); }
    }
    // eWAY: create the order and get the approval link the customer opens to pay the first part.
    if (record.plan && CFG.eway && CFG.eway.mode === "live") {
      try {
        const { approvalUrl } = await post(CFG.eway.endpoint, {
          ref, amount: record.offer.total, currency: record.offer.currency,
          months: record.plan.months, kind: record.kind,
          description: record.kind === "flights" ? record.offer.airline.name.en : record.offer.name,
          customer: { name: record.customer.name, phone: record.customer.phone }
        });
        record.ewayUrl = approvalUrl || null;
      } catch (e) { console.warn("eWAY order failed", e); }
    }
    const all = JSON.parse(localStorage.getItem("lgf_bookings") || "{}");
    all[ref] = record;
    localStorage.setItem("lgf_bookings", JSON.stringify(all));
    return record;
  }

  function findBooking(ref) {
    const all = JSON.parse(localStorage.getItem("lgf_bookings") || "{}");
    return all[ref.trim().toUpperCase()] || null;
  }

  window.LGF_API = {
    mode: CFG.mode,
    searchFlights: (q) => (CFG.mode === "live" ? liveFlights(q) : demoFlights(q)),
    searchHotels: (q) => (CFG.mode === "live" ? liveHotels(q) : demoHotels(q)),
    requestBooking,
    findBooking
  };
})();
