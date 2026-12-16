import { Backpack, Coins, Crown, Gift, KeyRound, Package, PawPrint, Snowflake, Sparkles, Swords } from "lucide-react";
export const icons = { crown: Crown, key: KeyRound, coins: Coins, backpack: Backpack, swords: Swords, paw: PawPrint, sparkles: Sparkles, gift: Gift, snowflake: Snowflake, package: Package };
export function Icon({ name, size = 24, className = "" }: { name: string; size?: number; className?: string }) {
  const I = icons[name as keyof typeof icons] ?? Package;
  return <I size={size} className={className} aria-hidden />;
}
