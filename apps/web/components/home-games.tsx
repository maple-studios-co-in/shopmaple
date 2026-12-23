import { ContentImage as Image } from "@/components/content-image";
import { gamesLink } from "@/lib/games-link";
import type { ResolvedHomeDetails } from "@/lib/home-details-defaults";

const newTab = <span className="sr-only"> (opens in a new tab)</span>;
/** Games open beside the shop, so a visitor's place and bag are still there when they come back. */
const beside = { target: "_blank", rel: "noopener" } as const;

/**
 * "Free games" (owner, 23 Dec 2026): a heading, one button to all the games and a cover for each one staff show. The
 * covers are decoration: each link is named by the game's name and line beneath it.
 */
export function HomeGames({ content }: { content: ResolvedHomeDetails["games"] }) {
  const cards = content.cards.filter((card) => card.enabled);
  return (
    <section className="home-games home-container" aria-label={content.heading} data-games>
      <header data-games-header>
        <div>
          {content.eyebrow.trim() && <p data-games-eyebrow>{content.eyebrow}</p>}
          <h2>{content.heading}</h2>
          <p data-games-lede>{content.lede}</p>
        </div>
        <a href={gamesLink()} {...beside} data-games-cta data-fill-button><span>{content.cta}</span>{newTab}</a>
      </header>
      {cards.length > 0 && (
        <ul data-games-list>
          {cards.map((card) => (
            <li key={card.key}>
              <a href={gamesLink(card.game)} {...beside} data-game-card>
                <span data-game-cover>
                  <Image src={card.image} alt="" data-picture-target={`games:${card.key}`} fill sizes="(max-width:749px) 66vw, (min-width:1440px) 440px, 25vw" />
                </span>
                <h3>{card.title}</h3>
                <p data-game-line>{card.line}{newTab}</p>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
