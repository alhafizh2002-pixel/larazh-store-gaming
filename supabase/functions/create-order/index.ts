
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json",
    },
  });
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function generateTrackingToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));

  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  if (req.method !== "POST") {
    return jsonResponse({
      ok: false,
      error: "Metode permintaan tidak diizinkan.",
    }, 405);
  }

  try {
    const body = await req.json();

    const {
      customer_name,
      roblox_username,
      whatsapp,
      payment_method,
      captcha_token,
      items,
    } = body ?? {};

    if (!customer_name || !whatsapp || !payment_method) {
      return jsonResponse({
        ok: false,
        error: "Data pelanggan tidak lengkap.",
      }, 400);
    }

    if (!["QRIS", "DANA", "TRANSFER"].includes(payment_method)) {
      return jsonResponse({
        ok: false,
        error: "Metode pembayaran tidak valid.",
      }, 400);
    }

    if (
      typeof captcha_token !== "string" ||
      captcha_token.length === 0
    ) {
      return jsonResponse({
        ok: false,
        error: "Verifikasi keamanan wajib diselesaikan.",
      }, 400);
    }

    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return jsonResponse({
        ok: false,
        error: "Keranjang kosong atau jumlah produk tidak valid.",
      }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({
        ok: false,
        error: "Konfigurasi server belum lengkap.",
      }, 503);
    }

    if (!turnstileSecret) {
      return jsonResponse({
        ok: false,
        error: "Konfigurasi keamanan server belum tersedia.",
      }, 503);
    }

    // ==========================================
    // VERIFIKASI TURNSTILE DI SERVER
    // ==========================================

    const captchaForm = new URLSearchParams();

    captchaForm.set("secret", turnstileSecret);
    captchaForm.set("response", captcha_token);

    const forwardedFor = req.headers.get("x-forwarded-for");

    if (forwardedFor) {
      captchaForm.set("remoteip", forwardedFor.split(",")[0].trim());
    }

    const captchaResponse = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: captchaForm.toString(),
      }
    );

    if (!captchaResponse.ok) {
      return jsonResponse({
        ok: false,
        error: "Layanan verifikasi keamanan sedang bermasalah. Silakan coba lagi.",
      }, 503);
    }

    const captchaResult = await captchaResponse.json();

    if (captchaResult.success !== true) {
      return jsonResponse({
        ok: false,
        error: "Verifikasi keamanan gagal atau sudah kedaluwarsa. Silakan ulangi.",
      }, 403);
    }

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey
    );

    // ==========================================
    // PEMERIKSAAN STATUS TOKO
    // ==========================================

    const { data: store, error: storeError } = await supabase
      .from("store_settings")
      .select("is_store_open")
      .eq("id", 1)
      .single();

    if (storeError || !store) {
      return jsonResponse({
        ok: false,
        error: "Status toko tidak dapat diperiksa. Silakan coba beberapa saat lagi.",
      }, 503);
    }

    if (store.is_store_open !== true) {
      return jsonResponse({
        ok: false,
        error: "Mohon maaf, LARAZH STORE GAMING sedang tutup. Pemesanan sementara tidak tersedia.",
      }, 403);
    }

    // ==========================================
    // VALIDASI PRODUK DAN STOK
    // ==========================================

    const normalizedItems = items.map((item: any) => ({
      product_id: String(item.product_id ?? ""),
      quantity: Number(item.quantity),
    }));

    if (
      normalizedItems.some((item: any) =>
        !item.product_id ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100
      )
    ) {
      return jsonResponse({
        ok: false,
        error: "Data produk atau jumlah pesanan tidak valid.",
      }, 400);
    }

    const ids = normalizedItems.map((item: any) => item.product_id);

    if (new Set(ids).size !== ids.length) {
      return jsonResponse({
        ok: false,
        error: "Terdapat produk duplikat dalam keranjang.",
      }, 400);
    }

    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id,name,price,discount_price,stock,is_active")
      .in("id", ids);

    if (productsError) {
      throw new Error("Gagal membaca produk.");
    }

    let total = 0;
    const rows: any[] = [];

    for (const item of normalizedItems) {
      const product = products?.find(
        (p: any) => p.id === item.product_id
      );

      if (!product || !product.is_active) {
        throw new Error(
          "Produk tidak tersedia atau sudah dinonaktifkan."
        );
      }

      if (product.stock < item.quantity) {
        throw new Error(
          `Stok tidak cukup untuk ${product.name} (sisa ${product.stock}).`
        );
      }

      const price = product.discount_price ?? product.price;
      const subtotal = price * item.quantity;

      if (!Number.isSafeInteger(subtotal) || subtotal < 0) {
        throw new Error("Harga produk tidak valid.");
      }

      total += subtotal;

      rows.push({
        product_id: product.id,
        product_name: product.name,
        price,
        quantity: item.quantity,
        subtotal,
      });
    }

    if (!Number.isSafeInteger(total) || total <= 0) {
      throw new Error("Total pesanan tidak valid.");
    }

    // ==========================================
    // BUAT TOKEN PELACAKAN
    // ==========================================

    const trackingToken = generateTrackingToken();
    const trackingTokenHash = await sha256(trackingToken);

    const orderNumber =
      "LZ-" +
      Date.now().toString(36).toUpperCase() +
      "-" +
      crypto.randomUUID().slice(0, 6).toUpperCase();

    // ==========================================
    // SIMPAN PESANAN DAN HASH TOKEN
    // ==========================================

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_name: String(customer_name).trim().slice(0, 100),
        roblox_username: roblox_username
          ? String(roblox_username).trim().slice(0, 100)
          : null,
        whatsapp: String(whatsapp).replace(/\D/g, "").slice(0, 15),
        payment_method,
        total,
        order_status: "pending",
        payment_status: "pending",
        tracking_token_hash: trackingTokenHash,
      })
      .select()
      .single();

    if (orderError || !order) {
      console.error("Gagal membuat pesanan:", orderError);

      throw new Error("Gagal membuat pesanan.");
    }

    // ==========================================
    // SIMPAN DETAIL PESANAN
    // ==========================================

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(
        rows.map((row) => ({
          ...row,
          order_id: order.id,
        }))
      );

    if (itemsError) {
      console.error("Gagal menyimpan detail pesanan:", itemsError);

      await supabase
        .from("orders")
        .delete()
        .eq("id", order.id);

      throw new Error("Gagal menyimpan detail pesanan.");
    }

    // ==========================================
    // KURANGI STOK
    // ==========================================

    for (const row of rows) {
      const { error: stockError } = await supabase.rpc(
        "decrement_stock",
        {
          p_id: row.product_id,
          p_qty: row.quantity,
        }
      );

      if (stockError) {
        console.error("Gagal memperbarui stok:", stockError);

        return jsonResponse({
          ok: false,
          error: "Pesanan tersimpan tetapi stok gagal diperbarui. Hubungi admin dan jangan ulangi pembayaran.",
          order_number: order.order_number,
        }, 500);
      }
    }

    // ==========================================
    // KIRIM TOKEN ASLI KE CHECKOUT
    // ==========================================

    return jsonResponse({
      ok: true,
      order_number: order.order_number,
      tracking_token: trackingToken,
      total,
      payment_method,
      items: rows.map((row) => ({
        product_name: row.product_name,
        quantity: row.quantity,
        subtotal: row.subtotal,
      })),
    });

  } catch (error: any) {
    console.error("Create order error:", error);

    return jsonResponse({
      ok: false,
      error: error.message ?? "Terjadi kesalahan.",
    }, 400);
  }
});
