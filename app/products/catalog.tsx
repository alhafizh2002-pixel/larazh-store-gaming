
"use client";

import { useEffect, useMemo, useState } from "react";
import { PackageOpen, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import ProductCard from "@/components/product-card";
import { Spinner } from "@/components/ui";
import { effPrice } from "@/lib/utils";
import type { Category, Product } from "@/lib/types";

const SORTS = [
  { value: "terbaru", label: "Terbaru" },
  { value: "terlaris", label: "Terlaris" },
  { value: "harga-rendah", label: "Harga Terendah" },
  { value: "harga-tinggi", label: "Harga Tertinggi" },
];

export default function Catalog({ initialCat }: { initialCat: string }) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState(initialCat);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState("terbaru");
  const [onlyStock, setOnlyStock] = useState(false);

  useEffect(() => {
    supabase.from("products").select("*, categories(name,slug)").eq("is_active", true)
      .then(({ data }) => setProducts((data as Product[]) ?? []));
    supabase.from("categories").select("*").order("name")
      .then(({ data }) => setCategories((data as Category[]) ?? []));
  }, []);

  const filtered = useMemo(() => {
    if (!products) return [];
    let list = [...products];
    if (cat !== "all") list = list.filter((p) => p.categories?.slug === cat);
    if (q.trim()) list = list.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
    const mn = Number(min), mx = Number(max);
    if (min && !Number.isNaN(mn)) list = list.filter((p) => effPrice(p) >= mn);
    if (max && !Number.isNaN(mx) && mx > 0) list = list.filter((p) => effPrice(p) <= mx);
    if (onlyStock) list = list.filter((p) => p.stock > 0);
    switch (sort) {
      case "terlaris": list.sort((a, b) => b.sold - a.sold); break;
      case "harga-rendah": list.sort((a, b) => effPrice(a) - effPrice(b)); break;
      case "harga-tinggi": list.sort((a, b) => effPrice(b) - effPrice(a)); break;
      default: list.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    }
    return list;
  }, [products, cat, q, min, max, sort, onlyStock]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="section-title">Semua Produk</h1>
      <p className="section-sub">Temukan Robux, item Fish It, dan jasa boosting terbaik.</p>

      <div className="glass mt-8 rounded-2xl p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari produk..."
              className="input pl-9" />
          </div>
          <input value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} type="number" min={0}
            placeholder="Harga min" className="input" />
          <input value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} type="number" min={0}
            placeholder="Harga maks" className="input" />
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input cursor-pointer">
            {SORTS.map((s) => <option key={s.value} value={s.value}>Urutkan: {s.label}</option>)}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {[{ slug: "all", name: "Semua" }, ...categories].map((c) => (
            <button key={c.slug} onClick={() => setCat(c.slug)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                cat === c.slug ? "border-gold bg-gold/15 text-gold-light" : "border-white/10 bg-white/5 text-slate-400 hover:border-gold/40 hover:text-gold-light"
              }`}>
              {c.name}
            </button>
          ))}
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
            <input type="checkbox" checked={onlyStock} onChange={(e) => setOnlyStock(e.target.checked)}
              className="h-4 w-4 accent-[#D9A441]" />
            Hanya stok tersedia
          </label>
        </div>
      </div>

      <p className="mt-5 text-sm text-slate-400">
        {products === null ? "Memuat..." : `${filtered.length} produk ditemukan`}
      </p>

      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {products === null ? (
          <div className="col-span-full grid place-items-center py-16"><Spinner /></div>
        ) : filtered.length === 0 ? (
          <div className="glass col-span-full flex flex-col items-center rounded-2xl py-16 text-slate-400">
            <PackageOpen className="h-10 w-10 text-slate-600" />
            <p className="mt-3 text-sm">Tidak ada produk yang cocok dengan filter.</p>
          </div>
        ) : (
          filtered.map((p) => <ProductCard key={p.id} p={p} />)
        )}
      </div>
    </div>
  );
}
