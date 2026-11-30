"use client";
/** The Pages panel: every page with its settings (name, address, search engine text, menu), new pages from
 * templates, and the menu editor. Odoo keeps these under its Site menu as separate dialogs. */
import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, EyeOff, FileText, Home, MoreHorizontal, Plus, Settings2, ShoppingBag, Star, Tag, Trash2 } from "lucide-react";
import { createPage, menuFor } from "@/NewAdmin/lib/setup";
import { newId, type MenuItem, type Page, type PageKind } from "@/NewAdmin/lib/model";
import { Button } from "@/NewAdmin/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/NewAdmin/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/NewAdmin/components/ui/dropdown-menu";
import { Input } from "@/NewAdmin/components/ui/input";
import { Switch } from "@/NewAdmin/components/ui/switch";
import { Textarea } from "@/NewAdmin/components/ui/textarea";
import { cn } from "@/NewAdmin/lib/cn";
import { Field, LinkPicker, help } from "./fields";
import { Group } from "./panels";
import type { SiteEditor } from "./use-site-editor";

export const slugify = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
function uniqueSlug(pages: Page[], wanted: string, except?: string) {
  const base = slugify(wanted) || "page";
  let slug = base;
  for (let n = 2; pages.some((p) => p.slug === slug && p.id !== except); n++) slug = `${base}-${n}`;
  return slug;
}

const templates: { kind: PageKind; title: string; description: string }[] = [
  { kind: "custom", title: "Blank page", description: "A heading to start from" },
  { kind: "about", title: "About us", description: "Story, numbers, timeline, quote" },
  { kind: "contact", title: "Contact", description: "Form, details and common questions" },
  { kind: "faq", title: "FAQ", description: "Questions and answers" },
  { kind: "shipping", title: "Shipping & returns", description: "Delivery and returns explained" },
  { kind: "stores", title: "Stores", description: "Showrooms with hours" },
  { kind: "lookbook", title: "Lookbook", description: "Rooms and the pieces in them" },
];

const pageIcon = (page: Page, home: boolean) => home ? Home : page.kind === "shop" ? ShoppingBag : page.kind === "product" ? Tag : FileText;

