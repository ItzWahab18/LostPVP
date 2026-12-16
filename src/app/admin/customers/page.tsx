import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import { Head, Empty } from "../ui";
export default async function Page() {
  await requireAdmin();
  const { data, error } = await db().from("orders").select("player, amount, currency, email").eq("status", "paid").not("player", "is", null).order("paid_at", { ascending: false }).limit(5000);
  if (error) throw new Error(error.message);
  const m = new Map<string, { orders: number; spent: number; email: string | null }>();
  for (const o of data) { const c = m.get(o.player) ?? { orders: 0, spent: 0, email: o.email }; c.orders++; if (o.currency === "INR") c.spent += Number(o.amount ?? 0); m.set(o.player, c); }
  const rows = [...m].sort((a, b) => b[1].spent - a[1].spent);
  return (<>
    <Head title="Customers" />
    {rows.length ? <div className="panel overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm">
      <thead className="text-muted"><tr>{["Player", "Email", "Paid orders", "Total spent"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
      <tbody>{rows.map(([p, c]) => <tr key={p} className="border-t border-edge"><td className="p-3"><Link className="link" href={`/admin/orders?q=${encodeURIComponent(p)}`}>{p}</Link></td><td className="p-3">{c.email}</td><td className="p-3 tabular-nums">{c.orders}</td><td className="p-3 tabular-nums">{money(c.spent)}</td></tr>)}</tbody>
    </table></div> : <Empty>Players appear here after their first paid order.</Empty>}
  </>);
}
