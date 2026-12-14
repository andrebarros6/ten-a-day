import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

// Everyone may crawl, AI crawlers included (decided 14 December 2026). Pages kept out of
// search, like /eat/ before launch, say so with a noindex tag, which crawlers must be able to read.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: SITE_URL + "/sitemap.xml" };
}
