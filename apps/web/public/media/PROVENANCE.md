# Media provenance

No generated product imagery is used, with one exception: `home/hero-sofas.webp`, `hero-chairs.webp`, `hero-tables.webp` and `hero-beds.webp` are the four hero tile photos cropped from the raster in the owner's Figma frame "Maple / Impact Layout" (`nTEPXzov9IuWraGF0Ace6V`, node 1049:27808, raw image 1536 x 1024), with the tile title and link text painted out, enlarged 2x and saved as WebP on 1 November 2026. They are mock-up renders from the owner's design file, not Maple photographs; replace them in Template media when real tile photos exist.

Since 11 November 2026 the store loads nothing from Shopify (owner's decision): artwork that was only on Shopify is replaced by staff uploads, or stands in from Keeri product photos until then. The former workshop film copy (`workshop.mp4`, `workshop-poster.webp`) was unused and has been removed.

## Original footer assets

Copied unchanged on 26 October 2026 from assets already loaded by the original Shopify homepage, using the browser's asset export. These are the owner's original footer artwork, not generated replacements. The CDN returned WebP bytes for the PNG-named logo URL; its local extension reflects that response format.

| Local file | Original filename and public source |
| --- | --- |
| `footer/maple-logo.webp` | `Cover_Image_Maple_1.png` (former shop) |
| `footer/map.svg` | `Map.svg` (former shop) |
| `footer/phone.svg` | `Call.svg` (former shop) |
| `footer/mail.svg` | `Mail.svg` (former shop) |
| `footer/phone-light.svg` | `icon.svg` (former shop) |
| `footer/mail-light.svg` | `icon_2.svg` (former shop) |
| `footer/amazon.avif` | `amazon_logo.avif` (former shop) |

## Homepage motion assets (2 November 2026)

Added for the owner's homepage notes of 2 November 2026.

- `home/nimbus-terra.webp` (1600 px wide) and `home/nimbus-terra-mobile.webp` (900 px wide) are the Terra slide's photo from the owner's Figma file "Maple-Website-Review" (`GJsFInfhys0crdNpQsbUUU`, node 1:1069, raw image 1920 x 878), exported through the Figma connector and re-encoded as WebP. Like the hero tiles above, it is a mock-up render from the owner's design file, not a Maple photograph; replace it in the Nimbus slide editor when a real Terra photo exists.
- The editorial flipbook's pictures are Maple's own published product photos, resized to 800 x 800 (centre crop) and re-encoded as WebP:

| Local file | Product | Public source |
| --- | --- | --- |
| `home/editorial-flip-runo.webp` | Runo Dining Table | `File_2026-05-27T10_42_35.368Z.webp` (former shop) |
| `home/editorial-flip-aero.webp` | Aero Dining Chair | `Frame174.png` (former shop) |
| `home/editorial-flip-varyn.webp` | Varyn Dining Table | `File_2026-05-27T11_29_17.560Z.webp` (former shop) |
| `home/editorial-flip-seno.webp` | Seno Dining Table | `File_2026-05-27T11_09_10.656Z.webp` (former shop) |

## Our Story (10 November 2026)

From the owner's Figma file "Maple Website Review" (`GJsFInfhys0crdNpQsbUUU`), page node 293:1093 and its journey slider 293:1434, exported through the Figma connector on 10 November 2026:

- `our-story/chapter-1.webp` to `chapter-7.webp`: the slider's seven editorial images (raw images 1024 x 1024 PNG), re-encoded as WebP at the same size. Like the homepage hero tiles, they are mock-up renders from the design file, not Maple photographs; replace them under Artwork, Our Story, when real ones exist.
- `our-story/handmade.svg`, `unique-designs.svg`, `bespoke-pieces.svg`: the principles' line drawings; `previous.svg`, `next.svg` and `journey-dot.svg`: the slider's chevrons and year marker. Unchanged SVG exports.

The opening and belief photos were Shopify files and are no longer loaded; until staff upload their own, the page shows Keeri product photos.

## Blog article pictures, sharpened (10 November 2026)

`/blog/art/<article>.webp` (in `apps/web/public/blog/art/`) are seven imported articles’ own pictures from the former shop, which are only 482px wide. Each was enlarged four times with ESRGAN (the `@upscalerjs/esrgan-thick` 1.0.0 4x model, run locally in the browser) and saved at 1600px wide, so the article’s 1200px banner is sharp. The three articles whose pictures were already 1536px wide used them from Shopify; since 11 November 2026 they show Maple's own room photos from `home/` instead.

## Nimbus Collection (10 November 2026)

From the owner's Figma file "Maple Website Review" (`GJsFInfhys0crdNpQsbUUU`), frame 311:548 "Maple / Nimbus Collection / Desktop", exported through the Figma connector on 10 November 2026. All are mock-up renders from the design file, not Maple photographs; replace them under Artwork, Nimbus, when real ones exist.

- Enlarged twice with ESRGAN (the `@upscalerjs/esrgan-medium` 1.0.0 2x model, run locally in the browser), then saved as WebP, because their raw images were smaller than about 1.5 times the size they are drawn at on a 1920px screen or a phone: `nimbus-collection/hero.webp` at 3072 x 2043 (the campaign hero, node 311:581, raw image 1538 x 1023 PNG) and `hero-mobile.webp`, its portrait crop for phones around the sofa and the nesting table, at 1269 x 2046; `origin.webp` at 2048 x 2048 (node 315:558, raw 1024 x 1024 PNG); `detail.webp` at 2048 x 2048 (the material story, node 311:620, raw 1024 x 1024 PNG); `sofas.webp` and `beds.webp` at 2400 x 1350 (the wide collection cards, nodes 320:557 and 320:561, raw 1536 x 864 PNG); `accent-chairs.webp` and `tables.webp` at 2048 x 2048 (the narrow cards, nodes 320:558 and 320:560, raw 1024 x 1024 PNG).
- The edit's eight product photos are the catalogue's own (Keeri), not files here. The line icons are Lucide's shapes (lucide-react 0.577), the same paths the design's SVG exports draw.

## Terra Collection (10 November 2026)

From the owner's Figma file "Maple Website Review" (`GJsFInfhys0crdNpQsbUUU`), frame 311:921 "Maple / Terra Collection / Desktop", exported through the Figma connector on 10 November 2026. All fourteen are mock-up renders from the design file, not Maple photographs; replace them under Artwork, Terra, when real ones exist.

- Re-encoded as WebP at their own size: `terra-collection/room-lobby.webp`, `room-bedroom.webp`, `room-terrace.webp` (the three settings, nodes 311:983, 311:992 and 311:1001, raw images 1672 x 941 JPEG) and `concept-sofa.webp`, `concept-chair.webp`, `concept-bed.webp`, `concept-terrace-chair.webp` (the Terra edit's four concepts, nodes 315:671, 315:676, 315:681 and 315:686, raw images 1024 x 1024 PNG) and `browse-tables.webp` (the Tables card, node 320:566, raw image 1024 x 1024 PNG).
- Enlarged with ESRGAN (the `@upscalerjs/esrgan-thick` 1.0.0 models, run locally in the browser as for the blog pictures: 4x for `browse-bedroom.webp`, 2x in overlapping 128px tiles for the others), then reduced with Lanczos where larger than needed and saved as WebP, because their raw images were no more than about 1.5 times the size they are drawn at on a 1920px screen: `terra-collection/hero.webp` at 2880 x 1620 (the campaign hero, node 311:954, raw image 1536 x 864 PNG); `browse-lounge.webp` and `browse-outdoor.webp` at 2560 x 1440 (nodes 320:563 and 320:567, raw 1536 x 864 PNG); `browse-bedroom.webp` at 2048 x 2048 (node 320:564, raw 1024 x 1024 PNG).
- Enlarged 1.5 times with sharp (Lanczos, then light sharpening) and saved as WebP: `terra-collection/origin.webp` (node 315:623) and `detail.webp` (the material story, node 311:1004), 1536 x 1536 from raw images 1024 x 1024 PNG.
- `terra-collection/hero-mobile.webp` (1215 x 2160): a 972 x 1728 portrait crop of the enlarged hero (the sofa, stone table and walnut chair), enlarged 1.25 times with sharp (Lanczos, then light sharpening), for the phone layout, where the opening stands about 9:16; the frame has no phone design.

## Nimbus opening clip (12 November 2026)

The owner's Nimbus film (fabric swatches, the sofas' soft forms, sketches, a bed among clouds), sent as `Nimbus (1).MP4` on 12 November 2026 to loop in the Nimbus page's opening. It is separate from the collection film staff chose in Artwork, which the film link opens. The source was H.264 Main, 2036 x 1018 at 30 fps, 24.7 seconds, with a stereo music track, 15.4 MB. It was re-encoded with ffmpeg (libx264, High profile, CRF 25, preset slow, 8-bit yuv420p, BT.709, moov at the front so it plays while it downloads), and the sound was dropped because the opening plays muted:

- `nimbus-collection/opening.mp4`: 1920 x 830, 4.6 MB. The bottom 138 rows (of 1018) are cut away, because they carry the film's "NIMBUS" corner title. The opening's crop would halve that title, and it would sit under the WhatsApp button.
- `nimbus-collection/opening-portrait.mp4`: 572 x 1018, 1.7 MB. A 9:16 cut for phones from the middle of each frame (x = 732), which leaves the corner title out.

## Terra opening clip (12 November 2026)

The owner's 8-second clip of the Terra lobby (curved olive sofa, walnut ring chairs, olive trees), one shot with no titles or logo, sent as `Terra.mp4` on 12 November 2026 to loop in the Terra page's opening. It is separate from the collection film that staff chose in Artwork, which the film link opens. The source was HEVC Main 10 (10-bit), 1920 x 1080 at 24 fps with no sound, 11.3 MB. Chrome on many Windows PCs and every Firefox cannot play HEVC, so it was re-encoded with ffmpeg (libx264, High profile, CRF 23, preset slow, 8-bit yuv420p, BT.709, moov at the front so it plays while it downloads, no audio track):

- `terra-collection/opening.mp4`: 1920 x 1080, 4.1 MB.
- `terra-collection/opening-portrait.mp4`: 608 x 1080, 1.2 MB. A 9:16 cut for phones, taken from x = 616 of each frame so the sofa and table stay in view as the camera moves.

## Bulk Enquiry (10 November 2026)

From the owner's Figma file "Maple Website Review" (`GJsFInfhys0crdNpQsbUUU`), page node 298:924, exported through the Figma connector on 10 November 2026:

- `bulk-enquiry/hero.webp`: the opening's lounge (raw image 1619 x 972 PNG); `step-meet.webp`, `step-design.webp`, `step-deliver.webp`: the three steps' photos (raw images 1254 x 1254 JPEG); `proposal.webp`: the material samples beside the form (raw image 1280 x 1024). Re-encoded as WebP at the same sizes. Like the Our Story chapters, they are mock-up renders from the design file, not Maple photographs; replace them under Artwork, Bulk Enquiry, when real ones exist.
- `bulk-enquiry/ruler.svg`, `layers.svg`, `shield.svg`, `truck.svg`, `upload.svg`: the design's line icons, unchanged SVG exports. `tag.svg` is drawn to match them, for a price promise kept from the original template.

## Contact (10 November 2026)

From the owner's Figma file "Maple Website Review" (`GJsFInfhys0crdNpQsbUUU`), frame 298:511 "Maple / Contact / Desktop", exported through the Figma connector on 10 November 2026:

- `contact/studio.webp`: the opening's consultation studio (node 298:549, raw image 1792 x 768 PNG); `contact/workshop.webp`: the Delhi address's wood finishing (node 298:667, raw image 1536 x 1024 PNG). Re-encoded as WebP at the same sizes. Like the Our Story chapters, they are mock-up renders from the design file, not Maple photographs; replace them under Artwork, Contact, when real ones exist.
- `contact/phone.svg`, `mail.svg`, `pin.svg` (the ways to reach us) and `truck.svg`, `receipt.svg`, `user.svg`, `shield.svg`, `box.svg` (the help centre's topics): the design's line icons, unchanged SVG exports.

## Account, checkout and email assets (11 November 2026)

Added for the owner's account, checkout and confirmation-template frames of 11 November 2026, all from the owner's Figma file "Maple-Website-Review" (`GJsFInfhys0crdNpQsbUUU`), exported through the Figma connector and re-encoded with sharp.

- `account/login-editorial.webp` and `account/sign-up-editorial.webp` (1536 x 864) are the editorial photographs of the "Maple / Login / Desktop" (node 392:1652) and "Maple / Signup / Desktop" (node 392:1697) frames. Like the hero tiles above, they are mock-up renders from the owner's design file, not Maple photographs.
- `previews/nola-accent-chair.webp` (800 x 1000) is the Nola chair photograph used in the payment-success, email and WhatsApp frames (nodes 392:1752, 394:1418, 394:1456). Only the local design previews (`?preview=…`, `/api/previews/…`, `/previews/whatsapp`) show it; real orders show the catalogue's own photos.
- `email/maple-logo.png` (264 x 122) is `footer/maple-logo.webp` above, converted to PNG and flattened onto white for mail apps that cannot show WebP or that darken transparent backgrounds.

## Collection illustrations (12 November 2026)

From the owner's updated frames "Maple / Nimbus Collection / Desktop" (node 311:548) and "Maple / Terra Collection / Desktop" (node 311:921) in the Figma file "Maple Website Review" (`GJsFInfhys0crdNpQsbUUU`), exported through the Figma connector as SVG and kept unchanged: the design's "Maple / Editorial duotone" illustrations in maple and sand.

- `collection-icons/nimbus-comfort.svg`, `nimbus-airy.svg`, `nimbus-quiet.svg` and `terra-grounded.svg`, `terra-tactile.svg`, `terra-nature.svg` (112 x 112): the "How it feels" cards.
- `collection-icons/nimbus-fabric.svg`, `nimbus-chair.svg`, `nimbus-swatch.svg` and `terra-timber.svg`, `terra-weave.svg`, `terra-stone.svg` (40 x 40): the material notes.
- `collection-icons/promise-bespoke.svg`, `promise-craft.svg`, `promise-delivery.svg` (40 x 40): the promise strip both pages share.

## Free games covers (23 December 2026)

Cropped from the owner's own artwork for the free games on `maplefurnishers.com/playground` (`apps/playground/public/art` in the main site's repository) to 4:5 and saved as WebP. They are the games' covers, not product photographs; staff can replace each one in the section builder ("Free Games").

| Local file | Original |
| --- | --- |
| `home/games-cake.webp` | `cover-cake.webp` |
| `home/games-workshop.webp` | `ws-wide.webp` |
| `home/games-santa.webp` | `cover-santa.webp` |
| `home/games-space.webp` | `space-wide.webp` |
