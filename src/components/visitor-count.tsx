"use client";

import { Analytics } from "@vercel/analytics/next";

/**
 * Cookieless page view counts (Vercel Web Analytics). Only the page path is sent:
 * the query string is dropped so share codes (`?ref=`) never leave the device.
 * Nothing from local storage is ever passed to it.
 */
export function VisitorCount() {
  return (
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url);
        return { ...event, url: url.origin + url.pathname };
      }}
    />
  );
}
