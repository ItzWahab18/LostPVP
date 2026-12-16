import "server-only";
import { env } from "./env";

export type TebexPackage = {
  id: number; name: string; description: string; image: string | null; type: string;
  base_price: number; total_price: number; currency: string; discount: number; disable_quantity: boolean;
  category?: { id: number; name: string };
};
type Basket = { ident: string; complete: boolean; total_price: number; currency: string; links: { checkout?: string; payment?: string } };

const headless = () => `${env.headlessUrl}/api`;
const account = () => `${headless()}/accounts/${env.tebexToken}`;

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(url, {
    ...(init.next ? {} : { cache: "no-store" }), ...init, signal: AbortSignal.timeout(12000),
    headers: { Accept: "application/json", "Content-Type": "application/json", ...init.headers },
  });
  const text = await r.text();
  let body: any = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* non-JSON error page */ }
  if (!r.ok || body?.success === false)
    throw new TebexError(body?.detail || body?.message || body?.error_message || body?.title || `Tebex returned HTTP ${r.status}`, r.status);
  return body as T;
}
export class TebexError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function listPackages(fresh = false) {
  if (!env.tebexToken) throw new TebexError("TEBEX_PUBLIC_TOKEN is not set", 0);
  const r = await call<{ data: TebexPackage[] }>(`${account()}/packages`, fresh ? {} : { next: { revalidate: 60 } });
  return r.data;
}

export async function createCheckout(o: {
  username: string; ip: string | null; orderId: string; coupon?: string; giftCard?: string;
  items: { id: number; quantity: number; giftEmail?: string }[];
}) {
  if (!env.tebexToken) throw new TebexError("TEBEX_PUBLIC_TOKEN is not set", 0);
  const authed = env.tebexPrivate && o.ip
    ? { Authorization: "Basic " + Buffer.from(`${env.tebexToken}:${env.tebexPrivate}`).toString("base64") } : undefined;
  const { data: created } = await call<{ data: Basket }>(`${account()}/baskets`, {
    method: "POST", headers: authed,
    body: JSON.stringify({
      username: o.username, ...(authed ? { ip_address: o.ip } : {}),
      custom: { order_id: o.orderId },
      complete_url: `${env.site}/checkout/complete?order=${o.orderId}`,
      cancel_url: `${env.site}/cart`, complete_auto_redirect: true,
    }),
  });
  const id = encodeURIComponent(created.ident);
  for (const it of o.items)
    await call(`${headless()}/baskets/${id}/packages`, {
      method: "POST",
      body: JSON.stringify({ package_id: String(it.id), quantity: it.quantity, ...(it.giftEmail ? { variable_data: { giftcard_to: it.giftEmail } } : {}) }),
    });
  if (o.coupon) await call(`${account()}/baskets/${id}/coupons`, { method: "POST", body: JSON.stringify({ coupon_code: o.coupon }) });
  if (o.giftCard) await call(`${account()}/baskets/${id}/giftcards`, { method: "POST", body: JSON.stringify({ card_number: o.giftCard }) });
  const { data: basket } = await call<{ data: Basket }>(`${account()}/baskets/${id}`);
  const url = basket.links?.checkout;
  if (!url || !/^https:\/\//.test(url)) throw new TebexError("Tebex did not return a checkout link", 502);
  return { ident: created.ident, url };
}

/** Plugin API (game server secret key). Used by the admin panel only. */
export async function plugin<T = any>(path: string, init: RequestInit = {}, secret = env.gameSecrets[0]) {
  if (!secret) throw new TebexError("TEBEX_GAME_SECRET is not set", 0);
  return call<T>(`${env.pluginUrl}${path}`, { ...init, headers: { "X-Tebex-Secret": secret } });
}
