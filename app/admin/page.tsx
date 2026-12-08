
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Package,
  ShoppingCart,
  Wallet
} from "lucide-react";

import { supabase } from "@/lib/supabase";
import { OrderBadge, PaymentBadge, Spinner } from "@/components/ui";
import { formatDateID, formatIDR } from "@/lib/utils";
import type { Order } from "@/lib/types";

export default function AdminDashboard() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [productCount, setProductCount] = useState(0);

  useEffect(() => {
    supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => setOrders((data as Order[]) ?? []));

    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true)
      .then(({ count }) => setProductCount(count ?? 0));
  }, []);

  if (orders === null) {
    return (
      <div className="grid place-items-center py-20">
        <Spinner />
      </div>
    );
  }

  const revenue = orders
    .filter((o) => o.payment_status === "verified")
    .reduce((a, o) => a + o.total, 0);

  const pendingPay = orders.filter(
    (o) => o.payment_status === "pending"
  ).length;

  const completed = orders.filter(
    (o) => o.order_status === "completed"
  ).length;

  const stats = [
    {
      label: "Total Pesanan",
      value: orders.length,
      Icon: ShoppingCart,
      color: "text-neon-blue"
    },
    {
      label: "Pendapatan Terverifikasi",
      value: formatIDR(revenue),
      Icon: Wallet,
      color: "text-gold"
    },
    {
      label: "Produk Aktif",
      value: productCount,
      Icon: Package,
      color: "text-neon-purple"
    },
    {
      label: "Pembayaran Pending",
      value: pendingPay,
      Icon: Clock,
      color: "text-amber-400"
    },
    {
      label: "Pesanan Selesai",
      value: completed,
      Icon: CheckCircle2,
      color: "text-emerald-400"
    }
  ];

  return (
    <div className="animate-fade-up">
      <div className="mb-7">
        <p className="text-sm font-semibold uppercase tracking-widest text-gold">
          LARAZH STORE GAMING
        </p>

        <h1 className="mt-2 font-display text-3xl font-extrabold">
          Dashboard Admin
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Ringkasan aktivitas dan performa toko kamu.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(({ label, value, Icon, color }) => (
          <div
            key={label}
            className="glass rounded-2xl p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">{label}</p>
              <Icon className={`h-5 w-5 ${color}`} />
            </div>

            <p className="mt-4 font-display text-2xl font-extrabold">
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="glass mt-7 overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
          <div>
            <h2 className="font-display text-lg font-bold">
              Pesanan Terbaru
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Daftar transaksi yang masuk ke toko.
            </p>
          </div>

          <Link
            href="/admin/orders"
            className="btn-ghost !py-2 text-xs"
          >
            Lihat Semua
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="p-10 text-center">
            <ShoppingCart className="mx-auto h-10 w-10 text-slate-600" />

            <p className="mt-3 font-semibold text-slate-300">
              Belum ada pesanan
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Pesanan pembeli akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Nomor Pesanan</th>
                  <th className="px-5 py-3">Pembeli</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Pembayaran</th>
                  <th className="px-5 py-3">Tanggal</th>
                </tr>
              </thead>

              <tbody>
                {orders.slice(0, 8).map((order) => (
                  <tr
                    key={order.id}
                    className="border-t border-white/5"
                  >
                    <td className="px-5 py-4 font-mono text-xs text-gold">
                      {order.order_number}
                    </td>

                    <td className="px-5 py-4 text-slate-300">
                      {order.customer_name}
                    </td>

                    <td className="px-5 py-4 font-semibold">
                      {formatIDR(order.total)}
                    </td>

                    <td className="px-5 py-4">
                      <PaymentBadge status={order.payment_status} />
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-500">
                      {formatDateID(order.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
