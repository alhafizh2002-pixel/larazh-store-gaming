
"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Trash2, Plus, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Spinner, Stars } from "@/components/ui";
import { useToast } from "@/components/providers";
import { formatDateID } from "@/lib/utils";
import type { Testimonial } from "@/lib/types";

export default function AdminTestimonials() {
  const { push } = useToast();
  const [items, setItems] = useState<Testimonial[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(5);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("testimonials")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      push("Gagal memuat testimoni.", "error");
      setItems([]);
      return;
    }

    setItems((data as Testimonial[]) ?? []);
  }, [push]);

  useEffect(() => {
    load();
  }, [load]);

  const addTestimonial = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!customerName.trim() || !message.trim()) {
      push("Nama dan ulasan wajib diisi.", "error");
      return;
    }

    setSaving(true);

    const { error } = await supabase.from("testimonials").insert({
      customer_name: customerName.trim(),
      message: message.trim(),
      rating,
      is_visible: true,
    });

    setSaving(false);

    if (error) {
      push("Gagal menambahkan testimoni: " + error.message, "error");
      return;
    }

    push("Testimoni berhasil ditambahkan.");
    setCustomerName("");
    setMessage("");
    setRating(5);
    setShowForm(false);
    await load();
  };

  const toggleVisible = async (item: Testimonial) => {
    const { error } = await supabase
      .from("testimonials")
      .update({ is_visible: !item.is_visible })
      .eq("id", item.id);

    if (error) {
      push("Gagal mengubah visibilitas testimoni.", "error");
    } else {
      push("Visibilitas testimoni berhasil diperbarui.");
      await load();
    }
  };

  const remove = async (item: Testimonial) => {
    if (!confirm(`Hapus testimoni dari ${item.customer_name}?`)) {
      return;
    }

    const { error } = await supabase
      .from("testimonials")
      .delete()
      .eq("id", item.id);

    if (error) {
      push("Gagal menghapus testimoni: " + error.message, "error");
    } else {
      push("Testimoni berhasil dihapus.");
      await load();
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="section-title">Kelola Testimoni</h1>
          <p className="section-sub">
            Atur ulasan pelanggan yang tampil di halaman toko.
          </p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary flex items-center gap-2"
        >
          {showForm ? (
            <>
              <X className="h-4 w-4" /> Tutup
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" /> Tambah Testimoni
            </>
          )}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={addTestimonial}
          className="glass mb-6 space-y-4 rounded-2xl p-5"
        >
          <h2 className="text-lg font-bold">Tambah Testimoni Baru</h2>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Nama Pelanggan
            </label>
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Contoh: Larazh"
              maxLength={100}
              required
              className="input w-full"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Ulasan Pelanggan
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tuliskan ulasan pelanggan..."
              maxLength={1000}
              rows={4}
              required
              className="input w-full"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Rating
            </label>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="input w-full"
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} Bintang
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary w-full disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan Testimoni"}
          </button>
        </form>
      )}

      {items === null ? (
        <div className="grid place-items-center py-16">
          <Spinner />
        </div>
      ) : items.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center">
          <p className="font-semibold text-slate-300">
            Belum ada testimoni.
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Tambahkan ulasan pelanggan menggunakan tombol di atas.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <div key={item.id} className="glass rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{item.customer_name}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDateID(item.created_at)}
                  </p>
                  <div className="mt-2">
                    <Stars rating={item.rating} />
                  </div>
                </div>

                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    item.is_visible
                      ? "bg-emerald-400/10 text-emerald-400"
                      : "bg-slate-400/10 text-slate-400"
                  }`}
                >
                  {item.is_visible ? "Tampil" : "Disembunyikan"}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                {item.message}
              </p>

              <div className="mt-5 flex justify-end gap-2 border-t border-white/10 pt-4">
                <button
                  onClick={() => toggleVisible(item)}
                  className="btn-ghost !p-2"
                  title={item.is_visible ? "Sembunyikan" : "Tampilkan"}
                >
                  {item.is_visible ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>

                <button
                  onClick={() => remove(item)}
                  className="btn-ghost !border-red-400/20 !p-2 !text-red-400"
                  title="Hapus testimoni"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
