import { client } from "./client";
import {
  type Area,
  inSentence,
  type Job,
  type JobQuestion,
  type Place,
  type Posting,
} from "./types";

/**
 * Hyrstack's job feed in the shape these pages draw (types.ts).
 *
 * A row also carries Hyrstack's own ids and addresses, which these pages have no use for and must not
 * hand to the browser. So nothing of a row leaves this file except through `toBoard`; a job's `id` here
 * is made from its addresses on this site.
 */
export type FeedRow = {
  zoho_id: string;
  slug: string | null;
  Posting_Title: string;
  /** Set when the row is one of the job's other titles. */
  title_id?: string | null;
  /** Set on a posting search engines should not be given as a job. */
  client_posting_id?: string | null;
  Client_Name: string | null;
  Job_Description: string | null;
  Job_Type: string | null;
  Work_Type: string | null;
  Work_Experience: string | null;
  Salary: string | null;
  Pay_Disclosure: string | null;
  City: string | null;
  State: string | null;
  Country: string | null;
  /** A remote job's countries: where its applicants must live. */
  Countries?: string[] | null;
  Industry: string[] | null;
  Date_Opened: string | null;
  video_url?: string | null;
  video_by_ai?: boolean;
  link_only?: boolean;
  custom_fields?: JobQuestion[] | null;
};

export type Board = {
  jobs: Job[];
  postings: Map<string, Posting>;
  /** Where each job's video really is, by the job's id here. For the server only. */
  videos: Map<string, string>;
};

const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** An address here, with this site's own ending. */
export const page = (...parts: string[]) =>
  `${[client.base, ...parts].join("/")}${client.trailingSlash ? "/" : ""}`;

/** Canada and the US group by province or state; everywhere else by country. */
function placeOf(slug: string, at: { city: string; region: string; country: string }): Place {
  const { city, region, country } = at;
  const grouped = /^(Canada|United States)$/.test(country) && region;
  const area = grouped || country || "Other places";
  const areaSlug = slugify(area) || "other-places";
  return {
    posting: slug,
    path: page(encodeURIComponent(slug)),
    city,
    country,
    area,
    areaPath: page("in", areaSlug),
    cityPath: city ? page("in", areaSlug, slugify(city) || "city") : page("in", areaSlug),
    full: city
      ? [city, region !== city && region, country !== city && country].filter(Boolean).join(", ")
      : country
        ? `Anywhere in ${inSentence(country)}`
        : "Anywhere",
  };
}

function placesOf(row: FeedRow, slug: string): Place[] {
  const text = (v: string | null) => v?.trim() ?? "";
  // Older remote jobs have a row whose city is "Remote". It is no place: their countries are.
  if (text(row.City).toLowerCase() === "remote") {
    const countries = row.Countries?.length ? row.Countries : [text(row.Country)];
    return countries.map((country) => placeOf(slug, { city: "", region: "", country }));
  }
  // A few records carry states in the country: "Haryana, Uttar Pradesh, India".
  const country = text(row.Country).split(",").pop()?.trim() ?? "";
  return [placeOf(slug, { city: text(row.City), region: text(row.State), country })];
}

/** The feed answers a client's site in the old app's words: where in `Job_Type`, the hours in `Work_Type`. */
const plainWords: Record<string, string> = {
  "On-Site": "On site",
  "Field-Based": "In the field",
  "Full-Time": "Full time",
  "Part-Time": "Part time",
};
const plain = (word: string | null) => {
  const text = word?.trim();
  return text ? (plainWords[text] ?? text) : null;
};

