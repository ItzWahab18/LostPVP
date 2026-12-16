import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Submit } from "@/components/client";
import { deleteProduct, saveProduct, syncProducts } from "../actions";
import { Head, Empty, type Flash } from "../ui";
const local = (iso: string | null) => iso ? new Date(Date.parse(iso) + 330 * 60000).toISOString().slice(0, 16) : "";
export default async function Page({ searchParams }: { searchParams: Flash }) {
  await requireAdmin();
  const [p, c] = await Promise.all([db().from("products").select("*").order("position").order("created_at"), db().from("categories").select("id, name").order("position")]);
  if (p.error) throw new Error(p.error.message);
  return (<>
    <Head title="Products" q={searchParams}><form action={syncProducts}><Submit>Sync from Tebex</Submit></form></Head>
    <p className="mb-5 text-sm text-muted">Create the package in Tebex (name, price, image, in-game commands), then sync it here. New packages stay hidden until you pick a category and publish them. Name, price and image update from Tebex automatically.</p>
    {!p.data.length && <Empty>No products yet. Create your first package in Tebex, then press “Sync from Tebex”.</Empty>}
    <div className="space-y-3">{p.data.map((x) => (
      <details key={x.id} className="panel p-4">
        <summary className="cursor-pointer"><span className="font-medium">{x.tebex_name}</span> <span className={`ml-2 text-xs ${x.published ? "text-gold" : "text-muted"}`}>{x.published ? "Published" : "Hidden"}</span></summary>
        <form action={saveProduct.bind(null, x.id)} className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <label>Category<select className="input mt-1" name="category" defaultValue={x.category_id ?? ""}><option value="">Choose…</option>{c.data?.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>
          <label>Display order (lower shows first)<input className="input mt-1" name="position" type="number" defaultValue={x.position} /></label>
          <label className="sm:col-span-2">Perks, one per line<textarea className="input mt-1 min-h-28" name="perks" defaultValue={x.perks.join("\n")} /></label>
          <label>Offer ends (IST, leave empty for no limit)<input className="input mt-1" name="ends_at" type="datetime-local" defaultValue={local(x.ends_at)} /></label>
          <div className="flex flex-col justify-center gap-3">
            {([["published", "Published on the store"], ["featured", "Featured on the homepage"], ["gift_card", "This is a gift card (asks for recipient email)"]] as const).map(([k, t]) => <label key={k} className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[#ff7a00]" name={k} defaultChecked={x[k]} />{t}</label>)}
          </div>
          <div className="sm:col-span-2"><Submit>Save product</Submit></div>
        </form>
        <form action={deleteProduct.bind(null, x.id)} className="mt-3"><Submit className="btn-ghost" confirm={`Remove ${x.tebex_name} from this site?`}>Remove from site</Submit></form>
      </details>))}</div>
  </>);
}
