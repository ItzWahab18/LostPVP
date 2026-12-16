import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { Submit } from "@/components/client";
import { saveSettings } from "../actions";
import { Head, type Flash } from "../ui";
export default async function Page({ searchParams }: { searchParams: Flash }) {
  await requireAdmin();
  const s = await getSettings();
  const text = [["javaIp", "Java server address", "play.example.com"], ["bedrockIp", "Bedrock server address", "play.example.com"], ["bedrockPort", "Bedrock port", "19132"], ["bedrockPrefix", "Bedrock name prefix (must match username-prefix in Floodgate)", "."], ["discordInvite", "Discord invite link", "https://discord.gg/…"], ["discordGuildId", "Discord server ID, for the online count (enable Widget in Discord)", ""], ["announcement", "Announcement bar (leave empty to hide)", ""]] as const;
  const keys = [["Tebex public token", env.tebexToken], ["Tebex private key", env.tebexPrivate], ["Tebex game server secret", env.gameSecrets.length], ["Tebex webhook secret", env.webhookSecret], ["Discord order alerts (optional)", env.discordWebhook]] as const;
  return (<>
    <Head title="Settings" q={searchParams} />
    <form action={saveSettings} className="panel space-y-4 p-5 text-sm">
      {text.map(([k, t, ph]) => <label key={k} className="block">{t}<input className="input mt-1" name={k} defaultValue={s[k]} placeholder={ph} /></label>)}
      <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[#ff7a00]" name="showRecent" defaultChecked={s.showRecent} />Show recent purchases (player names) on the homepage</label>
      <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[#ff7a00]" name="checkoutOpen" defaultChecked={s.checkoutOpen} />Checkout is open</label>
      <Submit>Save settings</Submit>
    </form>
    <h2 className="mb-3 mt-10 text-xl text-gold">Server integration</h2>
    <div className="panel space-y-3 p-5 text-sm">
      {keys.map(([k, v]) => <p key={k} className="flex justify-between gap-3"><span>{k}</span><span className={v ? "text-gold" : "text-muted"}>{v ? "Connected" : "Not set"}</span></p>)}
      <p className="border-t border-edge pt-3 text-muted">Keys are set as environment variables in Vercel and are never shown here. Your webhook URL for Tebex:</p>
      <code className="block break-all text-gold">{env.site}/api/tebex/webhook</code>
    </div>
  </>);
}