const hidesPay =
  /^(no\b|none\b|not\b|do not|don't|hide|hidden|undisclosed|confidential)/i;

/** The pay as it may be shown; null when it is not said. */
export function payOf(row: FeedRow): string | null {
  const how = row.Pay_Disclosure?.trim() ?? "";
  if (hidesPay.test(how)) return null;
  // Words to show instead of the figure ("Competitive pay"); the old app's "Yes" only allows it.
  if (how && !/^yes$/i.test(how)) return how;
  const salary = row.Salary?.trim();
  if (salary) {
    const first = Number((salary.match(/\d[\d,]*/)?.[0] ?? "").replaceAll(",", ""));
    // The feed takes "a year" off for the old sites, which add their own word for it.
    return first >= 10_000 && !/\b(years?|annual|annum|months?|weeks?|days?|hours?|hourly|daily|weekly|monthly|yearly)/i.test(salary) ? `${salary} a year` : salary;
  }
  // Pay by the hour is left out of `Salary` for the same reason. The advertisement says it.
  const said = row.Job_Description?.match(/<p><b>What we offer<\/b><\/p><p>([^<]{1,80})<\/p>/)?.[1];
  return said && /\d/.test(said) ? said.replace(/&amp;/g, "&") : null;
}

export function toBoard(rows: readonly FeedRow[]): Board {
  const listed = rows.filter((row) => row.slug && !row.link_only);
  // One id for a job's every title and place: the first of its addresses here.
  const ids = new Map<string, string>();
  for (const { zoho_id, slug } of listed) {
    const now = ids.get(zoho_id);
    if (slug && (!now || slug < now)) ids.set(zoho_id, slug);
  }
  const jobs = new Map<string, Job>();
  const postings = new Map<string, Posting>();
  const videos = new Map<string, string>();
  /** The main title's page in each place, for its other titles to name. */
  const mains = new Map<string, string>();
  for (const row of listed) {
    const slug = row.slug as string;
    const id = ids.get(row.zoho_id) as string;
    const title = row.Posting_Title.replace(/\s+/g, " ").trim();
    const key = `${id} ${title}`;
    let job = jobs.get(key);
    if (!job) {
      if (row.video_url) videos.set(id, row.video_url);
      job = {
        id,
        key,
        title,
        client: row.Client_Name?.trim() || client.name,
        workplace: plain(row.Job_Type),
        hours: plain(row.Work_Type),
        pay: payOf(row),
        industries: row.Industry ?? [],
        opened: row.Date_Opened,
        places: [],
        video: row.video_url
          ? { src: page(encodeURIComponent(id), "video"), byAi: row.video_by_ai ?? false }
          : null,
      };
      jobs.set(key, job);
    }
    const places = placesOf(row, slug);
    job.places.push(...places);
    const place = places[0];
    if (!place) continue;
    if (!row.title_id) mains.set(`${id} ${place.full}`, place.path);
    postings.set(slug, {
      job,
      place,
      description: row.Job_Description ?? "",
      experience: row.Work_Experience?.trim() || null,
      questions: (row.custom_fields ?? []).map(({ key, type, label, help }) => ({
        key,
        type,
        label,
        help,
      })),
      mainPath: place.path,
      forGoogle: !row.title_id && !row.client_posting_id,
    });
  }
  for (const posting of postings.values())
    posting.mainPath =
      mains.get(`${posting.job.id} ${posting.place.full}`) ?? posting.mainPath;
  return { jobs: [...jobs.values()].filter((job) => job.places.length), postings, videos };
}

/** Every area with open jobs, and its cities. Each job keeps only its places inside that area or city. */
export function toAreas(jobs: readonly Job[]): Area[] {
  const areas = new Map<string, Area>();
  const add = (list: Job[], job: Job, place: Place) => {
    const last = list[list.length - 1];
    if (last?.key === job.key) last.places.push(place);
    else list.push({ ...job, places: [place] });
  };
  const lastPart = (path: string) => path.split("/").filter(Boolean).pop() ?? "";
  for (const job of jobs)
    for (const place of job.places) {
      const area = areas.get(place.areaPath) ?? {
        slug: lastPart(place.areaPath),
        name: place.area,
        path: place.areaPath,
        jobs: [],
        cities: [],
      };
      areas.set(place.areaPath, area);
      add(area.jobs, job, place);
      if (!place.city) continue;
      let city = area.cities.find((c) => c.path === place.cityPath);
      if (!city) {
        city = {
          slug: lastPart(place.cityPath),
          name: place.city,
          full: place.full,
          path: place.cityPath,
          jobs: [],
        };
        area.cities.push(city);
      }
      add(city.jobs, job, place);
    }
  for (const area of Array.from(areas.values()))
    area.cities.sort((a, b) => a.name.localeCompare(b.name));
  return Array.from(areas.values());
}