function PageSettings({ editor, page, onClose }: { editor: SiteEditor; page: Page; onClose: () => void }) {
  const { doc } = editor;
  const update = (patch: Partial<Page>, key?: string) => editor.dispatch({ type: "page/update", pageId: page.id, patch, coalesceKey: key });
  const fixed = page.kind === "product" || page.id === doc.homepageId;
  const inMenu = doc.menu.some((item) => item.link === `page:${page.id}`);
  const setInMenu = (on: boolean) => {
    update({ showInMenu: on });
    editor.dispatch({ type: "menu/set", menu: on ? [...doc.menu, { id: newId("m"), label: page.title, link: `page:${page.id}`, children: [] }] : doc.menu.filter((item) => item.link !== `page:${page.id}`) });
  };
  const seoTitle = page.seo.title || `${page.title} | ${doc.store.name}`;
  const address = page.kind === "product" ? "products/arbor" : page.slug;
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-[560px] sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Page settings: {page.title}</DialogTitle>
          <DialogDescription>Its name, its address, and how it shows up in Google.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <Field title="Page name" htmlFor="page-title"><Input id="page-title" value={page.title} onChange={(event) => update({ title: event.target.value || " " }, `page:title:${page.id}`)} /></Field>
          {!fixed ? (
            <Field title="Address" hint="Letters, numbers and dashes. Changing it breaks links others have shared." htmlFor="page-slug">
              <div className="flex items-center rounded-md border border-input bg-card focus-within:ring-[3px] focus-within:ring-ring/60">
                <span className="pl-3 text-[13px] text-[var(--admin-text-muted)]">yourstore.com/</span>
                <input id="page-slug" value={page.slug} onChange={(event) => update({ slug: slugify(event.target.value) || page.slug }, `page:slug:${page.id}`)} onBlur={() => update({ slug: uniqueSlug(doc.pages, page.slug, page.id) })} className="h-9 min-w-0 flex-1 bg-transparent pr-3 text-[13px] outline-none" />
              </div>
            </Field>
          ) : null}
          <Field title="Title in Google" hint={`${seoTitle.length} of 60 characters shown`} htmlFor="seo-title"><Input id="seo-title" value={page.seo.title} placeholder={`${page.title} | ${doc.store.name}`} onChange={(event) => update({ seo: { ...page.seo, title: event.target.value } }, `page:seo-title:${page.id}`)} /></Field>
          <Field title="Description in Google" hint={`${page.seo.description.length} of about 155 characters shown`} htmlFor="seo-description"><Textarea id="seo-description" rows={3} value={page.seo.description} placeholder="One or two sentences on what visitors find on this page." onChange={(event) => update({ seo: { ...page.seo, description: event.target.value } }, `page:seo-description:${page.id}`)} /></Field>
          <div aria-label="Google preview" className="flex flex-col gap-0.5 rounded-md border border-[var(--admin-line-medium)] bg-white p-3.5 [font-family:Arial,sans-serif]">
            <span className="text-[12px] text-[#4d5156]">yourstore.com › {address || ""}</span>
            <span className="truncate text-[18px] leading-snug text-[#1a0dab]">{seoTitle.slice(0, 60)}{seoTitle.length > 60 ? "…" : ""}</span>
            <span className="line-clamp-2 text-[13px] text-[#4d5156]">{page.seo.description || "Google picks words from the page when this is empty."}</span>
          </div>
          {page.kind !== "product" ? <label className="flex items-center justify-between gap-3 text-[13px]">Show in the menu<Switch checked={inMenu} onCheckedChange={setInMenu} /></label> : null}
          {!fixed ? <label className="flex items-center justify-between gap-3 text-[13px]">Hide from visitors (draft)<Switch checked={page.hidden} onCheckedChange={(hidden) => update({ hidden })} /></label> : null}
        </div>
        <DialogFooter><Button type="button" onClick={onClose}>Done</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddPage({ editor, onClose }: { editor: SiteEditor; onClose: () => void }) {
  const [kind, setKind] = useState<PageKind>("custom");
  const [title, setTitle] = useState("");
  const [inMenu, setInMenu] = useState(true);
  const create = () => {
    const name = title.trim() || templates.find((t) => t.kind === kind)!.title;
    const page = createPage(kind, editor.ctx, { newsletter: false }, { title: name, slug: uniqueSlug(editor.doc.pages, name), showInMenu: inMenu, seo: { title: `${name} | ${editor.doc.store.name}`, description: "" } });
    editor.dispatch({ type: "page/add", page });
    if (inMenu) editor.dispatch({ type: "menu/set", menu: [...editor.doc.menu, { id: newId("m"), label: name, link: `page:${page.id}`, children: [] }] });
    editor.setPageId(page.id);
    editor.notify(`“${name}” added`);
    onClose();
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-[600px] sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Add a page</DialogTitle>
          <DialogDescription>Start from a ready-made page in your colours, or a blank one.</DialogDescription>
        </DialogHeader>
        <div role="radiogroup" aria-label="Page template" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {templates.map((t) => (
            <button key={t.kind} type="button" role="radio" aria-checked={kind === t.kind} onClick={() => { setKind(t.kind); if (!title || templates.some((x) => x.title === title)) setTitle(t.kind === "custom" ? "" : t.title); }}
              className={cn("flex flex-col gap-0.5 rounded-[8px] border p-3 text-left", kind === t.kind ? "border-[var(--admin-accent)] bg-[var(--admin-accent-tint)] ring-1 ring-[var(--admin-accent)]" : "border-[var(--admin-line-medium)] hover:border-[var(--admin-line)]")}>
              <span className="text-[13px] font-medium">{t.title}</span>
              <span className="text-[11.5px] text-[var(--admin-text-muted)]">{t.description}</span>
            </button>
          ))}
        </div>
        <Field title="Page name" htmlFor="new-page-name"><Input id="new-page-name" value={title} placeholder="e.g. Corporate orders" onChange={(event) => setTitle(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") create(); }} /></Field>
        <label className="flex items-center justify-between gap-3 text-[13px]">Add it to the menu<Switch checked={inMenu} onCheckedChange={setInMenu} /></label>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="button" onClick={create}><Plus aria-hidden="true" /> Add page</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MenuEditor({ editor }: { editor: SiteEditor }) {
  const { doc } = editor;
  const setMenu = (menu: MenuItem[], key?: string) => editor.dispatch({ type: "menu/set", menu, coalesceKey: key });
  const change = (id: string, patch: Partial<MenuItem>, key?: string) => setMenu(doc.menu.map((item) => (item.id === id ? { ...item, ...patch } : { ...item, children: item.children.map((c) => (c.id === id ? { ...c, ...patch } : c)) })), key);
  const move = (index: number, to: number) => {
    if (to < 0 || to >= doc.menu.length) return;
    const next = [...doc.menu];
    const [item] = next.splice(index, 1);
    next.splice(to, 0, item!);
    setMenu(next);
  };
  return (
    <div className="flex flex-col gap-2">
      <p className={help}>The links across the top of every page. Shop's collections open as a drop-down.</p>
      <ol className="flex flex-col gap-2">
        {doc.menu.map((item, index) => (
          <li key={item.id} className="flex flex-col gap-2 rounded-md border border-[var(--admin-line-medium)] bg-card p-2.5">
            <div className="flex items-center gap-1">
              <Input aria-label="Menu link words" value={item.label} onChange={(event) => change(item.id, { label: event.target.value }, `menu:label:${item.id}`)} className="h-8 flex-1 text-[13px]" />
              <button type="button" aria-label={`Move ${item.label} up`} disabled={index === 0} onClick={() => move(index, index - 1)} className="grid size-7 place-items-center rounded hover:bg-[var(--admin-neutral-bg)] disabled:opacity-30"><ArrowUp aria-hidden="true" className="size-3.5" /></button>
              <button type="button" aria-label={`Move ${item.label} down`} disabled={index === doc.menu.length - 1} onClick={() => move(index, index + 1)} className="grid size-7 place-items-center rounded hover:bg-[var(--admin-neutral-bg)] disabled:opacity-30"><ArrowDown aria-hidden="true" className="size-3.5" /></button>
              <button type="button" aria-label={`Remove ${item.label} from the menu`} onClick={() => setMenu(doc.menu.filter((m) => m.id !== item.id))} className="grid size-7 place-items-center rounded hover:bg-red-50 hover:text-red-700"><Trash2 aria-hidden="true" className="size-3.5" /></button>
            </div>
            <LinkPicker value={item.link} onChange={(link) => change(item.id, { link })} doc={doc} catalog={editor.ctx.catalog} />
            {item.children.length ? (
              <ul className="ml-3 flex flex-col gap-1.5 border-l border-[var(--admin-line-medium)] pl-3">
                {item.children.map((child) => (
                  <li key={child.id} className="flex items-center gap-1">
                    <Input aria-label="Drop-down link words" value={child.label} onChange={(event) => change(child.id, { label: event.target.value }, `menu:label:${child.id}`)} className="h-8 flex-1 text-[12.5px]" />
                    <button type="button" aria-label={`Remove ${child.label}`} onClick={() => change(item.id, { children: item.children.filter((c) => c.id !== child.id) })} className="grid size-7 place-items-center rounded hover:bg-red-50 hover:text-red-700"><Trash2 aria-hidden="true" className="size-3.5" /></button>
                  </li>
                ))}
              </ul>
            ) : null}
            <button type="button" onClick={() => change(item.id, { children: [...item.children, { id: newId("m"), label: "New link", link: "collection:all", children: [] }] })} className="self-start text-[12px] font-medium text-[var(--admin-accent)] hover:underline">+ Add a drop-down link</button>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setMenu([...doc.menu, { id: newId("m"), label: "New link", link: "collection:all", children: [] }])}><Plus aria-hidden="true" /> Add a menu link</Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setMenu(menuFor(doc.pages, editor.ctx))}>Rebuild from pages</Button>
      </div>
    </div>
  );
}

export function PagesPanel({ editor }: { editor: SiteEditor }) {
  const { doc } = editor;
  const [settings, setSettings] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Page | null>(null);
  const duplicate = (page: Page) => {
    const title = `${page.title} (copy)`;
    const copy: Page = { ...structuredClone(page), id: newId("p"), title, slug: uniqueSlug(doc.pages, title), kind: page.kind === "home" || page.kind === "shop" || page.kind === "product" ? "custom" : page.kind, showInMenu: false, blocks: page.blocks.map((b) => ({ ...structuredClone(b), id: newId("b") })) };
    editor.dispatch({ type: "page/add", page: copy, index: doc.pages.findIndex((p) => p.id === page.id) + 1 });
    editor.setPageId(copy.id);
    editor.notify(`“${title}” added`);
  };
  return (
    <div className="flex flex-col">
      <Group title="Pages">
        <ul className="flex flex-col gap-1">
          {doc.pages.map((page) => {
            const home = page.id === doc.homepageId;
            const Icon = pageIcon(page, home);
            const current = page.id === editor.page.id;
            const removable = !home && page.kind !== "shop" && page.kind !== "product";
            return (
              <li key={page.id} className={cn("flex items-center gap-1 rounded-md border pr-1", current ? "border-[var(--admin-accent)] bg-[var(--admin-accent-tint)]" : "border-transparent hover:border-[var(--admin-line-medium)] hover:bg-card")}>
                <button type="button" onClick={() => editor.setPageId(page.id)} aria-current={current ? "page" : undefined} className="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left">
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-[var(--admin-text-muted)]" />
                  <span className="flex min-w-0 flex-col">
                    <span className="flex items-center gap-1.5 truncate text-[13px] font-medium">{page.title}{home ? <Star aria-label="Homepage" className="size-3 fill-current text-amber-600" /> : null}{page.hidden ? <EyeOff aria-label="Hidden from visitors" className="size-3 text-[var(--admin-text-muted)]" /> : null}</span>
                    <span className="truncate text-[11.5px] text-[var(--admin-text-muted)]">/{page.kind === "product" ? "products/…" : page.slug}</span>
                  </span>
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" aria-label={`More for ${page.title}`} className="grid size-8 place-items-center rounded-md hover:bg-[var(--admin-neutral-bg)]"><MoreHorizontal aria-hidden="true" className="size-4" /></button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem onSelect={() => setSettings(page.id)}><Settings2 aria-hidden="true" /> Page settings</DropdownMenuItem>
                    {page.kind !== "product" ? <DropdownMenuItem onSelect={() => duplicate(page)}><Copy aria-hidden="true" /> Make a copy</DropdownMenuItem> : null}
                    {!home && page.kind !== "product" && page.kind !== "shop" ? <DropdownMenuItem onSelect={() => { editor.dispatch({ type: "page/set-home", pageId: page.id }); editor.notify(`“${page.title}” is now the homepage`); }}><Home aria-hidden="true" /> Make it the homepage</DropdownMenuItem> : null}
                    {removable ? <><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onSelect={() => setDeleting(page)}><Trash2 aria-hidden="true" /> Delete page</DropdownMenuItem></> : null}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
        <Button type="button" variant="outline" size="sm" onClick={() => setAdding(true)} className="self-start"><Plus aria-hidden="true" /> Add a page</Button>
      </Group>
      <Group title="Menu"><MenuEditor editor={editor} /></Group>
      {settings ? <PageSettings editor={editor} page={doc.pages.find((p) => p.id === settings) ?? editor.page} onClose={() => setSettings(null)} /> : null}
      {adding ? <AddPage editor={editor} onClose={() => setAdding(false)} /> : null}
      {deleting ? (
        <Dialog open onOpenChange={(open) => { if (!open) setDeleting(null); }}>
          <DialogContent className="max-w-[440px] sm:max-w-[440px]">
            <DialogHeader>
              <DialogTitle>Delete “{deleting.title}”?</DialogTitle>
              <DialogDescription>The page, its {deleting.blocks.length} sections and its menu link are removed. Undo brings them back while you are editing.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDeleting(null)}>Keep it</Button>
              <Button type="button" variant="destructive" onClick={() => { if (editor.page.id === deleting.id) editor.setPageId(doc.homepageId); editor.dispatch({ type: "page/remove", pageId: deleting.id }); editor.notify(`“${deleting.title}” deleted`, true); setDeleting(null); }}>Delete page</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
