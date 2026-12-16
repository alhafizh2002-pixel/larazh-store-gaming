
"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CalendarDays, ChevronRight, Minus, Package, Plus,
  ShoppingCart, Tags, TrendingUp, Zap, Store, AlertTriangle
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import ProductCard from "@/components/product-card";
import { Stars, Spinner } from "@/components/ui";
import { useCart } from "@/components/providers";
import { effPrice, formatDateID, formatIDR } from "@/lib/utils";
import type { Product } from "@/lib/types";

export default function ProductDetailPage() {
  const { slug } = useParams() as { slug: string };
  const router = useRouter();
  const { add } = useCart();

  const [p, setP] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [qty, setQty] = useState(1);
  const [notFound, setNotFound] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [checkingStore, setCheckingStore] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadStoreStatus() {
      try {
        const { data, error } = await supabase
          .from("store_settings")
          .select("is_store_open")
          .eq("id", 1)
          .single();

        if (!active) return;

        if (error) {
          console.error("Gagal memuat status toko:", error);
          setStoreOpen(false);
          return;
        }

        setStoreOpen(data?.is_store_open === true);
      } catch (error) {
        console.error("Kesalahan memuat status toko:", error);
        if (active) setStoreOpen(false);
      } finally {
        if (active) setCheckingStore(false);
      }
    }

    loadStoreStatus();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    setP(null);
    setRelated([]);
    setQty(1);
    setNotFound(false);

    async function loadProduct() {
      const { data } = await supabase
        .from("products")
        .select("*, categories(name,slug)")
        .eq("slug", slug)
        .eq("is_active", true)
        .single();

      if (!active) return;

      if (!data) {
        setNotFound(true);
        return;
      }

      const product = data as Product;
      setP(product);

      if (product.categories?.slug) {
        const { data: rel } = await supabase
          .from("products")
          .select("*, categories(name,slug)")
          .eq("is_active", true)
          .eq("categories.slug", product.categories.slug)
          .neq("id", product.id)
          .limit(4);

        if (active) {
          setRelated((rel as Product[]) ?? []);
        }
      }
    }

    loadProduct();

    return () => {
      active = false;
    };
  }, [slug]);

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <Package className="mx-auto h-12 w-12 text-slate-600" />
        <h1 className="mt-4 font-display text-2xl font-bold">
          Produk tidak ditemukan
        </h1>
        <Link href="/products" className="btn-gold mt-6 inline-flex">
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  if (!p) {
    return (
      <div className="grid place-items-center py-32">
        <Spinner />
      </div>
    );
  }

  const price = effPrice(p);
  const out = p.stock < 1;
  const purchaseDisabled = out || !storeOpen || checkingStore;

  const cartItem = {
    product_id: p.id,
    slug: p.slug,
    name: p.name,
    price,
    image_url: p.image_url,
    stock: p.stock
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-7 flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <Link href="/" className="hover:text-gold-light">Beranda</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/products" className="hover:text-gold-light">Produk</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-slate-300">{p.name}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="glass relative overflow-hidden rounded-3xl">
          {p.image_url ? (
            <img
              src={p.image_url}
              alt={p.name}
              className="aspect-square w-full object-cover"
            />
          ) : (
            <div className="grid aspect-square place-items-center bg-ink-700">
              <Package className="h-20 w-20 text-slate-600" />
            </div>
          )}

          {p.is_sample && (
            <span className="absolute left-4 top-4 rounded-lg bg-amber-400 px-3 py-1 text-xs font-bold text-ink-900">
              DATA CONTOH
            </span>
          )}
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-neon-blue">
            {p.categories?.name ?? "Produk Digital"}
          </span>

          <h1 className="mt-3 font-display text-3xl font-extrabold text-slate-100 sm:text-4xl">
            {p.name}
          </h1>

          {p.rating != null && (
            <div className="mt-3 flex items-center gap-2 text-sm text-slate-400">
              <Stars rating={p.rating} />
              <span>{p.rating.toFixed(1)}</span>
            </div>
          )}

          <div className="glass mt-6 rounded-2xl p-5">
            {p.discount_price != null && (
              <p className="text-sm text-slate-500 line-through">
                {formatIDR(p.price)}
              </p>
            )}

            <p className="font-display text-3xl font-extrabold text-gold">
              {formatIDR(price)}
            </p>

            <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-400">
              <span className={out ? "text-red-400" : "text-emerald-400"}>
                {out ? "Stok habis" : `Stok tersedia: ${p.stock}`}
              </span>
              <span className="flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-gold" />
                {p.sold} terjual
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-neon-purple" />
                {formatDateID(p.created_at)}
              </span>
            </div>
          </div>

          {!checkingStore && (
            storeOpen ? (
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
                <Store className="h-4 w-4" />
                Toko sedang buka. Silakan melakukan pemesanan.
              </div>
            ) : (
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                <AlertTriangle className="h-4 w-4" />
                Toko sedang tutup. Pemesanan sementara tidak tersedia.
              </div>
            )
          )}

          {checkingStore && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-slate-400">
              <Spinner />
              Memeriksa status toko...
            </div>
          )}

          <div className="mt-7">
            <span className="label">Jumlah</span>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setQty(Math.max(1, qty - 1))}
                className="btn-ghost !px-3"
                aria-label="Kurangi"
              >
                <Minus className="h-4 w-4" />
              </button>

              <input
                value={qty}
                onChange={(e) =>
                  setQty(
                    Math.max(
                      1,
                      Math.min(
                        Number(e.target.value.replace(/\D/g, "")) || 1,
                        Math.max(1, p.stock)
                      )
                    )
                  )
                }
                className="input w-20 text-center"
              />

              <button
                onClick={() => setQty(Math.min(Math.max(1, p.stock), qty + 1))}
                className="btn-ghost !px-3"
                aria-label="Tambah"
              >
                <Plus className="h-4 w-4" />
              </button>

              <span className="text-sm text-slate-500">
                Subtotal:{" "}
                <b className="text-gold-light">{formatIDR(price * qty)}</b>
              </span>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              disabled={purchaseDisabled}
              onClick={() => add(cartItem, qty)}
              className="btn-ghost flex-1 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingCart className="h-4 w-4" />
              {out ? "Stok Habis" : checkingStore ? "Memeriksa..." : !storeOpen ? "Toko Tutup" : "+ Keranjang"}
            </button>

            <button
              disabled={purchaseDisabled}
              onClick={() => {
                add(cartItem, qty);
                router.push("/checkout");
              }}
              className="btn-gold flex-1 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Zap className="h-4 w-4" />
              Beli Sekarang
            </button>
          </div>

          <div className="glass mt-7 rounded-2xl p-5">
            <h3 className="flex items-center gap-2 font-display font-bold text-slate-100">
              <Tags className="h-4 w-4 text-gold" />
              Deskripsi Produk
            </h3>

            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-400">
              {p.description || "Belum ada deskripsi untuk produk ini."}
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="section-title">Produk Terkait</h2>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r) => (
              <ProductCard
                key={r.id}
                p={r}
                storeOpen={storeOpen && !checkingStore}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
