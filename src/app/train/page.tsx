import type { Metadata } from "next";
import { TrainView } from "@/components/train";
import { m } from "@/lib/labels";

export const metadata: Metadata = { title: m.train.title, description: m.train.intro, alternates: { canonical: "/train/" } };

export default function TrainPage() {
  return (
    <section className="panel">
      <div className="grid gap-1.5">
        <h1 className="text-title font-bold">{m.train.title}</h1>
        <p className="max-w-[60ch] text-muted">{m.train.intro}</p>
      </div>
      <TrainView />
    </section>
  );
}
