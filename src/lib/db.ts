import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "./env";

/** Service-role client. Server only; bypasses RLS. */
export function db() {
  return createClient(env.supabaseUrl, env.serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
export async function rateLimit(key: string, max: number, seconds: number) {
  const { data, error } = await db().rpc("hit_rate_limit", { p_key: key, p_max: max, p_seconds: seconds });
  if (error) throw new Error(error.message);
  return data as boolean;
}
