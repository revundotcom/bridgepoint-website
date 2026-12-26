"use client";

import { useEffect } from "react";

/** The names Hyrstack knows for where someone came from, and the sites that mean them. */
const SOURCES: Record<string, string[]> = {
  linkedin: ["linkedin.com", "lnkd.in"],
  indeed: ["indeed.com", "indeed.ca"],
  google: ["google.com", "google.ca", "google.com.co"],
  facebook: ["facebook.com", "fb.com", "fb.me"],
  instagram: ["instagram.com"],
  x: ["x.com", "twitter.com", "t.co"],
  tiktok: ["tiktok.com"],
  whatsapp: ["whatsapp.com", "wa.me"],
  email: [],
  website: [],
};
const KEY = "careers-came-from";

function sourceOf(from: string | null, referrer: string) {
  const said = from?.trim().toLowerCase() ?? "";
  if (Object.hasOwn(SOURCES, said)) return said;
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase();
  } catch {
    return null;
  }
  return (
    Object.keys(SOURCES).find((key) =>
      SOURCES[key]?.some((h) => host === h || host.endsWith(`.${h}`)),
    ) ?? null
  );
}

/** A link's `?from=`, else the site before this one; kept for the tab only (no cookie). */
export function visitSource(): string | null {
  try {
    const held = window.sessionStorage.getItem(KEY);
    const from = new URLSearchParams(window.location.search).get("from");
    const now = sourceOf(from, held ? "" : document.referrer);
    if (now) window.sessionStorage.setItem(KEY, now);
    return now ?? held;
  } catch {
    return null;
  }
}

/** On every jobs page: notes where they came from before they move on to another. */
export function RememberSource() {
  useEffect(() => {
    visitSource();
  }, []);
  return null;
}
