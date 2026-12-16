"use server";
import { redirect } from "next/navigation";
import { authClient } from "@/lib/auth";
import { env } from "@/lib/env";

const safe = (p: string) => (/^\/(?![/\\])[\w\-./?=&%]*$/.test(p) ? p : "/account");
const back = (q: Record<string, string>) => redirect(`/login?${new URLSearchParams(q)}`);

export async function auth(form: FormData) {
  const email = String(form.get("email") ?? "").trim(), password = String(form.get("password") ?? "");
  const next = safe(String(form.get("next") ?? "")), mode = form.get("mode");
  const sb = await authClient();
  if (mode === "reset") {
    await sb.auth.resetPasswordForEmail(email, { redirectTo: `${env.site}/auth/callback?next=/account/password` });
    back({ message: "If that email has an account, a reset link is on its way." });
  }
  if (mode === "signup") {
    const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: `${env.site}/auth/callback` } });
    if (error) back({ mode: "signup", error: error.message, next });
    if (!data.session) back({ message: "Check your inbox and click the link to confirm your email." });
  } else {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) back({ error: error.message, next });
  }
  redirect(next);
}
export async function signOut() {
  await (await authClient()).auth.signOut();
  redirect("/");
}
export async function changePassword(form: FormData) {
  const { error } = await (await authClient()).auth.updateUser({ password: String(form.get("password") ?? "") });
  if (error) redirect(`/account/password?error=${encodeURIComponent(error.message)}`);
  redirect("/account");
}
