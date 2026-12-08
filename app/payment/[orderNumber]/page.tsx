
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Landmark,
  MessageCircle,
  QrCode,
  RefreshCw,
  Smartphone,
  XCircle
} from "lucide-react";

import { supabase } from "@/lib/supabase";
import { useSettings, useToast } from "@/components/providers";
import { PaymentBadge } from "@/components/ui";
import { formatDateID, formatIDR, waLink } from "@/lib/utils";
import type { LastOrderSummary, PublicOrderStatus } from "@/lib/types";

const METHOD_LABEL: Record<string, string> = {
  QRIS: "QRIS",
  DANA: "DANA",
  TRANSFER: "Transfer Bank"
};

export default function PaymentPage() {
  const { orderNumber } = useParams() as { orderNumber: string };
  const { settings } = useSettings();
  const { push } = useToast();

  const [status, setStatus] = useState<PublicOrderStatus | null>(null);
  const [summary, setSummary] = useState<LastOrderSummary | null>(null);

  const loadStatus = useCallback(async () => {
    const { data } = await supabase
      .from("order_status_public")
      .select("*")
      .eq("order_number", orderNumber)
      .single();

    if (data) setStatus(data);
  }, [orderNumber]);

  useEffect(() => {
    try {
      setSummary(
        JSON.parse(localStorage.getItem("larazh_last_order") || "null")
      );
    } catch {}

    loadStatus();

    const t = setInterval(loadStatus, 8000);
    return () => clearInterval(t);
  }, [loadStatus]);

  const copy = (text: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => push("Nomor berhasil disalin!"));
  };

  const total = status?.total ?? summary?.total ?? 0;
  const method = summary?.payment_method ?? "QRIS";

  const accounts = (settings?.payment_accounts ?? []).filter(
    (a) => a.method === method
  );

  const waPlaceholder =
    !settings?.whatsapp_number ||
    settings.whatsapp_number.startsWith("6280000");

  const waMessage = summary
    ? [
        `Halo *${settings?.store_name ?? "LARAZH STORE GAMING"}* 👋`,
        "",
        "Saya ingin konfirmasi pesanan berikut:",
        "",
        `🧾 No. Pesanan: *${summary.order_number}*`,
        `👤 Nama: ${summary.customer_name}`,
        summary.roblox_username
          ? `🎮 Username Roblox: ${summary.roblox_username}`
          : null,
        `💳 Metode Pembayaran: ${METHOD_LABEL[summary.payment_method]}`,
        "",
        "📦 *Detail Pesanan:*",
        ...summary.items.map(
          (i) =>
            `• ${i.product_name} ×${i.quantity} — ${formatIDR(i.subtotal)}`
        ),
        "",
        `💰 *Total: ${formatIDR(summary.total)}*`,
        "",
        "Mohon verifikasi pembayaran pesanan saya. Terima kasih!"
      ]
        .filter(Boolean)
        .join("\n")
    : `Halo! Saya ingin konfirmasi pesanan nomor ${orderNumber}.`;

  const statusIcon = {
    pending: <Clock className="h-6 w-6 text-amber-400" />,
    verified: <CheckCircle2 className="h-6 w-6 text-emerald-400" />,
    rejected: <XCircle className="h-6 w-6 text-red-400" />
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="glass animate-fade-up rounded-2xl p-6 text-center">
        <p className="text-sm text-slate-400">Nomor Pesanan</p>

        <h1 className="mt-1 font-display text-2xl font-extrabold tracking-wide text-gold">
          {orderNumber}
        </h1>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-sm text-slate-400">
          {status && (
            <>
              <PaymentBadge status={status.payment_status} />
              <span>•</span>
              <span>{formatDateID(status.created_at)}</span>
            </>
          )}
        </div>

        <div className="mt-6 flex items-center justify-center gap-2">
          {statusIcon[
            (status?.payment_status ?? "pending") as keyof typeof statusIcon
          ]}

          <p className="text-sm text-slate-300">
            {status?.payment_status === "verified"
              ? "Pembayaran terverifikasi! Pesananmu sedang diproses."
              : status?.payment_status === "rejected"
              ? "Pembayaran ditolak. Silakan hubungi admin via WhatsApp untuk bantuan."
              : "Menunggu pembayaran & verifikasi admin. Pesanan belum dianggap lunas."}
          </p>
        </div>

        <button
          onClick={loadStatus}
          className="btn-ghost mx-auto mt-4 !py-2 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Perbarui Status
        </button>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="glass rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold">
            Total Pembayaran
          </h2>

          <p className="mt-3 font-display text-3xl font-extrabold text-gold">
            {formatIDR(total)}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Metode: {METHOD_LABEL[method]}
          </p>

          <div className="my-4 border-t border-white/10" />

          <h3 className="text-sm font-semibold text-slate-200">
            Rincian Pesanan
          </h3>

          <div className="mt-2 flex flex-col gap-1.5 text-sm">
            {summary?.items.map((i, idx) => (
              <div
                key={idx}
                className="flex justify-between gap-2 text-slate-400"
              >
                <span>
                  {i.product_name} ×{i.quantity}
                </span>
                <span>{formatIDR(i.subtotal)}</span>
              </div>
            )) ?? (
              <p className="text-slate-500">
                Detail item tersedia di pesanan WhatsApp.
              </p>
            )}
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold">
            {method === "QRIS" ? (
              <>
                <QrCode className="mr-1 inline h-5 w-5 text-gold" />
                Bayar via QRIS
              </>
            ) : method === "DANA" ? (
              <>
                <Smartphone className="mr-1 inline h-5 w-5 text-neon-blue" />
                Bayar via DANA
              </>
            ) : (
              <>
                <Landmark className="mr-1 inline h-5 w-5 text-neon-purple" />
                Bayar via Transfer Bank
              </>
            )}
          </h2>

          {method === "QRIS" && (
            settings?.qris_image_url ? (
              <div className="mt-4">
                <img
                  src={settings.qris_image_url}
                  alt="QRIS"
                  className="mx-auto w-full max-w-56 rounded-xl bg-white p-2"
                />

                <p className="mt-3 text-center text-xs text-slate-400">
                  a.n.{" "}
                  <b className="text-slate-200">
                    {settings.payment_accounts[0]?.account_name ||
                      settings.store_name}
                  </b>{" "}
                  (tercantum pada QRIS)
                </p>
              </div>
            ) : (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                QRIS belum diunggah oleh admin. Silakan pilih metode lain
                atau hubungi admin.
              </div>
            )
          )}

          {method !== "QRIS" && (
            <div className="mt-4 flex flex-col gap-3">
              {accounts.length === 0 && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Admin belum menambahkan rekening {METHOD_LABEL[method]}.
                  Silakan hubungi admin.
                </div>
              )}

              {accounts.map((a, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-white/10 bg-ink-700 p-3.5"
                >
                  <p className="text-xs text-slate-400">
                    {a.account_name}
                  </p>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="font-mono text-base font-bold tracking-wider text-slate-100">
                      {a.account_number}
                    </p>

                    <button
                      onClick={() => copy(a.account_number)}
                      className="btn-gold !px-3 !py-1.5 text-xs"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Salin
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold-light">
              Petunjuk Pembayaran
            </h3>

            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-400">
              <li>
                Bayar <b>tepat</b> sebesar {formatIDR(total)} ke tujuan di atas.
              </li>
              <li>Simpan bukti pembayaran (screenshot).</li>
              <li>
                Klik tombol <b>"Konfirmasi via WhatsApp"</b> di bawah.
              </li>
              <li>
                Admin akan memverifikasi & memproses pesananmu. Status di
                halaman ini akan berubah otomatis.
              </li>
            </ol>
          </div>
        </div>
      </div>

      <div className="glass mt-6 rounded-2xl p-6 text-center">
        {waPlaceholder && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-left text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Nomor WhatsApp toko belum diatur admin — tombol di bawah belum
            aktif sampai admin mengisinya di dashboard.
          </div>
        )}

        {settings?.whatsapp_number && !waPlaceholder ? (
          <a
            href={waLink(settings.whatsapp_number, waMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold mx-auto inline-flex"
          >
            <MessageCircle className="h-5 w-5" />
            Konfirmasi via WhatsApp
          </a>
        ) : (
          <button disabled className="btn-gold mx-auto inline-flex opacity-50">
            <MessageCircle className="h-5 w-5" />
            Konfirmasi via WhatsApp
          </button>
        )}

        <p className="mt-3 text-xs text-slate-500">
          Jangan lupa kirim bukti pembayaran kepada admin.
        </p>

        <Link
          href="/products"
          className="btn-ghost mx-auto mt-5 inline-flex"
        >
          Kembali ke Katalog
        </Link>
      </div>
    </div>
  );
}
