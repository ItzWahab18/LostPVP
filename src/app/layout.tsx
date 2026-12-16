import type { Metadata, Viewport } from "next";
import "@fontsource/pixelify-sans/500.css";
import "@fontsource/pixelify-sans/700.css";
import "@fontsource-variable/rubik";
import "./globals.css";
import { CartProvider } from "@/components/cart";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: "LOSTPVP Store | Official Minecraft network store", template: "%s | LOSTPVP Store" },
  description: "Ranks, cosmetics and more for the LOSTPVP Minecraft network. Pay with UPI, delivered in-game.",
};
export const viewport: Viewport = { themeColor: "#000000" };

export default async function Root({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <Header announcement={s.announcement} />
          <main>{children}</main>
          <Footer s={s} />
        </CartProvider>
      </body>
    </html>
  );
}
