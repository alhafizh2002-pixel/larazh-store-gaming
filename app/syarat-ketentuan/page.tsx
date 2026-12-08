
export const metadata = { title: "Syarat & Ketentuan" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="section-title">Syarat & Ketentuan</h1>
      <div className="glass mt-6 space-y-4 rounded-2xl p-6 text-sm leading-relaxed text-slate-300">
        <p><b>Edit halaman ini sesuai ketentuan toko Anda.</b> Poin umum yang disarankan:</p>
        <p>1. Pesanan dianggap sah setelah pembayaran diverifikasi oleh admin — bukan saat form dikirim.</p>
        <p>2. Produk digital yang telah dikirim/diproses tidak dapat dikembalikan, kecuali kesalahan berasal dari pihak toko.</p>
        <p>3. Harga & stok dapat berubah sewaktu-waktu; harga yang berlaku adalah saat pesanan dibuat.</p>
        <p>4. Pesanan yang dibayar kurang/tidak sesuai akan ditolak dan dikembalikan sesuai kesepakatan.</p>
      </div>
    </div>
  );
}
