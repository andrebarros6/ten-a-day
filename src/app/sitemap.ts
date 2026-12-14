import type { MetadataRoute } from "next";
import { publicPaths } from "@/lib/pages";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths().map((path) => ({ url: SITE_URL + path }));
}
