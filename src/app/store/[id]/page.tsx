import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, Zap } from "lucide-react";
import { getCatalog } from "@/lib/catalog";
import { money } from "@/lib/format";
import { AddToCart } from "@/components/cart";
import { Countdown } from "@/components/client";
import { Icon } from "@/components/icons";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { products } = await getCatalog();
  const p = products.find((x) => x.id === id);
  if (!p) notFound();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href={`/store?category=${p.category.slug}`} className="link text-sm">Back to {p.category.name}</Link>
      <div className="mt-6 grid gap-10 md:grid-cols-2">
        <div className="panel grid aspect-square place-items-center bg-[radial-gradient(circle_at_50%_60%,#4a1b03,#0d0705_72%)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.image ? <img src={p.image} alt={p.name} className="size-3/4 object-contain" /> : <Icon name={p.category.icon} size={160} className="text-ink" />}
        </div>
        <div>
          <h1 className="text-4xl">{p.name}</h1>
          <p className="mt-4 flex items-baseline gap-3"><span className="text-4xl font-bold text-gold">{money(p.price, p.currency)}</span>
            {p.basePrice > p.price && <s className="text-muted">{money(p.basePrice, p.currency)}</s>}</p>
          {p.subscription && <p className="mt-1 text-sm text-muted">This is a subscription. Tebex shows the billing period before you pay.</p>}
          {p.endsAt && <p className="mt-3 text-ink">Offer ends in <Countdown to={p.endsAt} /></p>}
          <AddToCart id={p.id} name={p.name} className="mt-7 w-full sm:w-auto sm:px-12" />
          {p.perks.length > 0 && <><h2 className="mt-10 text-2xl">What you get</h2>
            <ul className="mt-4 space-y-2">{p.perks.map((x, i) => <li key={i} className="flex gap-3"><span className="mt-2 size-2 shrink-0 bg-ink" />{x}</li>)}</ul></>}
          {p.html && <div className="prose-store mt-7 text-muted" dangerouslySetInnerHTML={{ __html: p.html }} />}
          <div className="mt-10 space-y-3 border-t border-edge pt-6 text-sm text-muted">
            <p className="flex gap-3"><Zap size={18} className="shrink-0 text-gold" />Delivered in-game after your payment is confirmed.</p>
            <p className="flex gap-3"><ShieldCheck size={18} className="shrink-0 text-gold" />Payment is processed by Tebex. The final total, including any tax, is shown before you pay.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
