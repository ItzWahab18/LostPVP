import Link from "next/link";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { createTicket } from "./actions";
import { Submit } from "@/components/client";

export const metadata = { title: "Support" };
const faq = [
  ["How do I pay with UPI?", "Add items to your cart, enter your player name and continue to payment. UPI appears on the Tebex payment page for buyers in India paying in INR."],
  ["How long does delivery take?", "Usually a few minutes after the payment is confirmed. Some items are only given while you're online, so join the server."],
  ["I paid but got nothing.", "Join the server and wait 15 minutes. If it's still missing, open a ticket below with your transaction ID (it starts with tbx- and is in your receipt email). Don't pay a second time."],
  ["Do you support Bedrock?", "Yes. Choose Bedrock in the cart and enter your Xbox gamertag without the dot in front."],
  ["I typed the wrong username.", "Open a delivery ticket with your transaction ID and the correct name. Staff will check the order."],
  ["How do I use a discount code or gift card?", "Open “Have a discount code or gift card?” in your cart before you continue to payment."],
  ["Can I get a refund?", "Open a refund ticket with your transaction ID. Staff review each request, and approved refunds are returned through Tebex."],
  ["Do you see my card or UPI details?", "No. You pay on Tebex's page. This store only receives the order status and basic order details."],
];
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; txn?: string }> }) {
  const q = await searchParams;
  const u = await getUser();
  const tickets = u ? (await db().from("tickets").select("id, subject, status").eq("user_id", u.id).order("updated_at", { ascending: false }).limit(50)).data ?? [] : [];
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-4xl">Support</h1>
      <section id="faq" className="mt-9"><h2 className="mb-5 text-2xl text-gold">Frequently asked questions</h2>
        <div className="space-y-2">{faq.map(([a, b]) => <details key={a} className="panel p-4"><summary className="cursor-pointer font-medium">{a}</summary><p className="mt-3 text-sm text-muted">{b}</p></details>)}</div>
      </section>
      {tickets.length > 0 && <section className="mt-12"><h2 className="mb-5 text-2xl text-gold">Your tickets</h2>
        <ul className="space-y-2">{tickets.map((t) => <li key={t.id}><Link href={`/support/${t.id}`} className="panel flex justify-between gap-3 p-4 hover:bg-[#241007]"><span className="min-w-0 truncate">{t.subject}</span><span className="text-sm text-muted">{t.status}</span></Link></li>)}</ul>
      </section>}
      <section id="new" className="mt-12 scroll-mt-24"><h2 className="mb-5 text-2xl text-gold">Open a ticket</h2>
        {u ? <form action={createTicket} className="panel space-y-4 p-6">
          {q.error && <p role="alert" className="rounded bg-[#3a0b05] p-3 text-sm">{q.error}</p>}
          <label className="block text-sm">What's it about?<select className="input mt-1" name="topic"><option value="delivery">I didn't get my purchase</option><option value="payment">Payment problem</option><option value="refund">Refund request</option><option value="other">Something else</option></select></label>
          <label className="block text-sm">Subject<input className="input mt-1" name="subject" required minLength={3} maxLength={140} /></label>
          <label className="block text-sm">Transaction ID, if you have one<input className="input mt-1" name="txn" defaultValue={q.txn} placeholder="tbx-…" maxLength={120} /></label>
          <label className="block text-sm">Message<textarea className="input mt-1 min-h-32" name="body" required maxLength={5000} /></label>
          <Submit>Open ticket</Submit>
        </form> : <div className="panel p-6 text-center"><p className="text-muted">Log in to open a ticket and see staff replies.</p><Link className="btn mt-5" href="/login?next=/support">Log in</Link></div>}
      </section>
    </div>
  );
}
