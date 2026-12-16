import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import { Head, OrderRows, Empty } from "./ui";
export default async function Page() {
  await requireAdmin();
  const d = db();
  const [days, recent, open] = await Promise.all([
    d.rpc("sales_by_day", { p_days: 30 }),
    d.from("orders").select("*").neq("status", "pending").order("created_at", { ascending: false }).limit(8),
    d.from("tickets").select("id", { count: "exact", head: true }).eq("status", "open"),
  ]);
  if (days.error) throw new Error(days.error.message);
  const rows = (days.data as { day: string; revenue: number; orders: number }[]);
  const sum = (xs: typeof rows, k: "revenue" | "orders") => xs.reduce((n, r) => n + Number(r[k]), 0);
  const max = Math.max(1, ...rows.map((r) => Number(r.revenue)));
  const stats = [["Revenue today", money(Number(rows.at(-1)?.revenue ?? 0))], ["Revenue, 7 days", money(sum(rows.slice(-7), "revenue"))], ["Revenue, 30 days", money(sum(rows, "revenue"))], ["Paid orders, 30 days", String(sum(rows, "orders"))], ["Open tickets", String(open.count ?? 0)]];
  return (<>
    <Head title="Overview" />
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">{stats.map(([k, v]) => <div key={k} className="panel p-4"><dt className="text-xs text-muted">{k}</dt><dd className="mt-1 text-xl font-bold text-gold">{v}</dd></div>)}</dl>
    <section className="panel mt-6 p-5"><h2 className="text-lg">Daily revenue in INR, last 30 days</h2>
      <div className="mt-2 text-right text-xs text-muted">Highest day: {money(sum(rows, "revenue") ? max : 0)}</div>
      <div className="flex h-44 items-end gap-[3px] border-b border-edge">{rows.map((r) => (
        <div key={r.day} title={`${r.day}: ${money(Number(r.revenue))}, ${r.orders} orders`} className="flex-1 rounded-t-sm bg-ink hover:bg-gold" style={{ height: `${(Number(r.revenue) / max) * 100}%` }} />))}</div>
      <div className="mt-2 flex justify-between text-xs text-muted"><span>{rows[0]?.day}</span><span>{rows.at(-1)?.day}</span></div>
    </section>
    <h2 className="mb-3 mt-8 text-xl">Latest orders</h2>
    {recent.data?.length ? <OrderRows orders={recent.data} /> : <Empty>Orders appear here as soon as Tebex sends the first payment webhook.</Empty>}
  </>);
}
