import Link from "next/link";
import type { Product } from "@/lib/catalog";
import { money } from "@/lib/format";
import { AddToCart } from "./cart";
import { Countdown } from "./client";
import { Icon } from "./icons";

export function ProductCard({ p }: { p: Product }) {
  return (
    <article className="panel group flex flex-col overflow-hidden">
      <Link href={`/store/${p.id}`} className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-[radial-gradient(circle_at_50%_60%,#4a1b03,#0d0705_72%)]">
        {p.image
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={p.image} alt="" loading="lazy" className="size-3/4 object-contain transition-transform duration-300 group-hover:scale-105" />
          : <Icon name={p.category.icon} size={72} className="text-ink" />}
        {p.basePrice > p.price && <span className="px absolute left-3 top-3 bg-gold px-3 py-1 text-xs font-bold text-black">Save {money(p.basePrice - p.price, p.currency)}</span>}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs text-muted">{p.category.name}</p>
        <h3 className="mt-1 text-xl"><Link href={`/store/${p.id}`} className="hover:text-gold">{p.name}</Link></h3>
        {p.endsAt && <p className="mt-2 text-xs text-ink">Ends in <Countdown to={p.endsAt} /></p>}
        {p.perks.length > 0 && <ul className="mt-3 space-y-1 text-sm text-muted">{p.perks.slice(0, 3).map((x, i) => <li key={i} className="flex gap-2"><span className="mt-[7px] size-1.5 shrink-0 bg-ink" />{x}</li>)}</ul>}
        <div className="mt-auto pt-5">
          <p className="mb-3 flex items-baseline gap-2"><span className="text-2xl font-bold text-gold">{money(p.price, p.currency)}</span>
            {p.basePrice > p.price && <s className="text-sm text-muted">{money(p.basePrice, p.currency)}</s>}
            {p.subscription && <span className="text-xs text-muted">subscription</span>}</p>
          <AddToCart id={p.id} name={p.name} className="w-full" />
        </div>
      </div>
    </article>
  );
}
export const Grid = ({ items }: { items: Product[] }) => (
  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
);
