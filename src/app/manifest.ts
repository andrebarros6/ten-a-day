import type { MetadataRoute } from "next";
import { meta } from "@/lib/content";
import { m } from "@/lib/labels";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: meta.name + " · Ten a Day",
    short_name: meta.name,
    description: m.masthead.sub,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f2f5fb",
    theme_color: "#0d1b3d",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
