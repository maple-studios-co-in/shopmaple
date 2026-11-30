"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { FileText, ImagePlus, Images, Megaphone, Plus, RotateCcw, Trash2 } from "lucide-react";
import { bannerLookOf, type StorefrontContent, type CampaignContent, type ContentPage, type EditorialNode } from "@shopmaple/contracts";
import { Button } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import { StoreContent } from "@/components/store-content";
import { pageDocument } from "@/lib/page-document";
import { cn } from "@/lib/utils";
import { campaignPictureWords } from "@/lib/draft-pictures";
import { campaignArtworkDisplay, type CampaignArtworkDisplay } from "@/lib/campaign-artwork";
import type { StaffSession } from "./dashboard";
import { MediaPicker } from "./media-picker";
import { CampaignScheduleFields } from "./campaign-schedule-fields";
import { BannerLookFields } from "./banner-look-fields";
import { Field } from "./field";
import { EmptyState } from "./crm-primitives";
import {
  ActionButton, DangerZone, EditorWithPreview, FieldGrid, Hint, PanelHeader, PreviewPanel, PreviewTitle, SectionHeading, SelectField, dangerButton,
} from "./kit";
const RichTextEditor = dynamic(() => import("./rich-text-editor").then((module) => module.RichTextEditor), { ssr: false });

type Props = {
  content: StorefrontContent; onChange: (content: StorefrontContent) => void; session?: StaffSession; onExpired?: () => void;
  onScheduleEditingChange?: (editing: boolean) => void;
  /** PageFields only: the index of the page being edited, so the editor can preview it. */
  onSelectedPageChange?: (index: number) => void;
};

const patchAt = <T,>(list: T[], index: number, patch: Partial<T>) => list.map((item, i) => (i === index ? { ...item, ...patch } : item));

/** The media library needs a signed-in session; without one the editors show text fields only. */
const mediaProps = ({ session, onExpired }: Props) => (session && onExpired ? { session, onExpired } : undefined);

/** "N of max" beside the button that adds one more. */
const tally = (count: number, max: number, noun: string, button: ReactNode) => (
  <><span className="text-xs text-muted-foreground tabular-nums">{count} of {max} {noun}</span>{button}</>
);

/**
 * How the homepage announcement strip shows its picture (owner, 19 Nov 2026; lib/campaign-artwork.ts): a finished banner,
 * shown whole, or a photo beside the campaign's words. Only the announcement is drawn as a strip, so only it offers this.
 */
function AnnouncementDisplay({ value, onChange }: { value: CampaignArtworkDisplay; onChange: (value: CampaignArtworkDisplay) => void }) {
  return <div data-span="full" className="grid gap-2" data-announcement-display={value}>
    <SelectField label="How the announcement shows the picture" value={value} onChange={(event) => onChange(event.target.value === "photo" ? "photo" : "banner")}>
      <NativeSelectOption value="banner">The whole banner: the picture has its own words and button</NativeSelectOption>
      <NativeSelectOption value="photo">A photo on the left, beside this campaign&apos;s words</NativeSelectOption>
    </SelectField>
    <Hint>{value === "banner"
      ? "Shown whole and uncropped across the strip, at the picture's own shape, and the mobile artwork on phones; a click opens the campaign destination. Use a 1900 × 350 px banner and a 500 × 500 px mobile banner. The copy above is not written on it (screen readers still hear the button label)."
      : "The picture fills the left half of the strip and fades into the copy above, written beside it. Use a photo without words."}</Hint>
  </div>;
}

/**
 * `only` narrows the editor to the campaigns one homepage section shows (the section inspector); `embedded` drops the
 * screen header. On the Campaigns screen `initialKey` is the campaign to open on and `onCampaignChange` hears which one
 * is chosen, so the live preview shows the page that campaign is on (`initial` is the report as the screen opens).
 */
