"use client";
/** Choosing a picture or film: the owner's uploads (dragged in or chosen from the computer) and the Maple library. */
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { Check, Loader2, Trash2, Upload } from "lucide-react";
import { mediaLibrary } from "@/NewAdmin/lib/media-library";
import { prepareImage, type MediaItem, type MediaStore } from "@/NewAdmin/lib/media";
import { Button } from "@/NewAdmin/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/NewAdmin/components/ui/dialog";
import { cn } from "@/NewAdmin/lib/cn";

const MAX_BYTES = 25 * 1024 * 1024;

function UploadThumb({ media, item, selected, onChoose, onRemove }: { media: MediaStore; item: MediaItem; selected: boolean; onChoose: () => void; onRemove: () => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => { let live = true; media.url(`upload:${item.id}`).then((u) => { if (live) setUrl(u ?? ""); }); return () => { live = false; }; }, [media, item.id]);
  const video = item.type.startsWith("video/");
  return (
    <div className="group relative">
      <button type="button" onClick={onChoose} aria-label={`Use ${item.name}`} className={cn("relative block aspect-square w-full overflow-hidden rounded-md border-2 bg-[var(--admin-surface-sunken)]", selected ? "border-[var(--admin-accent)]" : "border-transparent hover:border-[var(--admin-line)]")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- object URLs */}
        {url ? (video ? <video src={url} muted className="size-full object-cover" /> : <img src={url} alt="" className="size-full object-cover" />) : null}
        {selected ? <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-[var(--admin-accent)] text-white"><Check aria-hidden="true" className="size-3" /></span> : null}
      </button>
      <button type="button" onClick={onRemove} aria-label={`Delete ${item.name} from your uploads`} className="absolute bottom-1.5 right-1.5 grid size-7 place-items-center rounded-md bg-white/95 text-red-700 opacity-0 shadow group-hover:opacity-100 focus-visible:opacity-100"><Trash2 aria-hidden="true" className="size-3.5" /></button>
    </div>
  );
}

export function MediaPicker({ open, kind, current, media, onClose, onChoose }: { open: boolean; kind: "image" | "video"; current: string; media: MediaStore; onClose: () => void; onChoose: (ref: string) => void }) {
  const [uploads, setUploads] = useState<MediaItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const refresh = useCallback(() => media.list().then((items) => setUploads(items.filter((item) => item.type.startsWith(kind === "image" ? "image/" : "video/")))), [media, kind]);
  useEffect(() => { if (open) { refresh(); setError(""); } }, [open, refresh]);

  const add = async (files: FileList | File[]) => {
    const list = [...files].filter((file) => file.type.startsWith(kind === "image" ? "image/" : "video/"));
    if (!list.length) { setError(kind === "image" ? "Choose a picture (JPG, PNG, WebP or SVG)." : "Choose a film (MP4 or WebM)."); return; }
    setBusy(true);
    setError("");
    let last = "";
    for (const file of list) {
      if (file.size > MAX_BYTES) { setError(`${file.name} is larger than 25 MB.`); continue; }
      const blob = kind === "image" ? await prepareImage(file) : file;
      last = await media.put(blob, file.name);
    }
    setBusy(false);
    await refresh();
    if (last && list.length === 1) onChoose(last);
  };
  const onDrop = (event: DragEvent) => { event.preventDefault(); setOver(false); if (event.dataTransfer.files.length) add(event.dataTransfer.files); };
  const library = mediaLibrary.filter((item) => item.kind === kind);
  const groups = [...new Set(library.map((item) => item.group))];

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="max-h-[86vh] max-w-[860px] overflow-y-auto sm:max-w-[860px]">
        <DialogHeader>
          <DialogTitle>{kind === "image" ? "Choose a picture" : "Choose a film"}</DialogTitle>
          <DialogDescription>Upload your own, or use one from the Maple library. Large photos are resized for the web as they are added.</DialogDescription>
        </DialogHeader>
        <div
          onDragOver={(event) => { event.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
          className={cn("flex flex-col items-center gap-2 rounded-[10px] border-2 border-dashed px-6 py-7 text-center", over ? "border-[var(--admin-accent)] bg-[var(--admin-accent-tint)]" : "border-[var(--admin-line-medium)]")}
        >
          {busy ? <Loader2 aria-hidden="true" className="size-6 animate-spin text-[var(--admin-text-muted)]" /> : <Upload aria-hidden="true" className="size-6 text-[var(--admin-text-muted)]" />}
          <p className="text-[13.5px] font-medium">{busy ? "Adding…" : `Drag ${kind === "image" ? "pictures" : "a film"} here from your computer`}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()} disabled={busy}>Choose from computer</Button>
          <input ref={input} type="file" accept={kind === "image" ? "image/*" : "video/mp4,video/webm"} multiple={kind === "image"} className="sr-only" onChange={(event) => { if (event.target.files) add(event.target.files); event.target.value = ""; }} tabIndex={-1} aria-hidden="true" />
          {error ? <p role="alert" className="text-[12.5px] text-[var(--admin-danger)]">{error}</p> : null}
        </div>
        {uploads.length ? (
          <section className="flex flex-col gap-2">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--admin-text-muted)]">Your uploads</h3>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {uploads.map((item) => (
                <UploadThumb key={item.id} media={media} item={item} selected={current === `upload:${item.id}`} onChoose={() => onChoose(`upload:${item.id}`)}
                  onRemove={async () => { await media.remove(item.id); refresh(); }} />
              ))}
            </div>
          </section>
        ) : null}
        {groups.map((group) => (
          <section key={group} className="flex flex-col gap-2">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--admin-text-muted)]">{group}</h3>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {library.filter((item) => item.group === group).map((item) => (
                <button key={item.src} type="button" onClick={() => onChoose(item.src)} aria-label={`Use ${item.alt}`} title={item.alt}
                  className={cn("relative aspect-square overflow-hidden rounded-md border-2 bg-[var(--admin-surface-sunken)]", current === item.src ? "border-[var(--admin-accent)]" : "border-transparent hover:border-[var(--admin-line)]")}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- static library files, shown small */}
                  <img src={item.poster ?? item.src} alt="" loading="lazy" className="size-full object-cover" />
                  {current === item.src ? <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-[var(--admin-accent)] text-white"><Check aria-hidden="true" className="size-3" /></span> : null}
                </button>
              ))}
            </div>
          </section>
        ))}
      </DialogContent>
    </Dialog>
  );
}
