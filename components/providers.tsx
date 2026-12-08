
"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { CartItem, StoreSettings } from "@/lib/types";

/* ---------- Toast notifications ---------- */
type ToastType = "success" | "error" | "info";
type ToastItem = { id: number; message: string; type: ToastType };
const ToastContext = createContext<{ push: (m: string, t?: ToastType) => void }>({ push: () => {} });
export const useToast = () => useContext(ToastContext);

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const push = useCallback((message: string, type: ToastType = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  const icons: Record<ToastType, ReactNode> = {
    success: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />,
    error: <AlertTriangle className="h-5 w-5 shrink-0 text-red-400" />,
    info: <Info className="h-5 w-5 shrink-0 text-neon-blue" />,
  };
  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex max-w-[90vw] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className="glass flex animate-fade-up items-center gap-2.5 rounded-xl px-4 py-3 text-sm shadow-2xl">
            {icons[t.type]}
            <span>{t.message}</span>
            <button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} aria-label="Tutup">
              <X className="h-4 w-4 text-slate-500 hover:text-slate-300" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ---------- Shopping cart (persisted in localStorage) ---------- */
type CartApi = {
  items: CartItem[]; count: number; subtotal: number;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};
const CartContext = createContext<CartApi | null>(null);
export const useCart = () => {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart harus dipakai di dalam Providers");
  return c;
};

function CartProvider({ children }: { children: ReactNode }) {
  const { push } = useToast();
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem("larazh_cart") || "[]")); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem("larazh_cart", JSON.stringify(items)); }, [items, ready]);

  const add = (item: Omit<CartItem, "qty">, qty = 1) => {
    const ex = items.find((i) => i.product_id === item.product_id);
    if (ex) {
      const next = Math.min(ex.qty + qty, item.stock);
      if (next <= ex.qty) { push("Jumlah sudah mencapai batas stok", "info"); return; }
      setItems(items.map((i) => (i.product_id === item.product_id ? { ...i, qty: next } : i)));
      push("Jumlah di keranjang diperbarui");
    } else {
      if (item.stock < 1) { push("Maaf, stok produk ini habis", "error"); return; }
      setItems([...items, { ...item, qty: Math.min(qty, item.stock) }]);
      push("Ditambahkan ke keranjang 🛒");
    }
  };
  const setQty = (productId: string, qty: number) =>
    setItems(items.map((i) => (i.product_id === productId
      ? { ...i, qty: Math.max(1, Math.min(qty, i.stock)) } : i)));
  const remove = (productId: string) => setItems(items.filter((i) => i.product_id !== productId));
  const clear = () => setItems([]);

  const count = items.reduce((a, i) => a + i.qty, 0);
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);

  return (
    <CartContext.Provider value={{ items, count, subtotal, add, setQty, remove, clear }}>
      {children}
    </CartContext.Provider>
  );
}

/* ---------- Store settings (loaded from DB) ---------- */
const SettingsContext = createContext<{ settings: StoreSettings | null; reload: () => Promise<void> }>({
  settings: null, reload: async () => {},
});
export const useSettings = () => useContext(SettingsContext);

function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const reload = useCallback(async () => {
    const { data } = await supabase.from("store_settings").select("*").eq("id", 1).single();
    if (data)
      setSettings({
        ...data,
        payment_accounts: data.payment_accounts ?? [],
        socials: data.socials ?? {},
      });
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return <SettingsContext.Provider value={{ settings, reload }}>{children}</SettingsContext.Provider>;
}

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <SettingsProvider>
        <CartProvider>{children}</CartProvider>
      </SettingsProvider>
    </ToastProvider>
  );
}
