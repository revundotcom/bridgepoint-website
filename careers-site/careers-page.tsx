import { client } from "./client";
import { getCareers } from "./feed";
import { CareersFrame } from "./frame";
import { JobSearch } from "./job-search";
import { JobStories } from "./job-stories";
import { SiteTitle } from "./pieces";

/** The band, the search, the places and the jobs. */
export async function CareersJobs({ intro }: { intro: string }) {
  const careers = await getCareers();
  const jobs = careers?.jobs ?? [];
  return (
    <CareersFrame>
      <JobStories jobs={jobs} />
      <section className="relative isolate overflow-hidden bg-site-band text-white">
        <div className="site-grid absolute inset-0 -z-10" />
        <div className="site-glow absolute inset-0 -z-10" />
        <div className="site-page pb-24 pt-12 md:pb-28 md:pt-16">
          <p className="site-eyebrow text-site-accent-light">Careers at {client.name}</p>
          <SiteTitle className="mt-4 text-white">Find your next job</SiteTitle>
          <p className="mt-4 max-w-2xl text-site-lead text-white">{intro}</p>
        </div>
      </section>
      <section id="positions" className="flow-root scroll-mt-28 pb-24 md:pb-32">
        <div className="site-page relative -mt-20">
          {jobs.length ? (
            <JobSearch jobs={jobs} />
          ) : (
            <div className="rounded-site-xl bg-white p-8 shadow-site-lift ring-1 ring-site-line md:p-12">
              <h2 className="font-site-display text-site-sm font-semibold text-site-ink">
                {careers ? "No open jobs right now" : "The jobs can't be shown right now"}
              </h2>
              <p className="mt-3 max-w-xl text-site-body">
                {careers
                  ? "New jobs show here as soon as they open."
                  : "Something went wrong on our side. Try again in a few minutes."}
              </p>
            </div>
          )}
        </div>
      </section>
    </CareersFrame>
  );
}
