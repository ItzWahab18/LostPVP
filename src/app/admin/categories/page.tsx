import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Submit } from "@/components/client";
import { icons } from "@/components/icons";
import { deleteCategory, saveCategory } from "../actions";
import { Head, type Flash } from "../ui";
const risky = new Set(["crates", "kits", "gear", "currency"]);
function Fields({ c }: { c?: any }) {
  return (<div className="grid gap-4 text-sm sm:grid-cols-2">
    <label>Name<input className="input mt-1" name="name" required defaultValue={c?.name} /></label>
    <label>Slug (used in the link)<input className="input mt-1" name="slug" required pattern="[a-z0-9\-]+" defaultValue={c?.slug} /></label>
    <label className="sm:col-span-2">Description<input className="input mt-1" name="description" defaultValue={c?.description} /></label>
    <label>Icon<select className="input mt-1" name="icon" defaultValue={c?.icon ?? "package"}>{Object.keys(icons).map((i) => <option key={i}>{i}</option>)}</select></label>
    <label>Display order<input className="input mt-1" name="position" type="number" defaultValue={c?.position ?? 100} /></label>
    <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[#ff7a00]" name="visible" defaultChecked={c ? c.visible : true} />Visible on the store</label>
  </div>);
}
export default async function Page({ searchParams }: { searchParams: Flash }) {
  await requireAdmin();
  const { data, error } = await db().from("categories").select("*").order("position");
  if (error) throw new Error(error.message);
  return (<>
    <Head title="Categories" q={searchParams} />
    <div className="space-y-3">{data.map((c) => (
      <details key={c.id} className="panel p-4">
        <summary className="cursor-pointer"><span className="font-medium">{c.name}</span> <span className={`ml-2 text-xs ${c.visible ? "text-gold" : "text-muted"}`}>{c.visible ? "Visible" : "Hidden"}</span></summary>
        {risky.has(c.slug) && <p className="mt-3 text-sm text-ink">Check what you sell here against the Minecraft Usage Guidelines. Gameplay advantages and paid random rewards aren't allowed.</p>}
        <form action={saveCategory.bind(null, c.id)} className="mt-4 space-y-4"><Fields c={c} /><Submit>Save category</Submit></form>
        <form action={deleteCategory.bind(null, c.id)} className="mt-3"><Submit className="btn-ghost" confirm={`Delete ${c.name}? Its products will leave the store until you move them.`}>Delete category</Submit></form>
      </details>))}
      <details className="panel p-4"><summary className="cursor-pointer text-gold">Add a category</summary>
        <form action={saveCategory.bind(null, null)} className="mt-4 space-y-4"><Fields /><Submit>Add category</Submit></form></details>
    </div>
  </>);
}
