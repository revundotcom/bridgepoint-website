import type { Metadata } from "next";
import { toAreas } from "./board";
import { CAREERS_API_URL, client } from "./client";
import { getCareers, keyOf, requireCareers } from "./feed";
import { inSentence } from "./types";

/** What the pages under /careers look up, and what each tells search engines. */

export async function findPosting(slug: string) {
  const careers = await requireCareers();
  const posting = careers.postings.get(keyOf(slug));
  return posting ? { careers, posting } : null;
}

/** Where a job is now, for the address of a title it is no longer posted under; null when it is gone. */
export async function movedTo(slug: string): Promise<string | null> {
  const { postings } = await requireCareers();
  try {
    const query = new URLSearchParams({ client_name: client.name });
    const answer = await fetch(
      `${CAREERS_API_URL}/api/v1/job-postings/${encodeURIComponent(keyOf(slug))}?${query}`,
      { cache: "no-store", signal: AbortSignal.timeout(5_000) },
    );
    if (!answer.ok) return null;
    // Only to a job open here: Hyrstack also answers for closed ones.
    const now = (await answer.json()).data?.slug;
    return now && now !== keyOf(slug) ? (postings.get(now)?.place.path ?? null) : null;
  } catch {
    return null;
  }
}

/** How a page looks when its link is shared. */
const shared = (title: string, description: string, path: string): Metadata => {
  const images = [client.url + client.shareImage];
  return {
    openGraph: { type: "website", siteName: client.name, title, description, url: client.url + path, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
};

export async function findArea(areaSlug: string) {
  const { jobs } = await requireCareers();
  return toAreas(jobs).find((a) => a.slug === areaSlug) ?? null;
}

export async function postingMetadata(slug: string): Promise<Metadata> {
  const found = await findPosting(slug);
  if (!found) return { title: "Job not found", robots: { index: false, follow: false } };
  const { job, place, mainPath } = found.posting;
  const title = `${job.title} in ${place.city || inSentence(place.country) || "any place"}`;
  const description = [job.title, job.client, place.full, job.hours].filter(Boolean).join(" · ");
  return {
    title,
    description,
    alternates: { canonical: client.url + mainPath },
    ...shared(title, description, place.path),
  };
}

export async function placeMetadata(areaSlug: string, citySlug?: string): Promise<Metadata> {
  const area = await findArea(areaSlug);
  const city = citySlug ? area?.cities.find((c) => c.slug === citySlug) : undefined;
  if (!area || (citySlug && !city))
    return { title: "Jobs", robots: { index: false, follow: false } };
  const title = city ? `Jobs in ${city.name}, ${area.name}` : `Jobs in ${inSentence(area.name)}`;
  const description = `Open jobs at ${client.name} in ${city ? city.full : inSentence(area.name)}.`;
  return {
    title,
    description,
    alternates: { canonical: client.url + (city ?? area).path },
    ...shared(title, description, (city ?? area).path),
  };
}

/**
 * For the site map: the pages Google should list (`forGoogle`). Null
 * when the jobs could not be read, so that answer is not kept.
 */
export async function careersPaths(): Promise<string[] | null> {
  const careers = await getCareers();
  if (!careers) return null;
  return [
    ...Array.from(careers.postings.values())
      .filter((p) => p.forGoogle)
      .map((p) => p.place.path),
    ...toAreas(careers.jobs).flatMap((a) => [a.path, ...a.cities.map((c) => c.path)]),
  ];
}
