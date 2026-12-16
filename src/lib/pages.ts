import { protocols } from "./content";
import { EAT_LIVE } from "./site";

/** Every public page, for the sitemap. /eat/ joins on launch day (EAT_LIVE). */
export function publicPaths(): string[] {
  return [
    "/",
    "/train/",
    ...(EAT_LIVE ? ["/eat/"] : []),
    "/progress/",
    "/protocols/",
    ...protocols.map((p) => "/protocol/" + p.slug + "/"),
    "/supplements/",
    "/about/",
    "/privacy/",
    "/terms/",
  ];
}
