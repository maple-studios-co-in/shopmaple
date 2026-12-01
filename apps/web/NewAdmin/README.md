# NewAdmin: Maple Studio, the new admin

The owner's brief (28 Nov 2026): a new admin like Odoo's website builder, but for an online store only. Maple is the only theme, and the setup asks for a colour palette. Someone with no technical knowledge should be able to build the store with it. This stage is the frontend only; the backend and the real product data come later.

It runs at **`/newadmin`**, with a full-screen preview of the saved store at **`/newadmin/preview`** (`?page=<id>` opens one of its pages).

## Independent by design

The owner asked (30 Nov 2026) for the new admin to be a fresh page on its own address, absolutely independent. The store and the old admin at `/admin` must stay exactly as they are.

- **Everything lives in this folder.** Outside it there are only:
  - the entry files Next.js requires in `pages/`: `_app.tsx`, `_document.tsx`, `newadmin/index.tsx` and `newadmin/preview.tsx`;
  - one small test entry, `test/newadmin.test.tsx`, so the app's own `npm test` (and CI) runs these tests.

  No existing file in the repository changed.
- **Its own page, not the store's.** Every page in `app/` renders inside `app/layout.tsx`: the store's layout, with its header, footer, cart, about thirty stylesheets and its content request. The store's layout steps aside only for the addresses it knows, such as `/admin`, so a page at `/newadmin` in `app/` would have needed a change to the store's files.

  Next.js runs the older `pages/` router side by side with `app/` (supported in Next.js 16, see `node_modules/next/dist/docs/01-app/02-guides/migrating/app-router-migration.md`), and a page there has its own document. `/newadmin` loads none of the store's code, styles or data, and the store and `/admin` load none of the new admin's. `/newadmin` wins over the store's `app/[slug]` pages because a fixed address always beats a pattern. An unknown address still answers the store's 404 page.
- **Its own copies, edited here from now on.**
  - The shadcn/ui components it uses (`components/ui`) and the `cn` helper (`lib/cn.ts`).
  - Its root element (`components/root.tsx`, class `.new-admin`).
  - Its stylesheet (`styles/new-admin.css`): the Tailwind theme, the admin tokens and the scoped base, copied on 30 Nov 2026 from `styles/tailwind.css` and `styles/admin.css` and scoped to `.new-admin`.

  The old admin's files can change, or be removed with the old admin, without touching the new admin.
- **Guarded by a test.** `test/independence.test.ts` fails if a file here imports anything from the rest of the app, if anything there (other than the entries above) imports this folder, or if an import's letter case differs from the file's. Windows forgives the last one, but the Linux server that builds a release does not.
- **Staff-page headers, set by its own routes.** `/admin` gets `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow` from `next.config.ts` and `proxy.ts`. The new admin leaves those files alone, so its pages set the same headers themselves (`lib/route.ts`) and carry a `noindex` meta tag.
- **Shared on purpose.**
  - The npm packages already in `apps/web/package.json`; nothing was added.
  - Public files by address: Maple's photos under `/media/...` for the sample products, and the licensed display font at `/fonts/licensed/` (served by the server, as for the old admin).
  - The web app's build and deploy: merging to `main` and deploying as usual serves `/newadmin`, with no new server, port or setting.

## What was studied in Odoo

