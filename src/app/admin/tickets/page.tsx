import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { date } from "@/lib/format";
import { Head, Empty } from "../ui";
export default async function Page() {
  await requireAdmin();
  const { data, error } = await db().from("tickets").select("*").order("status", { ascending: false }).order("updated_at", { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return (<>
    <Head title="Support" />
    {data.length ? <ul className="space-y-2">{data.map((t) => <li key={t.id}><Link href={`/admin/tickets/${t.id}`} className="panel flex flex-wrap justify-between gap-2 p-3 text-sm hover:bg-[#241007]"><span><span className={t.status === "open" ? "text-gold" : "text-muted"}>{t.status}</span> <span className="ml-2">{t.subject}</span></span><span className="text-muted">{t.email}, {date(t.updated_at)}</span></Link></li>)}</ul> : <Empty>No tickets yet.</Empty>}
  </>);
}
