
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Coins, Fish, Headphones, Package, Quote, Receipt, Rocket, ShieldCheck,
  ShoppingBag, Star, Tags, Zap, Store, AlertTriangle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import ProductCard from "@/components/product-card";
import { Stars, Spinner } from "@/components/ui";
import type { Product, Testimonial } from "@/lib/types";

const CATS = [
  { slug: "robux", name: "Robux", desc: "Paket Robux & produk Roblox", Icon: Coins, color: "text-gold", ring: "group-hover:border-gold/50" },
  { slug: "fish-it-items", name: "Fish It Items", desc: "Coins, fish langka & item game", Icon: Fish, color: "text-neon-blue", ring: "group-hover:border-sky-400/50" },
  { slug: "fish-it-boosting", name: "Jasa Boosting", desc: "Boosting akun oleh tim profesional", Icon: Rocket, color: "text-neon-purple", ring: "group-hover:border-purple-400/50" },
  { slug: "all", name: "Produk Digital Lainnya", desc: "Semua produk digital lainnya", Icon: Package, color: "text-emerald-400", ring: "group-hover:border-emerald-400/50" },
];

const ADVANTAGES = [
  { Icon: Headphones, title: "Layanan Responsif", desc: "Tim CS siap membantu pesanan & pertanyaanmu secepat mungkin." },
  { Icon: Zap, title: "Proses Pesan Mudah", desc: "Cukup beberapa klik — checkout langsung terhubung ke WhatsApp." },
  { Icon: Tags, title: "Harga Transparan", desc: "Harga yang terlihat adalah harga final, tanpa biaya tersembunyi." },
  { Icon: Receipt, title: "Transaksi Jelas", desc: "Setiap pesanan punya nomor & status yang bisa dipantau kapan saja." },
];