export function CampaignFields(props: Props & { only?: readonly string[]; embedded?: boolean; initialKey?: string | null; onCampaignChange?: (key: string, initial: boolean) => void }) {
  const { content, onChange, onScheduleEditingChange, only, embedded = false, initialKey, onCampaignChange } = props;
  const choices = content.campaigns.flatMap((value, index) => !only || only.includes(value.key) ? [index] : []);
  // Chosen by key, so a reloaded draft with campaigns in another order keeps the same one.
  const [chosenKey, setChosenKey] = useState(() => choices.some((index) => content.campaigns[index]!.key === initialKey) ? initialKey! : content.campaigns[choices[0] ?? 0]?.key);
  const selected = choices.find((index) => content.campaigns[index]!.key === chosenKey) ?? choices[0] ?? -1;
  const setSelected = (index: number) => setChosenKey(content.campaigns[index]?.key);
  const shownKey = content.campaigns[selected]?.key;
  const reported = useRef(false);
  useEffect(() => {
    if (!shownKey) return;
    onCampaignChange?.(shownKey, !reported.current);
    reported.current = true;
  }, [shownKey]);
  const [scheduleEditing, setScheduleEditing] = useState(false);
  useEffect(() => {
    onScheduleEditingChange?.(scheduleEditing);
    return () => onScheduleEditingChange?.(false);
  }, [scheduleEditing, onScheduleEditingChange]);
  const campaign = content.campaigns[selected];
  const media = mediaProps(props);
  const update = (patch: Partial<CampaignContent>) => onChange({ ...content, campaigns: patchAt(content.campaigns, selected, patch) });
  const artwork = (patch: Partial<NonNullable<CampaignContent["artwork"]>>) => campaign?.artwork && update({ artwork: { ...campaign.artwork, ...patch } });
  const look = bannerLookOf(campaign?.look);
  // The announcement showing a finished banner draws neither words nor button over it (AnnouncementDisplay).
  const wholeStrip = campaign?.key === "landing-announcement" && campaign.artwork && campaignArtworkDisplay(campaign.artwork) === "banner";
  const buttonWords = look.button && !campaign?.cta.trim();
  return <>
    {!embedded && <PanelHeader title="Campaigns" description="Update campaign copy, destination and artwork. Original artwork stays in place until you choose a replacement." />}
    {!campaign ? (
      <EmptyState title={only ? "This campaign is not in the draft" : "No campaigns in this draft"} icon={<Megaphone strokeWidth={1.5} />}>
        Campaigns come with the storefront theme. To bring them back, restore an earlier version from History.
      </EmptyState>
    ) : <>
      {(!only || choices.length > 1) && <SelectField label="Campaign" className="mb-6 max-w-sm" value={selected} disabled={scheduleEditing} onChange={(event) => setSelected(Number(event.target.value))}>
        {choices.map((index) => (
          <NativeSelectOption key={content.campaigns[index]!.key} value={index} className="capitalize">{content.campaigns[index]!.key.replace(/-/g, " ")}</NativeSelectOption>
        ))}
      </SelectField>}
      <EditorWithPreview data-campaign-key={campaign.key}>
        <div>
          <SectionHeading description="Use one line per headline or offer line, up to three. Destinations must be store links such as /collections/chairs.">Copy</SectionHeading>
          <FieldGrid>
            <Field label="Campaign label" value={campaign.label} maxLength={120} onChange={(label) => update({ label })} />
            <Field label="Campaign button label" value={campaign.cta} maxLength={80} onChange={(cta) => update({ cta })}
              hint={buttonWords ? "Write the button's words, or turn the button off below: without words it is not shown." : undefined} />
            <Field label="Campaign headline" value={campaign.headline.join("\n")} maxLength={362} multiline onChange={(headline) => update({ headline: headline.split("\n") })} />
            <Field label="Campaign supporting copy" value={campaign.supporting} maxLength={300} multiline onChange={(supporting) => update({ supporting })} />
            <Field label="Campaign offer" value={campaign.offer.join("\n")} maxLength={362} multiline onChange={(offer) => update({ offer: offer ? offer.split("\n") : [] })} />
            <Field label="Campaign eligibility" value={campaign.eligibility} maxLength={300} onChange={(eligibility) => update({ eligibility })} />
            <Field label="Campaign destination" value={campaign.href} maxLength={500} onChange={(href) => update({ href })} />
          </FieldGrid>
          <SectionHeading className="mt-8" description="Keep or remove the words, the button and the shade behind them, and choose how the words look. For a picture that already has its own words and button, turn both off.">How the banner looks</SectionHeading>
          <BannerLookFields value={look} onChange={(next) => update({ look: next })} strip={campaign.key === "landing-announcement"}
            note={wholeStrip ? "The announcement shows its picture as the whole banner, so it draws no words or button over it. These apply when it shows a photo beside the words." : undefined} />
          <CampaignScheduleFields key={campaign.key} value={campaign.schedule} onChange={(schedule) => update({ schedule })} onEditingChange={setScheduleEditing} />
          {media && <>
            <SectionHeading description="The storefront keeps the original artwork until you choose a replacement for both sizes. While you choose, the live preview shows your first picture at both sizes.">Artwork</SectionHeading>
            {campaign.artwork ? (
              <FieldGrid>
                <MediaPicker label="Campaign desktop artwork" value={campaign.artwork.desktopImage} onChange={(desktopImage) => artwork({ desktopImage })} {...media} target={`campaign:${campaign.key}`} />
                <MediaPicker label="Campaign mobile artwork" value={campaign.artwork.mobileImage} onChange={(mobileImage) => artwork({ mobileImage })} {...media} target={`campaign:${campaign.key}:mobile`} />
                <Field label="Campaign picture description" value={campaign.artwork.alt} maxLength={200} onChange={(alt) => artwork({ alt })}
                  hint="Optional. Leave it empty when the picture has its own words: the banner's words then describe it to screen readers." />
                {campaign.key === "landing-announcement" && <AnnouncementDisplay value={campaignArtworkDisplay(campaign.artwork)} onChange={(display) => artwork({ display })} />}
                <div data-span="full">
                  <ActionButton icon={RotateCcw} onClick={() => update({ artwork: null })}>Restore original campaign artwork</ActionButton>
                </div>
              </FieldGrid>
            ) : (
              <ActionButton icon={ImagePlus} data-picture-create={`campaign:${campaign.key}`} onClick={() => update({ artwork: { desktopImage: "", mobileImage: "", alt: campaignPictureWords(campaign) } })}>
                Replace campaign artwork
              </ActionButton>
            )}
          </>}
        </div>
        <PreviewPanel tone={look.tone === "dark" ? "card" : "accent"} aria-label="Campaign preview" eyebrow="Copy preview"
          footnote="Local copy preview · The live preview shows the picture and shade">
          <div data-banner-font={look.font} className="grid gap-3">
            {look.words ? <>
              {campaign.label.trim() && <p className="text-xs font-semibold tracking-[0.04em] uppercase">{campaign.label}</p>}
              {campaign.headline.some((line) => line.trim()) && <PreviewTitle className="banner-font-sample text-2xl">
                {campaign.headline.filter((line) => line.trim()).map((line, index) => <span key={index}>{line}<br /></span>)}
              </PreviewTitle>}
              {campaign.supporting.trim() && <p>{campaign.supporting}</p>}
              {campaign.offer.some((line) => line.trim()) && <p className="font-medium">{campaign.offer.filter((line) => line.trim()).join(" · ")}</p>}
              {campaign.eligibility.trim() && <p className={cn("text-xs", look.tone === "dark" ? "text-muted-foreground" : "text-primary-foreground/85")}>{campaign.eligibility}</p>}
            </> : <p className="text-xs opacity-85">No words on the banner: its picture speaks for itself.</p>}
            {look.button && campaign.cta.trim()
              ? <span className={cn("w-fit rounded-sm px-4 py-2 text-xs font-semibold", look.tone === "dark" ? "bg-primary text-primary-foreground" : "bg-card text-primary")}>{campaign.cta}</span>
              : <p className="text-xs opacity-85">No button: the whole banner opens {campaign.href || "its destination"}.</p>}
          </div>
        </PreviewPanel>
      </EditorWithPreview>
    </>}
  </>;
}

