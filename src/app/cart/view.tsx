"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart";
import { money } from "@/lib/format";
import type { Product } from "@/lib/catalog";

type Item = Omit<Product, "html">;
type Status = "" | "checking" | "verified" | "not_found" | "unavailable" | "invalid";

export function CartView({ products, error }: { products: Item[]; error: boolean }) {
  const { lines, ready, set } = useCart();
  const [edition, setEdition] = useState<"java" | "bedrock">("java");
  const [player, setPlayer] = useState("");
  const [status, setStatus] = useState<Status>("");
  const [confirmed, setConfirmed] = useState(false);
  const [coupon, setCoupon] = useState(""); const [gift, setGift] = useState("");
  const [emails, setEmails] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");

  useEffect(() => {
    setStatus(""); setConfirmed(false);
    if (!player.trim()) return;
    const ac = new AbortController();
    const t = setTimeout(async () => {
      setStatus("checking");
      try {
        const r = await fetch(`/api/player?edition=${edition}&name=${encodeURIComponent(player)}`, { signal: ac.signal });
        const j = await r.json();
        setStatus(r.ok ? j.status : "unavailable");
      } catch { if (!ac.signal.aborted) setStatus("unavailable"); }
    }, 600);
    return () => { clearTimeout(t); ac.abort(); };
  }, [player, edition]);

  if (!ready) return <div className="mx-auto max-w-6xl px-4 py-12"><div className="skeleton h-64" /></div>;
  const rows = lines.map((l) => ({ ...l, p: products.find((p) => p.id === l.id) }));
  if (!rows.length) return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-3xl">Your cart is empty</h1>
      <p className="mt-3 text-muted">Add something from the store and it'll show up here.</p>
      <Link href="/store" className="btn mt-8">Browse the store</Link>
    </div>);

  const valid = rows.filter((r) => r.p);
  const total = valid.reduce((n, r) => n + r.p!.price * (r.p!.singleQuantity ? 1 : r.quantity), 0);
  const needsConfirm = status === "unavailable" || (status === "not_found" && edition === "bedrock");
  const canPay = !busy && !error && valid.length === rows.length && (status === "verified" || (needsConfirm && confirmed));
  const hint: Record<Status, string> = {
    "": "", checking: "Checking the name…", verified: "Player found.",
    invalid: edition === "java" ? "Java usernames are 3–16 letters, numbers or underscores." : "Enter your Xbox gamertag as it appears in Minecraft.",
    not_found: edition === "java" ? "No Java account has that username. Check the spelling." : "We couldn't find this gamertag. That can happen if you've never joined a crossplay server.",
    unavailable: "Name checking is unavailable right now.",
  };
  async function pay() {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ edition, player, confirmUnverified: confirmed, coupon: coupon || undefined, giftCard: gift || undefined,
          items: valid.map((x) => ({ id: x.id, quantity: x.quantity, giftEmail: emails[x.id] || undefined })) }) });
      const j = await r.json();
      if (r.ok && j.url) { window.location.assign(j.url); return; }
      setMsg(j.error || "Checkout failed. Try again.");
    } catch { setMsg("You seem to be offline. Check your connection and try again."); }
    setBusy(false);
  }
  return (
    <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 py-12 lg:grid-cols-[1fr_24rem]">
      <div>
        <h1 className="text-4xl">Your cart</h1>
        <ul className="mt-7 space-y-3">{rows.map((r) => (
          <li key={r.id} className="panel p-4">
            {r.p ? <>
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1"><p className="font-display text-xl">{r.p.name}</p><p className="text-sm text-gold">{money(r.p.price, r.p.currency)}</p></div>
                {!r.p.singleQuantity && <div className="flex items-center gap-1">
                  <button className="btn-ghost !px-3" aria-label="One fewer" onClick={() => set(r.id, r.quantity - 1)}><Minus size={16} /></button>
                  <span className="w-8 text-center tabular-nums">{r.quantity}</span>
                  <button className="btn-ghost !px-3" aria-label="One more" onClick={() => set(r.id, r.quantity + 1)}><Plus size={16} /></button></div>}
                <button className="btn-ghost !px-3" aria-label={`Remove ${r.p.name}`} onClick={() => set(r.id, 0)}><Trash2 size={17} /></button>
              </div>
              {r.p.giftCard && <label className="mt-3 block text-sm">Email address that receives this gift card
                <input className="input mt-1" type="email" value={emails[r.id] ?? ""} onChange={(e) => setEmails({ ...emails, [r.id]: e.target.value })} /></label>}
            </> : <div className="flex items-center justify-between gap-3"><p className="text-sm text-muted">{error ? "This item can't be loaded right now." : "This item is no longer available."}</p>
              <button className="btn-ghost" onClick={() => set(r.id, 0)}>Remove</button></div>}
          </li>))}</ul>
      </div>
      <aside className="panel space-y-5 p-6 lg:sticky lg:top-24">
        <h2 className="text-2xl">Deliver to</h2>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Minecraft edition">
          {(["java", "bedrock"] as const).map((e) => <button key={e} role="radio" aria-checked={edition === e} onClick={() => setEdition(e)}
            className={`rounded py-2.5 font-medium ${edition === e ? "bg-ink text-black" : "bg-abyss text-muted"}`}>{e === "java" ? "Java" : "Bedrock"}</button>)}
        </div>
        <label className="block text-sm">{edition === "java" ? "Minecraft username" : "Xbox gamertag"}
          <input className="input mt-1" value={player} onChange={(e) => setPlayer(e.target.value)} maxLength={40} autoComplete="off" spellCheck={false} /></label>
        {status && <p role="status" className={`flex gap-2 text-sm ${status === "verified" ? "text-gold" : "text-muted"}`}>{status === "verified" && <BadgeCheck size={18} className="shrink-0" />}{hint[status]}</p>}
        {needsConfirm && <label className="flex gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-5 accent-[#ff7a00]" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />I checked the spelling. Deliver to this exact name.</label>}
        <details className="text-sm"><summary className="cursor-pointer text-gold">Have a discount code or gift card?</summary>
          <label className="mt-3 block">Discount code<input className="input mt-1" value={coupon} onChange={(e) => setCoupon(e.target.value)} /></label>
          <label className="mt-3 block">Gift card number<input className="input mt-1" value={gift} onChange={(e) => setGift(e.target.value)} /></label>
        </details>
        <div className="flex items-baseline justify-between border-t border-edge pt-4"><span>Subtotal</span><span className="text-2xl font-bold text-gold">{money(total, valid[0]?.p!.currency)}</span></div>
        <p className="text-xs text-muted">Discounts, gift card balance and any tax are applied to the total on the Tebex payment page.</p>
        {msg && <p role="alert" className="rounded bg-[#3a0b05] p-3 text-sm">{msg}</p>}
        <button className="btn w-full" disabled={!canPay} onClick={pay}>{busy ? "Opening checkout…" : "Continue to payment"}</button>
      </aside>
    </div>
  );
}
