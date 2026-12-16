
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Gamepad2,
  Landmark,
  MessageCircle,
  QrCode,
  RefreshCw,
  Smartphone,
  Star,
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

const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "Menunggu Pembayaran",
  processing: "Sedang Diproses",
  completed: "Pesanan Selesai",
  cancelled: "Pesanan Dibatalkan"
};

export default function PaymentPage() {
  const { orderNumber } = useParams() as { orderNumber: string };

  const { settings } = useSettings();
  const { push } = useToast();

  const [status, setStatus] = useState<PublicOrderStatus | null>(null);
  const [summary, setSummary] = useState<LastOrderSummary | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [statusError, setStatusError] = useState(false);

  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("larazh_last_order") || "null"
      ) as LastOrderSummary | null;

      if (
        !saved ||
        saved.order_number !== orderNumber ||
        typeof saved.tracking_token !== "string" ||
        saved.tracking_token.length < 20
      ) {
        setSummary(null);
        setStatus(null);
        setAuthorized(false);
        setChecking(false);
        return;
      }

      const { data, error } = await supabase.rpc("get_order_status", {
        p_order_number: orderNumber,
        p_tracking_token: saved.tracking_token
      });

      if (error) {
        console.error("Gagal memeriksa status pesanan:", error);
        setStatusError(true);
        setChecking(false);
        return;
      }

      const result = Array.isArray(data) ? data[0] : data;

      if (!result) {
        setSummary(null);
        setStatus(null);
        setAuthorized(false);
        setChecking(false);
        return;
      }

      setSummary(saved);
      setStatus(result as PublicOrderStatus);
      setAuthorized(true);
      setStatusError(false);
      setChecking(false);
    } catch (error) {
      console.error("Kesalahan memeriksa pesanan:", error);
      setStatusError(true);
      setChecking(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    loadStatus();
    const interval = setInterval(loadStatus, 8000);
    return () => clearInterval(interval);
  }, [loadStatus]);

  const copy = (text: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => push("Nomor berhasil disalin!"))
      .catch(() => push("Gagal menyalin nomor.", "error"));
  };

  const submitTestimonial = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!summary || !status) return;

    if (
      status.order_status !== "completed" ||
      status.payment_status !== "verified"
    ) {
      push("Testimoni hanya bisa dikirim setelah pesanan selesai.", "error");
      return;
    }

    if (reviewMessage.trim().length < 5) {
      push("Ulasan minimal 5 karakter.", "error");
      return;
    }

    setReviewSaving(true);

    const { error } = await supabase.rpc("submit_order_testimonial", {
      p_order_number: summary.order_number,
      p_tracking_token: summary.tracking_token,
      p_message: reviewMessage.trim(),
      p_rating: reviewRating
    });

    setReviewSaving(false);

    if (error) {
      console.error("Gagal mengirim testimoni:", error);

      if (error.code === "23505") {
        push("Pesanan ini sudah pernah mengirim testimoni.", "error");
      } else {
        push(error.message || "Gagal mengirim testimoni.", "error");
      }
      return;
    }

    setReviewSubmitted(true);
    setReviewMessage("");
    push("Terima kasih! Testimoni berhasil dikirim dan menunggu persetujuan admin.");
  };

  const total = status?.total ?? summary?.total ?? 0;
  const method = summary?.payment_method ?? "QRIS";

  const accounts = (settings?.payment_accounts ?? []).filter(
    (account) => account.method === method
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
          (item) =>
            `• ${item.product_name} ×${item.quantity} — ${formatIDR(item.subtotal)}`
        ),
        "",
        `💰 *Total: ${formatIDR(summary.total)}*`,
        "",
        "Mohon verifikasi pembayaran pesanan saya. Terima kasih!"
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  const orderStatus = status?.order_status ?? "pending";
  const paymentStatus = status?.payment_status ?? "pending";

  const canReview =
    orderStatus === "completed" && paymentStatus === "verified";

  const isProcessing = orderStatus === "processing";

  const privateServerUrl = status?.private_server_url?.trim() ?? "";

  const validPrivateServerUrl = (() => {
    try {
      const url = new URL(privateServerUrl);

      return (
        url.protocol === "https:" &&
        (url.hostname === "roblox.com" ||
          url.hostname.endsWith(".roblox.com"))
      );
    } catch {
      return false;
    }
  })();

  const statusIcon =
    orderStatus === "completed" ? (
      <CheckCircle2 className="h-7 w-7 text-emerald-400" />
    ) : orderStatus === "cancelled" ? (
      <XCircle className="h-7 w-7 text-red-400" />
    ) : isProcessing ? (
      <RefreshCw className="h-7 w-7 animate-spin text-neon-blue" />
    ) : paymentStatus === "rejected" ? (
      <XCircle className="h-7 w-7 text-red-400" />
    ) : (
      <Clock className="h-7 w-7 text-amber-400" />
    );

  const statusMessage =
    orderStatus === "completed"
      ? "Pesananmu telah selesai. Terima kasih sudah berbelanja di LARAZH STORE GAMING!"
      : orderStatus === "cancelled"
      ? "Pesanan ini telah dibatalkan. Silakan hubungi admin jika membutuhkan bantuan."
      : isProcessing
      ? "Pembayaran telah diverifikasi dan pesananmu sedang dikerjakan oleh admin."
      : paymentStatus === "rejected"
      ? "Pembayaran ditolak. Silakan hubungi admin via WhatsApp untuk bantuan."
      : paymentStatus === "verified"
      ? "Pembayaran terverifikasi. Pesananmu sedang menunggu proses pengerjaan."
      : "Menunggu pembayaran dan verifikasi admin. Pesanan belum dianggap lunas.";

  if (checking) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <RefreshCw className="mx-auto h-8 w-8 animate-spin text-gold" />
        <p className="mt-4 text-slate-300">
          Memeriksa keamanan pesanan...
        </p>
      </div>
    );
  }

  if (!authorized || !summary || !status) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-amber-400" />
        <h1 className="mt-5 font-display text-2xl font-bold">
          Pesanan tidak dapat diakses
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          {statusError
            ? "Gagal menghubungi server. Periksa koneksi internet lalu coba lagi."
            : "Token pelacakan tidak ditemukan atau tidak cocok. Buka halaman ini menggunakan perangkat dan browser yang digunakan saat checkout."}
        </p>
        <button
          onClick={() => {
            setChecking(true);
            setStatusError(false);
            loadStatus();
          }}
          className="btn-gold mx-auto mt-6 inline-flex"
        >
          <RefreshCw className="h-4 w-4" />
          Coba Lagi
        </button>
        <Link href="/products" className="btn-ghost mx-auto mt-3 inline-flex">
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="glass animate-fade-up rounded-2xl p-6 text-center">
        <p className="text-sm text-slate-400">Nomor Pesanan</p>

        <h1 className="mt-1 font-display text-2xl font-extrabold tracking-wide text-gold">
          {orderNumber}
        </h1>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-sm text-slate-400">
          <PaymentBadge status={status.payment_status} />
          <span>•</span>
          <span>{formatDateID(status.created_at)}</span>
        </div>

        <div className="mt-6 flex flex-col items-center justify-center gap-3">
          {statusIcon}
          <div>
            <p className="font-display text-lg font-bold text-slate-100">
              {ORDER_STATUS_LABEL[orderStatus] ?? orderStatus}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {statusMessage}
            </p>
          </div>
        </div>

        <button
          onClick={loadStatus}
          className="btn-ghost mx-auto mt-4 !py-2 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Perbarui Status
        </button>
      </div>

      {/* KHUSUS STATUS PROCESSING: LINK PRIVATE SERVER */}
      {isProcessing && (
        <div className="glass mt-6 rounded-2xl p-6 text-center">
          <Gamepad2 className="mx-auto h-12 w-12 text-neon-blue" />

          <h2 className="mt-3 font-display text-xl font-bold text-slate-100">
            Private Server Roblox
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Pesananmu sedang diproses. Gunakan tautan di bawah untuk masuk ke Private Server Roblox.
          </p>

          {validPrivateServerUrl ? (
            <a
              href={privateServerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold mx-auto mt-6 inline-flex"
            >
              <ExternalLink className="h-5 w-5" />
              Buka Private Server
            </a>
          ) : (
            <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
              <Clock className="mx-auto mb-2 h-6 w-6" />
              Link Private Server belum tersedia atau belum valid. Silakan perbarui halaman beberapa saat lagi.
            </div>
          )}

          <p className="mt-5 text-xs text-slate-500">
            Halaman ini diperbarui otomatis setiap 8 detik.
          </p>
        </div>
      )}

      {/* PEMBAYARAN HANYA UNTUK STATUS SELAIN PROCESSING DAN COMPLETED */}
      {!canReview && !isProcessing && (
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
              {summary.items.map((item, index) => (
                <div
                  key={index}
                  className="flex justify-between gap-2 text-slate-400"
                >
                  <span>
                    {item.product_name} ×{item.quantity}
                  </span>
                  <span>{formatIDR(item.subtotal)}</span>
                </div>
              ))}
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

            {method === "QRIS" &&
              (settings?.qris_image_url ? (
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
              ))}

            {method !== "QRIS" && (
              <div className="mt-4 flex flex-col gap-3">
                {accounts.length === 0 && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Admin belum menambahkan rekening {METHOD_LABEL[method]}.
                    Silakan hubungi admin.
                  </div>
                )}

                {accounts.map((account, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-white/10 bg-ink-700 p-3.5"
                  >
                    <p className="text-xs text-slate-400">
                      {account.account_name}
                    </p>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="font-mono text-base font-bold tracking-wider text-slate-100">
                        {account.account_number}
                      </p>
                      <button
                        onClick={() => copy(account.account_number)}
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

            {orderStatus === "pending" && (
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
                    Admin akan memverifikasi pembayaran dan memproses pesananmu.
                  </li>
                </ol>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TESTIMONI HANYA JIKA PESANAN SELESAI DAN PEMBAYARAN TERVERIFIKASI */}
      {canReview && (
        <div className="glass mt-6 rounded-2xl p-6">
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <h2 className="mt-3 font-display text-xl font-bold text-emerald-400">
              Pesanan Berhasil Diselesaikan!
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Terima kasih telah berbelanja di LARAZH STORE GAMING.
              Kami senang bisa melayani kamu.
            </p>
          </div>

          {reviewSubmitted ? (
            <div className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-5 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
              <h3 className="mt-3 font-bold text-emerald-300">
                Testimoni Berhasil Dikirim!
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Terima kasih atas ulasanmu. Testimoni sedang menunggu
                persetujuan admin sebelum ditampilkan di toko.
              </p>
            </div>
          ) : (
            <form onSubmit={submitTestimonial} className="mt-6 space-y-4">
              <div className="text-center">
                <h3 className="font-display text-lg font-bold">
                  Bagaimana pengalaman belanjamu?
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Berikan rating dan ulasan untuk membantu pelanggan lainnya.
                </p>
              </div>

              <div>
                <label className="mb-3 block text-center text-sm font-semibold">
                  Rating Pengalaman
                </label>
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setReviewRating(value)}
                      aria-label={`${value} bintang`}
                      className="rounded-lg p-1 transition hover:scale-110"
                    >
                      <Star
                        className={`h-8 w-8 ${
                          value <= reviewRating
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-600"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-center text-xs text-slate-400">
                  {reviewRating} dari 5 bintang
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Ulasan Kamu
                </label>
                <textarea
                  value={reviewMessage}
                  onChange={(e) => setReviewMessage(e.target.value)}
                  placeholder="Ceritakan pengalaman belanjamu di LARAZH STORE GAMING..."
                  maxLength={1000}
                  minLength={5}
                  rows={4}
                  required
                  className="input w-full resize-y"
                />
                <p className="mt-1 text-right text-xs text-slate-500">
                  {reviewMessage.length}/1000 karakter
                </p>
              </div>

              <button
                type="submit"
                disabled={reviewSaving || reviewMessage.trim().length < 5}
                className="btn-gold w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
              >
                {reviewSaving ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Mengirim Testimoni...
                  </>
                ) : (
                  <>
                    <Star className="h-4 w-4" />
                    Kirim Testimoni
                  </>
                )}
              </button>

              <p className="text-center text-xs text-slate-500">
                Testimoni akan diperiksa admin sebelum ditampilkan di halaman toko.
              </p>
            </form>
          )}
        </div>
      )}

      {/* FOOTER PEMBAYARAN DISEMBUNYIKAN SAAT PROCESSING */}
      {!canReview && !isProcessing && (
        <div className="glass mt-6 rounded-2xl p-6 text-center">
          {orderStatus !== "completed" && orderStatus !== "cancelled" && (
            <>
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
                <button
                  disabled
                  className="btn-gold mx-auto inline-flex opacity-50"
                >
                  <MessageCircle className="h-5 w-5" />
                  Konfirmasi via WhatsApp
                </button>
              )}

              <p className="mt-3 text-xs text-slate-500">
                Jangan lupa kirim bukti pembayaran kepada admin.
              </p>
            </>
          )}

          <Link
            href="/products"
            className="btn-ghost mx-auto mt-5 inline-flex"
          >
            Kembali ke Katalog
          </Link>
        </div>
      )}
    </div>
  );
}
