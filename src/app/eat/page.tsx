import type { Metadata } from "next";
import { BodyView } from "@/components/body-plan";
import { m } from "@/lib/labels";
import { EAT_LIVE } from "@/lib/site";

// Not linked from the navigation or indexed until the body plan launches (EAT_LIVE).
export const metadata: Metadata = {
  title: m.body.title,
  description: m.body.intro,
  alternates: { canonical: "/eat/" },
  ...(EAT_LIVE ? {} : { robots: { index: false, follow: false } }),
};

export default function EatPage() {
  return (
    <section className="panel">
      <BodyView />
    </section>
  );
}
