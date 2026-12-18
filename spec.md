# Ten a Day: spec

What the product is and is not. Derived from `BRIEF.md` without rewording; the brief stays in the repo as the original handoff. Scope, behaviour rules and acceptance checks are in `prd.md`.

## Decisions 2026-10-11

These were agreed with the owner after the brief was written. Where they differ from the sections below, they win.

- **No backend.** No Supabase and no accounts. Ticks and times are stored in `localStorage` only.
- **Open source.** The code is public on GitHub under the MIT licence so anyone can run their own copy.
- **Static export.** The app builds to plain files that any static host can serve.
- **Privacy by construction.** Nothing a user enters leaves their device. Page views are counted with cookieless Vercel Web Analytics (path only, query string dropped); no logged data is ever sent.
- **Ask your AI (added 18 December 2026).** Under the plan, "Ask Claude" opens `claude.ai/new?q=…` with the plan's inputs, its working and the same plan at each step band, ready for the user's own question; "Copy for any AI" puts the same text on the clipboard. This is the one place data leaves the device, and only when the user presses it and only to their own account. Health answers, meals and weigh-ins are never in the text. Hidden when numbers are hidden (eating disorder answer). No in-app chat or server-side AI: that would need a backend and send health data to a third party the owner chose. A "what if you walked more" table under the plan shows the target at each step band.
- **Installable app (added 18 December 2026).** A service worker served at `/sw.js` (a static route, `src/lib/sw.ts`) saves every page on install, then the scripts, styles and fonts it finds in them (about 3 MB), so the app opens offline. Reading the pages rather than listing build files keeps it working with whatever names the host's build produces. Pages are fetched network first, so an online visit always shows the latest deploy; hashed `/_next/static/` files come from the copy first. No library. Today shows an install hint: the browser's own prompt on Android and desktop Chrome or Edge, and Share → Add to Home Screen on iPhone and iPad, with the warning that the home screen app there keeps its own data apart from Safari. "Not now" hides it for good, and it never shows once installed.

## Decisions 2026-10-21

- **Name and domain: Uberman, at `uberman.barrosbuilds.com`.** This is a deliberate exception to content rule 3. The owner chose the pun ("über", German for "over" or "super", close to "Huberman") knowing it sounds like the name and carries trademark risk. The product is "Uberman", with "Ten a Day: ten protocols a day to become über." as its tagline. The header and About page still say it is unofficial, and Huberman's and Bartlett's actual names stay out of the product name, logo and titles. If a rights holder objects, go back to "Ten a Day" at a neutral subdomain such as `tenaday.barrosbuilds.com`. Storage keys stay `tenaday.*` so saved data survives.
- **Superman palette and "10" mark.** Colours follow the owner's Superman theme (navy, red, yellow, blue); only the colours, never the trademarked shield. The "10" mark is the app icon and sits in the header above the streak. The token table below reflects this.
- **Host: Vercel**, serving the static export.

## Decisions 2026-12-14

- **Navigation: four sections, Today, Train, Eat and Protocols** (named to match the launch mockups). The sideways tab strip had grown to 14 tabs (15 with Eat). It becomes a bar of four: on phones, a solid floating pill above the bottom edge (navy fill, 1 px outline, no shadow or blur, a gap to each side and clear of the phone's home bar); on wider screens, tabs under the header. On phones the page keeps enough bottom space that the pill never covers the last item, and toasts appear above the pill. Protocols lists the ten protocols (with today's done markers), Supplements and About. Protocol pages keep their URLs (`/protocol/[slug]/`) and get a link back to Protocols plus previous and next links. Privacy, Terms and Source stay in the footer. Progress becomes the fifth section when it is built, and there is no room for more.
- **Body plan launch: 17 December 2026** (date shown on the launch mockups). In scope: the opening screen, body data, health check, body fat target, calorie and macro targets, the Eat tab with quick-add meals, the new navigation, and the mockup's Today design. Today shows the day's workout and food progress as cards inside the "Train early" and "Food and walking" rows, plus a readiness note from sleep at the top. The 2-week adjustment ships before 31 December, when the first users could need it. Progress comes after. The Terms page gets a line that calorie and training targets are general estimates, not medical or dietetic advice.
- **One design scale.** Type sizes, corners and widths come from the `@theme static` block in `src/app/globals.css`, next to the colours. Screens use the named sizes, not one-off values.

