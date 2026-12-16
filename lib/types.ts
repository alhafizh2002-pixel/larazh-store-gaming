
export type Category = { id: string; name: string; slug: string };

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  discount_price: number | null;
  category_id: string | null;
  categories: Category | null;
  image_url: string | null;
  stock: number;
  is_active: boolean;
  is_sample: boolean;
  rating: number | null;
  sold: number;
  created_at: string;
  updated_at: string;
};

export type PaymentAccount = {
  method: "QRIS" | "DANA" | "TRANSFER";
  account_name: string;
  account_number: string;
};

export type StoreSettings = {
  store_name: string;
  store_description: string | null;
  whatsapp_number: string;
  qris_image_url: string | null;
  payment_accounts: PaymentAccount[];
  socials: Record<string, string>;
};

export type CartItem = {
  product_id: string;
  slug: string;
  name: string;
  price: number;
  image_url: string | null;
  stock: number;
  qty: number;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  price: number;
  quantity: number;
  subtotal: number;
};

export type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  roblox_username: string | null;
  whatsapp: string;
  payment_method: "QRIS" | "DANA" | "TRANSFER";
  total: number;
  order_status: "pending" | "processing" | "completed" | "cancelled";
  payment_status: "pending" | "verified" | "rejected";
  created_at: string;
  order_items?: OrderItem[];
};

export type PublicOrderStatus = {
  order_number: string;
  total: number;
  order_status: string;
  payment_status: string;
  created_at: string;
  private_server_url: string | null;
};

export type Testimonial = {
  id: string;
  customer_name: string;
  message: string;
  rating: number;
  is_visible: boolean;
  created_at: string;
};

export type LastOrderSummary = {
  order_number: string;
  tracking_token: string;
  total: number;
  customer_name: string;
  roblox_username?: string;
  whatsapp: string;
  payment_method: "QRIS" | "DANA" | "TRANSFER";
  items: {
    product_name: string;
    quantity: number;
    subtotal: number;
  }[];
};
