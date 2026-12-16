"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db, rateLimit } from "@/lib/db";

const New = z.object({
  topic: z.enum(["delivery", "payment", "refund", "other"]),
  subject: z.string().trim().min(3).max(140),
  body: z.string().trim().min(1).max(5000),
  txn: z.string().trim().max(120),
});
export async function createTicket(form: FormData) {
  const u = await requireUser("/support");
  const p = New.safeParse(Object.fromEntries(form));
  if (!p.success) redirect(`/support?error=${encodeURIComponent("Add a subject (at least 3 characters) and a message.")}#new`);
  if (!(await rateLimit(`ticket:${u.id}`, 5, 3600))) redirect(`/support?error=${encodeURIComponent("You've opened several tickets recently. Try again in an hour.")}#new`);
  const { data, error } = await db().from("tickets").insert({ user_id: u.id, email: u.email, topic: p.data.topic, subject: p.data.subject, transaction_id: p.data.txn || null }).select("id").single();
  if (error) throw new Error(error.message);
  const m = await db().from("ticket_messages").insert({ ticket_id: data.id, from_staff: false, body: p.data.body });
  if (m.error) throw new Error(m.error.message);
  redirect(`/support/${data.id}`);
}
export async function replyTicket(id: string, form: FormData) {
  const u = await requireUser(`/support/${id}`);
  const body = String(form.get("body") ?? "").trim();
  if (!body || body.length > 5000 || !(await rateLimit(`reply:${u.id}`, 30, 3600))) return;
  const { data } = await db().from("tickets").update({ status: "open", updated_at: new Date().toISOString() }).eq("id", id).eq("user_id", u.id).select("id");
  if (!data?.length) return;
  await db().from("ticket_messages").insert({ ticket_id: id, from_staff: false, body });
  revalidatePath(`/support/${id}`);
}
