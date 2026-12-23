/** The free games live on the company's main site, not in the shop (owner, 23 Dec 2026). */
const playground = "https://maplefurnishers.com/playground";
/** Says in the main site's visitor figures that someone came from the shop's homepage. No `via`: that marks a person's own referral. */
const source = "utm_source=maplefurnishers-shop&utm_medium=home";

/** The address of one game ("cake"), or of all of them. */
export const gamesLink = (game?: string) => `${playground}${game ? `/${game}` : ""}?${source}`;
