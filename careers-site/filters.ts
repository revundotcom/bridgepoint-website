import type { Job, Place } from "./types";

/**
 * The jobs search, kept in the address so a search can be shared and Back returns to it.
 * Everything here is plain data in, data out: the page and the browser use the same rules.
 */
export type Filters = {
  /** Job, skill or field. */
  q: string;
  /** City, province, state or country. */
  where: string;
  country: string;
  workplace: string;
  hours: string;
  field: string;
  /** Days since the job opened: "7" or "30". */
  posted: string;
  /** "1": only jobs that show their pay. */
  pay: string;
  sort: string;
  /** "videos": the full-screen job videos. */
  view: string;
};

export const filterKeys = [
  "q",
  "where",
  "country",
  "workplace",
  "hours",
  "field",
  "posted",
  "pay",
  "sort",
  "view",
] as const;
export const noFilters: Filters = {
  q: "",
  where: "",
  country: "",
  workplace: "",
  hours: "",
  field: "",
  posted: "",
  pay: "",
  sort: "",
  view: "",
};

export function readFilters(search: string): Filters {
  const params = new URLSearchParams(search);
  // As typed: trimming would take back the space between two words the moment it is typed.
  return Object.fromEntries(filterKeys.map((key) => [key, params.get(key) ?? ""])) as Filters;
}

/** The query string for these filters, without empty ones; `except` leaves some out (a place link sets its own place). */
export function writeFilters(filters: Filters, except: ReadonlyArray<keyof Filters> = []) {
  const params = new URLSearchParams();
  for (const key of filterKeys)
    if (filters[key] && !except.includes(key)) params.set(key, filters[key]);
  const text = params.toString();
  return text ? `?${text}` : "";
}

/** Filters that narrow the list. Sort only reorders it; the view only shows it another way. */
export const isFiltered = (f: Filters) =>
  filterKeys.some((key) => key !== "sort" && key !== "view" && f[key].trim());

/** "Bogotá" and "bogota" match, as do "nurse" and "nurses". */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9$+#]+/g, " ");
const words = (text: string) =>
  fold(text)
    .split(" ")
    .filter(Boolean)
    .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));

const placeText = (p: Place) => fold(`${p.full} ${p.area}`);

/** Every word must be found somewhere in the text, at the start of a word. */
function matches(text: string, query: string[]) {
  return query.every((w) => text.includes(` ${w}`));
}

const DAY = 86_400_000;

/** An amount, not words shown instead of one ("Competitive pay"). */
const showsPay = (job: Job) => /\d/.test(job.pay ?? "");

/** One title of a job, with the places that pass the filters. */
export type Result = { job: Job; places: Place[]; score: number };

export function search(jobs: Job[], f: Filters): Result[] {
  const q = words(f.q);
  const where = words(f.where);
  const days = Number(f.posted) || 0;
  // Only read the clock when asked: the page itself is built ahead of time, with no search.
  const now = days ? Date.now() : 0;
  const results: Result[] = [];
  for (const job of jobs) {
    if (f.workplace && job.workplace !== f.workplace) continue;
    if (f.hours && job.hours !== f.hours) continue;
    if (f.field && !job.industries.includes(f.field)) continue;
    if (f.pay && !showsPay(job)) continue;
    if (days && (!job.opened || now - Date.parse(job.opened) > days * DAY)) continue;
    const title = ` ${fold(job.title)}`;
    const about = ` ${fold(`${job.title} ${job.client ?? ""} ${job.industries.join(" ")} ${job.workplace ?? ""} ${job.hours ?? ""}`)}`;
    const places = job.places.filter((p) => {
      if (f.country && p.country !== f.country) return false;
      const here = ` ${placeText(p)}`;
      if (!matches(here, where)) return false;
      // Words in the main box can name the job or the place: "plumber toronto".
      return matches(`${about} ${here}`, q);
    });
    if (!places.length) continue;
    // Words found in the title count most, so "nurse" puts nursing jobs before jobs that only mention care.
    const score = q.filter((w) => title.includes(` ${w}`)).length;
    results.push({ job, places, score });
  }
  const opened = (r: Result) => (r.job.opened ? Date.parse(r.job.opened) : 0);
  const newest = (a: Result, b: Result) => opened(b) - opened(a);
  const sorts: Record<string, typeof newest> = {
    places: (a, b) => b.places.length - a.places.length,
    az: (a, b) => a.job.title.localeCompare(b.job.title),
  };
  const order = sorts[f.sort] ?? newest;
  return results.sort(
    (a, b) => b.score - a.score || order(a, b) || a.job.title.localeCompare(b.job.title),
  );
}

