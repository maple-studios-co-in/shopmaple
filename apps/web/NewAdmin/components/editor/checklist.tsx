"use client";
/** "Get your store ready": the first things a new owner should do, ticked off as they do them. */
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, PartyPopper, X } from "lucide-react";
import type { SiteDoc } from "@/NewAdmin/lib/model";
import { cn } from "@/NewAdmin/lib/cn";

const KEY = "maple-site-builder:progress";
type Flags = { colors?: boolean; mobile?: boolean; pages?: boolean; dismissed?: boolean; home?: boolean };
const read = (): Flags => { try { return JSON.parse(globalThis.localStorage?.getItem(KEY) ?? "{}") as Flags; } catch { return {}; } };
const write = (flags: Flags) => { try { globalThis.localStorage?.setItem(KEY, JSON.stringify(flags)); } catch { /* storage blocked: progress is kept for this visit only */ } };

export function useProgress(doc: SiteDoc, published: number) {
  const [flags, setFlags] = useState<Flags>({});
  const [homeAtStart] = useState(() => JSON.stringify(doc.pages.find((p) => p.id === doc.homepageId)?.blocks ?? []));
  useEffect(() => setFlags(read()), []);
  const mark = (key: keyof Flags) => setFlags((current) => { if (current[key]) return current; const next = { ...current, [key]: true }; write(next); return next; });
  const homeChanged = JSON.stringify(doc.pages.find((p) => p.id === doc.homepageId)?.blocks ?? []) !== homeAtStart;
  useEffect(() => { if (homeChanged) mark("home"); }, [homeChanged]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = useMemo(() => [
    { key: "logo", label: "Add your logo", done: Boolean(doc.store.logo) },
    { key: "home", label: "Make the homepage yours", done: Boolean(flags.home) },
    { key: "colors", label: "Check your colours and fonts", done: Boolean(flags.colors) },
    { key: "mobile", label: "Look at the store on a phone", done: Boolean(flags.mobile) },
    { key: "pages", label: "Review your pages and menu", done: Boolean(flags.pages) },
    { key: "publish", label: "Publish your first version", done: published > 0 },
  ] as const, [doc.store.logo, flags, published]);
  return { items, dismissed: Boolean(flags.dismissed), mark };
}
export type Progress = ReturnType<typeof useProgress>;

export function Checklist({ progress, actions }: { progress: Progress; actions: Record<Progress["items"][number]["key"], () => void> }) {
  // Folded by default, so it never covers the page; one click opens it.
  const [open, setOpen] = useState(false);
  if (progress.dismissed) return null;
  const done = progress.items.filter((item) => item.done).length;
  const all = done === progress.items.length;
  return (
    <section aria-label="Get your store ready" className="absolute bottom-5 left-5 z-20 w-[280px] overflow-hidden rounded-[12px] border border-[var(--admin-line-medium)] bg-[var(--admin-surface-raised)] shadow-[var(--admin-shadow-m)]">
      <div className="flex items-center gap-2 px-3.5 py-3">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          {all ? <PartyPopper aria-hidden="true" className="size-4 text-[var(--admin-accent)]" /> : <span className="grid size-5 place-items-center rounded-full bg-[var(--admin-accent)] text-[10.5px] font-semibold text-white">{done}</span>}
          <span className="flex flex-col">
            <span className="text-[13px] font-semibold">{all ? "Your store is ready" : "Get your store ready"}</span>
            <span className="text-[11.5px] text-[var(--admin-text-muted)]">{done} of {progress.items.length} done</span>
          </span>
          <ChevronDown aria-hidden="true" className={cn("ml-auto size-4 transition-transform", !open && "rotate-180")} />
        </button>
        <button type="button" aria-label="Hide the checklist" onClick={() => progress.mark("dismissed")} className="grid size-7 place-items-center rounded-md hover:bg-[var(--admin-neutral-bg)]"><X aria-hidden="true" className="size-3.5" /></button>
      </div>
      <div className="h-1 bg-[var(--admin-surface-sunken)]"><div className="h-full bg-[var(--admin-accent)] transition-[width]" style={{ width: `${(done / progress.items.length) * 100}%` }} /></div>
      {open ? (
        <ul className="flex flex-col p-1.5">
          {progress.items.map((item) => (
            <li key={item.key}>
              <button type="button" onClick={actions[item.key]} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-[12.5px] hover:bg-[var(--admin-neutral-bg)]">
                <span className={cn("grid size-[18px] shrink-0 place-items-center rounded-full border", item.done ? "border-[var(--admin-success)] bg-[var(--admin-success)] text-white" : "border-[var(--admin-line)]")}>{item.done ? <Check aria-hidden="true" className="size-3" /> : null}</span>
                <span className={cn(item.done && "text-[var(--admin-text-muted)] line-through")}>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
