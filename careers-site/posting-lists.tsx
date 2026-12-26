"use client";

import Link from "next/link";
import { useApplied } from "./applied";
import { Tags } from "./pieces";
import { opened } from "./search-parts";
import type { Job } from "./types";

/** A few postings as cards, without a search ("More jobs in Toronto"). */
export function PostingCards({ jobs }: { jobs: Job[] }) {
  const { applied } = useApplied();
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {jobs
        .filter((job) => !applied.has(job.id))
        .flatMap((job) => job.places.map((place) => ({ job, place })))
        .map(({ job, place }) => (
          <li
            key={place.posting + place.full}
            className="relative flex flex-col rounded-site-lg bg-white p-6 shadow-site-card ring-1 ring-site-line/70 transition-shadow focus-within:shadow-site-lift hover:shadow-site-lift"
          >
            <div className="flex flex-wrap gap-2">
              <Tags of={[job.workplace, job.hours]} />
            </div>
            <h3 className="mt-4 font-semibold text-lg text-site-ink">
              <Link href={place.path} className="after:absolute after:inset-0">
                {job.title}
              </Link>
            </h3>
            {job.client ? <p className="mt-1 text-site-body text-site-md">{job.client}</p> : null}
            <p className="mt-1 text-site-md text-site-mute">{place.full}</p>
            <div className="mt-auto flex flex-wrap justify-between gap-x-4 gap-y-1 pt-5 text-sm">
              <span className="font-semibold text-site-ink tabular-nums">
                {job.pay ?? "Pay discussed on the call"}
              </span>
              {job.opened ? (
                <span className="text-site-mute">Opened {opened(job.opened)}</span>
              ) : null}
            </div>
          </li>
        ))}
    </ul>
  );
}

/** Places named in full, each with its number of postings, less the jobs they applied for. */
export function PlaceLinks({ items }: { items: { full: string; path: string; jobs: Job[] }[] }) {
  const { applied } = useApplied();
  const shown = items
    .map((i) => ({
      ...i,
      count: i.jobs.reduce((n, j) => n + (applied.has(j.id) ? 0 : j.places.length), 0),
    }))
    .filter((i) => i.count > 0);
  if (!shown.length)
    return (
      <p className="text-site-body">
        No other open jobs right now. New ones show here as soon as they open.
      </p>
    );
  return (
    <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
      {shown.map((i) => (
        <li key={i.path} className="border-site-line border-b">
          <Link
            href={i.path}
            prefetch={false}
            className="flex items-baseline justify-between gap-3 py-3 font-medium text-site-ink hover:underline"
          >
            {i.full}
            <span className="text-site-mute text-sm tabular-nums">
              {i.count}
              <span className="sr-only"> {i.count === 1 ? "posting" : "postings"}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
