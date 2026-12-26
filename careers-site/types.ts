/** What the jobs pages draw (board.ts makes them): plain values, safe to send to the browser. */

/** One place a job is open: a posting, with its own page. No city means anywhere in the country. */
export interface Place {
  /** What applying is keyed by. */
  posting: string;
  path: string;
  city: string;
  country: string;
  /** In Canada and the US its province or state; everywhere else its country. */
  area: string;
  areaPath: string;
  cityPath: string;
  /** The whole place: "Toronto, Ontario, Canada", "Anywhere in Canada". */
  full: string;
}

/** One title of a job, with every place it is open. A job's titles share its `id` (made here): one application covers them. */
export interface Job {
  id: string;
  key: string;
  title: string;
  client: string | null;
  workplace: string | null;
  hours: string | null;
  pay: string | null;
  industries: string[];
  opened: string | null;
  places: Place[];
  /** The job's upright video, shared by its titles and places. */
  video: { src: string; byAi: boolean } | null;
}

interface JobsAt {
  slug: string;
  name: string;
  path: string;
  jobs: Job[];
}
export interface Area extends JobsAt {
  cities: (JobsAt & { full: string })[];
}

/** How many postings a list holds: each title in each place is one, with its own page. */
export const countPostings = (jobs: readonly Job[]) =>
  jobs.reduce((sum, job) => sum + job.places.length, 0);

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString("en-CA")} ${n === 1 ? one : many}`;

/** "the Philippines", "the United Arab Emirates", but "Ontario". */
export const inSentence = (name: string) =>
  /^(United |Philippines|Netherlands|Czech Republic|Dominican Republic)/.test(name)
    ? `the ${name}`
    : name;

/** A field of the application form, as Hyrstack describes it (`GET /api/v1/application-form`). */
export type StandardField = {
  key: string;
  label: string;
  kind: "text" | "email" | "phone" | "place" | "choice" | "number" | "file" | "link";
  placeholder?: string;
  unit?: string;
  choices?: string[];
  required: boolean;
  wide?: boolean;
};
/** One of the job's own questions. */
export type JobQuestion = { key: string; type: string; label: string; help: string | null };

/** One posting with its page's details: only what the page shows. */
export type Posting = {
  job: Job;
  place: Place;
  description: string;
  experience: string | null;
  questions: JobQuestion[];
  /** The page Google should list for it: its own, or the job's main title in the same place. */
  mainPath: string;
  /** Whether Google is given it as a job: its main title, on the site it is for. */
  forGoogle: boolean;
};
