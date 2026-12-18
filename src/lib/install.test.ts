import { describe, expect, it } from "vitest";
import { installMode, isIOS } from "./install";

const base = { standalone: false, dismissed: false, canPrompt: false, ios: false };

describe("installMode", () => {
  it("offers the browser's install prompt when there is one", () => {
    expect(installMode({ ...base, canPrompt: true })).toBe("prompt");
  });

  it("gives the Share-menu steps on iPhone and iPad", () => {
    expect(installMode({ ...base, ios: true })).toBe("ios");
  });

  it("shows nothing once installed, after Not now, or where neither applies", () => {
    expect(installMode({ ...base, canPrompt: true, standalone: true })).toBe("none");
    expect(installMode({ ...base, ios: true, dismissed: true })).toBe("none");
    expect(installMode(base)).toBe("none");
  });
});

describe("isIOS", () => {
  it("knows an iPhone and an iPad that reports itself as a Mac", () => {
    expect(isIOS("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", "iPhone", 5)).toBe(true);
    expect(isIOS("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 5)).toBe(true);
  });

  it("does not take a Mac or an Android phone for one", () => {
    expect(isIOS("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 0)).toBe(false);
    expect(isIOS("Mozilla/5.0 (Linux; Android 15; Pixel 9)", "Linux armv8l", 5)).toBe(false);
  });
});
