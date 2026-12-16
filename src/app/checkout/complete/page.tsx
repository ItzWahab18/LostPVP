import Link from "next/link";
import { db } from "@/lib/db";
import { dbReady } from "@/lib/env";
import { AutoRefresh } from "@/components/client";
import { ClearCart } from "@/components/cart";

export const metadata = { title: "Your order", robots: { index: false } };
const copy: Record<string, [string, string]> = {
  pending: ["Waiting for payment confirmation", "This page updates by itself. UPI payments are usually confirmed within a minute or two. Please don't pay again."],
  paid: ["Payment confirmed", "Your purchase has been sent to the server's delivery queue. Join LOSTPVP to receive it. If it hasn't arrived in 15 minutes, open a support ticket."],
  declined: ["The payment didn't go through", "Your bank or payment app declined it. You can go back to your cart and try again."],
  disputed: ["This payment is under dispute", "Open a support ticket if you need help with this order."],
  refunded: ["This order was refunded", "Refunds can take a few working days to reach your account."],
  chargeback: ["This payment was charged back", "Open a support ticket if you think this is a mistake."],
};
export default async function Page({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  const { data } = dbReady() && order && /^[0-9a-f-]{36}$/i.test(order)
    ? await db().from("orders").select("status, player, transaction_id").eq("id", order).maybeSingle() : { data: null };
  const [title, body] = data ? copy[data.status] : ["We couldn't find that order", "Check your order history, or open a support ticket with your Tebex transaction ID."];
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      {data?.status === "pending" && <AutoRefresh seconds={5} />}
      {data && data.status !== "pending" && data.status !== "declined" && <ClearCart />}
      <h1 className="text-4xl text-gold">{title}</h1>
      <p className="mt-4 text-muted">{body}</p>
      {data?.player && <p className="panel mx-auto mt-8 max-w-xs p-4 text-sm">Player: <strong>{data.player}</strong>{data.transaction_id && <span className="mt-1 block text-muted">{data.transaction_id}</span>}</p>}
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Link href="/account" className="btn">Order history</Link><Link href="/support" className="btn-ghost">Get help</Link>
      </div>
    </div>
  );
}
