import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Head, OrderRows, Empty, type Flash } from "../ui";
export default async function Page({ searchParams }: { searchParams: Flash }) {
  await requireAdmin();
  const f = await searchParams;
  let q = db().from("orders").select("*").order("created_at", { ascending: false }).limit(100);
  q = f.status ? q.eq("status", f.status) : q.neq("status", "pending");
  const term = (f.q ?? "").replace(/[^\w.@\-]/g, "");
  if (term) q = q.or(`player.ilike.%${term}%,transaction_id.ilike.%${term}%,email.ilike.%${term}%`);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (<>
    <Head title="Orders" />
    <form className="mb-5 grid gap-3 sm:grid-cols-[1fr_12rem_auto]">
      <input className="input" name="q" defaultValue={f.q} placeholder="Player, email or transaction ID" aria-label="Search orders" />
      <select className="input" name="status" defaultValue={f.status ?? ""} aria-label="Status"><option value="">All except pending</option>{["pending", "paid", "declined", "disputed", "refunded", "chargeback"].map((s) => <option key={s}>{s}</option>)}</select>
      <button className="btn">Search</button>
    </form>
    {data.length ? <OrderRows orders={data} /> : <Empty>No orders match.</Empty>}
  </>);
}