The study used Odoo 20.0+e (maple1.odoo.com, the owner's trial), read-only. Nothing was saved, installed or created there.

- **Setup.** Odoo asks "I want *a website / an eCommerce / a blog / an event website / an elearning platform* for my *[industry]*". It then asks for the positioning, a palette (it can read colours from a logo), a theme, and pages and features.
- **Editor layout.** The site sits in an iframe with a 288 px sidebar. The sidebar has Blocks, Style and Theme tabs, with Mobile Preview, Discard and Save at the top, and Undo and Redo.
- **Blocks.** 180+ snippets are sorted into categories: Intro (27), Columns (11), Content (58), Images (20), People (16), Text (14), Contact & Forms (22), Social (4) and eCommerce (14), plus inner-content pieces. Each layout is a separate snippet.
- **Section style.** Grid or column layout, padding, background colour, image or video, shape, height, content width, and hiding on desktop or mobile. Columns also get border, corners, shadow and animation.
- **Theme.** Five theme colours with five "colour combinations" and 54 preset palettes (unnamed swatches). Heading, paragraph and button fonts and sizes, button style, link style, input fields, page layout (full, boxed, framed, postcard), header and footer, and code injection.
- **Site menu.** Homepage, Menu Editor, Pages, System Pages, Properties, Optimize SEO, HTML/CSS Editor.
- **New menu.** Page, Blog Post, Event, Forum, Job Position, Product, Course, Live Chat, Appointment.

## What Maple Studio has

- **Setup in three steps, with the store taking shape beside them.**
  1. The store's name, a line about it, and an optional logo.
  2. Colours: 24 named palettes in six moods, three palettes made from the logo, or the owner's own five colours, all with a readability check.
  3. Pages (About us, Lookbook, Stores, FAQ, Shipping & returns, Contact) and extras (announcement bar, email sign-up, WhatsApp button).

  Home, Shop and the product page are always created. The website type (an online store) and the theme (Maple) are fixed.
- **Editor.** The page in the middle, with Add, Edit, Layers, Theme and Pages in the sidebar. Computer, tablet and phone views; Undo and Redo; Preview; Publish; version history.
- **21 kinds of section with 56 layouts:**
  - hero, slideshow, products (grid, carousel, with a photo), featured product, categories (tiles, round, mixed sizes)
  - offers (banner, two offers, countdown, slim strip with a code), photo and text, features (icons, cards, numbers), steps or timeline, text (centred, two columns, quote)
  - gallery (grid, mosaic, Instagram), video, reviews (cards, one at a time, wall), email sign-up, contact, stores, questions, call to action, space or line
  - the shop page (filters on the side or on top) and the product page (photos beside the details, or large photos first)
- **Editing on the page.** Click words to type over them. Each selected section has a toolbar to drag, move up or down, copy, save for reuse, or remove. "Add section" sits between any two sections, and a section can be dragged in from the panel. Pictures change through the picker, or by dropping a photo from the computer onto them.
- **Settings for a section.**
  - Its layout, previewed with its own words.
  - Every word, picture, link and list in it.
  - Its background: one of the palette's five surfaces.
  - Space above and below, width and alignment.
  - How it appears on scroll, and whether it shows on phones and computers.
  - A name and a link anchor.
- **Theme.** Colours, font pairs (or separate heading and text fonts), button style and shape, corners, spacing and page width. Also the header (three layouts, sticky, icons, announcement bar), the footer, store details, logo and the WhatsApp button.
- **Pages.** Add a page from a template. Open page settings: name, address, Google title and description with a preview, menu, hidden. Make a copy, make it the homepage, or delete it. A menu editor handles drop-downs.
- **Preview.** The whole store is clickable. Menu links work, collections open the shop filtered, and product cards open the product page. The cart and wishlist give sample answers.

## Stack and why

The builder uses the web app's own stack and adds no dependencies (the npm registry is blocked on the machine it was built on, and the admin already uses these).

- **Next.js 16 and React 19**, inside the existing web app: one build and one deploy for the store, the old admin and the new admin. The pages router gives the new admin its own document (above).
- **Tailwind 4 container queries (`@container`, `@3xl:`).** Sections respond to the site's own width, not the browser window, so the phone and tablet views are true previews without an iframe. The computer view is drawn at 1280 px and scaled to fit, so a small laptop still shows the desktop layout. Tokens are CSS variables set inline: `--site-*` for the palette, fonts, corners and spacing, and `--s-*` for a section's surface.
- **shadcn/ui** (radix) for the controls; **dnd-kit** for keyboard-accessible reordering; native drag and drop from the panel to the page.
- **One JSON site document validated with zod** (`lib/model.ts`). It can be saved, versioned and sent to an API as it is.
- **A reducer with history** (`lib/editor-state.ts`) for Undo and Redo. Typing in one place counts as one step, and history keeps 100 steps.
- **Persistence behind a small interface** (`lib/persistence.ts`). The draft and 20 published versions live in localStorage, and uploads in IndexedDB (`lib/media.ts`). The backend replaces these without touching the editor.

## Where things are

- `lib/`: the colour maths, palettes and fonts. Also the model, the section library (`blocks.ts`, data only), setup, editor state, persistence and media. Then the sample catalogue, the built-in media library, the route helpers (`route.ts`) and `cn.ts`.
- `components/render/`: how sections, the header and the footer draw. The same components are meant to draw the live store later.
- `components/editor/`: canvas, panels, settings controls, media picker, palette picker, preview and checklist.
- `components/onboarding.tsx`, `components/app.tsx` (the builder and the preview), `components/root.tsx` and `components/ui/`.
- `styles/new-admin.css`: the new admin's only stylesheet.
- `test/`: colours, the site model and setup, editor state, persistence, the setup and editor flows, the routes, and independence.

## Run and test

From `apps/web`:

- `npm run dev`, then open `http://127.0.0.1:3000/newadmin`.
- `npm test` runs these tests with the rest, through `test/newadmin.test.tsx`. To run only the new admin's tests:
  `npx tsx --tsconfig test/tsconfig.json --import ./test/support/dom-globals.ts --test test/newadmin.test.tsx`
- To start the setup again in a browser that has a store, use ⋯ (More) → "Start over with the setup", or a private window.

## For now (frontend only)

- **The work stays in one browser.** The store lives in the browser that built it, under the `maple-site-builder:` keys in localStorage and the `maple-site-builder-media` IndexedDB database. Another browser or computer starts empty, and clearing site data loses the draft (published versions are in the same storage).
- **Sample products.** Names, categories, descriptions and photos are Maple's own (from `apps/api/data/preview-catalog.json`). Prices, ratings and badges are made up. The cart, wishlist, sign-up and contact forms answer "sample".
- **Publish does not go online yet.** It keeps a numbered version in this browser.
- **Google fonts.** Fonts other than Maple's own and the system fonts load from Google Fonts when chosen. Self-host them before the builder's pages go live.
- **No sign-in yet.** Anyone who knows the address can open the builder. It reads and writes nothing on the server, only that visitor's own browser storage. It should sit behind the admin sign-in once it talks to the API.

## Backend hand-off

- **Draft:** `GET /api/admin/site/draft` and `PUT /api/admin/site/draft`. The body is the `SiteDoc`, validated by the same schema, with a version number for conflicts.
- **Publishing:** `POST /api/admin/site/publish` and `GET /api/admin/site/versions`.
- **Images:** uploads go through the existing media endpoint and are stored as `/media/uploads/<hash>.webp` instead of `upload:<id>`.
- **Products:** a `Catalog` from the product API replaces `sampleCatalog` (`productsFor` and the collection list).
- **Sign-in:** check the admin session in the routes' `getServerSideProps` and send visitors without one to the sign-in page.
- **The live store:** a storefront route that draws the published `SiteDoc` with `components/render`.

## Moving into app/ later

When the old admin is retired, the store's layout can move into a route group, for example `app/(store)/layout.tsx`. The new admin can then have a root layout of its own in `app/`. Only the four entry files in `pages/` would change; everything in this folder stays as it is.
