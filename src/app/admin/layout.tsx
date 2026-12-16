import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
export const metadata = { title: "Admin", robots: { index: false } };
const nav = [["", "Overview"], ["/orders", "Orders"], ["/products", "Products"], ["/categories", "Categories"], ["/customers", "Customers"], ["/promotions", "Promotions"], ["/refunds", "Refunds"], ["/deliveries", "Deliveries"], ["/tickets", "Support"], ["/settings", "Settings"]];
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 md:grid-cols-[12rem_minmax(0,1fr)]">
      <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:flex-col">
        {nav.map(([h, t]) => <Link key={h} href={`/admin${h}`} className="whitespace-nowrap rounded px-3 py-2.5 text-sm font-medium text-muted hover:bg-shell hover:text-gold">{t}</Link>)}
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
