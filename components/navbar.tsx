
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, ShoppingCart, User, X } from "lucide-react";
import Logo from "./logo";
import { useCart } from "./providers";

const LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/products", label: "Semua Produk" },
  { href: "/products?cat=robux", label: "Robux" },
  { href: "/products?cat=fish-it-items", label: "Fish It" },
  { href: "/products?cat=fish-it-boosting", label: "Jasa Boosting" },
  { href: "/#kontak", label: "Kontak Kami" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { count } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-ink-900/80 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Logo />
        <div className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => {
            const active = !l.href.includes("?") && !l.href.includes("#") && pathname === l.href;
            return (
              <Link key={l.href} href={l.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-white/5 hover:text-gold-light ${active ? "text-gold" : "text-slate-300"}`}>
                {l.label}
              </Link>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <Link href="/cart" aria-label="Keranjang"
            className="relative rounded-xl border border-white/10 bg-white/5 p-2.5 transition hover:border-gold/50 hover:text-gold-light">
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink-900">
                {count}
              </span>
            )}
          </Link>
          <Link href="/admin/login"
            className="hidden items-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-4 py-2.5 text-sm font-semibold text-gold-light transition hover:bg-gold/20 sm:flex">
            <User className="h-4 w-4" /> Login
          </Link>
          <button onClick={() => setOpen(!open)} aria-label="Menu"
            className="rounded-xl border border-white/10 bg-white/5 p-2.5 lg:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="border-t border-white/10 bg-ink-900/95 px-4 py-3 lg:hidden">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-gold-light">
              {l.label}
            </Link>
          ))}
          <Link href="/admin/login" onClick={() => setOpen(false)}
            className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-gold-light">
            <User className="h-4 w-4" /> Login Admin
          </Link>
        </div>
      )}
    </header>
  );
}
