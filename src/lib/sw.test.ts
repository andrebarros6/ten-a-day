import { describe, expect, it } from "vitest";
import { publicPaths } from "./pages";
import { assetRefs, EXTRAS, serviceWorker } from "./sw";

describe("assetRefs", () => {
  it("finds scripts, styles and fonts in a page or stylesheet, once each", () => {
    const html = `<link rel="stylesheet" href="/_next/static/immutable/chunks/39gv.css"/>
      <script src="/_next/static/chunks/0cz1.js" async></script><script src="/_next/static/chunks/0cz1.js"></script>
      <script>self.__next_f.push([1,"\\"/_next/static/chunks/abc.js\\""])</script>`;
    expect(assetRefs(html)).toEqual(["/_next/static/immutable/chunks/39gv.css", "/_next/static/chunks/0cz1.js", "/_next/static/chunks/abc.js"]);
    expect(assetRefs("@font-face{src:url(/_next/static/media/plex.p.woff2) format('woff2')}")).toEqual(["/_next/static/media/plex.p.woff2"]);
  });

  it("drops query strings and finds nothing in plain text", () => {
    expect(assetRefs('src="/_next/static/chunks/a.js?dpl=123"')).toEqual(["/_next/static/chunks/a.js"]);
    expect(assetRefs("no assets here")).toEqual([]);
  });
});

describe("serviceWorker", () => {
  const urls = [...publicPaths(), ...EXTRAS];
  const sw = serviceWorker("abc123", urls);

  it("is valid JavaScript", () => {
    expect(() => new Function(sw)).not.toThrow();
  });

  it("names its copy after the version and lists every page", () => {
    expect(sw).toContain('const CACHE = "uberman-abc123"');
    expect(sw).toContain('"/eat/"');
    expect(sw).toContain('"/protocol/water/"');
    expect(sw).toContain('"/manifest.webmanifest"');
  });

  it("finds assets with the same pattern as assetRefs", () => {
    const refs = new Function(sw.match(/const refs = .*;/)![0] + " return refs;")() as (t: string) => string[];
    const css = "url(/_next/static/media/x.woff2) /_next/static/chunks/y.js";
    expect(refs(css)).toEqual(assetRefs(css));
  });

  it("leaves analytics and other sites to the network", () => {
    expect(sw).toContain('url.pathname.startsWith("/_vercel/")');
    expect(sw).toContain("url.origin !== self.location.origin");
  });
});
