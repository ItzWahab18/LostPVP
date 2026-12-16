import { NextResponse } from "next/server";
import { z } from "zod";
import { db, rateLimit } from "@/lib/db";
import { dbReady } from "@/lib/env";
import { getUser } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { checkPlayer, inGameName } from "@/lib/player";
import { createCheckout, TebexError } from "@/lib/tebex";
import { clientIp } from "@/lib/ip";

const Body = z.object({
  edition: z.enum(["java", "bedrock"]),
  player: z.string().max(40),
  confirmUnverified: z.boolean().default(false),
  coupon: z.string().trim().max(64).optional(),
  giftCard: z.string().trim().max(64).optional(),
  items: z.array(z.object({
    id: z.string().uuid(), quantity: z.number().int().min(1).max(99),
    giftEmail: z.string().email().optional(),
  })).min(1).max(30),
});
const fail = (error: string, status = 400, code?: string) => NextResponse.json({ error, code }, { status });

export async function POST(req: Request) {
  if (!dbReady()) return fail("The store is not set up yet.", 503);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Check your cart details and try again. Gift cards need a valid recipient email.");
  const b = parsed.data;
  const settings = await getSettings();
  if (!settings.checkoutOpen) return fail("Checkout is paused right now. Try again later.", 503);
  const ip = clientIp(req);
  if (!(await rateLimit(`checkout:${ip}`, 10, 300))) return fail("Too many checkout attempts. Wait a few minutes.", 429);

  const who = await checkPlayer(b.edition, b.player);
  if (who.status === "invalid") return fail(b.edition === "java" ? "Java usernames are 3–16 letters, numbers or underscores." : "Enter your Xbox gamertag as it appears in Minecraft.");
  if (who.status === "not_found" && b.edition === "java") return fail("No Java account has that username. Check the spelling.");
  if (who.status !== "verified" && !b.confirmUnverified) return fail("We couldn't verify this name. Confirm that it's spelled exactly right to continue.", 409, "confirm");

  // Only published products can be bought; Tebex IDs and prices never come from the browser.
  const { products, error } = await getCatalog(true);
  if (error) return fail("The payment service isn't responding. Nothing was charged. Try again shortly.", 502);
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = [];
  for (const it of b.items) {
    const p = byId.get(it.id);
    if (!p) return fail("An item in your cart is no longer available. Remove it and try again.");
    if (p.giftCard && !it.giftEmail) return fail(`Enter the email address that should receive ${p.name}.`);
    lines.push({ id: p.tebexId, name: p.name, quantity: p.singleQuantity ? 1 : it.quantity, giftEmail: p.giftCard ? it.giftEmail : undefined });
  }

  const player = inGameName(b.edition, who.name, settings.bedrockPrefix);
  const user = await getUser();
  const { data: order, error: dbErr } = await db().from("orders").insert({
    user_id: user?.id ?? null, player, edition: b.edition,
    items: lines.map(({ id, name, quantity }) => ({ id, name, quantity })),
  }).select("id").single();
  if (dbErr) { console.error(dbErr); return fail("We couldn't start your order. Nothing was charged.", 500); }

  try {
    const { ident, url } = await createCheckout({ username: player, ip, orderId: order.id, coupon: b.coupon || undefined, giftCard: b.giftCard || undefined, items: lines });
    await db().from("orders").update({ basket_ident: ident }).eq("id", order.id);
    return NextResponse.json({ url });
  } catch (e) {
    await db().from("orders").delete().eq("id", order.id).eq("status", "pending").is("transaction_id", null);
    console.error("checkout:", e);
    if (e instanceof TebexError && e.status >= 400 && e.status < 500) return fail(e.message);
    return fail("The payment service isn't responding. Nothing was charged. Try again shortly.", 502);
  }
}
