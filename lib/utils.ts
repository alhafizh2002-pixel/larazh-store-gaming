
export const formatIDR = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n || 0);

export const formatDateID = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

export const effPrice = (p: { price: number; discount_price: number | null }) =>
  p.discount_price ?? p.price;

export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const waDigits = (n: string) => n.replace(/\D/g, "");

export const waLink = (phone: string, msg: string) =>
  `https://wa.me/${waDigits(phone)}?text=${encodeURIComponent(msg)}`;
