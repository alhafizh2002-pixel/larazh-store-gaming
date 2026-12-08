
export const metadata = { title: "Kebijakan Privasi" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="section-title">Kebijakan Privasi</h1>
      <div className="glass mt-6 space-y-4 rounded-2xl p-6 text-sm leading-relaxed text-slate-300">
        <p><b>Edit halaman ini sesuai kebijakan toko Anda.</b> Poin umum yang disarankan:</p>
        <p>1. Kami hanya mengumpulkan data yang diperlukan untuk memproses pesanan: nama, username Roblox (jika perlu), nomor WhatsApp, dan detail pesanan.</p>
        <p>2. Data pesanan digunakan hanya untuk verifikasi pembayaran dan pengiriman produk digital, serta tidak dijual ke pihak ketiga.</p>
        <p>3. Bukti pembayaran dikirim langsung melalui WhatsApp resmi toko.</p>
        <p>4. Hubungi kami via WhatsApp untuk permintaan penghapusan data pesanan Anda.</p>
      </div>
    </div>
  );
}
