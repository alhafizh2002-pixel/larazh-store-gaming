
import Catalog from "./catalog";

export const metadata = {
  title: "Katalog Produk | LARAZH STORE GAMING",
  description:
    "Temukan berbagai produk dan layanan gaming di LARAZH STORE GAMING."
};

export default function ProductsPage() {
  return <Catalog initialCat="all" />;
}
