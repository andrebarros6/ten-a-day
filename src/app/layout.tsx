import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import Link from "next/link";
import { Sections, Streak } from "@/components/chrome";
import { Logo } from "@/components/logo";
import { RegisterSW } from "@/components/pwa";
import { ThemeToggle } from "@/components/theme-toggle";
import { VisitorCount } from "@/components/visitor-count";
import { meta } from "@/lib/content";
import { m } from "@/lib/labels";
import { REPO_URL, SITE_URL } from "@/lib/site";
import { themeScript } from "@/lib/theme";
import "./globals.css";

// Fonts are downloaded at build time and served from this site, so visitors make no request to Google.
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["500", "700"] });
const plexSans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: meta.name + " · " + m.masthead.tagline, template: "%s · " + meta.name },
  description: m.masthead.sub,
  // The image comes from app/opengraph-image.png and is added to every page.
  openGraph: {
    type: "website",
    siteName: meta.name,
    title: meta.name + " · " + m.masthead.tagline,
    description: m.masthead.sub,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${plexSans.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <div className="page mx-auto max-w-page px-4.5 pt-5">
          <header className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <Link
                href="/"
                className="font-display text-display leading-[1.12] font-bold tracking-[-0.02em] text-ink no-underline"
              >
                {meta.name}
              </Link>
              <p className="mt-1 font-display text-tagline leading-snug font-medium text-ink">
                {m.masthead.tagline}
              </p>
              <p className="mt-1.5 max-w-[46ch] text-body-sm text-muted">{m.masthead.sub}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-3">
              <Logo className="size-[clamp(64px,16vw,96px)]" />
              <Streak />
            </div>
          </header>

          <Sections />

          <main>{children}</main>

          <footer className="mt-10 grid gap-3 border-t border-line pt-4">
            <p className="note max-w-read">{m.footer.disclaimer}</p>
            <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 text-sm">
              <span className="flex flex-wrap gap-x-4 gap-y-1">
                <Link href="/privacy/">{m.footer.privacy}</Link>
                <Link href="/terms/">{m.footer.terms}</Link>
                <a href={REPO_URL} target="_blank" rel="noopener">
                  {m.footer.source}
                </a>
              </span>
              <ThemeToggle />
            </div>
          </footer>
        </div>
        <VisitorCount />
        <RegisterSW />
      </body>
    </html>
  );
}
