"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, ShoppingCart, UserRound, X } from "lucide-react";
import { useCart } from "./cart";

const links = [["/", "Home"], ["/store", "Store"], ["/store?category=ranks", "Ranks"], ["/support", "Support"]];

export function Header({ announcement }: { announcement: string }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const { lines } = useCart();
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  return (
    <header className="sticky top-0 z-40 border-b border-edge bg-black/90 backdrop-blur">
      {announcement && <p className="bg-ink px-4 py-1.5 text-center text-sm font-medium text-black">{announcement}</p>}
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4" aria-label="Main">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/logo.png" alt="" width={48} height={44} priority />
          <span className="font-display text-2xl font-bold text-ink">LOSTPVP</span>
        </Link>
        <div className="hidden items-center gap-6 text-sm font-medium md:flex">
          {links.map(([h, t]) => <Link key={h} href={h} className="text-muted transition-colors hover:text-gold">{t}</Link>)}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Link href="/account" className="grid size-11 place-items-center rounded hover:bg-shell" aria-label="Your account"><UserRound size={21} /></Link>
          <Link href="/cart" className="relative grid size-11 place-items-center rounded hover:bg-shell" aria-label={`Cart, ${count} items`}>
            <ShoppingCart size={21} />
            {count > 0 && <span className="absolute right-0 top-0 min-w-5 rounded-full bg-gold px-1 text-center text-xs font-bold leading-5 text-black">{count}</span>}
          </Link>
          <button className="grid size-11 place-items-center rounded hover:bg-shell md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">{open ? <X /> : <Menu />}</button>
        </div>
      </nav>
      {open && <div className="border-t border-edge px-4 py-2 md:hidden">{links.map(([h, t]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="block py-3 font-medium">{t}</Link>)}</div>}
    </header>
  );
}
