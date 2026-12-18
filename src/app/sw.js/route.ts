import { publicPaths } from "@/lib/pages";
import { EXTRAS, serviceWorker } from "@/lib/sw";

export const dynamic = "force-static";

/* Each deploy gets its own version, so browsers pick up the new worker and drop the old copy. */
const VERSION = (process.env.VERCEL_GIT_COMMIT_SHA ?? Date.now().toString(36)).slice(0, 12);

export function GET() {
  return new Response(serviceWorker(VERSION, [...publicPaths(), ...EXTRAS]), {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
