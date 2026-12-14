// Next.js 16 names static-export prefetch files by replacing "/" with "." in the segment path
// (out/terms/__next.terms.__PAGE__.txt). On Windows the path has "\" instead, so the files land
// in nested folders (out/terms/__next.terms/__PAGE__.txt), the browser's prefetches get 404s and
// client navigation can show an empty page. This moves them to the names the browser asks for.
// On Linux (Vercel) there is nothing to move.
import { readdir, rename, rm, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const OUT = new URL("../out/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

async function files(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await files(p)));
    else out.push(p);
  }
  return out;
}

async function walk(dir) {
  let moved = 0;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const p = join(dir, e.name);
    if (e.name.startsWith("__next.")) {
      for (const f of await files(p)) {
        const flat = e.name + "." + relative(p, f).split(sep).join(".");
        await rename(f, join(dir, flat));
        moved++;
      }
      await rm(p, { recursive: true, force: true });
    } else moved += await walk(p);
  }
  return moved;
}

if ((await stat(OUT).catch(() => null))?.isDirectory()) {
  const n = await walk(OUT);
  if (n) console.log(`flatten-segments: moved ${n} prefetch files`);
}