/** `embedded` (the section inspector) keeps the post count and Add button without the screen heading; `feed` shows the automatic feed's status under it. */
export function InstagramFields(props: Props & { embedded?: boolean; feed?: ReactNode }) {
  const { content, onChange, embedded = false, feed } = props;
  const posts = content.instagramPosts;
  const media = mediaProps(props);
  const setPosts = (instagramPosts: typeof posts) => onChange({ ...content, instagramPosts });
  const update = (index: number, patch: Partial<(typeof posts)[number]>) => setPosts(patchAt(posts, index, patch));
  const addPost = <ActionButton icon={Plus} variant="default" size="default" disabled={posts.length >= 30}
    onClick={() => setPosts([...posts, { href: "", src: "", alt: "" }])}>Add Instagram post</ActionButton>;
  return <>
    {embedded ? posts.length > 0 && <div className="mb-4 flex justify-end">{tally(posts.length, 30, "posts", addPost)}</div> : <PanelHeader title="Instagram" actions={posts.length > 0 && tally(posts.length, 30, "posts", addPost)}
      description="Posts appear in this order. Use a public Instagram post or reel link and an approved Maple image. Image descriptions help visitors using screen readers." />}
    {feed}
    {posts.length === 0 ? (
      <EmptyState title="No Instagram posts yet" icon={<Images strokeWidth={1.5} />} action={addPost}>
        The homepage needs at least one post. Add a post link and an approved image to fill the Instagram row.
      </EmptyState>
    ) : (
      <ol className="grid gap-3">
        {posts.map((post, index) => (
          <li key={index} className="grid gap-4 rounded-lg border border-border bg-card p-4 shadow-xs sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <SectionHeading as="h4" className="m-0">Post {index + 1}</SectionHeading>
              <ActionButton icon={Trash2} variant="ghost" className={dangerButton} disabled={posts.length <= 1}
                onClick={() => setPosts(posts.filter((_, i) => i !== index))}>Remove post {index + 1}</ActionButton>
            </div>
            <FieldGrid>
              <Field label={`Post ${index + 1} link`} value={post.href} maxLength={300} onChange={(href) => update(index, { href })} />
              <Field label={`Post ${index + 1} alt text`} value={post.alt} maxLength={200} onChange={(alt) => update(index, { alt })} />
              <Field label={`Post ${index + 1} image`} value={post.src} className="sm:col-span-2" onChange={(src) => update(index, { src })} />
              {media && <MediaPicker label={`Post ${index + 1} library image`} value={post.src} onChange={(src) => update(index, { src })} {...media} target={`instagram:${index}`} />}
            </FieldGrid>
          </li>
        ))}
      </ol>
    )}
  </>;
}

