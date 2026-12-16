
"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Save,
  Trash2,
  Store,
  Power,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Spinner } from "@/components/ui";
import { useToast } from "@/components/providers";
import type { PaymentAccount } from "@/lib/types";

const METHODS = ["QRIS", "DANA", "TRANSFER"] as const;

export default function AdminSettings() {
  const { push } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [storeOpen, setStoreOpen] = useState(true);
  const [changingStatus, setChangingStatus] = useState(false);

  const [form, setForm] = useState({
    store_name: "",
    store_description: "",
    whatsapp_number: "",
    qris_image_url: null as string | null,
    payment_accounts: [] as PaymentAccount[],
    socials: {
      instagram: "",
      tiktok: "",
      discord: "",
      youtube: "",
    } as Record<string, string>,
  });

  useEffect(() => {
    const loadSettings = async () => {
      const { data, error } = await supabase
        .from("store_settings")
        .select("*")
        .eq("id", 1)
        .single();

      if (error) {
        push("Gagal memuat pengaturan toko.", "error");
      }

      if (data) {
        setStoreOpen(data.is_store_open ?? true);

        setForm({
          store_name: data.store_name ?? "",
          store_description: data.store_description ?? "",
          whatsapp_number: data.whatsapp_number ?? "",
          qris_image_url: data.qris_image_url,
          payment_accounts: data.payment_accounts ?? [],
          socials: {
            instagram: "",
            tiktok: "",
            discord: "",
            youtube: "",
            ...(data.socials ?? {}),
          },
        });
      }

      setLoading(false);
    };

    loadSettings();
  }, [push]);

  const toggleStore = async () => {
    const nextStatus = !storeOpen;

    if (
      !nextStatus &&
      !window.confirm(
        "Yakin ingin MENUTUP toko? Pelanggan tidak akan bisa melakukan pembelian."
      )
    ) {
      return;
    }

    if (
      nextStatus &&
      !window.confirm("Yakin ingin MEMBUKA kembali toko?")
    ) {
      return;
    }

    setChangingStatus(true);

    const { error } = await supabase
      .from("store_settings")
      .update({
        is_store_open: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    setChangingStatus(false);

    if (error) {
      push("Gagal mengubah status toko.", "error");
      return;
    }

    setStoreOpen(nextStatus);

    push(
      nextStatus
        ? "Toko berhasil dibuka kembali."
        : "Toko berhasil ditutup.",
      "success"
    );
  };

  const uploadQris = async (file: File) => {
    setUploading(true);

    const path = `qris-${Date.now()}`;

    const { error } = await supabase.storage
      .from("settings")
      .upload(path, file, { upsert: true });

    if (!error) {
      setForm((f) => ({
        ...f,
        qris_image_url: supabase.storage
          .from("settings")
          .getPublicUrl(path).data.publicUrl,
      }));
      push("QRIS berhasil diunggah.");
    } else {
      push("Gagal mengunggah QRIS.", "error");
    }

    setUploading(false);
  };

  const save = async () => {
    if (!form.store_name.trim()) {
      return push("Nama toko wajib diisi.", "error");
    }

    if (!/^\d{10,15}$/.test(form.whatsapp_number.replace(/\D/g, ""))) {
      return push(
        "Nomor WhatsApp harus 10–15 digit. Contoh: 6281234567890.",
        "error"
      );
    }

    setSaving(true);

    const { error } = await supabase
      .from("store_settings")
      .update({
        store_name: form.store_name.trim(),
        store_description: form.store_description.trim(),
        whatsapp_number: form.whatsapp_number.replace(/\D/g, ""),
        qris_image_url: form.qris_image_url,
        payment_accounts: form.payment_accounts,
        socials: Object.fromEntries(
          Object.entries(form.socials).filter(([, v]) => v)
        ),
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    setSaving(false);

    if (error) {
      push("Gagal menyimpan pengaturan.", "error");
    } else {
      push("Pengaturan toko berhasil disimpan.");
    }
  };

  if (loading) {
    return (
      <div className="grid place-items-center py-20">
        <Spinner />
      </div>
    );
  }

  return (
    <div>
      <h1 className="section-title">Pengaturan Toko</h1>

      <p className="section-sub">
        Identitas, kontak, QRIS, rekening pembayaran, dan operasional toko.
      </p>

      {/* KONTROL OPERASIONAL TOKO */}
      <div
        className={`mt-6 rounded-2xl border p-6 ${
          storeOpen
            ? "border-emerald-500/30 bg-emerald-500/5"
            : "border-red-500/30 bg-red-500/5"
        }`}
      >
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Store className="h-5 w-5" />
              <h2 className="font-display text-lg font-bold">
                Kontrol Operasional Toko
              </h2>
            </div>

            <div className="mt-3 flex items-center gap-2">
              {storeOpen ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  <span className="font-bold text-emerald-400">
                    TOKO SEDANG BUKA
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-red-400" />
                  <span className="font-bold text-red-400">
                    TOKO SEDANG TUTUP
                  </span>
                </>
              )}
            </div>

            <p className="mt-2 max-w-lg text-sm text-slate-400">
              {storeOpen
                ? "Pelanggan dapat melihat dan melakukan pemesanan produk."
                : "Toko sedang tidak menerima pesanan baru. Produk tetap tersimpan dan tidak dihapus."}
            </p>
          </div>

          <button
            onClick={toggleStore}
            disabled={changingStatus}
            className={`flex min-w-40 items-center justify-center gap-2 rounded-xl px-6 py-3 font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              storeOpen
                ? "bg-red-500 text-white hover:bg-red-600"
                : "bg-emerald-500 text-white hover:bg-emerald-600"
            }`}
          >
            {changingStatus ? (
              <Spinner className="h-5 w-5" />
            ) : (
              <>
                <Power className="h-5 w-5" />
                {storeOpen ? "TUTUP TOKO" : "BUKA TOKO"}
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="glass rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold">
            Identitas & Kontak
          </h2>

          <div className="mt-4 grid gap-4">
            <div>
              <label className="label">Nama Toko *</label>
              <input
                className="input"
                value={form.store_name}
                onChange={(e) =>
                  setForm({ ...form, store_name: e.target.value })
                }
              />
            </div>

            <div>
              <label className="label">Deskripsi Toko</label>
              <textarea
                className="input min-h-20"
                value={form.store_description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    store_description: e.target.value,
                  })
                }
              />
            </div>

            <div>
              <label className="label">
                Nomor WhatsApp (format 628xxxx) *
              </label>
              <input
                className="input"
                value={form.whatsapp_number}
                onChange={(e) =>
                  setForm({
                    ...form,
                    whatsapp_number: e.target.value,
                  })
                }
                placeholder="6281234567890"
              />
              <p className="mt-1 text-xs text-slate-500">
                Digunakan untuk konfirmasi pesanan dan kontak toko.
              </p>
            </div>

            <div>
              <label className="label">
                Link Sosial Media (opsional)
              </label>

              <div className="grid gap-2">
                {["instagram", "tiktok", "discord", "youtube"].map((k) => (
                  <input
                    key={k}
                    className="input"
                    placeholder={`URL ${k}`}
                    value={form.socials[k] ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        socials: {
                          ...form.socials,
                          [k]: e.target.value,
                        },
                      })
                    }
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="glass rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold">QRIS</h2>

            <p className="mt-1 text-xs text-slate-400">
              Unggah QRIS asli milik toko. Gunakan gambar QRIS yang benar-benar
              dapat menerima pembayaran.
            </p>

            <div className="mt-4 flex items-start gap-4">
              {form.qris_image_url && (
                <img
                  src={form.qris_image_url}
                  alt="QRIS"
                  className="w-32 rounded-xl bg-white p-1.5"
                />
              )}

              <div className="flex-1">
                <input
                  type="file"
                  accept="image/*"
                  className="input"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadQris(f);
                  }}
                />

                {uploading && (
                  <p className="mt-2 flex items-center gap-2 text-xs text-gold-light">
                    <Spinner className="h-3.5 w-3.5" />
                    Mengunggah...
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">
                Rekening / E-Wallet
              </h2>

              <button
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    payment_accounts: [
                      ...f.payment_accounts,
                      {
                        method: "DANA",
                        account_name: "",
                        account_number: "",
                      },
                    ],
                  }))
                }
                className="btn-ghost !px-3 !py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              {form.payment_accounts.length === 0 && (
                <p className="text-sm text-slate-500">
                  Belum ada rekening. Tambahkan rekening DANA atau bank.
                </p>
              )}

              {form.payment_accounts.map((a, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[auto_1fr_1fr_auto]"
                >
                  <select
                    className="input !px-2 text-xs"
                    value={a.method}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        payment_accounts: f.payment_accounts.map((x, i) =>
                          i === idx
                            ? {
                                ...x,
                                method: e.target.value as PaymentAccount["method"],
                              }
                            : x
                        ),
                      }))
                    }
                  >
                    {METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>

                  <input
                    className="input"
                    placeholder="a.n. Nama"
                    value={a.account_name}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        payment_accounts: f.payment_accounts.map((x, i) =>
                          i === idx
                            ? { ...x, account_name: e.target.value }
                            : x
                        ),
                      }))
                    }
                  />

                  <input
                    className="input"
                    placeholder="Nomor rekening"
                    value={a.account_number}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        payment_accounts: f.payment_accounts.map((x, i) =>
                          i === idx
                            ? { ...x, account_number: e.target.value }
                            : x
                        ),
                      }))
                    }
                  />

                  <button
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        payment_accounts: f.payment_accounts.filter(
                          (_, i) => i !== idx
                        ),
                      }))
                    }
                    className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-400"
                    aria-label="Hapus"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={save}
        disabled={saving || uploading}
        className="btn-gold mt-8"
      >
        {saving ? (
          <Spinner className="h-4 w-4" />
        ) : (
          <>
            <Save className="h-4 w-4" />
            Simpan Pengaturan
          </>
        )}
      </button>
    </div>
  );
}
