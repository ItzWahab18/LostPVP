import "server-only";
import { cache } from "react";
import { db } from "./db";
import { dbReady } from "./env";

export type Settings = {
  javaIp: string; bedrockIp: string; bedrockPort: string; bedrockPrefix: string;
  discordInvite: string; discordGuildId: string; announcement: string;
  showRecent: boolean; checkoutOpen: boolean;
};
export const defaults: Settings = {
  javaIp: "", bedrockIp: "", bedrockPort: "19132", bedrockPrefix: ".",
  discordInvite: "", discordGuildId: "", announcement: "", showRecent: true, checkoutOpen: true,
};
export const getSettings = cache(async (): Promise<Settings> => {
  if (!dbReady()) return defaults;
  const { data } = await db().from("settings").select("data").eq("id", 1).maybeSingle();
  return { ...defaults, ...(data?.data ?? {}) };
});
export async function discordOnline(guildId: string): Promise<number | null> {
  if (!/^\d{5,25}$/.test(guildId)) return null;
  try {
    const r = await fetch(`https://discord.com/api/guilds/${guildId}/widget.json`, { next: { revalidate: 120 }, signal: AbortSignal.timeout(3000) });
    if (!r.ok) return null;
    const j = await r.json();
    return typeof j.presence_count === "number" ? j.presence_count : null;
  } catch { return null; }
}
