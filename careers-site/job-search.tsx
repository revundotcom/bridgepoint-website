"use client";

import { ChevronDown, MapPin, Play, X } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useId, useState } from "react";
import { useApplied } from "./applied";
import {
  choices,
  type Filters,
  groupPlaces,
  isFiltered,
  noFilters,
  type PlaceGroup,
  postedOptions,
  type Result,
  search,
  videosOf,
  writeFilters,
} from "./filters";
import { flagCode } from "./flags";
import { JobVideos } from "./job-videos";
import { Press, Tags } from "./pieces";
import { FilterFields, opened, SearchBoxes, useFilters } from "./search-parts";
import { countPostings, inSentence, type Job, plural } from "./types";

/* ---------- pieces ---------- */

const PAGE = 12;
const PLACE_ROWS = 30;

function Chip({ children, onRemove }: { children: ReactNode; onRemove: () => void }) {
  return (
    <Press
      onClick={onRemove}
      className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full bg-site-tint pr-2 pl-3 text-sm font-medium text-site-ink ring-1 ring-inset ring-site-tint-line hover:bg-site-tint-line"
    >
      <span className="truncate">{children}</span>
      <X aria-hidden className="size-3.5 flex-none" />
      <span className="sr-only">(remove)</span>
    </Press>
  );
}