const newBanner = { desktopImage: "", mobileImage: "", alt: "", href: "/collections/all", label: "Explore" };

export function PageFields(props: Props) {
  const { content, onChange, session, onExpired, onSelectedPageChange } = props;
  const [selected, setSelected] = useState(0);
  const [selectionRevision, setSelectionRevision] = useState(0);
  const pages = content.pages;
  const page = pages[selected];
  const media = mediaProps(props);
  function selectPage(index: number) {
    setSelected(index);
    onSelectedPageChange?.(index);
    // A removed page can be replaced at the same index; reset only on selection actions.
    setSelectionRevision((value) => value + 1);
  }
  const setPages = (next: ContentPage[]) => onChange({ ...content, pages: next });
  const update = (patch: Partial<ContentPage>) => setPages(patchAt(pages, selected, patch));
  const banner = (patch: Partial<NonNullable<ContentPage["banner"]>>) => page?.banner && update({ banner: { ...page.banner, ...patch } });
  /** An edited body is saved as rich text in place of any blocks; the original plain text stays for recovery. */
  function writeBody(content: EditorialNode[]) {
    setPages(pages.map((value, index) => {
      if (index !== selected) return value;
      const { blocks: _replaced, ...rest } = value;
      return { ...rest, content };
    }));
  }
  function addPage() {
    selectPage(pages.length);
    setPages([...pages, { slug: "", title: "", description: "", body: "", banner: null }]);
  }
  const addPageButton = <ActionButton icon={Plus} variant="default" size="default" disabled={pages.length >= 20} onClick={addPage}>Add page</ActionButton>;
  return <section aria-label="Informational pages editor">
    <PanelHeader title="Informational pages" actions={pages.length > 0 && tally(pages.length, 20, "pages", addPageButton)}
      description="Create a simple informational page at /your-slug. Existing storefront and enquiry routes are reserved." />
    {pages.length > 0 && (
      <SelectField label="Page" className="mb-6 max-w-sm" value={selected} onChange={(event) => selectPage(Number(event.target.value))}>
        {pages.map((value, index) => <NativeSelectOption key={index} value={index}>{value.title || "Untitled page"}</NativeSelectOption>)}
      </SelectField>
    )}
    {!page ? (
      <EmptyState title="No custom pages yet" icon={<FileText strokeWidth={1.5} />} action={addPageButton}>
        Add a page to start writing. It stays in your draft until the draft is published.
      </EmptyState>
    ) : (
      <EditorWithPreview key={`${selected}:${selectionRevision}`}>
        <div>
          <FieldGrid>
            <Field label="Page title" value={page.title} maxLength={160} onChange={(title) => update({ title })} />
            <Field label="Page slug" value={page.slug} maxLength={80} onChange={(slug) => update({ slug })} />
            <Field label="Page description" value={page.description} maxLength={300} multiline onChange={(description) => update({ description })} />
          </FieldGrid>
          <div className="mt-4 grid gap-2">
            <p className="text-xs font-medium text-foreground">Page body</p>
            <RichTextEditor label="Page body" value={pageDocument(page)} onChange={writeBody}
              media={session && onExpired ? { session, onExpired } : undefined} />
            <Hint>Write the page as you would a document: headings, lists, quotes, tables, links and pictures from the media library. Links can go to store pages, Maple sites, email or phone.</Hint>
          </div>
          {page.banner ? <>
            <SectionHeading description="A wide image with a link, shown above the page copy.">Page banner</SectionHeading>
            <FieldGrid>
              <Field label="Desktop image" value={page.banner.desktopImage} onChange={(desktopImage) => banner({ desktopImage })} />
              <Field label="Mobile image" value={page.banner.mobileImage} onChange={(mobileImage) => banner({ mobileImage })} />
              {media && <>
                <MediaPicker label="Page desktop library image" value={page.banner.desktopImage} onChange={(desktopImage) => banner({ desktopImage })} {...media} target={`page-banner:${page.slug}`} />
                <MediaPicker label="Page mobile library image" value={page.banner.mobileImage} onChange={(mobileImage) => banner({ mobileImage })} {...media} target={`page-banner:${page.slug}:mobile`} />
              </>}
              <Field label="Banner picture description" value={page.banner.alt} maxLength={200} onChange={(alt) => banner({ alt })}
                hint="Optional. Leave it empty when the banner has its own words: its button's words, or the page's title, then name it." />
              <Field label="Banner link" value={page.banner.href} maxLength={500} onChange={(href) => banner({ href })} />
              <Field label="Banner button label" value={page.banner.label} maxLength={80} onChange={(label) => banner({ label })}
                hint="Optional. Leave empty for a banner that has its own button: the whole banner still opens the link." />
              <div data-span="full">
                <ActionButton icon={Trash2} variant="ghost" className={dangerButton} onClick={() => update({ banner: null })}>Remove page banner</ActionButton>
              </div>
            </FieldGrid>
          </> : (
            <ActionButton icon={ImagePlus} className="mt-6" onClick={() => update({ banner: newBanner })}>Add page banner</ActionButton>
          )}
          <DangerZone note="Removal stays in your draft until it is published. Earlier saved versions remain in History.">
            <ActionButton icon={Trash2} variant="ghost" className={dangerButton}
              onClick={() => { setPages(pages.filter((_, index) => index !== selected)); selectPage(0); }}>Remove page</ActionButton>
          </DangerZone>
        </div>
        <PreviewPanel aria-label="Page preview" eyebrow="Local page preview"
          footnote={<>Local preview · /{page.slug || "your-slug"}</>}>
          <PreviewTitle>{page.title || "Untitled page"}</PreviewTitle>
          {page.description && <p className="text-muted-foreground">{page.description}</p>}
          <div className="store-prose [overflow-wrap:anywhere]"><StoreContent nodes={pageDocument(page)} previewUploads /></div>
          {page.banner && (
            <p className="rounded-md bg-sunken px-3 py-2 text-xs text-foreground">Banner: {page.banner.alt || "Add an image description"} · {page.banner.label.trim() || "No button"}</p>
          )}
        </PreviewPanel>
      </EditorWithPreview>
    )}
  </section>;
}
