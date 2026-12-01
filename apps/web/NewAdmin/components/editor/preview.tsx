"use client";
/** The store as a visitor uses it: links open pages, product cards open the product page, collections open the
 * shop filtered, buttons answer. Shown full screen from the editor and on /newadmin/preview. */
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Monitor, Smartphone, Tablet } from "lucide-react";
import type { MediaStore } from "@/NewAdmin/lib/media";
import type { SiteDoc } from "@/NewAdmin/lib/model";
import { sampleCatalog } from "@/NewAdmin/lib/catalog";
import { cn } from "@/NewAdmin/lib/cn";
import { SitePage, SiteRoot, useSiteFonts } from "../render/site";
import { cssEscape, type Device, type Route } from "../render/kit";
import { deviceWidths } from "./canvas";

/** Where a link inside the site goes, as a route; null when it leaves the site or points nowhere. */
export function resolveLink(doc: SiteDoc, link: string): Route | { external: string } | { anchor: string } | null {
  const [kind, value = ""] = link.split(/:(.*)/s);
  const shop = doc.pages.find((p) => p.kind === "shop");
  const product = doc.pages.find((p) => p.kind === "product");
  if (link.startsWith("#")) return { anchor: link.slice(1) };
  if (/^(https?:|mailto:|tel:)/.test(link)) return { external: link };
  if (kind === "page") return doc.pages.some((p) => p.id === value) ? { pageId: value } : null;
  if (kind === "kind") { const page = doc.pages.find((p) => p.kind === value); return page ? { pageId: page.id } : null; }
  if (kind === "collection") return shop ? { pageId: shop.id, collectionId: value === "all" ? undefined : value } : null;
  if (kind === "product") return product ? { pageId: product.id, productId: value } : null;
  return null;
}

export function SitePreview({ doc, media, initialPageId, initialDevice = "desktop", onExit, standalone }: { doc: SiteDoc; media: MediaStore; initialPageId?: string; initialDevice?: Device; onExit?: () => void; standalone?: boolean }) {
  useSiteFonts(doc);
  const [route, setRoute] = useState<Route>({ pageId: initialPageId ?? doc.homepageId });
  const [device, setDevice] = useState<Device>(initialDevice);
  const [message, setMessage] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const page = doc.pages.find((p) => p.id === route.pageId) ?? doc.pages[0]!;
  const notify = useCallback((text: string) => setMessage(text), []);
  useEffect(() => { if (!message) return; const t = setTimeout(() => setMessage(null), 3000); return () => clearTimeout(t); }, [message]);
  const navigate = useCallback((link: string) => {
    const target = resolveLink(doc, link);
    if (!target) { notify("That link isn't set yet"); return; }
    if ("external" in target) { window.open(target.external, "_blank", "noopener"); return; }
    if ("anchor" in target) { scroller.current?.querySelector(`#${cssEscape(target.anchor)}`)?.scrollIntoView({ behavior: "smooth" }); return; }
    setRoute(target);
    scroller.current?.scrollTo({ top: 0 });
  }, [doc, notify]);
  const devices: [Device, string, typeof Monitor][] = [["desktop", "Computer", Monitor], ["tablet", "Tablet", Tablet], ["mobile", "Phone", Smartphone]];
  return (
    <div className={cn("flex flex-col bg-[#1f2023]", standalone ? "h-dvh" : "fixed inset-0 z-50")} role={standalone ? undefined : "dialog"} aria-label="Store preview">
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 px-3 text-white">
        {onExit ? <button type="button" aria-label="Back to editing" onClick={onExit} className="flex items-center gap-2 rounded-md px-3 py-1.5 text-[13px] font-medium hover:bg-white/10"><ArrowLeft aria-hidden="true" className="size-4" /> Back to editing <kbd className="rounded border border-white/25 px-1 text-[11px]">Esc</kbd></button> : <span className="px-3 text-[13px] font-medium">{doc.store.name}: preview</span>}
        <div role="group" aria-label="Preview size" className="flex gap-0.5 rounded-md bg-white/10 p-0.5">
          {devices.map(([key, label, Icon]) => (
            <button key={key} type="button" aria-label={`${label} size`} aria-pressed={device === key} onClick={() => setDevice(key)} className={cn("flex h-8 items-center gap-1.5 rounded-[5px] px-2.5 text-[12.5px]", device === key ? "bg-white text-neutral-900" : "text-white/80 hover:text-white")}>
              <Icon aria-hidden="true" className="size-4" /><span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
        <span className="hidden min-w-[160px] justify-end px-3 text-[12px] text-white/70 md:flex">{page.hidden ? "Hidden page · " : ""}{page.title}</span>
      </div>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        <div className={cn("mx-auto min-h-full bg-white", device !== "desktop" && "my-4 overflow-hidden rounded-[18px]")} style={{ width: device === "desktop" ? "100%" : deviceWidths[device], maxWidth: "100%" }}>
          <SiteRoot ctx={{ doc, catalog: sampleCatalog, mode: "preview", route, media, navigate, notify }}>
            <SitePage key={`${route.pageId}:${route.productId ?? ""}:${route.collectionId ?? ""}`} page={page} />
          </SiteRoot>
        </div>
      </div>
      {message ? <div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-neutral-900 px-4 py-2 text-[13px] text-white shadow-lg">{message}</div> : null}
    </div>
  );
}