/** One title of a job, with every place it is open that fits the search. */
function JobCard({ result: { job, places } }: { result: Result }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const first = places[0];
  if (!first) return null;
  const many = places.length > 1;
  const named = places.slice(0, 3).map((p) => p.city || p.full);
  return (
    <li className="relative flex flex-col rounded-site-lg bg-white p-5 shadow-site-card ring-1 ring-site-line/70 transition-shadow focus-within:shadow-site-lift hover:shadow-site-lift sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <Tags of={[job.workplace, job.hours]} />
        {job.opened && (
          <span className="ml-auto text-xs text-site-mute">Opened {opened(job.opened)}</span>
        )}
      </div>
      <h3 className="mt-3 text-lg leading-snug font-semibold text-site-ink">
        <Link href={first.path} prefetch={false} className="hover:underline">
          {job.title}
        </Link>
      </h3>
      {job.client && <p className="mt-1 text-site-md text-site-body">{job.client}</p>}
      {job.industries.length > 0 && (
        <p className="mt-1 text-sm text-site-mute">{job.industries.join(" · ")}</p>
      )}
      <p className="mt-3 font-semibold text-site-ink tabular-nums">
        {job.pay ?? "Pay discussed on the call"}
      </p>
      <div className="mt-auto pt-4">
        <p className="flex gap-2 text-site-md text-site-body">
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-site-band" />
          <span>
            {many ? (
              <>
                {named.join(", ")}
                {places.length > 3 && ` and ${plural(places.length - 3, "more place")}`}
              </>
            ) : (
              first.full
            )}
          </span>
        </p>
        {many && (
          <>
            <Press
              aria-expanded={open}
              aria-controls={listId}
              onClick={() => setOpen(!open)}
              className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-site-md px-3 text-sm font-semibold text-site-ink ring-1 ring-inset ring-site-line hover:ring-site-ink"
            >
              {open ? "Hide places" : `Choose from ${places.length} places`}
              <ChevronDown
                aria-hidden
                className={`size-4 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
              />
            </Press>
            <ul
              id={listId}
              hidden={!open}
              className="mt-3 grid gap-x-4 border-t border-site-line-soft pt-2 sm:grid-cols-2"
            >
              {places.map((p) => (
                <li key={p.posting + p.full}>
                  <Link
                    href={p.path}
                    prefetch={false}
                    className="block truncate py-1.5 text-sm text-site-ink hover:underline"
                    title={p.full}
                  >
                    {p.full}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </li>
  );
}

/** The country's flag, for show: its name is always beside it. */
function Flag({ country }: { country: string }) {
  const code = flagCode(country);
  if (!code) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/flags/${code}.svg`}
      alt=""
      width={24}
      height={16}
      loading="lazy"
      className="mr-2.5 inline-block h-4 w-6 rounded-[3px] object-cover align-[-0.125rem] ring-1 ring-site-ink/10"
    />
  );
}

function Places({ results, query }: { results: Result[]; query: string }) {
  const [all, setAll] = useState(false);
  const groups = groupPlaces(results);
  if (!groups.length) return null;
  // A long list shows its first rows, then "Show all".
  const rows = (g: PlaceGroup) => 1 + g.cities.length + (g.anywhere ? 1 : 0);
  const total = groups.reduce((sum, g) => sum + rows(g), 0);
  let used = 0;
  const shown =
    all || total <= PLACE_ROWS * 1.25
      ? groups
      : groups.filter((g) => {
          const before = used;
          used += rows(g);
          return before < PLACE_ROWS;
        });
  const places = groups.reduce((sum, g) => sum + g.cities.length + (g.anywhere ? 1 : 0), 0);
  const row =
    "flex items-baseline justify-between gap-3 border-b py-3 text-site-ink hover:underline";
  const count = (n: number) => (
    <span className="text-sm font-normal text-site-mute tabular-nums">
      {n}
      <span className="sr-only"> {n === 1 ? "job" : "jobs"}</span>
    </span>
  );
  return (
    <section aria-labelledby="places" className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="places" className="font-site-display text-site-sm font-semibold text-site-ink">
          Jobs by place
        </h2>
        <p className="text-sm text-site-mute">
          {plural(places, "place")}. Pick one to see its jobs.
        </p>
      </div>
      <div className="mt-6 gap-x-10 sm:columns-2 lg:columns-3">
        {shown.map((g, i) => (
          // Phones show the first few before "Show all".
          <section
            key={g.href}
            aria-label={g.name}
            className={`mb-8 break-inside-avoid ${!all && i >= 3 && shown.length < groups.length + 1 ? "max-sm:hidden" : ""}`}
          >
            <h3>
              <Link
                href={`${g.href}${query}`}
                prefetch={false}
                className={`${row} border-site-ink !pt-0 font-semibold`}
              >
                <span>
                  <Flag country={g.country ?? g.name} />
                  {g.name}
                  {g.country && <span className="font-normal text-site-mute">, {g.country}</span>}
                </span>
                {count(g.postings)}
              </Link>
            </h3>
            <ul>
              {g.anywhere > 0 && (
                <li>
                  <Link
                    href={`${g.href}${query}`}
                    prefetch={false}
                    className={`${row} border-site-line`}
                  >
                    Anywhere in {inSentence(g.name)}
                    {count(g.anywhere)}
                  </Link>
                </li>
              )}
              {g.cities.map((c) => (
                <li key={c.href}>
                  <Link
                    href={`${c.href}${query}`}
                    prefetch={false}
                    className={`${row} border-site-line`}
                  >
                    {c.name}
                    {count(c.postings)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {(shown.length < groups.length || all || groups.length > 3) && (
        <Press
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className={`h-11 rounded-site-md bg-white px-5 text-site-md font-semibold text-site-ink ring-1 ring-inset ring-site-line hover:ring-site-ink ${!all && shown.length === groups.length ? "sm:hidden" : ""}`}
        >
          {all ? "Show fewer places" : `Show all ${plural(places, "place")}`}
        </Press>
      )}
    </section>
  );
}

/* ---------- the search ---------- */

/**
 * Search and filters, then the jobs (one card for each title, with its places inside), then "Jobs by place".
 * On a place's own page (`here`), the place list is left out and the place box searches within it.
 */
export function JobSearch({ jobs: all, here }: { jobs: Job[]; here?: string }) {
  const { applied } = useApplied();
  // One job is one application, under any title and in any place: applying to one hides them all.
  const jobs = all.filter((job) => !applied.has(job.id));
  const [f, update] = useFilters();
  const [more, setMore] = useState(false);
  const [shown, setShown] = useState({ key: "", count: PAGE });
  const id = useId();
  const options = choices(all);
  const results = search(jobs, f);
  const postings = results.reduce((sum, r) => sum + r.places.length, 0);
  const titles = results.length;
  const hidden = countPostings(all) - countPostings(jobs);
  const key = writeFilters(f);
  const count = shown.key === key ? shown.count : PAGE;
  // A place's page keeps the search, less the place itself.
  const carry = writeFilters(f, ["where", "country", "sort", "view"]);
  const videos = videosOf(results);
  // Opening the videos is a step, so the phone's Back closes them. Closing them keeps any filters picked while watching.
  const watch = () => update({ view: "videos" });
  const stopWatching = () => update({ view: "" }, true);
  const extra = [f.workplace, f.hours, f.field, f.posted, f.pay, here ? "" : f.country].filter(
    Boolean,
  ).length;

  type Active = { label: string; clear: Partial<Filters> };
  const active = (
    [
      f.q.trim() && { label: `“${f.q.trim()}”`, clear: { q: "" } },
      f.where.trim() && { label: `In ${f.where.trim()}`, clear: { where: "" } },
      f.country && { label: f.country, clear: { country: "" } },
      f.workplace && { label: f.workplace, clear: { workplace: "" } },
      f.hours && { label: f.hours, clear: { hours: "" } },
      f.field && { label: f.field, clear: { field: "" } },
      f.posted && {
        label: postedOptions.find((o) => o.value === f.posted)?.label ?? "",
        clear: { posted: "" },
      },
      f.pay && { label: "Pay shown", clear: { pay: "" } },
    ] as Array<Active | "">
  ).filter((a): a is Active => !!a && !!a.label);

  return (
    <div>
      <search aria-label="Search jobs">
        <form
          action=""
          onSubmit={(e) => {
            e.preventDefault();
            document.getElementById(`${id}-results`)?.focus();
          }}
          className="rounded-site-xl bg-white p-4 shadow-site-lift ring-1 ring-site-line/60 sm:p-6"
        >
          <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_auto] md:items-end">
            <SearchBoxes id={id} f={f} update={update} options={options} here={here} />
            <Press
              type="submit"
              className="h-12 rounded-site-md bg-site-accent px-6 font-semibold text-site-accent-ink hover:bg-site-accent-hover"
            >
              {results.length ? `See ${plural(postings, "job")}` : "Search"}
            </Press>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 md:hidden">
            <Press
              aria-expanded={more}
              aria-controls={`${id}-filters`}
              onClick={() => setMore(!more)}
              className="inline-flex h-10 items-center gap-1.5 rounded-site-md px-3 text-sm font-semibold text-site-ink ring-1 ring-inset ring-site-line"
            >
              Filters{extra > 0 && ` (${extra})`}
              <ChevronDown aria-hidden className={`size-4 ${more ? "rotate-180" : ""}`} />
            </Press>
            {/* Phones can watch the jobs as full-screen videos, one after another. */}
            {videos.length > 0 && (
              <Press
                onClick={watch}
                aria-haspopup="dialog"
                className="inline-flex h-10 items-center gap-2 rounded-site-md bg-site-band px-3.5 text-sm font-semibold text-white"
              >
                <Play aria-hidden className="size-4 fill-current" />
                Watch job videos
              </Press>
            )}
          </div>
          <div
            id={`${id}-filters`}
            className={`${more ? "grid" : "hidden"} mt-4 grid-cols-2 gap-3 md:grid md:grid-cols-3 lg:grid-cols-6`}
          >
            <FilterFields id={id} f={f} update={update} options={options} here={here} />
          </div>

          {active.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-site-line-soft pt-4">
              <span className="text-sm text-site-mute">Showing:</span>
              {active.map((a) => (
                <Chip key={a.label} onRemove={() => update(a.clear)}>
                  {a.label}
                </Chip>
              ))}
              <Press
                onClick={() => update({ ...noFilters, sort: f.sort, view: f.view })}
                className="ml-1 h-8 px-2 text-sm font-semibold text-site-ink underline"
              >
                Clear all
              </Press>
            </div>
          )}
        </form>
      </search>

      {f.view === "videos" && (
        <JobVideos
          videos={videos}
          f={f}
          options={options}
          here={here}
          onClose={stopWatching}
          // Filters chosen while watching change this step instead of adding one, so Back still closes the videos.
          update={(patch) => update(patch, true)}
        />
      )}

      <section aria-labelledby={`${id}-results`} className="mt-12">
        <h2
          id={`${id}-results`}
          tabIndex={-1}
          className="scroll-mt-28 font-site-display text-site-sm font-semibold text-site-ink focus:outline-none"
        >
          {isFiltered(f) ? "Jobs that match" : here ? `All jobs in ${here}` : "All open jobs"}
        </h2>
        <p role="status" className="mt-2 text-sm text-site-mute">
          {plural(postings, "job posting")}
          {results.length > 0 && postings > titles && `, under ${plural(titles, "job title")}`}
          {hidden > 0 && ". Jobs you've applied to are hidden."}
        </p>
        {results.length === 0 ? (
          <div className="mt-4 rounded-site-lg bg-white p-8 ring-1 ring-site-line">
            <p className="font-semibold text-site-ink">
              {all.length && !jobs.length
                ? "You've applied to every job here."
                : "No jobs match that search."}
            </p>
            {jobs.length > 0 && (
              <p className="mt-2 text-site-body">
                Try fewer words, or{" "}
                <Press
                  onClick={() => update({ ...noFilters, sort: f.sort, view: f.view })}
                  className="font-semibold text-site-ink underline"
                >
                  clear the search
                </Press>
                .
              </p>
            )}
          </div>
        ) : (
          <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {results.slice(0, count).map((r) => (
              <JobCard key={r.job.key} result={r} />
            ))}
          </ul>
        )}
        {results.length > count && (
          <Press
            onClick={() => setShown({ key, count: count + PAGE })}
            className="mt-6 h-11 rounded-site-md bg-white px-5 text-site-md font-semibold text-site-ink ring-1 ring-inset ring-site-line hover:ring-site-ink"
          >
            Show more jobs ({results.length - count} left)
          </Press>
        )}
      </section>

      {!here && <Places results={results} query={carry} />}
    </div>
  );
}
