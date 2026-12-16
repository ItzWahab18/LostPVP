import { requireUser } from "@/lib/auth";
import { changePassword } from "@/app/login/actions";
import { Submit } from "@/components/client";
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireUser("/account/password");
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <h1 className="text-center text-3xl">Set a new password</h1>
      <form action={changePassword} className="panel mt-8 space-y-4 p-6">
        {error && <p role="alert" className="rounded bg-[#3a0b05] p-3 text-sm">{error}</p>}
        <label className="block text-sm">New password<input className="input mt-1" name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
        <Submit className="btn w-full">Save password</Submit>
      </form>
    </div>
  );
}
