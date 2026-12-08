
import Link from "next/link";
import { Gamepad2 } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-28 text-center">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-gold-light to-gold-dark shadow-xl shadow-gold/25">
        <Gamepad2 className="h-10 w-10 text-ink-900" />
      </div>
      <h1 className="mt-8 font-display text-6xl font-extrabold text-gold">404</h1>
      <h2 className="mt-2 font-display text-xl font-bold">Game Over — Halaman Tidak Ditemukan</h2>
      <p className="mt-3 text-slate-400">Halaman yang kamu cari mungkin sudah dipindahkan atau tidak pernah ada.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn-gold">Respawn ke Beranda</Link>
        <Link href="/products" className="btn-ghost">Lihat Produk</Link>
      </div>
    </div>
  );
}
