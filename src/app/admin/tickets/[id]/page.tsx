import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { date } from "@/lib/format";
import { Submit } from "@/components/client";
import { staffReply } from "../../actions";
import { Head, type Flash } from "../../ui";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Flash }) {
  await requireAdmin();
  const { data: t } = await db().from("tickets").select("*, ticket_messages(*)").eq("id", (await params).id).order("id", { referencedTable: "ticket_messages" }).maybeSingle();
  if (!t) notFound();
  return (<>
    <Head title={t.subject} q={searchParams} />
    <p className="text-sm text-muted">{t.topic}, from {t.email}{t.transaction_id && `, order ${t.transaction_id}`}</p>
    <ul className="mt-6 space-y-3">{t.ticket_messages.map((m: any) => <li key={m.id} className={`panel p-4 ${m.from_staff ? "!bg-[#2a1204]" : ""}`}><p className="text-xs text-muted">{m.from_staff ? "Staff" : "Customer"}, {date(m.created_at)}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm">{m.body}</p></li>)}</ul>
    <form action={staffReply.bind(null, t.id)} className="mt-6 space-y-3 text-sm">
      <label className="block">Reply (leave empty to only change the status)<textarea className="input mt-1 min-h-28" name="body" maxLength={5000} /></label>
      <label className="block">Status<select className="input mt-1" name="status" defaultValue="answered"><option value="answered">Answered</option><option value="open">Open</option><option value="closed">Closed</option></select></label>
      <Submit>Update ticket</Submit>
    </form>
  </>);
}
