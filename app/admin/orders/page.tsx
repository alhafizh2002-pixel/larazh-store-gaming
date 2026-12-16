
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Eye,
  RefreshCw,
  BellRing,
  X,
  Trash2,
  Link as LinkIcon,
  ExternalLink,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Modal, OrderBadge, PaymentBadge, Spinner } from "@/components/ui";
import { useToast } from "@/components/providers";
import { formatDateID, formatIDR } from "@/lib/utils";
import type { Order } from "@/lib/types";

type AdminOrder = Order & {
  private_server_url?: string | null;
};

export default function AdminOrders() {
  const { push } = useToast();
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const [newOrder, setNewOrder] = useState<AdminOrder | null>(null);
  const [filter, setFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Gagal memuat pesanan:", error);
      push("Gagal memuat pesanan.", "error");
      setOrders([]);
      return;
    }

    setOrders((data as AdminOrder[]) ?? []);
  }, [push]);

  useEffect(() => {
    load();
  }, [load]);

  // Notifikasi pesanan baru secara real-time
  useEffect(() => {
    console.log("Memulai koneksi notifikasi pesanan...");

    const channel = supabase
      .channel("admin-orders-notification")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
        },
        async (payload) => {
          console.log("PESANAN BARU TERDETEKSI:", payload);

          const insertedOrder = payload.new as AdminOrder;

          const { data, error } = await supabase
            .from("orders")
            .select("*, order_items(*)")
            .eq("id", insertedOrder.id)
            .single();

          if (error || !data) {
            console.error("Gagal mengambil pesanan baru:", error);
            await load();
            return;
          }

          const order = data as AdminOrder;

          setOrders((current) => {
            if (!current) return [order];

            if (current.some((item) => item.id === order.id)) {
              return current;
            }

            return [order, ...current];
          });

          setNewOrder(order);
          push("Pesanan baru masuk!", "success");
        }
      )
      .subscribe((status) => {
        console.log("STATUS REALTIME:", status);

        if (status === "CHANNEL_ERROR") {
          console.error("Koneksi notifikasi pesanan gagal.");
        }

        if (status === "TIMED_OUT") {
          console.error("Koneksi Realtime mengalami timeout.");
        }

        if (status === "SUBSCRIBED") {
          console.log("Notifikasi pesanan berhasil terhubung!");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [load, push]);

  // Memperbarui status dan link Private Server
  const updateOrder = async (
    id: string,
    values: Partial<AdminOrder>
  ) => {
    const currentOrder = orders?.find((order) => order.id === id);

    if (!currentOrder) {
      push("Pesanan tidak ditemukan.", "error");
      return;
    }

    const privateServerUrl = (
      values.private_server_url ?? ""
    ).trim();

    if (values.order_status === "processing" && !privateServerUrl) {
      push(
        "Masukkan link Private Server Roblox sebelum mengubah status menjadi Diproses.",
        "error"
      );
      return;
    }

    if (privateServerUrl) {
      try {
        const parsedUrl = new URL(privateServerUrl);

        const validRobloxDomain =
          parsedUrl.protocol === "https:" &&
          (parsedUrl.hostname === "roblox.com" ||
            parsedUrl.hostname.endsWith(".roblox.com"));

        if (!validRobloxDomain) {
          push("Masukkan link Private Server Roblox yang valid.", "error");
          return;
        }
      } catch {
        push("Format link Private Server tidak valid.", "error");
        return;
      }
    }

    if (
      values.payment_status === "verified" &&
      currentOrder.payment_status !== "verified"
    ) {
      const confirmed = window.confirm(
        "Pastikan pembayaran sudah benar-benar masuk dan nominalnya sesuai. Verifikasi pembayaran sekarang?"
      );

      if (!confirmed) return;
    }

    setSaving(true);

    try {
      // Simpan link Private Server ke database
      const { error: linkError } = await supabase
        .from("orders")
        .update({
          private_server_url: privateServerUrl || null,
        })
        .eq("id", id);

      if (linkError) {
        console.error("Gagal menyimpan link Private Server:", linkError);
        push(
          "Gagal menyimpan link Private Server. Periksa izin database admin.",
          "error"
        );
        return;
      }

      // Perbarui status pesanan melalui RPC yang sudah digunakan
      const { error } = await supabase.rpc(
        "admin_update_order_status",
        {
          p_order_id: id,
          p_payment_status: values.payment_status,
          p_order_status: values.order_status,
        }
      );

      if (error) {
        console.error("Update order failed:", error);
        push("Link tersimpan, tetapi gagal memperbarui status pesanan.", "error");
        return;
      }

      push("Pesanan dan link Private Server berhasil diperbarui.");
      setSelected(null);
      await load();
    } catch (error) {
      console.error("Update order error:", error);
      push("Terjadi kesalahan. Silakan coba lagi.", "error");
    } finally {
      setSaving(false);
    }
  };

  // Menghapus pesanan
  const deleteOrder = async (order: AdminOrder) => {
    if (deletingId) return;

    const confirmed = window.confirm(
      `Yakin ingin menghapus pesanan ${order.order_number} milik ${order.customer_name}?\n\nTindakan ini tidak dapat dibatalkan.`
    );

    if (!confirmed) return;

    setDeletingId(order.id);

    try {
      const { data, error } = await supabase
        .from("orders")
        .delete()
        .eq("id", order.id)
        .select("id");

      if (error) {
        console.error("Gagal menghapus pesanan:", error);
        push(
          "Gagal menghapus pesanan. Periksa izin admin dan relasi database.",
          "error"
        );
        return;
      }

      if (!data || data.length === 0) {
        push("Pesanan tidak ditemukan atau tidak memiliki izin untuk dihapus.", "error");
        return;
      }

      setOrders((current) =>
        current ? current.filter((item) => item.id !== order.id) : []
      );

      if (selected?.id === order.id) {
        setSelected(null);
      }

      if (newOrder?.id === order.id) {
        setNewOrder(null);
      }

      push("Pesanan berhasil dihapus.", "success");
    } catch (error) {
      console.error("Kesalahan penghapusan pesanan:", error);
      push("Terjadi kesalahan saat menghapus pesanan.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = (orders ?? []).filter((order) => {
    if (filter === "all") return true;
    if (filter === "pending") return order.payment_status === "pending";
    if (filter === "verified") return order.payment_status === "verified";
    if (filter === "completed") return order.order_status === "completed";
    return true;
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Kelola Pesanan</h1>
          <p className="section-sub">
            Periksa pembayaran dan proses pesanan pembeli.
          </p>
        </div>

        <button onClick={load} className="btn-ghost">
          <RefreshCw className="h-4 w-4" />
          Muat Ulang
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {[
          ["all", "Semua"],
          ["pending", "Menunggu Pembayaran"],
          ["verified", "Terverifikasi"],
          ["completed", "Selesai"],
        ].map(([value, label]) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              filter === value
                ? "bg-gold text-ink"
                : "border border-white/10 bg-white/5 text-slate-400"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="glass mt-5 overflow-hidden rounded-2xl">
        {orders === null ? (
          <div className="grid place-items-center py-16">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-400">
            Belum ada pesanan untuk kategori ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Nomor</th>
                  <th className="px-4 py-3">Pembeli</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Pembayaran</th>
                  <th className="px-4 py-3">Pesanan</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {filtered.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-4 font-mono text-xs text-gold">
                      {order.order_number}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold">{order.customer_name}</p>
                      <p className="text-xs text-slate-500">
                        {order.roblox_username || order.whatsapp}
                      </p>
                    </td>
                    <td className="px-4 py-4 font-semibold">
                      {formatIDR(order.total)}
                    </td>
                    <td className="px-4 py-4">
                      <PaymentBadge status={order.payment_status} />
                    </td>
                    <td className="px-4 py-4">
                      <OrderBadge status={order.order_status} />
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500">
                      {formatDateID(order.created_at)}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelected(order)}
                          className="btn-ghost !p-2"
                          title="Lihat detail"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        <button
                          onClick={() => deleteOrder(order)}
                          disabled={deletingId !== null}
                          className="rounded-xl border border-red-500/20 bg-red-500/10 p-2 text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                          title="Hapus pesanan"
                        >
                          {deletingId === order.id ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pop-up pesanan baru */}
      {newOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-gold/40 bg-[#171C26] p-6 shadow-2xl">
            <button
              onClick={() => setNewOrder(null)}
              className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Tutup notifikasi"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-5 flex flex-col items-center text-center">
              <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-gold/15 text-gold">
                <BellRing className="h-8 w-8" />
              </div>

              <h2 className="text-xl font-extrabold text-gold">
                Pesanan Baru Masuk!
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Ada pelanggan baru yang melakukan pemesanan.
              </p>
            </div>

            <div className="space-y-3 rounded-xl bg-white/5 p-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Nomor Pesanan</p>
                <p className="font-mono font-bold text-gold">
                  {newOrder.order_number}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Nama Pembeli</p>
                <p className="font-semibold text-white">
                  {newOrder.customer_name}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Total Pembayaran</p>
                <p className="text-lg font-extrabold text-gold">
                  {formatIDR(newOrder.total)}
                </p>
              </div>
            </div>

            <div className="mt-5 flex gap-3">
              <button
                onClick={() => setNewOrder(null)}
                className="btn-ghost flex-1 justify-center"
              >
                Nanti
              </button>

              <button
                onClick={() => {
                  setSelected(newOrder);
                  setNewOrder(null);
                }}
                className="btn-gold flex-1 justify-center"
              >
                Lihat Pesanan
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Detail Pesanan"
        wide
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Nomor Pesanan</p>
                <p className="font-mono font-bold text-gold">
                  {selected.order_number}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Nama Pembeli</p>
                <p className="font-semibold">{selected.customer_name}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Username Roblox</p>
                <p>{selected.roblox_username || "—"}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">WhatsApp</p>
                <p>{selected.whatsapp}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Metode Pembayaran</p>
                <p>{selected.payment_method}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Total Pembayaran</p>
                <p className="font-bold text-gold">
                  {formatIDR(selected.total)}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-3 font-bold">Daftar Produk</h3>
              <div className="space-y-2">
                {selected.order_items?.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between gap-3 rounded-xl bg-white/5 p-3 text-sm"
                  >
                    <span>
                      {item.product_name} × {item.quantity}
                    </span>
                    <span className="font-semibold">
                      {formatIDR(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Link Private Server Roblox */}
            <div className="rounded-xl border border-gold/20 bg-gold/5 p-4">
              <label className="mb-2 flex items-center gap-2 text-sm font-bold text-gold">
                <LinkIcon className="h-4 w-4" />
                Link Private Server Roblox
              </label>

              <input
                type="url"
                className="input w-full"
                placeholder="https://www.roblox.com/share?code=..."
                value={selected.private_server_url ?? ""}
                onChange={(e) =>
                  setSelected({
                    ...selected,
                    private_server_url: e.target.value,
                  })
                }
              />

              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Masukkan link Private Server Roblox milik admin.
                Link ini akan ditampilkan kepada pembeli ketika status
                pesanan menjadi Diproses.
              </p>

              {selected.private_server_url && (
                <a
                  href={selected.private_server_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-neon-blue hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Buka link Private Server
                </a>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Status Pembayaran</label>
                <select
                  className="input"
                  value={selected.payment_status}
                  onChange={(e) =>
                    setSelected({
                      ...selected,
                      payment_status: e.target.value as Order["payment_status"],
                    })
                  }
                >
                  <option value="pending">Menunggu</option>
                  <option value="verified">Terverifikasi</option>
                  <option value="rejected">Ditolak</option>
                </select>
              </div>

              <div>
                <label className="label">Status Pesanan</label>
                <select
                  className="input"
                  value={selected.order_status}
                  onChange={(e) =>
                    setSelected({
                      ...selected,
                      order_status: e.target.value as Order["order_status"],
                    })
                  }
                >
                  <option value="pending">Menunggu</option>
                  <option value="processing">Diproses</option>
                  <option value="completed">Selesai</option>
                  <option value="cancelled">Dibatalkan</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-3">
              <button
                onClick={() => deleteOrder(selected)}
                disabled={deletingId !== null || saving}
                className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm font-bold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {deletingId === selected.id ? "Menghapus..." : "Hapus Pesanan"}
              </button>

              <div className="flex gap-3">
                <button
                  onClick={() => setSelected(null)}
                  className="btn-ghost"
                >
                  Tutup
                </button>

                <button
                  disabled={saving || deletingId !== null}
                  onClick={() =>
                    updateOrder(selected.id, {
                      payment_status: selected.payment_status,
                      order_status: selected.order_status,
                      private_server_url: selected.private_server_url,
                    })
                  }
                  className="btn-gold"
                >
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
