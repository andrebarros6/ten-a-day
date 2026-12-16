import { meta, protocols } from "@/lib/content";
import { m } from "@/lib/labels";
import { EAT_LIVE, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/* A plain summary of the site for AI tools (the llms.txt proposal), built from the same content as the pages. */
export function GET() {
  const lines = [
    `# ${meta.name}`,
    "",
    `> ${m.masthead.tagline} ${m.masthead.sub}`,
    "",
    "Everything is stored in the visitor's browser; there are no accounts. Not medical advice.",
    "",
    "## The ten protocols",
    "",
    ...protocols.map((p) => `- [${p.number}. ${p.name}](${SITE_URL}/protocol/${p.slug}/): ${p.summary}`),
    "",
    "## More",
    "",
    `- [Today](${SITE_URL}/): the daily checklist, timed from your wake and bed times`,
    `- [Workouts](${SITE_URL}/train/): a training plan and session log`,
    ...(EAT_LIVE ? [`- [Eat](${SITE_URL}/eat/): calorie and protein targets from your body and goal, and a simple meal log`] : []),
    `- [Progress](${SITE_URL}/progress/): weight and waist trends, body fat against its target, and strength per main lift`,
    `- [${m.supplements.title}](${SITE_URL}/supplements/): ${m.supplements.lede}`,
    `- [${m.about.title}](${SITE_URL}/about/): sources and evidence ratings`,
    `- [Privacy](${SITE_URL}/privacy/) and [Terms](${SITE_URL}/terms/)`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
