
"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  MessageSquare,
  Settings,
  Store,
  LogOut,
  ShieldAlert
} from "lucide-react";

import { supabase } from "@/lib/supabase";
import { Spinner } from "@/components/ui";

const NAV = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Produk", Icon: Package },
  { href: "/admin/orders", label: "Pesanan", Icon: ShoppingCart },
  { href: "/admin/testimonials", label: "Testimoni", Icon: MessageSquare },
  { href: "/admin/settings", label: "Pengaturan", Icon: Settings }
];

export default function AdminLayout({
  children
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [state, setState] = useState<"loading" | "ok" | "anon" | "deny">(
    "loading"
  );

  useEffect(() => {
    // Halaman login tidak perlu melewati pemeriksaan admin.
    if (pathname === "/admin/login") return;

    let active = true;

    const checkAdmin = async () => {
      const { data } = await supabase.auth.getSession();

      if (!active) return;

      if (!data.session) {
        setState("anon");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.session.user.id)
        .single();

      if (!active) return;

      setState(profile?.role === "admin" ? "ok" : "deny");
    };

    checkAdmin();

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event) => {
        if (event === "SIGNED_OUT") {
          setState("anon");
        }
      }
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [pathname]);

  const logout = async () => {
    await supabase.auth.signOut();
    router.replace("/admin/login");
  };

  // Tampilkan halaman login tanpa menu dashboard.
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  if (state === "loading") {
    return (
      <div className="grid place-items-center py-32">
        <Spinner />
      </div>
    );
  }

  if (state !== "ok") {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <ShieldAlert className="mx-auto h-14 w-14 text-gold" />

        <h1 className="mt-4 font-display text-2xl font-bold">
          {state === "anon" ? "Akses Terbatas" : "Akses Ditolak"}
        </h1>

        <p className="mt-2 text-slate-400">
          {state === "anon"
            ? "Silakan login sebagai admin untuk mengakses dashboard."
            : "Akun ini tidak memiliki hak admin."}
        </p>

        <Link
          href="/admin/login"
          className="btn-gold mt-6 inline-flex"
        >
          Login Admin
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="glass flex flex-wrap items-center gap-2 rounded-2xl p-3">
        {NAV.map(({ href, label, Icon, exact }) => {
          const active = exact
            ? pathname === href
            : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? "bg-gold/15 text-gold-light"
                  : "text-slate-300 hover:bg-white/5 hover:text-gold-light"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/"
            className="btn-ghost !py-2 text-xs"
          >
            <Store className="h-3.5 w-3.5" />
            Lihat Toko
          </Link>

          <button
            onClick={logout}
            className="btn-ghost !py-2 text-xs !border-red-400/30 !text-red-300 hover:!bg-red-500/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </div>

      <div className="mt-6">{children}</div>
    </div>
  );
}
