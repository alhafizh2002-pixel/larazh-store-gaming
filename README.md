# LARAZH STORE GAMING

Toko digital gaming premium (Robux, Fish It, jasa boosting).
Stack: Next.js 14 + TypeScript + Tailwind CSS + Supabase.

## Setup
1. Buat project di supabase.com, jalankan `supabase/schema.sql` di SQL Editor.
2. Authentication → Users → Add user (auto-confirm), copy UUID-nya,
   lalu di SQL Editor: insert into public.profiles (id, role) values ('UUID', 'admin');
3. Matikan "Allow new users to sign up" di Authentication → Providers → Email.
4. Copy `supabase/functions/create-order/index.ts` ke Edge Functions (dashboard atau CLI `supabase functions deploy create-order`).
5. Isi `.env.local` (URL + anon key dari Settings → API).
6. `npm install` → `npm run dev`
7. Buka Admin → Pengaturan: isi nomor WhatsApp asli, upload QRIS ASLI, rekening.
8. Edit/hapus semua produk bertanda "DATA CONTOH", ganti dengan produk asli.

## Halaman
- `/` homepage
- `/products` katalog
- `/cart` keranjang
- `/checkout` checkout
- `/payment/[orderNumber]` status pembayaran
- `/admin` dashboard admin