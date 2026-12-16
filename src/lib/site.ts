/** Public address of this deployment, without a trailing slash. Empty means "use the page's own origin". */
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/+$/, "");

/** The production address: canonical links, the sitemap and share images always point here. */
export const SITE_URL = APP_URL || "https://uberman.barrosbuilds.com";

export const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/andrebarros6/ten-a-day";

/**
 * The body plan launched on 17 December 2026 (spec.md). When false, Eat is left out of the
 * navigation, the sitemap and search indexes, while /eat/ itself still works.
 */
export const EAT_LIVE = true;
