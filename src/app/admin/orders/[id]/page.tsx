import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { date } from "@/lib/format";
import { Submit } from "@/components/client";
import { redeliver, verifyPayment } from "../../actions";
import { Head, type Flash } from "../../ui";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Flash }) {
  await requireAdmin();
  const { data: o } = await db().from("orders").select("*").eq("id", (await params).id).maybeSingle();
  if (!o) notFound();
  const rows = [["Status", o.status], ["Player", o.player], ["Edition", o.edition], ["Amount", o.amount != null && `${o.amount} ${o.currency}`], ["Paid with", o.payment_method], ["Email", o.email], ["Transaction", o.transaction_id], ["Created", date(o.created_at)], ["Paid", o.paid_at && date(o.paid_at)], ["Items", o.items.map((i: any) => `${i.name} ×${i.quantity}`).join(", ")]];
  return (<>
    <Head title="Order" q={searchParams} />
    <dl className="panel divide-y divide-edge text-sm">{rows.filter(([, v]) => v).map(([k, v]) => <div key={String(k)} className="grid grid-cols-[8rem_1fr] gap-3 p-3"><dt className="text-muted">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl>
    <div className="mt-6 flex flex-wrap gap-3">
      {o.transaction_id && <form action={verifyPayment.bind(null, o.id, o.transaction_id)}><Submit>Verify payment with Tebex</Submit></form>}
      {o.transaction_id && <a className="btn-ghost" href="https://creator.tebex.io/payments" target="_blank" rel="noopener noreferrer">Refund in Tebex</a>}
    </div>
    {o.status === "paid" && o.items.length > 0 && <form action={redeliver.bind(null, o.id)} className="panel mt-8 space-y-4 p-5">
      <h2 className="text-xl">Re-deliver an item</h2>
      <p className="text-sm text-muted">Creates a ₹0 manual payment in Tebex for this player, which runs the package's commands again. Check the server first so the player doesn't get the item twice.</p>
      <label className="block text-sm">Item<select className="input mt-1" name="package">{o.items.map((i: any) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
      {env.gameSecrets.length > 1 && <label className="block text-sm">Game server<select className="input mt-1" name="server">{env.gameSecrets.map((_, i) => <option key={i} value={i}>Server {i + 1}</option>)}</select></label>}
      <Submit confirm={`Run the delivery commands again for ${o.player}?`}>Re-deliver</Submit>
    </form>}
  </>);
}
