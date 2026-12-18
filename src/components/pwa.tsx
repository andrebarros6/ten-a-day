"use client";

/* The installable app: registers the service worker built by scripts/build-sw.mjs, and shows
   Today's install hint. */

import { useEffect, useState } from "react";
import { INSTALL_KEY, installMode, isIOS, type InstallMode } from "@/lib/install";
import { m } from "@/lib/labels";
import { Button } from "./ui/button";

/** Chrome and Edge's install prompt, kept until the person presses Install. */
type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function RegisterSW() {
  useEffect(() => {
    // Only built sites have /sw.js; in development there is nothing to register.
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

function readDismissed(): boolean {
  try {
    return localStorage.getItem(INSTALL_KEY) === "1";
  } catch {
    return false;
  }
}

export function InstallHint() {
  const I = m.install;
  const [mode, setMode] = useState<InstallMode>("none");
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    const base = { standalone, dismissed: readDismissed(), ios: isIOS(navigator.userAgent, navigator.platform, navigator.maxTouchPoints) };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the device once, after hydration
    setMode(installMode({ ...base, canPrompt: false }));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as PromptEvent);
      setMode(installMode({ ...base, canPrompt: true }));
    };
    const onInstalled = () => setMode("none");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (mode === "none") return null;

  const dismiss = () => {
    try {
      localStorage.setItem(INSTALL_KEY, "1");
    } catch {}
    setMode("none");
  };
  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null);
    if (outcome === "accepted") setMode("none");
  };

  return (
    <div className="grid gap-2.5 rounded-card border border-line bg-surface px-4 py-3.5" data-testid="install-hint">
      <span className="label">{I.label}</span>
      <p className="text-body-sm">{I.body}</p>
      {mode === "ios" && (
        <>
          <p className="text-body-sm">{I.iosSteps}</p>
          <p className="note leading-normal">{I.iosData}</p>
        </>
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        {mode === "prompt" && (
          <Button type="button" onClick={install}>
            {I.button}
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={dismiss}>
          {I.dismiss}
        </Button>
      </div>
    </div>
  );
}
