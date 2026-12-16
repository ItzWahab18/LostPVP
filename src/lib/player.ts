import "server-only";
import { env } from "./env";

export type Check = { status: "verified" | "not_found" | "unavailable" | "invalid"; name: string };
export const javaRe = /^[A-Za-z0-9_]{3,16}$/;
export const bedrockRe = /^[A-Za-z][A-Za-z0-9 _]{0,15}(#\d{1,5})?$/;

export async function checkPlayer(edition: "java" | "bedrock", raw: string): Promise<Check> {
  const name = raw.trim();
  if (!(edition === "java" ? javaRe : bedrockRe).test(name)) return { status: "invalid", name };
  const url = edition === "java"
    ? `${env.mojangUrl}/users/profiles/minecraft/${encodeURIComponent(name)}`
    : `${env.geyserUrl}/v2/xbox/xuid/${encodeURIComponent(name)}`;
  try {
    const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (r.status === 404 || r.status === 204) return { status: "not_found", name };
    if (!r.ok) return { status: "unavailable", name };
    const j = await r.json();
    if (edition === "java") return j?.name ? { status: "verified", name: j.name } : { status: "not_found", name };
    return j?.xuid ? { status: "verified", name } : { status: "not_found", name };
  } catch { return { status: "unavailable", name }; }
}
export const inGameName = (edition: "java" | "bedrock", name: string, prefix: string) =>
  edition === "java" ? name : prefix + name.replace(/ /g, "_");
