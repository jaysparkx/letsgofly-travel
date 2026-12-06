// Saves a booking request so the office can see it (Netlify Blobs, store "bookings").
// This does NOT issue a ticket or reserve a room. Staff confirm availability, take payment,
// then book it in the Duffel / LiteAPI dashboard (or via API once payments are in place).

import { getStore } from "@netlify/blobs";

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let rec;
  try { rec = await req.json(); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }

  if (!/^LGF-[A-Z0-9]{6}$/.test(rec.ref || "") || !rec.customer?.name || !rec.customer?.phone) {
    return Response.json({ error: "bad booking" }, { status: 400 });
  }
  const body = JSON.stringify(rec);
  if (body.length > 20000) return Response.json({ error: "too large" }, { status: 413 });

  const store = getStore("bookings");
  await store.setJSON(rec.ref, { ...rec, receivedAt: new Date().toISOString() });
  return Response.json({ ok: true, ref: rec.ref });
};
