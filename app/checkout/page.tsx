
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Turnstile,
  type TurnstileInstance
} from "@marsidev/react-turnstile";
import {
  AlertTriangle,
  Landmark,
  PackageOpen,
  QrCode,
  Smartphone,
  Store,
  Wallet
} from "lucide-react";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabase } from "@/lib/supabase";
import { useCart, useToast } from "@/components/providers";
import { Spinner } from "@/components/ui";
import { formatIDR, waDigits } from "@/lib/utils";
import type { LastOrderSummary } from "@/lib/types";

type PaymentMethod = "QRIS" | "DANA" | "TRANSFER";

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

const METHODS = [
  {
    value: "QRIS",
    label: "QRIS",
    desc: "Scan sekali, bayar dari e-wallet / m-banking",
    Icon: QrCode
  },
  {
    value: "DANA",
    label: "DANA",
    desc: "Transfer ke nomor DANA toko",
    Icon: Smartphone
  },
  {
    value: "TRANSFER",
    label: "Transfer Bank",
    desc: "Bank transfer manual (BCA/BRI/Mandiri, dll.)",
    Icon: Landmark
  }
] as const;

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const { push } = useToast();
  const router = useRouter();

  const turnstileRef = useRef<TurnstileInstance | null>(null);

  const [captchaToken, setCaptchaToken] = useState("");
  const [storeOpen, setStoreOpen] = useState<boolean | null>(null);
  const [checkingStore, setCheckingStore] = useState(true);

  const [form, setForm] = useState<{
    customer_name: string;
    roblox_username: string;
    whatsapp: string;
    payment_method: PaymentMethod;
  }>({
    customer_name: "",
    roblox_username: "",
    whatsapp: "",
    payment_method: "QRIS"
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkStore() {
      setCheckingStore(true);

      const { data, error } = await supabase
        .from("store_settings")
        .select("is_store_open")
        .eq("id", 1)
        .single();

      if (!active) return;

      if (error || !data) {
        console.error("Gagal memeriksa status toko:", error);
        setStoreOpen(false);
      } else {
        setStoreOpen(data.is_store_open === true);
      }

      setCheckingStore(false);
    }

    checkStore();

    return () => {
      active = false;
    };
  }, []);

  if (items.length === 0 && !loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <PackageOpen className="mx-auto h-14 w-14 text-slate-600" />
        <h1 className="mt-4 font-display text-2xl font-bold">
          Keranjang kosong
        </h1>
        <p className="mt-2 text-slate-400">
          Tambahkan produk terlebih dahulu untuk checkout.
        </p>
        <Link href="/products" className="btn-gold mt-6 inline-flex">
          Lihat Produk
        </Link>
      </div>
    );
  }

  const validate = () => {
    const e: Record<string, string> = {};

    if (form.customer_name.trim().length < 2) {
      e.customer_name = "Display Name minimal 2 karakter.";
    }

    if (form.roblox_username.trim().length < 3) {
      e.roblox_username = "Username Roblox minimal 3 karakter.";
    }

    const wa = waDigits(form.whatsapp);

    if (wa.length < 9 || wa.length > 15) {
      e.whatsapp = "Nomor WhatsApp tidak valid (9–15 digit).";
    }

    if (!METHODS.some((m) => m.value === form.payment_method)) {
      e.payment_method = "Pilih metode pembayaran.";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();

    if (checkingStore || storeOpen !== true) {
      push(
        "Mohon maaf, toko sedang tutup atau status toko belum dapat diperiksa.",
        "error"
      );
      return;
    }

    if (!validate()) return;

    if (!captchaToken) {
      push("Selesaikan verifikasi keamanan terlebih dahulu.", "error");
      return;
    }

    setLoading(true);

    try {
      // Periksa ulang status toko sebelum mengirim pesanan.
      const { data: currentStore, error: storeError } = await supabase
        .from("store_settings")
        .select("is_store_open")
        .eq("id", 1)
        .single();

      if (storeError || !currentStore) {
        throw new Error(
          "Status toko tidak dapat diperiksa. Silakan coba lagi."
        );
      }

      if (currentStore.is_store_open !== true) {
        setStoreOpen(false);
        throw new Error(
          "Mohon maaf, LARAZH STORE GAMING sedang tutup. Pemesanan sementara tidak tersedia."
        );
      }

      const res = await fetch(
        `${SUPABASE_URL}/functions/v1/create-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`
          },
          body: JSON.stringify({
            customer_name: form.customer_name.trim(),
            roblox_username: form.roblox_username.trim(),
            whatsapp: waDigits(form.whatsapp),
            payment_method: form.payment_method,
            captcha_token: captchaToken,
            items: items.map((i) => ({
              product_id: i.product_id,
              quantity: i.qty
            }))
          })
        }
      );

      const data = await res.json();

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal membuat pesanan.");
      }

      if (!data.tracking_token || !data.order_number) {
        throw new Error(
          "Token pelacakan tidak diterima. Hubungi admin sebelum mencoba checkout ulang."
        );
      }

      const summary: LastOrderSummary = {
        order_number: data.order_number,
        tracking_token: data.tracking_token,
        total: data.total,
        customer_name: form.customer_name.trim(),
        roblox_username: form.roblox_username.trim(),
        whatsapp: waDigits(form.whatsapp),
        payment_method: form.payment_method,
        items: data.items
      };

      localStorage.setItem(
        "larazh_last_order",
        JSON.stringify(summary)
      );

      clear();
      router.push(`/payment/${data.order_number}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan. Coba lagi.";

      setCaptchaToken("");
      turnstileRef.current?.reset();

      push(message, "error");
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="section-title">Checkout</h1>
      <p className="section-sub">
        Masukkan Display Name, Username Roblox, dan nomor WhatsApp untuk melanjutkan pesanan.
      </p>

      {checkingStore ? (
        <div className="glass mt-6 flex items-center gap-3 rounded-2xl p-4 text-sm text-slate-300">
          <Spinner />
          Memeriksa status operasional toko...
        </div>
      ) : storeOpen ? (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-green-500/20 bg-green-500/10 p-4">
          <Store className="h-5 w-5 text-green-400" />
          <div>
            <p className="text-sm font-bold text-green-400">
              TOKO SEDANG BUKA
            </p>
            <p className="text-xs text-slate-300">
              Silakan lanjutkan pemesanan.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
          <AlertTriangle className="h-5 w-5 text-red-400" />
          <div>
            <p className="text-sm font-bold text-red-400">
              TOKO SEDANG TUTUP
            </p>
            <p className="text-xs text-slate-300">
              Maaf, pemesanan sementara tidak tersedia. Silakan kembali lagi nanti.
            </p>
          </div>
        </div>
      )}

      <form
        onSubmit={submit}
        className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]"
      >
        <div className="flex flex-col gap-6">
          <div className="glass rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold">
              Data Pembeli
            </h2>

            <div className="mt-4 grid gap-4">
              <div>
                <label className="label">Display Name *</label>
                <input
                  className="input"
                  value={form.customer_name}
                  onChange={(e) =>
                    setForm({ ...form, customer_name: e.target.value })
                  }
                  placeholder="Masukkan Display Name"
                />
                {errors.customer_name && (
                  <p className="mt-1 text-xs text-red-400">
                    {errors.customer_name}
                  </p>
                )}
              </div>

              <div>
                <label className="label">Username Roblox *</label>
                <input
                  className="input"
                  value={form.roblox_username}
                  onChange={(e) =>
                    setForm({ ...form, roblox_username: e.target.value })
                  }
                  placeholder="cth: Raziqin123"
                />
                {errors.roblox_username && (
                  <p className="mt-1 text-xs text-red-400">
                    {errors.roblox_username}
                  </p>
                )}
              </div>

              <div>
                <label className="label">Nomor WhatsApp *</label>
                <input
                  className="input"
                  inputMode="numeric"
                  value={form.whatsapp}
                  onChange={(e) =>
                    setForm({ ...form, whatsapp: e.target.value })
                  }
                  placeholder="cth: 081234567890"
                />
                {errors.whatsapp && (
                  <p className="mt-1 text-xs text-red-400">
                    {errors.whatsapp}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="glass rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold">
              Metode Pembayaran
            </h2>

            <div className="mt-4 grid gap-3">
              {METHODS.map(({ value, label, desc, Icon }) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition ${
                    form.payment_method === value
                      ? "border-gold bg-gold/10"
                      : "border-white/10 bg-white/5 hover:border-gold/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    className="sr-only"
                    checked={form.payment_method === value}
                    onChange={() =>
                      setForm({ ...form, payment_method: value })
                    }
                  />

                  <Icon
                    className={`h-6 w-6 ${
                      form.payment_method === value
                        ? "text-gold"
                        : "text-slate-400"
                    }`}
                  />

                  <div>
                    <p className="font-semibold">{label}</p>
                    <p className="text-xs text-slate-400">{desc}</p>
                  </div>

                  <div
                    className={`ml-auto h-4 w-4 rounded-full border ${
                      form.payment_method === value
                        ? "border-gold bg-gold"
                        : "border-slate-500"
                    }`}
                  />
                </label>
              ))}
            </div>

            {errors.payment_method && (
              <p className="mt-2 text-xs text-red-400">
                {errors.payment_method}
              </p>
            )}

            <p className="mt-4 rounded-xl border border-sky-400/20 bg-sky-400/10 p-3 text-xs leading-relaxed text-sky-200">
              ℹ️ Pesanan diproses setelah pembayaran{" "}
              <b>diverifikasi oleh admin</b>. Status pembayaran dapat
              dipantau di halaman pembayaran.
            </p>
          </div>
        </div>

        <div className="glass h-fit rounded-2xl p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold">
            Pesanan Kamu
          </h2>

          <div className="mt-4 flex flex-col gap-3">
            {items.map((i) => (
              <div
                key={i.product_id}
                className="flex justify-between gap-3 text-sm"
              >
                <span className="text-slate-300">
                  {i.name}{" "}
                  <b className="text-slate-500">×{i.qty}</b>
                </span>
                <span className="shrink-0 font-medium">
                  {formatIDR(i.price * i.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="my-4 border-t border-white/10" />

          <div className="flex justify-between text-sm text-slate-400">
            <span>Subtotal</span>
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

          <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="mb-3 text-sm font-semibold">
              Verifikasi Keamanan
            </p>

            {TURNSTILE_SITE_KEY ? (
              <Turnstile
                ref={turnstileRef}
                siteKey={TURNSTILE_SITE_KEY}
                options={{
                  theme: "dark",
                  language: "id",
                  refreshExpired: "auto"
                }}
                onSuccess={(token) => setCaptchaToken(token)}
                onExpire={() => setCaptchaToken("")}
                onError={() => {
                  setCaptchaToken("");
                  push(
                    "Verifikasi keamanan gagal. Periksa koneksi lalu coba lagi.",
                    "error"
                  );
                }}
              />
            ) : (
              <p className="text-xs text-red-400">
                Konfigurasi verifikasi keamanan belum tersedia.
              </p>
            )}

            <p className="mt-2 text-xs text-slate-500">
              Selesaikan verifikasi sebelum membuat pesanan.
            </p>
          </div>

          <button
            type="submit"
            disabled={
              loading ||
              checkingStore ||
              storeOpen !== true ||
              !captchaToken ||
              !TURNSTILE_SITE_KEY
            }
            className="btn-gold mt-6 w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Spinner />
                Memproses...
              </>
            ) : storeOpen !== true ? (
              <>
                <Store className="h-4 w-4" />
                Toko Sedang Tutup
              </>
            ) : (
              <>
                <Wallet className="h-4 w-4" />
                Buat Pesanan
              </>
            )}
          </button>

          <p className="mt-3 text-center text-xs text-slate-500">
            {storeOpen === true
              ? "Kamu akan diarahkan ke halaman pembayaran."
              : "Pemesanan tersedia kembali setelah toko dibuka."}
          </p>
        </div>
      </form>
    </div>
  );
}
