import { CAREERS_API_URL, client } from "./client";
import { type Board, type FeedRow, toBoard } from "./board";
import type { StandardField } from "./types";

/**
 * This company's open jobs and the application form, read from Hyrstack and kept for a minute. For the
 * server only: what the browser may have is what `toBoard` lets through.
 */
export type Careers = Board & { fields: StandardField[] };

const FRESH = 60_000;
let held: { careers: Careers; at: number } | null = null;
let asking: Promise<Careers> | null = null;
/** Until then Hyrstack is left alone after a failure: asked again in a while, not by every visitor. */
let waitUntil = 0;

async function ask(path: string) {
  const answer = await fetch(`${CAREERS_API_URL}/api/v1/${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!answer.ok) throw new Error(`Hyrstack answered ${answer.status} for ${path}`);
  return answer.json();
}

async function load(): Promise<Careers> {
  // `titles=all`: a job can be posted under several titles, each a posting of its own.
  const query = new URLSearchParams({ client_name: client.name, titles: "all" });
  const [feed, form] = await Promise.all([ask(`job-postings?${query}`), ask("application-form")]);
  return { ...toBoard((feed.data ?? []) as FeedRow[]), fields: form.fields as StandardField[] };
}

/** When Hyrstack cannot be read, the last good answer; null without one. Null is never "no jobs". */
export async function getCareers(): Promise<Careers | null> {
  if (held && Date.now() - held.at < FRESH) return held.careers;
  if (Date.now() < waitUntil) return held?.careers ?? null;
  asking ??= load().finally(() => {
    asking = null;
  });
  try {
    held = { careers: await asking, at: Date.now() };
  } catch (error) {
    console.error("[careers] the jobs could not be read", error);
    waitUntil = Date.now() + 10_000;
  }
  return held?.careers ?? null;
}

/** For a page about one job or place: failing keeps search engines from taking it as gone. */
export async function requireCareers() {
  const careers = await getCareers();
  if (!careers) throw new Error("The jobs could not be read");
  return careers;
}

export const keyOf = (raw: string) => {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
};
