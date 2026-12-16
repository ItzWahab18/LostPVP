import Link from "next/link";
import { auth } from "./actions";
import { Submit } from "@/components/client";
import { dbReady } from "@/lib/env";

export const metadata = { title: "Log in" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const mode = q.mode === "signup" || q.mode === "reset" ? q.mode : "login";
  const t = { login: ["Log in", "Log in"], signup: ["Create your account", "Create account"], reset: ["Reset your password", "Send reset link"] }[mode];
  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <h1 className="text-center text-4xl">{t[0]}</h1>
      {!dbReady() ? <p className="mt-6 text-center text-muted">Accounts open once the store database is connected.</p> :
      <form action={auth} className="panel mt-8 space-y-4 p-6">
        {q.error && <p role="alert" className="rounded bg-[#3a0b05] p-3 text-sm">{q.error}</p>}
        {q.message && <p role="status" className="rounded bg-abyss p-3 text-sm text-gold">{q.message}</p>}
        <input type="hidden" name="mode" value={mode} /><input type="hidden" name="next" value={q.next ?? "/account"} />
        <label className="block text-sm">Email<input className="input mt-1" name="email" type="email" required autoComplete="email" /></label>
        {mode !== "reset" && <label className="block text-sm">Password<input className="input mt-1" name="password" type="password" required minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} /></label>}
        <Submit className="btn w-full">{t[1]}</Submit>
        <div className="flex flex-wrap justify-between gap-2 pt-2 text-sm">
          {mode === "login" ? <><Link className="link" href="/login?mode=signup">Create an account</Link><Link className="link" href="/login?mode=reset">Forgot password?</Link></> : <Link className="link" href="/login">Back to log in</Link>}
        </div>
      </form>}
    </div>
  );
}