## Product

- **User:** someone who heard the episode and wants to actually do the ten things, daily, without re-listening to two hours of audio.
- **Core loop:** open the app, see today's ten in time order with clock times worked out from your own wake and bed times, tick them off, see the score and streak, share the result.
- **Second job:** show what the evidence really says for each protocol, including where it is thin or where the episode overstates a study. This honesty is a feature and must survive the rebuild.
- **Growth rule (standing requirement from the owner):** every product needs a strong reason for users to bring other users. Word of mouth is the main channel. See Sharing and referral.

## Content rules

These are not style preferences. Breaking them creates legal or trust problems.

1. **`content.json` is the source of truth.** Components render it. Do not paraphrase it again in code.
2. **All text is an original summary.** Never paste transcript text or book text into the app.
3. **The app is unofficial.** Say so in the header and on the About page. Do not use Huberman's or Bartlett's name in the product name, domain, logo or page titles, and do not use their photos. Naming them in descriptive copy ("the ten protocols Andrew Huberman set out on...") is fine.
4. **Keep every evidence rating, every `note` and every `caution`.** Several findings deliberately correct the episode (the red-light figure, Lovaza, the meditation and sleep claim, the squat study). Do not smooth these away.
5. **Supplements are reported, not recommended.** Keep the wording that this records what was said. Keep the vitamin D upper-limit warning and the alpha-GPC stroke finding visible, not collapsed.
6. **Not medical advice.** The disclaimer on the About page stays, and a short version should sit in the footer of every page.
7. **Left out on purpose:** peptides, GLP-1 microdosing, psychedelics. Do not add them.
8. Never stare-at-the-sun and cold-water cautions stay attached to their protocols.

## Design

Keep the prototype's look. The essentials:

- **One narrow column** (max about 780px), a four-section navigation bar (bottom on phones, top on wider screens; see Decisions 2026-12-14), no card grid.
- **The light rail:** the Today list hangs on a thin vertical bar whose colour runs from dawn orange through midday blue and dusk rose to night indigo. It encodes time of day; keep it as one continuous element, not a per-row accent.
- **Evidence pips:** three small squares, filled to show Strong (3), Moderate (2) or Early (1), always with the word beside them.
- Section labels are small uppercase monospace; times and doses are monospace with tabular figures.

Tokens (light / dark):

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F2F5FB` | `#0A1226` | page |
| `--surface` | `#FFFFFF` | `#111C36` | inputs, tool boxes |
| `--ink` | `#0D1B3D` | `#E8EEFB` | text |
| `--muted` | `#4A5878` | `#9EABC8` | secondary text |
| `--line` | `#D2DAE9` | `#24345A` | hairlines |
| `--accent` | `#C8201A` | `#FF6B5E` | links, active tab, cortisol curve |
| `--accent-soft` | `#FFF0B0` | `#3A3212` | "Now" chip, notes |
| `--done` | `#0B5CC4` | `#5AA0FF` | ticked, kept days |
| `--mel` | `#6A3FB5` | `#C0A3FF` | melatonin curve |
| `--sleep` | `#E3E8F5` | `#17213F` | sleep shading |
| `--dawn` `--noon` `--dusk` | `#F0A24F` `#86C3E8` `#D4728A` | same | rail |
| `--night` | `#2A2E6E` | `#4A50B0` | rail |

Fonts (Google Fonts): **Bricolage Grotesque** 500/700 for headings and numbers, **IBM Plex Sans** 400/500/600 for body, **IBM Plex Mono** 400/500 for labels and figures.

Dark mode follows the system setting by default, with an explicit override.
