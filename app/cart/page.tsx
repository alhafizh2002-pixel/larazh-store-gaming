
"use client";

import Link from "next/link";
import {
  ArrowRight,
  PackageOpen,
  ShoppingCart,
  Trash2
} from "lucide-react";
import { useCart } from "@/components/providers";
import { formatIDR } from "@/lib/utils";

export default function CartPage() {
  const { items, subtotal, setQty, remove, clear } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <PackageOpen className="mx-auto h-14 w-14 text-slate-600" />
        <h1 className="mt-4 font-display text-2xl font-bold">
          Keranjangmu kosong
        </h1>
        <p className="mt-2 text-slate-400">
          Yuk, isi dengan produk gaming favoritmu!
        </p>
        <Link href="/products" className="btn-gold mt-6 inline-flex">
          Lihat Produk
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="section-title">Keranjang Belanja</h1>
      <p className="section-sub">
        {items.length} produk di keranjangmu.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-3">
          {items.map((i) => (
            <div
              key={i.product_id}
              className="glass flex items-center gap-4 rounded-2xl p-4"
            >
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-ink-700">
                {i.image_url ? (
                  <img
                    src={i.image_url}
                    alt={i.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center">
                    <ShoppingCart className="h-6 w-6 text-slate-600" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <Link
                  href={`/products/${i.slug}`}
                  className="line-clamp-1 font-semibold hover:text-gold-light"
                >
                  {i.name}
                </Link>
                <p className="text-sm text-gold-light">
                  {formatIDR(i.price)}
                </p>
                <p className="text-xs text-slate-500">
                  Stok: {i.stock}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setQty(i.product_id, i.qty - 1)}
                  className="btn-ghost !rounded-lg !px-2.5 !py-1.5"
                >
                  −
                </button>

                <span className="w-8 text-center font-semibold">
                  {i.qty}
                </span>

                <button
                  onClick={() => setQty(i.product_id, i.qty + 1)}
                  className="btn-ghost !rounded-lg !px-2.5 !py-1.5"
                >
                  +
                </button>
              </div>

              <div className="hidden w-28 text-right font-display font-bold sm:block">
                {formatIDR(i.price * i.qty)}
              </div>

              <button
                onClick={() => remove(i.product_id)}
                aria-label="Hapus"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

          <button
            onClick={clear}
            className="mt-1 self-start text-sm text-slate-500 underline hover:text-red-400"
          >
            Kosongkan keranjang
          </button>
        </div>

        <div className="glass h-fit rounded-2xl p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold">
            Ringkasan Pesanan
          </h2>

          <div className="mt-4 flex justify-between text-sm text-slate-400">
            <span>
              Subtotal ({items.reduce((a, i) => a + i.qty, 0)} item)
            </span>
            <span>{formatIDR(subtotal)}</span>
          </div>

          <div className="mt-2 flex justify-between text-sm text-slate-400">
            <span>Biaya layanan</span>
            <span className="text-emerald-400">Gratis</span>
          </div>

          <div className="my-4 border-t border-white/10" />

          <div className="flex justify-between font-display text-lg font-bold">
            <span>Total</span>
            <span className="text-gold">{formatIDR(subtotal)}</span>
          </div>

          <Link href="/checkout" className="btn-gold mt-6 w-full">
            Lanjut ke Checkout
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link href="/products" className="btn-ghost mt-3 w-full">
            Lanjut Belanja
          </Link>
        </div>
      </div>
    </div>
  );
}
