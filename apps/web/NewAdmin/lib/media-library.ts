/**
 * Pictures and films that come with the Maple theme, offered in the builder's media picker beside the owner's own
 * uploads. All are files in apps/web/public/media (see its PROVENANCE.md).
 */
export type LibraryItem = { src: string; alt: string; group: string; kind: "image" | "video"; poster?: string };

const img = (group: string, src: string, alt: string): LibraryItem => ({ src, alt, group, kind: "image" });

export const mediaLibrary: LibraryItem[] = [
  img("Rooms", "/media/home/hero-sofas.webp", "A living room with a deep sofa"),
  img("Rooms", "/media/home/hero-tables.webp", "A dining room set for a meal"),
  img("Rooms", "/media/home/hero-chairs.webp", "Accent chairs by a window"),
  img("Rooms", "/media/home/hero-beds.webp", "A calm bedroom"),
  img("Rooms", "/media/nimbus-collection/hero.webp", "The Nimbus collection in a bright room"),
  img("Rooms", "/media/terra-collection/hero.webp", "The Terra collection in a sunlit room"),
  img("Rooms", "/media/terra-collection/room-bedroom.webp", "A Terra bedroom"),
  img("Rooms", "/media/terra-collection/room-lobby.webp", "A Terra lounge"),
  img("Rooms", "/media/terra-collection/room-terrace.webp", "A Terra terrace"),
  img("Rooms", "/media/home/editorial-left.webp", "A styled corner with a chair"),
  img("Rooms", "/media/home/editorial-right.webp", "A styled table setting"),
  img("Rooms", "/media/home/nimbus-terra.webp", "Two collections side by side"),
  img("Categories", "/media/home/category-sofas.webp", "Sofas"),
  img("Categories", "/media/home/category-dinings.webp", "Dining tables"),
  img("Categories", "/media/home/category-accent-chair.webp", "Accent chairs"),
  img("Categories", "/media/home/category-beds.webp", "Beds"),
  img("Categories", "/media/home/category-center-tables.webp", "Centre tables"),
  img("Categories", "/media/home/category-dining-chair.webp", "Dining chairs"),
  img("Categories", "/media/nimbus-collection/sofas.webp", "Nimbus sofas"),
  img("Categories", "/media/nimbus-collection/tables.webp", "Nimbus tables"),
  img("Categories", "/media/nimbus-collection/beds.webp", "Nimbus beds"),
  img("Categories", "/media/nimbus-collection/accent-chairs.webp", "Nimbus accent chairs"),
  img("Categories", "/media/terra-collection/browse-lounge.webp", "Terra lounge furniture"),
  img("Categories", "/media/terra-collection/browse-tables.webp", "Terra tables"),
  img("Categories", "/media/terra-collection/browse-bedroom.webp", "Terra bedroom furniture"),
  img("Categories", "/media/terra-collection/browse-outdoor.webp", "Terra outdoor furniture"),
  img("Craft", "/media/our-story/chapter-1.webp", "The workshop's beginnings"),
  img("Craft", "/media/our-story/chapter-2.webp", "Hands at work on a frame"),
  img("Craft", "/media/our-story/chapter-3.webp", "Timber in the workshop"),
  img("Craft", "/media/our-story/chapter-4.webp", "Upholstery being fitted"),
  img("Craft", "/media/our-story/chapter-5.webp", "Finishing a piece"),
  img("Craft", "/media/our-story/chapter-6.webp", "A finished room"),
  img("Craft", "/media/our-story/chapter-7.webp", "The team today"),
  img("Craft", "/media/nimbus-collection/detail.webp", "Close-up of fabric and stitching"),
  img("Craft", "/media/terra-collection/detail.webp", "Close-up of wood grain"),
  img("Craft", "/media/contact/workshop.webp", "The workshop"),
  img("Craft", "/media/contact/studio.webp", "The studio"),
  ...["Db0xASVvZ0q", "Db5rgVGtmMw", "Dbk8qw9NZce", "Dbs8F-kPMTI", "Dc3owhDvg-V", "DcJDoY-vhPN", "DcLr1r5v9pa", "DcRFgiaTMpy", "Dc_I631PgbG", "DcdumzYvKgf", "DcjEBpHPhbh", "DcvqSvsNBKI"]
    .map((id) => img("Instagram", `/media/instagram/${id}.jpg`, "A customer's room on Instagram")),
  ...["mumbai", "delhi", "bengaluru", "hyderabad", "chennai", "kolkata", "jaipur", "gujarat"]
    .map((city) => img("Cities", `/media/cities/${city}.webp`, city.charAt(0).toUpperCase() + city.slice(1))),
  { src: "/media/nimbus-collection/opening.mp4", alt: "Nimbus collection film", group: "Films", kind: "video", poster: "/media/nimbus-collection/hero.webp" },
  { src: "/media/terra-collection/opening.mp4", alt: "Terra collection film", group: "Films", kind: "video", poster: "/media/terra-collection/hero.webp" },
];

export const instagramImages = mediaLibrary.filter((item) => item.group === "Instagram").map((item) => item.src);
