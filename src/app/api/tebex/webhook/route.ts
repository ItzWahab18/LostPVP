import { NextResponse } from "next/server";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { env, dbReady } from "@/lib/env";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validSignature(raw: string, header: string | null) {
  if (!env.webhookSecret || !header || !/^[0-9a-f]{64}$/i.test(header)) return false;
  const expected = createHmac("sha256", env.webhookSecret).update(createHash("sha256").update(raw, "utf8").digest("hex")).digest();
  return timingSafeEqual(expected, Buffer.from(header, "hex"));
}
function findOrderId(s: any): string | null {
  for (const c of [s?.custom, ...(s?.products ?? []).map((p: any) => p?.custom)]) {
    let v = c;
    if (typeof v === "string") { try { v = JSON.parse(v); } catch { continue; } }
    if (typeof v?.order_id === "string" && UUID.test(v.order_id)) return v.order_id;
  }
  return null;
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-signature"))) return new NextResponse("Invalid signature", { status: 401 });
  let ev: any;
  try { ev = JSON.parse(raw); } catch { return new NextResponse("Invalid JSON", { status: 400 }); }
  if (ev.type === "validation.webhook") return NextResponse.json({ id: ev.id });
  if (!dbReady()) return new NextResponse("Database not configured", { status: 503 });
  if (typeof ev.type !== "string" || !ev.type.startsWith("payment.")) return NextResponse.json({ ignored: true });
  const s = ev.subject;
  if (!ev.id || typeof s?.transaction_id !== "string") return new NextResponse("Malformed event", { status: 400 });

  const price = s.price_paid ?? s.price;
  const items = (s.products ?? []).map((p: any) => ({ id: p.id, name: p.name, quantity: p.quantity ?? 1 }));
  const player = s.products?.[0]?.username?.username ?? s.customer?.username?.username ?? null;
  const { data, error } = await db().rpc("apply_payment_event", {
    p_event_id: String(ev.id), p_type: ev.type, p_txn: s.transaction_id, p_order_id: findOrderId(s),
    p_amount: price?.amount ?? null, p_currency: price?.currency ?? null,
    p_email: s.customer?.email ?? null, p_player: player,
    p_method: s.payment_method?.name ?? null, p_items: items,
  });
  // Non-2xx makes Tebex retry later; the function is idempotent, so retries are safe.
  if (error) { console.error("webhook:", error.message); return new NextResponse("Temporary failure", { status: 500 }); }

  if (data === "newly_paid" && env.discordWebhook) {
    await fetch(env.discordWebhook, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(3000),
      body: JSON.stringify({ allowed_mentions: { parse: [] }, content: `New paid order ${s.transaction_id} for ${player ?? "unknown player"}: ${price?.amount} ${price?.currency}` }),
    }).catch((e) => console.error("discord:", e));
  }
  return NextResponse.json({ result: data });
}
