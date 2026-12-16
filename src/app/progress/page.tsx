import type { Metadata } from "next";
import { ProgressView } from "@/components/progress";
import { m } from "@/lib/labels";

export const metadata: Metadata = { title: m.progress.title, description: m.progress.intro, alternates: { canonical: "/progress/" } };

export default function ProgressPage() {
  return (
    <section className="panel">
      <div className="grid gap-1.5">
        <h1 className="text-title font-bold">{m.progress.title}</h1>
        <p className="max-w-[60ch] text-muted">{m.progress.intro}</p>
      </div>
      <ProgressView />
    </section>
  );
}
