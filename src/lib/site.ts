/** Public address of this deployment, without a trailing slash. Empty means "use the page's own origin". */
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/+$/, "");

/** The production address: canonical links, the sitemap and share images always point here. */
export const SITE_URL = APP_URL || "https://uberman.barrosbuilds.com";

export const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/andrebarros6/ten-a-day";

/**
 * The body plan launches on 17 December 2026 (spec.md). Until then Eat is left out of the
 * navigation and kept out of search indexes; /eat/ itself works for testing. Set to true on
 * launch day.
 */
export const EAT_LIVE = false;
