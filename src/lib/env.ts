import "server-only";
const e = process.env;
export const env = {
  site: (e.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  supabaseUrl: e.NEXT_PUBLIC_SUPABASE_URL || "",
  anonKey: e.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  serviceKey: e.SUPABASE_SERVICE_ROLE_KEY || "",
  tebexToken: e.TEBEX_PUBLIC_TOKEN || "",
  tebexPrivate: e.TEBEX_PRIVATE_KEY || "",
  gameSecrets: (e.TEBEX_GAME_SECRET || "").split(",").map((s) => s.trim()).filter(Boolean),
  webhookSecret: e.TEBEX_WEBHOOK_SECRET || "",
  discordWebhook: e.DISCORD_WEBHOOK_URL || "",
  headlessUrl: e.TEBEX_HEADLESS_URL || "https://headless.tebex.io",
  pluginUrl: e.TEBEX_PLUGIN_URL || "https://plugin.tebex.io",
  mojangUrl: e.MOJANG_API_URL || "https://api.mojang.com",
  geyserUrl: e.GEYSER_API_URL || "https://api.geysermc.org",
};
export const dbReady = () => !!(env.supabaseUrl && env.anonKey && env.serviceKey);
