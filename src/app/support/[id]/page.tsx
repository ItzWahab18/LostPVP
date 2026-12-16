import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { date } from "@/lib/format";
import { replyTicket } from "../actions";
import { Submit } from "@/components/client";

export const metadata = { title: "Support ticket" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser(`/support/${id}`);
  const { data: t } = await db().from("tickets").select("*, ticket_messages(*)").eq("id", id).eq("user_id", u.id).order("id", { referencedTable: "ticket_messages" }).maybeSingle();
  if (!t) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Link href="/support" className="link text-sm">Back to support</Link>
      <h1 className="mt-4 text-3xl">{t.subject}</h1>
      <p className="mt-2 text-sm text-muted">Status: {t.status}{t.transaction_id && `. Order ${t.transaction_id}`}</p>
      <ul className="mt-8 space-y-3">{t.ticket_messages.map((m: any) => (
        <li key={m.id} className={`panel p-4 ${m.from_staff ? "ml-6 !bg-[#2a1204]" : "mr-6"}`}>
          <p className="text-xs text-muted">{m.from_staff ? "LOSTPVP staff" : "You"}, {date(m.created_at)}</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm">{m.body}</p>
        </li>))}</ul>
      <form action={replyTicket.bind(null, t.id)} className="mt-6 space-y-3">
        <label className="block text-sm">Reply<textarea className="input mt-1 min-h-28" name="body" required maxLength={5000} /></label>
        <Submit>Send reply</Submit>
      </form>
    </div>
  );
}
