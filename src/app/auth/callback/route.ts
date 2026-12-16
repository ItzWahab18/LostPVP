import { NextResponse } from "next/server";
import { authClient } from "@/lib/auth";
import { env } from "@/lib/env";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, code = q.get("code");
  const next = q.get("next") === "/account/password" ? "/account/password" : "/account";
  if (code) {
    const { error } = await (await authClient()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(env.site + next);
  }
  return NextResponse.redirect(env.site + "/login?error=" + encodeURIComponent("That link is invalid or has expired. Request a new one, and open it in the same browser."));
}
