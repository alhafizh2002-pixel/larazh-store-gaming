
"use client";

import Link from "next/link";
import { Gamepad2, ShoppingCart } from "lucide-react";
import { effPrice, formatIDR } from "@/lib/utils";
import { useCart } from "./providers";
import { Stars } from "./ui";
import type { Product } from "@/lib/types";

export default function ProductCard({
  p,
  storeOpen = false,
}: {
  p: Product;
  storeOpen?: boolean;
}) {
  const { add } = useCart();
  const price = effPrice(p);
  const out = p.stock < 1;
  const disabled = out || !storeOpen;

  return (
    <div className="glass hover-lift group flex animate-fade-up flex-col overflow-hidden rounded-2xl">
      <Link href={`/products/${p.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-gradient-to-br from-ink-700 to-ink-600">
        {p.image_url ? (
          <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        ) : (
          <div className="grid h-full w-full place-items-center">
            <Gamepad2 className="h-10 w-10 text-slate-600" />
          </div>
        )}

        {p.is_sample && (
          <span className="absolute left-2 top-2 rounded-md bg-amber-400/95 px-1.5 py-0.5 text-[10px] font-bold text-ink-900">
            CONTOH
          </span>
        )}

        {out && (
          <span className="absolute inset-0 grid place-items-center bg-black/60 font-display text-sm font-bold text-red-300">
            STOK HABIS
          </span>
        )}

        {!storeOpen && !out && (
          <span className="absolute inset-0 grid place-items-center bg-black/60 font-display text-sm font-bold text-red-300">
            TOKO TUTUP
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-neon-blue">
          {p.categories?.name ?? "Digital"}
        </span>

        <Link href={`/products/${p.slug}`} className="font-display font-bold leading-snug text-slate-100 hover:text-gold-light">
          {p.name}
        </Link>

        {p.rating != null && (
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Stars rating={p.rating} />
            <span>{p.rating.toFixed(1)}</span>
          </div>
        )}

        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            {p.discount_price != null && (
              <span className="block text-xs text-slate-500 line-through">
                {formatIDR(p.price)}
              </span>
            )}
            <span className="font-display text-lg font-bold text-gold">
              {formatIDR(price)}
            </span>
          </div>

          <span className={`text-[11px] font-semibold ${out ? "text-red-400" : p.stock <= 5 ? "text-amber-400" : "text-emerald-400"}`}>
            {out ? "Habis" : `Stok ${p.stock}`}
          </span>
        </div>

        <div className="flex gap-2 pt-2">
          <Link href={`/products/${p.slug}`} className="btn-ghost flex-1 py-2 text-center text-xs">
            Detail
          </Link>

          <button
            disabled={disabled}
            onClick={() => add({
              product_id: p.id,
              slug: p.slug,
              name: p.name,
              price,
              image_url: p.image_url,
              stock: p.stock
            })}
            className="btn-gold flex-1 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {out ? "Stok Habis" : !storeOpen ? "Toko Tutup" : "Keranjang"}
          </button>
        </div>
      </div>
    </div>
  );
}
