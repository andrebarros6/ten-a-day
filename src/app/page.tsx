import type { Metadata } from "next";
import { DayList, RhythmChart, ScoreBlock, ShareBlock, TimeInputs } from "@/components/today";
import { InstallHint } from "@/components/pwa";
import { ReadinessNote } from "@/components/today-cards";
import { meta } from "@/lib/content";
import { m } from "@/lib/labels";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function TodayPage() {
  return (
    <section className="panel">
      <h1 className="sr-only">
        {meta.name}: {m.nav.today}
      </h1>
      <TimeInputs />
      <RhythmChart />
      <div className="grid gap-4">
        <ReadinessNote />
        <DayList />
      </div>
      <ScoreBlock />
      <ShareBlock />
      <InstallHint />
      <p className="note">{m.today.saved}</p>
    </section>
  );
}
