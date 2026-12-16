
import Catalog from "./catalog";

export const metadata = {
  title: "Katalog Produk | LARAZH STORE GAMING",
  description:
    "Temukan berbagai produk dan layanan gaming di LARAZH STORE GAMING.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const params = await searchParams;

  return <Catalog initialCat={params.cat || "all"} />;
}
