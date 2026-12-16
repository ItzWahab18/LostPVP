import "server-only";
import sanitize from "sanitize-html";
import { db } from "./db";
import { dbReady } from "./env";
import { listPackages } from "./tebex";

export type Category = { id: string; slug: string; name: string; description: string; icon: string; position: number; visible: boolean };
export type Product = {
  id: string; tebexId: number; name: string; html: string; image: string | null;
  price: number; basePrice: number; currency: string; subscription: boolean; singleQuantity: boolean;
  featured: boolean; giftCard: boolean; endsAt: string | null; perks: string[]; category: Category;
};

export async function getCategories(): Promise<Category[]> {
  if (!dbReady()) return [];
  const { data, error } = await db().from("categories").select("*").eq("visible", true).order("position");
  if (error) throw new Error(error.message);
  return data as Category[];
}

/** Published products in visible categories, joined with live name/price/image from Tebex. */
export async function getCatalog(fresh = false): Promise<{ products: Product[]; error: boolean }> {
  if (!dbReady()) return { products: [], error: false };
  const { data, error } = await db().from("products")
    .select("*, category:categories!inner(*)").eq("published", true).eq("category.visible", true).order("position");
  if (error) throw new Error(error.message);
  if (!data.length) return { products: [], error: false };
  let live;
  try { live = new Map((await listPackages(fresh)).map((p) => [p.id, p])); }
  catch (e) { console.error("Tebex catalog unavailable:", (e as Error).message); return { products: [], error: true }; }
  const now = Date.now();
  const products = data.flatMap((row: any): Product[] => {
    const p = live.get(Number(row.tebex_id));
    if (!p || (row.ends_at && Date.parse(row.ends_at) <= now)) return [];
    return [{
      id: row.id, tebexId: p.id, name: p.name, image: p.image,
      html: sanitize(p.description || "", { allowedTags: ["p","br","b","strong","i","em","u","ul","ol","li","h2","h3","h4","a"], allowedAttributes: { a: ["href"] }, allowedSchemes: ["https"] }),
      price: p.total_price, basePrice: p.total_price + (p.discount || 0), currency: p.currency,
      subscription: p.type === "subscription", singleQuantity: p.disable_quantity || row.gift_card,
      featured: row.featured, giftCard: row.gift_card, endsAt: row.ends_at, perks: row.perks, category: row.category,
    }];
  });
  return { products, error: false };
}
