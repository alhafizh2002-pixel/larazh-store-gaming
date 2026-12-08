
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  try {
    const body = await req.json();
    const {
      customer_name,
      roblox_username,
      whatsapp,
      payment_method,
      items
    } = body ?? {};

    if (!customer_name || !whatsapp || !payment_method) {
      throw new Error("Data pelanggan tidak lengkap.");
    }

    if (!["QRIS", "DANA", "TRANSFER"].includes(payment_method)) {
      throw new Error("Metode pembayaran tidak valid.");
    }

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("Keranjang kosong.");
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const ids = items.map((i: any) => i.product_id);

    const { data: products, error } = await supabase
      .from("products")
      .select("id,name,price,discount_price,stock,is_active")
      .in("id", ids);

    if (error) {
      throw new Error("Gagal membaca produk.");
    }

    let total = 0;
    const rows: any[] = [];

    for (const item of items) {
      const p = products?.find((x: any) => x.id === item.product_id);

      if (!p || !p.is_active) {
        throw new Error("Produk tidak tersedia atau sudah dinonaktifkan.");
      }

      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));

      if (p.stock < qty) {
        throw new Error(`Stok tidak cukup untuk ${p.name} (sisa ${p.stock}).`);
      }

      const price = p.discount_price ?? p.price;
      total += price * qty;

      rows.push({
        product_id: p.id,
        product_name: p.name,
        price,
        quantity: qty,
        subtotal: price * qty
      });
    }

    const order_number =
      "LZ-" +
      Date.now().toString(36).toUpperCase() +
      "-" +
      Math.random().toString(36).slice(2, 6).toUpperCase();

    const { data: order, error: e2 } = await supabase
      .from("orders")
      .insert({
        order_number,
        customer_name: String(customer_name).slice(0, 100),
        roblox_username: roblox_username
          ? String(roblox_username).slice(0, 100)
          : null,
        whatsapp: String(whatsapp).replace(/\D/g, "").slice(0, 15),
        payment_method,
        total,
        order_status: "pending",
        payment_status: "pending"
      })
      .select()
      .single();

    if (e2) {
      throw new Error("Gagal membuat pesanan.");
    }

    await supabase
      .from("order_items")
      .insert(rows.map((r) => ({ ...r, order_id: order.id })));

    for (const r of rows) {
      await supabase.rpc("decrement_stock", {
        p_id: r.product_id,
        p_qty: r.quantity
      });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        order_number: order.order_number,
        total,
        payment_method,
        items: rows.map((r) => ({
          product_name: r.product_name,
          quantity: r.quantity,
          subtotal: r.subtotal
        }))
      }),
      {
        headers: {
          ...cors,
          "Content-Type": "application/json"
        }
      }
    );

  } catch (e: any) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: e.message ?? "Terjadi kesalahan."
      }),
      {
        status: 400,
        headers: {
          ...cors,
          "Content-Type": "application/json"
        }
      }
    );
  }
});
