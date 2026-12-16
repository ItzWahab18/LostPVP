import Link from "next/link";
import Image from "next/image";
import { Search } from "lucide-react";
import { getCatalog, getCategories } from "@/lib/catalog";
import { Grid } from "@/components/product-card";

export const metadata = { title: "Store" };
type Q = { q?: string; category?: string; sort?: string; max?: string };

export default async function Store({ searchParams }: { searchParams: Promise<Q> }) {
  const f = await searchParams;
  const [categories, { products, error }] = await Promise.all([getCategories(), getCatalog()]);
  const term = String(f.q ?? "").trim().toLowerCase(), max = Number(f.max) || Infinity;
  let items = products.filter((p) => (!f.category || p.category.slug === f.category) && p.price <= max &&
    (!term || `${p.name} ${p.perks.join(" ")} ${p.category.name}`.toLowerCase().includes(term)));
  if (f.sort === "low") items = [...items].sort((a, b) => a.price - b.price);
  if (f.sort === "high") items = [...items].sort((a, b) => b.price - a.price);
  const active = categories.find((c) => c.slug === f.category);
  const chip = (on: boolean) => `whitespace-nowrap rounded px-4 py-2 text-sm font-medium transition-colors ${on ? "bg-ink text-black" : "bg-shell text-muted hover:text-gold"}`;
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-4xl">{active?.name ?? "Store"}</h1>
      {active && <p className="mt-2 text-muted">{active.description}</p>}
      <nav aria-label="Categories" className="mt-7 flex gap-2 overflow-x-auto pb-2 md:flex-wrap">
        <Link href="/store" className={chip(!f.category)}>All</Link>
        {categories.map((c) => <Link key={c.id} href={`/store?category=${c.slug}`} className={chip(c.slug === f.category)}>{c.name}</Link>)}
      </nav>
      <form className="mt-4 grid gap-3 sm:grid-cols-[1fr_10rem_12rem_auto]" role="search">
        {f.category && <input type="hidden" name="category" value={f.category} />}
        <label className="relative"><span className="sr-only">Search products</span><Search size={18} className="absolute left-3 top-3.5 text-muted" />
          <input className="input !pl-10" name="q" defaultValue={f.q} placeholder="Search products" /></label>
        <label><span className="sr-only">Maximum price in rupees</span><input className="input" name="max" type="number" min="0" defaultValue={f.max} placeholder="Max price" /></label>
        <label><span className="sr-only">Sort by</span><select className="input" name="sort" defaultValue={f.sort ?? ""}>
          <option value="">Recommended</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
        <button className="btn">Apply</button>
      </form>
      <div className="mt-9">
        {items.length > 0 ? <Grid items={items} /> : (
          <div className="panel px-6 py-16 text-center">
            <Image src="/logo.png" alt="" width={140} height={129} className="mx-auto opacity-90" />
            <h2 className="mt-6 text-2xl">{error ? "The store can't reach its catalog right now" : products.length ? "Nothing matches those filters" : "New items are on their way"}</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">{error ? "Refresh in a minute. No action is needed on your side." : products.length ? "Try a different search, a higher price or another category." : "Nothing is on sale here yet. Check back soon."}</p>
            {products.length > 0 && <Link href="/store" className="btn-ghost mt-6">Clear filters</Link>}
          </div>)}
      </div>
    </div>
  );
}
