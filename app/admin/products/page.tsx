
"use client";

import { useCallback, useEffect, useState } from "react";
import { Package, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Modal, Spinner } from "@/components/ui";
import { useToast } from "@/components/providers";
import { formatIDR, slugify } from "@/lib/utils";
import type { Category, Product } from "@/lib/types";

type FormState = {
  name: string;
  description: string;
  price: string;
  discount_price: string;
  stock: string;
  category_id: string;
  is_active: boolean;
  is_sample: boolean;
  image_url: string | null;
};

const EMPTY: FormState = {
  name: "",
  description: "",
  price: "",
  discount_price: "",
  stock: "10",
  category_id: "",
  is_active: true,
  is_sample: false,
  image_url: null,
};

export default function AdminProducts() {
  const { push } = useToast();

  const [products, setProducts] = useState<Product[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [{ data: p }, { data: c }] = await Promise.all([
      supabase
        .from("products")
        .select("*, categories(name,slug)")
        .order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("name"),
    ]);

    setProducts((p as Product[]) ?? []);
    setCategories((c as Category[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY);
    setFile(null);
    setModal(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description ?? "",
      price: String(p.price),
      discount_price: p.discount_price != null
        ? String(p.discount_price)
        : "",
      stock: String(p.stock),
      category_id: p.category_id ?? "",
      is_active: p.is_active,
      is_sample: p.is_sample,
      image_url: p.image_url,
    });
    setFile(null);
    setModal(true);
  };

  const save = async () => {
    if (form.name.trim().length < 3) {
      return push("Nama produk minimal 3 karakter.", "error");
    }

    if (!Number(form.price) || Number(form.price) < 1) {
      return push("Harga wajib diisi dengan benar.", "error");
    }

    setSaving(true);

    try {
      let image_url = form.image_url;

      if (file) {
        const path = `${Date.now()}-${file.name.replace(/\s+/g, "-")}`;

        const { error: uploadError } = await supabase.storage
          .from("products")
          .upload(path, file, { upsert: true });

        if (uploadError) throw uploadError;

        image_url = supabase.storage
          .from("products")
          .getPublicUrl(path).data.publicUrl;
      }

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        discount_price: form.discount_price
          ? Number(form.discount_price)
          : null,
        stock: Number(form.stock) || 0,
        category_id: form.category_id || null,
        is_active: form.is_active,
        is_sample: form.is_sample,
        image_url,
        updated_at: new Date().toISOString(),
      };

      if (editing) {
        const { error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editing.id);

        if (error) throw error;

        push("Produk berhasil diperbarui ✅");
      } else {
        let done = false;

        for (let i = 0; i < 4 && !done; i++) {
          const slug =
            slugify(form.name) +
            (i ? `-${Math.random().toString(36).slice(2, 5)}` : "");

          const { error } = await supabase
            .from("products")
            .insert({ ...payload, slug });

          if (!error) {
            done = true;
          } else if (error.code !== "23505") {
            throw error;
          }
        }

        if (!done) throw new Error("Gagal membuat slug unik.");

        push("Produk baru berhasil ditambahkan ✅");
      }

      setModal(false);
      await load();
    } catch (e: unknown) {
      push(
        e instanceof Error ? e.message : "Gagal menyimpan produk.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Product) => {
    if (!confirm(`Hapus produk "${p.name}"? Tindakan ini permanen.`)) {
      return;
    }

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", p.id);

    if (error) {
      push("Gagal menghapus produk.", "error");
    } else {
      push("Produk berhasil dihapus 🗑️");
      await load();
    }
  };

  const toggleActive = async (p: Product) => {
    const { error } = await supabase
      .from("products")
      .update({
        is_active: !p.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", p.id);

    if (error) {
      push("Gagal mengubah status produk.", "error");
    } else {
      await load();
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Kelola Produk</h1>
          <p className="section-sub">
            Tambah, ubah, atau hapus produk toko.
          </p>
        </div>

        <button onClick={openAdd} className="btn-gold">
          <Plus className="h-4 w-4" />
          Tambah Produk
        </button>
      </div>

      <div className="glass mt-6 overflow-hidden rounded-2xl">
        {products === null ? (
          <div className="grid place-items-center py-16">
            <Spinner />
          </div>
        ) : products.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">
            Belum ada produk.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/5 text-left text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Harga</th>
                  <th className="px-4 py-3">Stok</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-ink-700">
                          {p.image_url ? (
                            <img
                              src={p.image_url}
                              alt={p.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="grid h-full w-full place-items-center">
                              <Package className="h-4 w-4 text-slate-600" />
                            </div>
                          )}
                        </div>

                        <div>
                          <p className="font-semibold">{p.name}</p>
                          {p.is_sample && (
                            <span className="text-[10px] font-bold text-amber-400">
                              DATA CONTOH
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-slate-400">
                      {p.categories?.name ?? "—"}
                    </td>

                    <td className="px-4 py-3">
                      <span className="font-semibold text-gold-light">
                        {formatIDR(p.discount_price ?? p.price)}
                      </span>
                      {p.discount_price != null && (
                        <span className="block text-xs text-slate-500 line-through">
                          {formatIDR(p.price)}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3">{p.stock}</td>

                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleActive(p)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          p.is_active
                            ? "bg-emerald-400/10 text-emerald-400"
                            : "bg-red-400/10 text-red-400"
                        }`}
                      >
                        {p.is_active ? "Aktif" : "Nonaktif"}
                      </button>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEdit(p)}
                          className="btn-ghost !p-2"
                          title="Edit produk"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>

                        <button
                          onClick={() => remove(p)}
                          className="btn-ghost !border-red-400/20 !p-2 !text-red-400"
                          title="Hapus produk"
                        >
                          <Trash2 className="h-4 w-4" />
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

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? "Edit Produk" : "Tambah Produk"}
        wide
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Nama Produk *</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label">Deskripsi</label>
            <textarea
              className="input min-h-24"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>

          <div>
            <label className="label">Kategori</label>
            <select
              className="input"
              value={form.category_id}
              onChange={(e) =>
                setForm({ ...form, category_id: e.target.value })
              }
            >
              <option value="">— Pilih kategori —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Stok *</label>
            <input
              className="input"
              type="number"
              min={0}
              value={form.stock}
              onChange={(e) =>
                setForm({ ...form, stock: e.target.value.replace(/\D/g, "") })
              }
            />
          </div>

          <div>
            <label className="label">Harga (Rp) *</label>
            <input
              className="input"
              type="number"
              min={0}
              value={form.price}
              onChange={(e) =>
                setForm({ ...form, price: e.target.value.replace(/\D/g, "") })
              }
            />
          </div>

          <div>
            <label className="label">Harga Diskon (Rp, opsional)</label>
            <input
              className="input"
              type="number"
              min={0}
              value={form.discount_price}
              onChange={(e) =>
                setForm({
                  ...form,
                  discount_price: e.target.value.replace(/\D/g, ""),
                })
              }
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label">Gambar Produk</label>
            <input
              type="file"
              accept="image/*"
              className="input"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#D9A441]"
              checked={form.is_active}
              onChange={(e) =>
                setForm({ ...form, is_active: e.target.checked })
              }
            />
            Produk aktif (tampil di toko)
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#D9A441]"
              checked={form.is_sample}
              onChange={(e) =>
                setForm({ ...form, is_sample: e.target.checked })
              }
            />
            Tandai sebagai data contoh
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={() => setModal(false)}
            className="btn-ghost"
          >
            Batal
          </button>

          <button
            onClick={save}
            disabled={saving}
            className="btn-gold"
          >
            {saving ? (
              <Spinner className="h-4 w-4" />
            ) : (
              "Simpan Produk"
            )}
          </button>
        </div>
      </Modal>
    </div>
  );
}
