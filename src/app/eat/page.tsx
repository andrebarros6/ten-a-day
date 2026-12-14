import type { Metadata } from "next";
import { BodyView } from "@/components/body-plan";
import { m } from "@/lib/labels";

// Not linked from the navigation or indexed until the body plan launches (spec.md, 17 Dec 2026).
export const metadata: Metadata = { title: m.body.title, description: m.body.intro, robots: { index: false, follow: false } };

export default function EatPage() {
  return (
    <section className="panel">
      <BodyView />
    </section>
  );
}
