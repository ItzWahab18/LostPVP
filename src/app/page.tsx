import Link from "next/link";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import { getCatalog, getCategories } from "@/lib/catalog";
import { discordOnline, getSettings } from "@/lib/settings";
import { db } from "@/lib/db";
import { dbReady } from "@/lib/env";
import { Grid } from "@/components/product-card";
import { CopyIp } from "@/components/client";
import { Icon } from "@/components/icons";

async function proof() {
  if (!dbReady()) return { best: [] as number[], recent: [] as { id: string; player: string | null; items: { name: string }[] }[] };
  const [b, r] = await Promise.all([
    db().rpc("best_sellers", { p_limit: 6 }),
    db().from("orders").select("id, player, items").eq("status", "paid").order("paid_at", { ascending: false }).limit(8),
  ]);
  return { best: (b.data ?? []).map((x: any) => Number(x.tebex_id)), recent: r.data ?? [] };
}

export default async function Home() {
  const [s, categories, { products }, { best, recent }] = await Promise.all([getSettings(), getCategories(), getCatalog(), proof()]);
  const [online] = await Promise.all([s.discordGuildId ? discordOnline(s.discordGuildId) : null]);
  const limited = products.filter((p) => p.endsAt);
  const featured = products.filter((p) => p.featured && !p.endsAt);
  const sellers = best.flatMap((id: number) => products.find((p) => p.tebexId === id) ?? []).slice(0, 3);
  return (
    <>
      <section className="sea relative overflow-hidden border-b border-edge">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {[[8,8,0],[21,6,3.2],[47,10,1.4],[58,6,5.6],[66,12,2.3],[79,8,6.8],[91,10,4.1],[96,6,.8]].map(([x, size, d], i) =>
            <span key={i} className="bubble" style={{ left: `${x}%`, width: size, height: size, animationDelay: `${d}s` }} />)}
        </div>
        <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-4 py-12 md:grid-cols-[1.05fr_.95fr] md:py-24">
          <div className="order-2 text-center md:order-1 md:text-left">
            <h1 className="text-5xl font-bold text-sand [text-shadow:0_6px_0_#4a2703] sm:text-6xl lg:text-7xl">Gear up. Get lost.</h1>
            <p className="mx-auto mt-6 max-w-md text-lg text-muted md:mx-0">The official LOSTPVP store for Java and Bedrock. Pay with UPI and get your purchase delivered in-game.</p>
            <div className="mt-9 flex flex-wrap justify-center gap-4 md:justify-start">
              <Link href="/store" className="btn px-8 text-lg">Browse the store</Link>
              {categories.some((c) => c.slug === "ranks") && <Link href="/store?category=ranks" className="btn-ghost">See ranks</Link>}
            </div>
            {(s.javaIp || s.bedrockIp) && <div className="mt-8 flex flex-wrap justify-center gap-3 text-sm md:justify-start">
              {s.javaIp && <CopyIp label="Java" value={s.javaIp} />}
              {s.bedrockIp && <CopyIp label="Bedrock" value={`${s.bedrockIp}:${s.bedrockPort}`} />}
            </div>}
          </div>
          <div className="order-1 md:order-2">
            <Image src="/logo.png" alt="LOSTPVP logo: an orange pixel-art octopus holding the word LOST" width={1201} height={1103} priority sizes="(min-width: 768px) 480px, 280px"
              className="bob mx-auto h-auto w-64 drop-shadow-[0_0_45px_rgba(255,122,0,.55)] md:w-full md:max-w-[30rem]" />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-20 px-4 pt-16">
        {limited.length > 0 && <section><h2 className="mb-7 text-3xl">Limited-time deals</h2><Grid items={limited} /></section>}
        {featured.length > 0 && <section><h2 className="mb-7 text-3xl">Featured</h2><Grid items={featured} /></section>}
        {categories.length > 0 && <section>
          <h2 className="mb-7 text-3xl">Shop by category</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <Link key={c.id} href={`/store?category=${c.slug}`} className="panel flex items-center gap-4 p-4 transition-colors hover:bg-[#241007]">
                <span className="px grid size-14 shrink-0 place-items-center bg-gradient-to-br from-gold to-ember text-black"><Icon name={c.icon} size={28} /></span>
                <span><span className="block font-display text-xl">{c.name}</span><span className="text-sm text-muted">{c.description}</span></span>
              </Link>
            ))}
          </div>
        </section>}
        {sellers.length > 0 && <section><h2 className="mb-7 text-3xl">Best sellers</h2><Grid items={sellers} /></section>}
        {s.showRecent && recent.length > 0 && <section>
          <h2 className="mb-7 text-3xl">Recently purchased</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recent.map((o) => <li key={o.id} className="panel min-w-0 p-4"><p className="truncate font-medium">{o.player ?? "A player"}</p><p className="truncate text-sm text-gold">{(o.items as { name: string }[]).map((i) => i.name).join(", ")}</p></li>)}
          </ul>
        </section>}
        <section>
          <h2 className="mb-7 text-3xl">How buying works</h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {[["Pick your items", "Add what you want to the cart and enter your Java username or Bedrock gamertag."],
              ["Pay on Tebex", "Check out with UPI or another method offered at checkout. Your payment details never touch this site."],
              ["Join and play", "Once the payment is confirmed, the server delivers your purchase. Some items wait until you're online."]].map(([t, d], i) => (
              <li key={t} className="flex gap-4"><span className="px grid size-12 shrink-0 place-items-center bg-ink font-display text-2xl font-bold text-black">{i + 1}</span>
                <span><span className="block font-display text-xl text-gold">{t}</span><span className="mt-1 block text-sm text-muted">{d}</span></span></li>
            ))}
          </ol>
        </section>
        {s.discordInvite && <section className="panel flex flex-col items-center gap-6 p-8 text-center md:flex-row md:text-left">
          <MessageCircle size={48} className="text-ink" aria-hidden />
          <div className="flex-1"><h2 className="text-2xl">Join the LOSTPVP Discord</h2>
            <p className="mt-1 text-muted">{online !== null ? `${online.toLocaleString("en-IN")} members online now.` : "News, events and help from staff."}</p></div>
          <a className="btn" href={s.discordInvite} target="_blank" rel="noopener noreferrer">Join Discord</a>
        </section>}
      </div>
    </>
  );
}