export const sortOptions = [
  { value: "", label: "Newest first" },
  { value: "places", label: "Most places" },
  { value: "az", label: "Job title, A to Z" },
] as const;

export const postedOptions = [
  { value: "7", label: "Past 7 days" },
  { value: "30", label: "Past 30 days" },
] as const;

/** The choices a filter can offer: only values some job has, so a filter never leads nowhere. */
export function choices(jobs: Job[]) {
  const set = (list: Array<string | null>) =>
    [...new Set(list)].filter((v): v is string => !!v).sort((a, b) => a.localeCompare(b));
  return {
    countries: set(jobs.flatMap((j) => j.places.map((p) => p.country))),
    workplaces: set(jobs.map((j) => j.workplace)),
    hours: set(jobs.map((j) => j.hours)),
    fields: set(jobs.flatMap((j) => j.industries)),
    anyPay: jobs.some(showsPay) && !jobs.every(showsPay),
    /** Suggestions for the place box. */
    places: set(
      jobs.flatMap((j) => j.places.flatMap((p) => [p.city && p.full, p.area, p.country])),
    ),
  };
}

export type PlaceGroup = {
  /** The province, state or country. */
  name: string;
  /** Its country, when the group is a province or state. */
  country: string | null;
  href: string;
  postings: number;
  /** Postings open anywhere in the place (remote jobs with no city). */
  anywhere: number;
  cities: Array<{ name: string; href: string; postings: number }>;
};

/** "Jobs by place": every province, state or country with matching postings, its cities inside, A to Z like a directory. */
export function groupPlaces(results: Result[]): PlaceGroup[] {
  const groups = new Map<string, PlaceGroup>();
  for (const { places } of results)
    for (const p of places) {
      const href = p.areaPath;
      const name = p.area;
      let group = groups.get(href);
      if (!group) {
        group = {
          name,
          country: name === p.country ? null : p.country || null,
          href,
          postings: 0,
          anywhere: 0,
          cities: [],
        };
        groups.set(href, group);
      }
      group.postings++;
      if (!p.city) {
        group.anywhere++;
        continue;
      }
      const cityHref = p.cityPath;
      const city = group.cities.find((c) => c.href === cityHref);
      if (city) city.postings++;
      else group.cities.push({ name: p.city, href: cityHref, postings: 1 });
    }
  for (const group of groups.values()) group.cities.sort((a, b) => a.name.localeCompare(b.name));
  // A country's own group ("Anywhere in Canada") comes before its provinces.
  return [...groups.values()].sort(
    (a, b) =>
      (a.country ?? a.name).localeCompare(b.country ?? b.name) ||
      Number(!!a.country) - Number(!!b.country) ||
      a.name.localeCompare(b.name),
  );
}

/** One video for each job that has one, in the order of the results: its titles share it, so it shows once. */
export function videosOf(results: Result[]) {
  const seen = new Map<string, Result & { video: NonNullable<Job["video"]> }>();
  for (const r of results)
    if (r.job.video && !seen.has(r.job.video.src))
      seen.set(r.job.video.src, { ...r, video: r.job.video });
  return [...seen.values()];
}
export type VideoResult = ReturnType<typeof videosOf>[number];
