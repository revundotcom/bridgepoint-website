import Link from "next/link";
import { UnlessApplied } from "./applied";
import { ApplyButton } from "./apply-button";
import { page } from "./board";
import type { Careers } from "./feed";
import { CareersFrame } from "./frame";
import { cleanJobHtml } from "./job-html";
import { jobSchema } from "./job-schema";
import { JobVideo } from "./job-video";
import { Breadcrumbs, Section, SectionTitle, SiteTitle, secondaryButton } from "./pieces";
import { PostingCards } from "./posting-lists";
import { inSentence, type Posting } from "./types";

const openedOn = new Intl.DateTimeFormat("en-CA", { dateStyle: "long", timeZone: "UTC" });

/** One job in one place: its video, what it says, and its facts with Apply beside it. */
export function JobPage({ posting, careers }: { posting: Posting; careers: Careers }) {
  const { job, place } = posting;
  // The same title's other places; and other jobs in this one.
  const others = job.places.filter((p) => p.posting !== place.posting);
  const near = place.city || inSentence(place.country);
  const similar = near
    ? careers.jobs
        .filter((j) => j.id !== job.id && j.title !== job.title)
        .map((j) => ({ ...j, places: j.places.filter((p) => p.cityPath === place.cityPath) }))
        .filter((j) => j.places.length)
        .slice(0, 4)
    : [];
  const facts: [string, string | null][] = [
    ["Pay", job.pay],
    ["Where", place.full],
    ["Workplace", job.workplace],
    ["Hours", job.hours],
    ["Experience", posting.experience],
    ["Opened", job.opened && openedOn.format(new Date(job.opened))],
  ];
  // A remote job is done from home: where they would work is not a question.
  const remote = job.workplace?.toLowerCase() === "remote";
  const fields = careers.fields.filter((f) => f.key !== "work_preference" || !remote);
  const schema = jobSchema(posting);
  return (
    <CareersFrame>
      {schema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
        />
      ) : null}
      <Section className="pb-16 pt-10 md:pb-24 md:pt-12">
        <Breadcrumbs
          items={[
            { label: "Jobs", href: page() },
            { label: place.area, href: place.areaPath },
            ...(place.city && place.city !== place.area
              ? [{ label: place.city, href: place.cityPath }]
              : []),
            { label: job.title },
          ]}
        />
        <SiteTitle className="mt-8 max-w-4xl text-site-ink">{job.title}</SiteTitle>
        <p className="mt-4 text-site-lead text-site-mute">
          {job.client} ·{" "}
          {place.city ? [place.city, place.country].filter(Boolean).join(", ") : place.full}
        </p>
        <div
          className={`mt-10 grid gap-10 lg:grid-cols-12 lg:gap-x-14 ${job.video ? "lg:grid-rows-[auto_1fr]" : ""}`}
        >
          {/* First on a phone; beside the facts, above the description, on a wide screen. */}
          {job.video ? (
            <div className="min-w-0 lg:col-span-8">
              <JobVideo src={job.video.src} byAi={job.video.byAi} title={job.title} />
            </div>
          ) : null}
          <aside
            aria-label="About this job"
            className={`min-w-0 lg:col-span-4 lg:col-start-9 lg:row-start-1 ${job.video ? "lg:row-span-2" : ""}`}
          >
            <div className="rounded-site-xl bg-white p-7 shadow-site-card ring-1 ring-site-line lg:sticky lg:top-28">
              <dl className="grid grid-cols-2 gap-5 lg:grid-cols-1">
                {facts.map(([label, value]) =>
                  value ? (
                    <div
                      key={label}
                      className={
                        label === "Pay" || label === "Where" ? "col-span-2 lg:col-span-1" : ""
                      }
                    >
                      <dt className="text-sm text-site-mute">{label}</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums text-site-ink">{value}</dd>
                    </div>
                  ) : null,
                )}
              </dl>
              <ApplyButton
                jobId={job.id}
                posting={place.posting}
                title={job.title}
                place={place.full}
                fields={fields}
                questions={posting.questions}
              />
            </div>
          </aside>
          <div
            className={`min-w-0 lg:col-span-8 lg:col-start-1 ${job.video ? "lg:row-start-2" : "lg:row-start-1"}`}
          >
            <h2 className="sr-only">About the job</h2>
            {/* Only plain tags survive cleanJobHtml. */}
            <div
              className="site-copy"
              dangerouslySetInnerHTML={{ __html: cleanJobHtml(posting.description) }}
            />
            {others.length ? (
              <UnlessApplied jobs={[job.id]}>
                <details className="mt-12 border-y border-site-line">
                  <summary className="cursor-pointer py-5 text-lg font-semibold text-site-ink">
                    This job is also open in {others.length} other{" "}
                    {others.length === 1 ? "place" : "places"}
                  </summary>
                  <ul className="columns-2 gap-6 pb-6 md:columns-3">
                    {others.map((p) => (
                      <li key={p.posting + p.full} className="py-1">
                        <Link
                          href={p.path}
                          prefetch={false}
                          className="text-site-body underline-offset-4 hover:underline"
                        >
                          {p.city && p.country !== place.country
                            ? `${p.city}, ${p.country}`
                            : p.city || p.full}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              </UnlessApplied>
            ) : null}
          </div>
        </div>
      </Section>
      {similar.length ? (
        <UnlessApplied jobs={similar.map((j) => j.id)}>
          <Section aria-labelledby="similar" className="!pt-0">
            <SectionTitle id="similar">More jobs in {near}</SectionTitle>
            <div className="mt-10">
              <PostingCards jobs={similar} />
            </div>
            <Link href={place.cityPath} className={`mt-8 ${secondaryButton}`}>
              All jobs in {near}
            </Link>
          </Section>
        </UnlessApplied>
      ) : null}
    </CareersFrame>
  );
}
