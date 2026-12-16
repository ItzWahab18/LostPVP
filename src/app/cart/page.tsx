import { getCatalog } from "@/lib/catalog";
import { CartView } from "./view";
export const metadata = { title: "Cart" };
export default async function Page() {
  const { products, error } = await getCatalog();
  return <CartView error={error} products={products.map(({ html: _, ...p }) => p)} />;
}
