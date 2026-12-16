import Link from "next/link";
import Image from "next/image";
import type { Settings } from "@/lib/settings";

export function Footer({ s }: { s: Settings }) {
  return (
    <footer className="mt-24 border-t border-edge bg-abyss">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 text-sm sm:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3"><Image src="/logo.png" alt="" width={64} height={59} /><span className="font-display text-2xl font-bold text-ink">LOSTPVP</span></div>
          <p className="mt-4 max-w-sm text-muted">The official store of the LOSTPVP Minecraft network. Payments are processed by Tebex.</p>
        </div>
        <div className="flex flex-col items-start gap-2.5">
          <h2 className="mb-1 text-lg text-gold">Store</h2>
          <Link href="/store" className="hover:text-gold">All products</Link>
          <Link href="/cart" className="hover:text-gold">Cart</Link>
          <Link href="/account" className="hover:text-gold">Order history</Link>
        </div>
        <div className="flex flex-col items-start gap-2.5">
          <h2 className="mb-1 text-lg text-gold">Help</h2>
          <Link href="/support#faq" className="hover:text-gold">FAQ</Link>
          <Link href="/support" className="hover:text-gold">Support tickets</Link>
          {s.discordInvite && <a href={s.discordInvite} target="_blank" rel="noopener noreferrer" className="hover:text-gold">Discord</a>}
          <a href="https://checkout.tebex.io/terms" target="_blank" rel="noopener noreferrer" className="hover:text-gold">Tebex purchase terms</a>
        </div>
      </div>
      <p className="border-t border-edge px-4 py-5 text-center text-xs text-muted">NOT AN OFFICIAL MINECRAFT SERVICE. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.</p>
    </footer>
  );
}