export default function HomePage() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [testimonials, setTestimonials] = useState<Testimonial[] | null>(null);
  const [storeOpen, setStoreOpen] = useState(false);
  const [checkingStore, setCheckingStore] = useState(true);

  useEffect(() => {
    let active = true;

    supabase
      .from("products")
      .select("*, categories(name,slug)")
      .eq("is_active", true)
      .order("sold", { ascending: false })
      .limit(8)
      .then(({ data }) => {
        if (active) setProducts((data as Product[]) ?? []);
      });

    supabase
      .from("testimonials")
      .select("*")
      .eq("is_visible", true)
      .order("created_at", { ascending: false })
      .limit(6)
      .then(({ data }) => {
        if (active) setTestimonials((data as Testimonial[]) ?? []);
      });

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

  return (
    <div>
      {/* ===== HERO ===== */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-gold/15 blur-[100px]" />
        <div className="pointer-events-none absolute -right-24 top-40 h-80 w-80 rounded-full bg-neon-purple/10 blur-[110px]" />
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-xs font-semibold text-gold-light">
                <Star className="h-3.5 w-3.5 fill-gold text-gold" /> Premium Gaming Store
              </span>
              <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight text-slate-50 sm:text-5xl lg:text-6xl">
                LEVEL UP YOUR{" "}
                <span className="bg-gradient-to-r from-gold-light via-gold to-gold-dark bg-clip-text text-transparent">
                  GAMING EXPERIENCE
                </span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-400 sm:text-lg">
                Tempat terbaik untuk memenuhi semua kebutuhan gaming Roblox-mu — Robux, item Fish It, dan jasa boosting dalam satu tempat.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/products" className="btn-gold">
                  <ShoppingBag className="h-4 w-4" /> Belanja Sekarang
                </Link>
                <Link href="/#kontak" className="btn-ghost">Hubungi Kami</Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
                <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-400" /> 100% Aman</span>
                <span className="flex items-center gap-1.5"><Zap className="h-4 w-4 text-gold" /> Proses Cepat</span>
                <span className="flex items-center gap-1.5"><Headphones className="h-4 w-4 text-neon-blue" /> CS Responsif</span>
              </div>
            </div>
            <div className="relative hidden lg:block">
              <div className="glass relative rounded-3xl p-10 text-center">
                <div className="absolute -top-5 left-1/2 h-10 w-10 -translate-x-1/2 rounded-xl bg-gradient-to-br from-gold-light to-gold-dark shadow-lg shadow-gold/30" />
                <div className="mx-auto grid h-40 w-40 place-items-center rounded-full bg-gradient-to-br from-ink-600 to-ink-700 ring-1 ring-gold/30">
                  <Fish className="h-16 w-16 text-neon-blue" />
                </div>
                <p className="mt-6 font-display text-xl font-bold text-slate-100">Robux • Fish It • Boosting</p>
                <p className="mt-2 text-sm text-slate-400">Semua kebutuhan gaming Roblox-mu, dalam satu toko premium.</p>
                <div className="mt-6 flex justify-center gap-3">
                  <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-semibold text-gold-light">Robux</span>
                  <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-300">Fish It</span>
                  <span className="rounded-full border border-purple-400/30 bg-purple-400/10 px-3 py-1 text-xs font-semibold text-purple-300">Boosting</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== STORE STATUS ===== */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {checkingStore ? (
          <div className="glass flex items-center gap-3 rounded-2xl p-4 text-sm text-slate-300">
            <Spinner />
            Memeriksa status operasional toko...
          </div>
        ) : storeOpen ? (
          <div className="flex items-center gap-3 rounded-2xl border border-green-500/20 bg-green-500/10 p-4">
            <Store className="h-5 w-5 text-green-400" />
            <div>
              <p className="text-sm font-bold text-green-400">TOKO SEDANG BUKA</p>
              <p className="text-xs text-slate-300">Silakan pilih produk dan lakukan pemesanan.</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
            <AlertTriangle className="h-5 w-5 text-red-400" />
            <div>
              <p className="text-sm font-bold text-red-400">TOKO SEDANG TUTUP</p>
              <p className="text-xs text-slate-300">Produk tetap dapat dilihat, tetapi pemesanan sementara tidak tersedia.</p>
            </div>
          </div>
        )}
      </section>

      {/* ===== CATEGORIES ===== */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h2 className="section-title">Kategori Produk</h2>
        <p className="section-sub">Pilih kategori sesuai kebutuhan gaming-mu.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATS.map(({ slug, name, desc, Icon, color, ring }) => (
            <Link key={slug} href={slug === "all" ? "/products" : `/products?cat=${slug}`}
              className={`glass hover-lift group rounded-2xl border-white/10 p-6 ${ring}`}>
              <Icon className={`h-9 w-9 ${color}`} />
              <h3 className="mt-4 font-display font-bold text-slate-100 group-hover:text-gold-light">{name}</h3>
              <p className="mt-1 text-sm text-slate-400">{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ===== BEST SELLERS ===== */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="section-title">Produk Terlaris</h2>
            <p className="section-sub">Paling banyak dibeli oleh para gamer.</p>
          </div>
          <Link href="/products" className="btn-ghost hidden shrink-0 py-2 text-sm sm:inline-flex">Lihat Semua</Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products === null ? (
            <div className="col-span-full grid place-items-center py-16"><Spinner /></div>
          ) : products.length === 0 ? (
            <p className="col-span-full py-10 text-center text-slate-400">Belum ada produk. Admin dapat menambahkannya di dashboard.</p>
          ) : (
            products.map((p) => (
              <ProductCard
                key={p.id}
                p={p}
                storeOpen={storeOpen && !checkingStore}
              />
            ))
          )}
        </div>
      </section>

      {/* ===== ADVANTAGES ===== */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h2 className="section-title text-center">Kenapa LARAZH STORE GAMING?</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ADVANTAGES.map(({ Icon, title, desc }) => (
            <div key={title} className="glass hover-lift rounded-2xl p-6 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-gold/15">
                <Icon className="h-6 w-6 text-gold" />
              </div>
              <h3 className="mt-4 font-display font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== TESTIMONIALS ===== */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h2 className="section-title text-center">Testimoni Pelanggan</h2>
        <p className="section-sub text-center">Hanya menampilkan ulasan asli yang diverifikasi admin.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {testimonials === null ? (
            <div className="col-span-full grid place-items-center py-10"><Spinner /></div>
          ) : testimonials.length === 0 ? (
            <div className="glass col-span-full rounded-2xl p-10 text-center text-slate-400">
              <Quote className="mx-auto h-8 w-8 text-slate-600" />
              <p className="mt-3 text-sm">
                Belum ada testimoni. Testimoni asli dari pelanggan akan ditampilkan di sini setelah ditambahkan & diverifikasi oleh admin.
              </p>
            </div>
          ) : (
            testimonials.map((t) => (
              <div key={t.id} className="glass hover-lift rounded-2xl p-6">
                <Stars rating={t.rating} />
                <p className="mt-3 text-sm leading-relaxed text-slate-300">“{t.message}”</p>
                <p className="mt-4 text-xs font-semibold text-gold-light">— {t.customer_name}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <div className="glass relative overflow-hidden rounded-3xl px-6 py-12 text-center">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold/15 blur-[80px]" />
          <h2 className="section-title">Siap Level Up?</h2>
          <p className="section-sub mx-auto max-w-md">Order sekarang dan rasakan pelayanan premium dari LARAZH STORE GAMING.</p>
          <Link href="/products" className="btn-gold mt-6"><ShoppingBag className="h-4 w-4" /> Mulai Belanja</Link>
        </div>
      </section>
    </div>
  );
}
