import { CareersFrame } from "./frame";
import { JobSearch } from "./job-search";
import { JobStories } from "./job-stories";
import { Breadcrumbs, Section, SectionTitle, SiteTitle } from "./pieces";
import { PlaceLinks } from "./posting-lists";
import { countPostings, type Job } from "./types";

/** The open jobs in one country, province or city. */
export function PlacePage({
  place,
  jobs,
  crumbs,
  links,
  linksTitle,
}: {
  place: string;
  jobs: Job[];
  crumbs: { label: string; href?: string }[];
  links: { full: string; path: string; jobs: Job[] }[];
  linksTitle: string;
}) {
  const open = countPostings(jobs);
  const remote = countPostings(jobs.filter((j) => j.workplace === "Remote"));
  const mix = [
    open > remote && `${open - remote} on site or hybrid`,
    remote > 0 && `${remote} remote`,
  ].filter(Boolean);
  return (
    <CareersFrame>
      <JobStories jobs={jobs} />
      <Section className="pt-10 md:pt-12">
        <Breadcrumbs items={crumbs} />
        <div className="mt-10">
          <p className="site-eyebrow text-site-mark">
            {open} job {open === 1 ? "posting" : "postings"} open now
          </p>
          <SiteTitle className="mt-4 text-site-ink">Jobs in {place}</SiteTitle>
          <p className="mt-5 max-w-2xl text-site-lead text-site-mute">
            {mix.join(", ")}.
            {remote > 0
              ? " For remote jobs, you need to live in the place the job is posted."
              : null}
          </p>
        </div>
        <div className="mt-12">
          <JobSearch jobs={jobs} here={place} />
        </div>
      </Section>
      {links.length ? (
        <Section white aria-labelledby="more-places">
          <SectionTitle id="more-places">{linksTitle}</SectionTitle>
          <div className="mt-10">
            <PlaceLinks items={links} />
          </div>
        </Section>
      ) : null}
    </CareersFrame>
  );
}
