"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { listPackages, plugin } from "@/lib/tebex";
import { icons } from "@/components/icons";

// Every export here is a public endpoint, so every one of them starts with requireAdmin().
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
function done(path: string, msg: string, ok = true): never {
  revalidatePath("/", "layout");
  redirect(`${path}${path.includes("?") ? "&" : "?"}${ok ? "ok" : "error"}=${encodeURIComponent(msg)}`);
}
const log = (actor: string, action: string, detail: string, ok = true) => db().from("admin_log").insert({ actor, action, detail, ok });

export async function syncProducts() {
  await requireAdmin();
  let pkgs;
  try { pkgs = await listPackages(true); } catch (e) { done("/admin/products", `Couldn't reach Tebex: ${(e as Error).message}`, false); }
  if (pkgs!.length) {
    // New packages arrive unpublished. Existing rows keep their category, perks and flags.
    const { error } = await db().from("products").upsert(pkgs!.map((p) => ({ tebex_id: p.id, tebex_name: p.name })), { onConflict: "tebex_id" });
    if (error) done("/admin/products", error.message, false);
  }
  done("/admin/products", `Synced ${pkgs!.length} package${pkgs!.length === 1 ? "" : "s"} from Tebex.`);
}
export async function saveProduct(id: string, f: FormData) {
  await requireAdmin();
  const published = f.get("published") === "on", category = s(f, "category") || null;
  if (published && !category) done("/admin/products", "Choose a category before publishing a product.", false);
  const ends = s(f, "ends_at");
  const { error } = await db().from("products").update({
    published, category_id: category, featured: f.get("featured") === "on", gift_card: f.get("gift_card") === "on",
    ends_at: ends ? new Date(`${ends}:00+05:30`).toISOString() : null,
    perks: s(f, "perks").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 30),
    position: parseInt(s(f, "position")) || 0,
  }).eq("id", id);
  done("/admin/products", error ? error.message : "Product saved.", !error);
}
export async function deleteProduct(id: string) {
  await requireAdmin();
  const { error } = await db().from("products").delete().eq("id", id);
  done("/admin/products", error ? error.message : "Product removed from this site. It still exists in Tebex.", !error);
}
export async function saveCategory(id: string | null, f: FormData) {
  await requireAdmin();
  const row = { name: s(f, "name"), slug: s(f, "slug").toLowerCase(), description: s(f, "description"),
    icon: s(f, "icon") in icons ? s(f, "icon") : "package", position: parseInt(s(f, "position")) || 0, visible: f.get("visible") === "on" };
  if (!row.name || !/^[a-z0-9-]+$/.test(row.slug)) done("/admin/categories", "A category needs a name and a slug using a–z, 0–9 and dashes.", false);
  const q = id ? db().from("categories").update(row).eq("id", id) : db().from("categories").insert(row);
  const { error } = await q;
  done("/admin/categories", error ? error.message : "Category saved.", !error);
}
export async function deleteCategory(id: string) {
  await requireAdmin();
  const { error } = await db().from("categories").delete().eq("id", id);
  done("/admin/categories", error ? error.message : "Category deleted.", !error);
}
export async function verifyPayment(orderId: string, txn: string) {
  await requireAdmin();
  let msg: string, ok = true;
  try {
    const p = await plugin(`/payments/${encodeURIComponent(txn)}`);
    msg = `Tebex says: status ${p.status}, ${p.amount} ${p.currency?.iso_4217 ?? ""}, player ${p.player?.name ?? "unknown"}.`;
  } catch (e) { msg = `Couldn't verify with Tebex: ${(e as Error).message}`; ok = false; }
  done(`/admin/orders/${orderId}`, msg, ok);
}
export async function redeliver(orderId: string, f: FormData) {
  const u = await requireAdmin();
  const path = `/admin/orders/${orderId}`;
  const { data: o } = await db().from("orders").select("*").eq("id", orderId).single();
  if (!o || o.status !== "paid") done(path, "Only paid orders can be re-delivered.", false);
  const item = (o.items as any[]).find((i) => String(i.id) === s(f, "package"));
  if (!item || !o.player) done(path, "That package isn't part of this order.", false);
  const secret = env.gameSecrets[parseInt(s(f, "server")) || 0];
  try {
    await plugin("/payments", { method: "POST", body: JSON.stringify({ ign: o.player, price: 0, note: `Re-delivery of ${o.transaction_id} by ${u.email}`, packages: [{ id: Number(item.id), options: {} }] }) }, secret);
  } catch (e) {
    await log(u.email!, "redeliver", `${o.transaction_id}: ${item.name}: ${(e as Error).message}`, false);
    done(path, `Tebex refused the re-delivery: ${(e as Error).message}`, false);
  }
  await log(u.email!, "redeliver", `${o.transaction_id}: ${item.name} to ${o.player}`);
  done(path, `${item.name} was queued again for ${o.player}.`);
}
export async function createCoupon(f: FormData) {
  const u = await requireAdmin();
  const code = s(f, "code").toUpperCase(), type = s(f, "type"), value = parseInt(s(f, "value")), expires = s(f, "expires"), uses = parseInt(s(f, "uses"));
  if (!/^[A-Z0-9_-]{3,40}$/.test(code) || !(value > 0) || (type === "percentage" && value > 100)) done("/admin/promotions", "Use a code of 3–40 letters or numbers and a valid discount.", false);
  try {
    await plugin("/coupons", { method: "POST", body: JSON.stringify({
      code, effective_on: "cart", packages: [], categories: [], discount_type: type === "value" ? "value" : "percentage",
      discount_amount: type === "value" ? value : 0, discount_percentage: type === "value" ? 0 : value,
      redeem_unlimited: !(uses > 0), expire_limit: uses > 0 ? uses : 0, expire_never: !expires, expire_date: expires || undefined,
      start_date: new Date().toISOString().slice(0, 10), basket_type: "both", minimum: 0, discount_application_method: 1, note: `Created by ${u.email}`,
    }) });
  } catch (e) { done("/admin/promotions", `Tebex refused the code: ${(e as Error).message}`, false); }
  await log(u.email!, "coupon.create", code);
  done("/admin/promotions", `Discount code ${code} is live.`);
}
export async function deleteCoupon(id: string) {
  const u = await requireAdmin();
  try { await plugin(`/coupons/${encodeURIComponent(id)}`, { method: "DELETE" }); } catch (e) { done("/admin/promotions", (e as Error).message, false); }
  await log(u.email!, "coupon.delete", id);
  done("/admin/promotions", "Discount code deleted.");
}
export async function createGiftCard(f: FormData) {
  const u = await requireAdmin();
  const amount = Number(s(f, "amount")), expires = s(f, "expires");
  if (!(amount > 0) || !expires) done("/admin/promotions", "Enter an amount and an expiry date.", false);
  let code = "";
  try {
    const r = await plugin("/gift-cards", { method: "POST", body: JSON.stringify({ amount, expires_at: `${expires} 23:59:59`, note: s(f, "note") }) });
    code = r.data?.code ?? "";
  } catch (e) { done("/admin/promotions", `Tebex refused the gift card: ${(e as Error).message}`, false); }
  await log(u.email!, "giftcard.create", String(amount));
  done("/admin/promotions", `Gift card created: ${code}`);
}
export async function voidGiftCard(id: string) {
  const u = await requireAdmin();
  try { await plugin(`/gift-cards/${encodeURIComponent(id)}`, { method: "DELETE" }); } catch (e) { done("/admin/promotions", (e as Error).message, false); }
  await log(u.email!, "giftcard.void", id);
  done("/admin/promotions", "Gift card voided.");
}
export async function staffReply(id: string, f: FormData) {
  await requireAdmin();
  const body = s(f, "body"), status = s(f, "status");
  if (body) {
    const { error } = await db().from("ticket_messages").insert({ ticket_id: id, from_staff: true, body: body.slice(0, 5000) });
    if (error) done(`/admin/tickets/${id}`, error.message, false);
  }
  const { error } = await db().from("tickets").update({ status: ["open", "answered", "closed"].includes(status) ? status : "answered", updated_at: new Date().toISOString() }).eq("id", id);
  done(`/admin/tickets/${id}`, error ? error.message : "Ticket updated.", !error);
}
export async function saveSettings(f: FormData) {
  const u = await requireAdmin();
  const invite = s(f, "discordInvite");
  if (invite && !/^https:\/\/(discord\.gg|discord\.com\/invite)\//.test(invite)) done("/admin/settings", "The Discord invite must start with https://discord.gg/", false);
  const data = { javaIp: s(f, "javaIp"), bedrockIp: s(f, "bedrockIp"), bedrockPort: s(f, "bedrockPort") || "19132", bedrockPrefix: s(f, "bedrockPrefix"),
    discordInvite: invite, discordGuildId: s(f, "discordGuildId"), announcement: s(f, "announcement"),
    showRecent: f.get("showRecent") === "on", checkoutOpen: f.get("checkoutOpen") === "on" };
  const { error } = await db().from("settings").upsert({ id: 1, data });
  if (!error) await log(u.email!, "settings.save", "");
  done("/admin/settings", error ? error.message : "Settings saved.", !error);
}
