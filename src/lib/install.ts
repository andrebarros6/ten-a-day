/* Which install hint Today shows. Android and desktop Chrome or Edge offer an install prompt
   the page can open ("prompt"); iPhone and iPad never do, so they get the Share-menu steps
   ("ios"). Nothing is shown once installed, after "Not now", or where neither applies. */

export const INSTALL_KEY = "tenaday.install.dismissed";

export type InstallMode = "none" | "prompt" | "ios";

export function installMode(o: { standalone: boolean; dismissed: boolean; canPrompt: boolean; ios: boolean }): InstallMode {
  if (o.standalone || o.dismissed) return "none";
  if (o.canPrompt) return "prompt";
  return o.ios ? "ios" : "none";
}

/** iPhone, iPod or iPad (iPadOS reports itself as a Mac, but with a touch screen). */
export function isIOS(ua: string, platform: string, touchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(ua) || (platform === "MacIntel" && touchPoints > 1);
}
