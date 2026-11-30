"use client";
/**
 * The new admin (Maple Studio): the setup for a new store, then the editor. Until the backend is connected the store
 * lives in this browser (draft and versions in localStorage, uploads in IndexedDB); `storage` and `media` let tests
 * and, later, the API take their place.
 */
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { createBrowserMedia, type MediaStore } from "@/NewAdmin/lib/media";
import type { SiteDoc } from "@/NewAdmin/lib/model";
import { browserStore, createMemoryStore, SiteRepository, type KeyValueStore } from "@/NewAdmin/lib/persistence";
import { NewAdminRoot } from "@/NewAdmin/components/root";
import { Editor } from "./editor/editor";
import { SitePreview } from "./editor/preview";
import { Onboarding } from "./onboarding";
import { MediaContext } from "./render/kit";

type Props = { storage?: KeyValueStore; media?: MediaStore; buildDelayMs?: number; autosaveDelayMs?: number };

function useRepository(storage?: KeyValueStore, media?: MediaStore) {
  const [repository] = useState(() => new SiteRepository(storage ?? browserStore() ?? createMemoryStore()));
  const [mediaStore] = useState(() => media ?? createBrowserMedia());
  return { repository, media: mediaStore };
}

export function SiteBuilderApp({ storage, media: givenMedia, buildDelayMs = 2600, autosaveDelayMs = 700 }: Props) {
  const { repository, media } = useRepository(storage, givenMedia);
  // undefined: still reading this browser's storage; null: no store yet, so the setup runs.
  const [doc, setDoc] = useState<SiteDoc | null | undefined>(undefined);
  const [restarting, setRestarting] = useState<SiteDoc | null>(null);
  const [session, setSession] = useState(0);
  useEffect(() => setDoc(repository.loadDraft()), [repository]);
  return (
    <NewAdminRoot className="min-h-dvh">
      <MediaContext.Provider value={media}>
      {doc === undefined ? (
        <div className="grid min-h-dvh place-items-center text-[var(--admin-text-muted)]"><Loader2 aria-label="Loading" className="size-6 animate-spin" /></div>
      ) : doc === null ? (
        <Onboarding media={media} buildDelayMs={buildDelayMs}
          onCancel={restarting ? () => { setDoc(restarting); setRestarting(null); } : undefined}
          onDone={(next) => { repository.saveDraft(next); setRestarting(null); setSession((n) => n + 1); setDoc(next); }} />
      ) : (
        <Editor key={session} initial={doc} repository={repository} media={media} autosaveDelayMs={autosaveDelayMs}
          onStartOver={() => { setRestarting(repository.loadDraft() ?? doc); setDoc(null); }} />
      )}
      </MediaContext.Provider>
    </NewAdminRoot>
  );
}

/** /newadmin/preview: the saved draft, full screen, clickable like the real store. */
export function SitePreviewApp({ pageId }: { pageId?: string }) {
  const { repository, media } = useRepository();
  const [doc, setDoc] = useState<SiteDoc | null | undefined>(undefined);
  useEffect(() => setDoc(repository.loadDraft()), [repository]);
  return (
    <NewAdminRoot className="min-h-dvh">
      {doc === undefined ? <div className="grid min-h-dvh place-items-center"><Loader2 aria-label="Loading" className="size-6 animate-spin" /></div>
        : doc === null ? (
          <div className="grid min-h-dvh place-items-center p-6 text-center">
            <div className="flex max-w-sm flex-col gap-3">
              <h1 className="text-[22px] font-semibold">No store in this browser yet</h1>
              <p className="text-[14px] text-[var(--admin-text-muted)]">Set one up in Maple Studio first; its preview opens here.</p>
              <a href="/newadmin" className="text-[14px] font-medium text-[var(--admin-accent)] underline">Open Maple Studio</a>
            </div>
          </div>
        ) : <SitePreview doc={doc} media={media} initialPageId={pageId && doc.pages.some((p) => p.id === pageId) ? pageId : doc.homepageId} standalone />}
    </NewAdminRoot>
  );
}
