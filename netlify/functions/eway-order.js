// Creates an eWAY pay-later order for a booking and returns the approval link.
// Flow (eWAY BNPL engine, "From a shop's website or app"):
//   1. We call POST {EWAY_API_URL}/v1/orders with the amount, items, our order id and a return URL.
//   2. eWAY returns a link to its approval page.
//   3. The customer signs in, picks or confirms the plan, sees the full cost and pays the first part.
//   4. eWAY sends `order.approved` to our webhook; the office then issues the ticket / books the room.
//
// Env vars: EWAY_API_URL, EWAY_API_KEY (merchant key from eWAY), SITE_URL (for the return link).
// Not run against the engine yet: field names follow the engine design doc; confirm with the eWAY team.

const okRef = (s) => /^LGF-[A-Z0-9]{6}$/.test(s || "");

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const base = process.env.EWAY_API_URL, key = process.env.EWAY_API_KEY;
  if (!base || !key) return Response.json({ error: "eWAY not configured" }, { status: 500 });

  let b;
  try { b = await req.json(); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
  const amount = Number(b.amount);
  const months = parseInt(b.months, 10);
  if (!okRef(b.ref) || !(amount > 0) || !(months >= 2 && months <= 12)) {
    return Response.json({ error: "bad order" }, { status: 400 });
  }

  const site = process.env.SITE_URL || "https://letsgofly-travel.netlify.app";
  const res = await fetch(`${base.replace(/\/$/, "")}/v1/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": b.ref },
    body: JSON.stringify({
      merchant_order_id: b.ref,
      amount,
      currency: b.currency || "USD",
      items: [{ name: String(b.description || (b.kind === "flights" ? "Flight" : "Hotel")).slice(0, 120), quantity: 1, amount }],
      preferred_months: months,
      customer: { name: b.customer?.name, phone: b.customer?.phone },
      return_url: `${site}/?booking=${encodeURIComponent(b.ref)}`
    })
  });

  if (!res.ok) {
    console.error("eWAY order error", res.status, (await res.text()).slice(0, 500));
    return Response.json({ error: "eWAY error" }, { status: 502 });
  }
  const data = await res.json();
  return Response.json({ orderId: data.id, approvalUrl: data.approval_url || data.web_url || null });
};
