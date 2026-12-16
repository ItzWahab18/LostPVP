import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { db } from "./db";
import { env, dbReady } from "./env";

export async function authClient() {
  const jar = await cookies();
  return createServerClient(env.supabaseUrl, env.anonKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try { list.forEach((c) => jar.set(c.name, c.value, c.options)); } catch { /* read-only in Server Components; middleware refreshes */ }
      },
    },
  });
}
export async function getUser() {
  if (!dbReady()) return null;
  const { data } = await (await authClient()).auth.getUser();
  return data.user;
}
export async function requireUser(next: string) {
  const u = await getUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}
/** Call at the top of every admin page AND every admin server action. */
export async function requireAdmin() {
  const u = await requireUser("/admin");
  const { data } = await db().from("admins").select("user_id").eq("user_id", u.id).maybeSingle();
  if (!data) notFound();
  return u;
}
