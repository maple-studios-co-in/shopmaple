/**
 * The products the builder shows. For now a sample of Maple's own catalogue (names and photos real, prices made up);
 * when the backend is connected, a Catalog read from the API takes its place with the same shape.
 */
import { sampleProducts } from "./sample-catalog-data";

export type Product = {
  id: string; handle: string; title: string; category: string; kind: string;
  price: number; compareAt: number | null; rating: number; reviews: number;
  badge: "" | "New" | "Bestseller" | "Sale"; images: string[]; description: string;
};
export type Collection = { id: string; title: string; description: string; image: string };
export type Catalog = { products: Product[]; collections: Collection[] };

/** Product sources a section can show: a collection, or one of these lists. */
export const specialSources = [
  { id: "all", title: "All products" },
  { id: "new", title: "New arrivals" },
  { id: "bestsellers", title: "Bestsellers" },
  { id: "sale", title: "On sale" },
] as const;

export const sampleCatalog: Catalog = {
  products: sampleProducts,
  collections: [
    { id: "sofas", title: "Sofas", description: "Deep seats in linen, boucle and velvet", image: "/media/home/category-sofas.webp" },
    { id: "tables", title: "Tables", description: "Dining, coffee and console tables in solid wood", image: "/media/home/category-dinings.webp" },
    { id: "chairs", title: "Chairs", description: "Accent and dining chairs", image: "/media/home/category-accent-chair.webp" },
    { id: "beds", title: "Beds", description: "Beds made to be slept in for years", image: "/media/home/category-beds.webp" },
  ],
};

export function sourceTitle(catalog: Catalog, source: string) {
  return specialSources.find((s) => s.id === source)?.title ?? catalog.collections.find((c) => c.id === source)?.title ?? "Products";
}

export type ProductSort = "featured" | "price-asc" | "price-desc" | "rating";

/** The products a section shows: from a collection or list, sorted, at most `count`. */
export function productsFor(catalog: Catalog, source: string, count: number, sort: ProductSort = "featured") {
  let list = catalog.products;
  if (source === "new") list = list.filter((p) => p.badge === "New").concat(list.filter((p) => p.badge !== "New"));
  else if (source === "bestsellers") list = [...list].sort((a, b) => b.reviews - a.reviews);
  else if (source === "sale") list = list.filter((p) => p.compareAt !== null);
  else if (source !== "all") list = list.filter((p) => p.category === source);
  if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
  if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
  if (sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
  return list.slice(0, Math.max(0, count));
}

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const formatPrice = (value: number) => rupees.format(value);
