"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Check, ShoppingCart } from "lucide-react";

type Line = { id: string; quantity: number };
type Ctx = { lines: Line[]; ready: boolean; add(id: string, name: string): void; set(id: string, q: number): void; clear(): void };
const C = createContext<Ctx>(null!);
export const useCart = () => useContext(C);
const KEY = "lostpvp-cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); if (Array.isArray(v)) setLines(v); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch {} }, [lines, ready]);
  const add = useCallback((id: string, name: string) => {
    setLines((l) => l.some((x) => x.id === id) ? l.map((x) => x.id === id ? { ...x, quantity: Math.min(99, x.quantity + 1) } : x) : [...l, { id, quantity: 1 }]);
    setToast(`${name} added to your cart`);
    clearTimeout(timer.current); timer.current = setTimeout(() => setToast(""), 2500);
  }, []);
  const set = useCallback((id: string, q: number) => setLines((l) => q < 1 ? l.filter((x) => x.id !== id) : l.map((x) => x.id === id ? { ...x, quantity: Math.min(99, q) } : x)), []);
  const clear = useCallback(() => setLines([]), []);
  return (
    <C.Provider value={{ lines, ready, add, set, clear }}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
        {toast && <p className="panel flex items-center gap-2 px-4 py-3 text-sm shadow-lg"><Check size={18} className="text-gold" />{toast}</p>}
      </div>
    </C.Provider>
  );
}

export function AddToCart({ id, name, className = "" }: { id: string; name: string; className?: string }) {
  const { add } = useCart();
  return <button className={`btn ${className}`} onClick={() => add(id, name)}><ShoppingCart size={18} />Add to cart</button>;
}
export function ClearCart() {
  const { clear, ready } = useCart();
  useEffect(() => { if (ready) clear(); }, [ready, clear]);
  return null;
}
