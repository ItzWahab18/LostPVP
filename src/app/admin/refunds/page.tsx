import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Head, OrderRows, Empty } from "../ui";
export default async function Page() {
  await requireAdmin();
  const [req, orders] = await Promise.all([
    db().from("tickets").select("*").eq("topic", "refund").neq("status", "closed").order("created_at"),
    db().from("orders").select("*").in("status", ["refunded", "disputed", "chargeback"]).order("created_at", { ascending: false }).limit(100),
  ]);
  return (<>
    <Head title="Refunds" />
    <p className="mb-6 text-sm text-muted">Money is returned from the <a className="link" href="https://creator.tebex.io/payments" target="_blank" rel="noopener noreferrer">Tebex payments page</a>. Tebex then notifies this site and the order changes to refunded by itself.</p>
    <h2 className="mb-3 text-xl text-gold">Open requests</h2>
    {req.data?.length ? <ul className="space-y-2">{req.data.map((t) => <li key={t.id}><Link className="panel flex flex-wrap justify-between gap-2 p-3 text-sm hover:bg-[#241007]" href={`/admin/tickets/${t.id}`}><span>{t.subject}</span><span className="text-muted">{t.transaction_id ?? t.email}</span></Link></li>)}</ul> : <Empty>No refund requests are waiting.</Empty>}
    <h2 className="mb-3 mt-10 text-xl text-gold">Refunded and disputed orders</h2>
    {orders.data?.length ? <OrderRows orders={orders.data} /> : <Empty>None so far.</Empty>}
  </>);
}
