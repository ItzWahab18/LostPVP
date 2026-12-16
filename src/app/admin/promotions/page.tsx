import { requireAdmin } from "@/lib/auth";
import { plugin } from "@/lib/tebex";
import { Submit } from "@/components/client";
import { createCoupon, createGiftCard, deleteCoupon, voidGiftCard } from "../actions";
import { Head, Empty, type Flash } from "../ui";
const load = (path: string) => plugin(path).then((r) => ({ data: (r.data ?? []) as any[], error: "" }), (e: Error) => ({ data: [] as any[], error: e.message }));
export default async function Page({ searchParams }: { searchParams: Flash }) {
  await requireAdmin();
  const [coupons, cards] = await Promise.all([load("/coupons"), load("/gift-cards")]);
  return (<>
    <Head title="Promotions" q={searchParams} />
    <p className="mb-6 text-sm text-muted">Codes and gift cards are stored in Tebex and work at checkout immediately. Store-wide sales are set up in the Tebex panel and show on product prices automatically.</p>
    <h2 className="mb-3 text-xl text-gold">Discount codes</h2>
    {coupons.error ? <Empty>Couldn't load codes from Tebex: {coupons.error}</Empty> : <ul className="space-y-2">{coupons.data.map((c) => <li key={c.id} className="panel flex items-center justify-between p-3 text-sm"><span className="font-medium">{c.code}</span><form action={deleteCoupon.bind(null, String(c.id))}><Submit className="btn-ghost" confirm={`Delete ${c.code}?`}>Delete</Submit></form></li>)}</ul>}
    <form action={createCoupon} className="panel mt-3 grid gap-4 p-5 text-sm sm:grid-cols-2">
      <label>Code<input className="input mt-1" name="code" required /></label>
      <label>Type<select className="input mt-1" name="type"><option value="percentage">Percent off</option><option value="value">Rupees off</option></select></label>
      <label>Discount<input className="input mt-1" name="value" type="number" min="1" required /></label>
      <label>Maximum uses (empty for unlimited)<input className="input mt-1" name="uses" type="number" min="1" /></label>
      <label>Expires (empty for never)<input className="input mt-1" name="expires" type="date" /></label>
      <div className="flex items-end"><Submit>Create code</Submit></div>
    </form>
    <h2 className="mb-3 mt-10 text-xl text-gold">Gift cards</h2>
    {cards.error ? <Empty>Couldn't load gift cards from Tebex: {cards.error}</Empty> : <ul className="space-y-2">{cards.data.map((c) => <li key={c.id} className="panel flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><span><span className="font-medium">{c.code}</span> <span className="text-muted">{c.void ? "void" : `${c.balance?.remaining} of ${c.balance?.starting} ${c.balance?.currency}`}</span></span>{!c.void && <form action={voidGiftCard.bind(null, String(c.id))}><Submit className="btn-ghost" confirm={`Void ${c.code}? This can't be undone.`}>Void</Submit></form>}</li>)}</ul>}
    <form action={createGiftCard} className="panel mt-3 grid gap-4 p-5 text-sm sm:grid-cols-2">
      <label>Amount, in your store currency<input className="input mt-1" name="amount" type="number" min="1" required /></label>
      <label>Expires<input className="input mt-1" name="expires" type="date" required /></label>
      <label>Note for staff<input className="input mt-1" name="note" /></label>
      <div className="flex items-end"><Submit>Create gift card</Submit></div>
    </form>
  </>);
}
