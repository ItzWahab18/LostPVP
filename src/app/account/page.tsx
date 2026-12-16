import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dbReady } from "@/lib/env";
import { date, money } from "@/lib/format";
import { signOut } from "@/app/login/actions";

export const metadata = { title: "Your account" };
export default async function Page() {
  if (!dbReady()) return <p className="px-4 py-24 text-center text-muted">Accounts open once the store database is connected.</p>;
  const u = await requireUser("/account");
  const cols = "id, player, status, amount, currency, items, created_at, transaction_id";
  // Orders placed while logged in, plus orders paid with this account's confirmed email.
  const [mine, byEmail] = await Promise.all([
    db().from("orders").select(cols).eq("user_id", u.id).neq("status", "pending").limit(200),
    u.email && u.email_confirmed_at
      ? db().from("orders").select(cols).ilike("email", u.email.replace(/[\\%_]/g, "\\$&")).neq("status", "pending").limit(200)
      : Promise.resolve({ data: [] as any[] }),
  ]);
  const orders = [...new Map([...(mine.data ?? []), ...(byEmail.data ?? [])].map((o) => [o.id, o])).values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-4xl">Order history</h1><p className="mt-2 text-sm text-muted">{u.email}</p></div>
        <form action={signOut}><button className="btn-ghost">Log out</button></form>
      </div>
      {orders.length ? <ul className="mt-8 space-y-3">{orders.map((o) => (
        <li key={o.id} className="panel p-4">
          <div className="flex flex-wrap justify-between gap-2"><strong>{(o.items as any[]).map((i) => `${i.name}${i.quantity > 1 ? ` ×${i.quantity}` : ""}`).join(", ") || "Store order"}</strong>
            {o.amount != null && <span className="text-gold">{money(Number(o.amount), o.currency ?? "INR")}</span>}</div>
          <p className="mt-2 text-sm text-muted">{date(o.created_at)}, for {o.player}. Status: <span className="text-sand">{o.status}</span></p>
          {o.transaction_id && <p className="mt-1 break-all text-xs text-muted">{o.transaction_id} <Link className="link ml-2" href={`/support?txn=${encodeURIComponent(o.transaction_id)}#new`}>Get help with this order</Link></p>}
        </li>))}</ul>
      : <div className="panel mt-8 p-10 text-center"><p className="text-muted">No orders yet. Purchases you make will show up here.</p><Link href="/store" className="btn mt-6">Browse the store</Link></div>}
    </div>
  );
}
