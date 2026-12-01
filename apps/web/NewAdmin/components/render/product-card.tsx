"use client";
/** A product card in Maple's style: photo (a second photo on hover), badge, name, rating and price. */
import { Heart, ShoppingBag } from "lucide-react";
import type { Product } from "@/NewAdmin/lib/catalog";
import { cn } from "@/NewAdmin/lib/cn";
import { Price, SiteImage, SiteLink, Stars, buttonClass, radiusClass, useRender } from "./kit";

export type CardOptions = {
  showPrice: boolean; showRating: boolean; showBadges: boolean; showSecondImage: boolean; showAddToCart: boolean;
  cardStyle: string; imageRatio: string;
};
export const cardOptions = (props: Record<string, unknown>): CardOptions => ({
  showPrice: props.showPrice !== false, showRating: props.showRating !== false, showBadges: props.showBadges !== false,
  showSecondImage: props.showSecondImage !== false, showAddToCart: props.showAddToCart === true,
  cardStyle: String(props.cardStyle ?? "plain"), imageRatio: String(props.imageRatio ?? "portrait"),
});

const ratio = { portrait: "aspect-[4/5]", square: "aspect-square", landscape: "aspect-[4/3]" } as Record<string, string>;

export function ProductCard({ product, options, className }: { product: Product; options: CardOptions; className?: string }) {
  const { doc, mode, notify } = useRender();
  const [first = "", second] = product.images;
  return (
    <article
      data-product={product.id}
      className={cn(
        "group/card relative flex min-w-0 flex-col gap-3",
        options.cardStyle === "card" && cn("bg-[var(--s-card)] p-3 pb-4", radiusClass),
        options.cardStyle === "framed" && cn("border border-[var(--s-line)] p-3 pb-4", radiusClass),
        className,
      )}
    >
      <SiteLink link={`product:${product.id}`} label={product.title} className={cn("relative block overflow-hidden bg-[color-mix(in_srgb,var(--s-text)_6%,transparent)]", ratio[options.imageRatio] ?? ratio.portrait, radiusClass)}>
        <SiteImage src={first} alt={product.title} className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover/card:scale-[1.03]" />
        {options.showSecondImage && second ? (
          <SiteImage src={second} alt="" className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500 group-hover/card:opacity-100" />
        ) : null}
        {options.showBadges && product.badge ? (
          <span className="absolute left-3 top-3 bg-[var(--site-base)] px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--site-ink)]">{product.badge}</span>
        ) : null}
      </SiteLink>
      <button
        type="button"
        aria-label={`Save ${product.title} to your wishlist`}
        onClick={() => mode === "preview" && notify?.(`${product.title} saved to your wishlist (sample)`)}
        className={cn("absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-[var(--site-base)]/90 text-[var(--site-ink)] opacity-0 transition-opacity group-hover/card:opacity-100 focus-visible:opacity-100", (options.cardStyle !== "plain") && "right-6 top-6")}
      >
        <Heart aria-hidden="true" className="size-4" strokeWidth={1.6} />
      </button>
      <div className="flex flex-col gap-1.5 px-0.5">
        <SiteLink link={`product:${product.id}`} className="text-[15px] font-medium leading-snug text-[var(--s-heading)] no-underline [font-family:var(--site-font-heading)] hover:underline">
          {product.title}
        </SiteLink>
        {options.showRating ? (
          <span className="flex items-center gap-1.5 text-[12.5px] text-[var(--s-muted)]"><Stars value={product.rating} /> <span>({product.reviews})</span></span>
        ) : null}
        {options.showPrice ? <Price value={product.price} compareAt={product.compareAt} className="text-[14.5px]" /> : null}
      </div>
      {options.showAddToCart ? (
        <button type="button" onClick={() => mode === "preview" && notify?.(`${product.title} added to the cart (sample)`)} className={cn(buttonClass(doc.theme), "mt-auto w-full min-h-10 text-[13px]")}>
          <ShoppingBag aria-hidden="true" className="size-4" /> Add to cart
        </button>
      ) : null}
    </article>
  );
}
