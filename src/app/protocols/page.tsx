import type { Metadata } from "next";
import Link from "next/link";
import { DoneMark } from "@/components/chrome";
import { EvidencePips, PageHead } from "@/components/protocol-parts";
import { protocols } from "@/lib/content";
import { m } from "@/lib/labels";

const H = m.hub;

export const metadata: Metadata = { title: H.num, description: H.lede, alternates: { canonical: "/protocols/" } };

export default function ProtocolsPage() {
  return (
    <section className="panel">
      <PageHead num={H.num} title={H.title} lede={H.lede} />
      <ol className="border-t border-line">
        {protocols.map((p) => (
          <li key={p.slug} className="border-b border-line">
            <Link href={"/protocol/" + p.slug + "/"} className="flex items-center gap-3.5 py-3 text-ink no-underline hover:text-accent">
              <span className="mono w-6 shrink-0 text-note text-muted">{(p.number < 10 ? "0" : "") + p.number}</span>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="font-display text-h3 leading-tight font-bold">{p.name}</span>
                <span className="text-muted">
                  <EvidencePips level={p.evidenceLevel} />
                </span>
              </span>
              <DoneMark n={p.number} />
            </Link>
          </li>
        ))}
      </ol>
      <div className="grid gap-2">
        <span className="label">{H.more}</span>
        <ul className="border-t border-line">
          {(
            [
              ["/supplements/", m.nav.supplements, H.supplements],
              ["/about/", m.nav.about, H.about],
            ] as const
          ).map(([href, label, hint]) => (
            <li key={href} className="border-b border-line">
              <Link href={href} className="grid gap-0.5 py-3 text-ink no-underline hover:text-accent">
                <span className="font-display text-h3 font-bold">{label}</span>
                <span className="text-note text-muted">{hint}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
