import { client } from "./client";
import { cleanJobHtml } from "./job-html";
import type { Posting } from "./types";

const EMPLOYMENT: [RegExp, string][] = [
  [/full/i, "FULL_TIME"],
  [/part/i, "PART_TIME"],
  [/contract/i, "CONTRACTOR"],
  [/temporary/i, "TEMPORARY"],
  [/intern/i, "INTERN"],
];
const codes: Record<string, string> = { Canada: "CA", "United States": "US" };

/** What Google for Jobs reads. Null where Google is not to list the page as a job of its own. */
export function jobSchema(posting: Posting) {
  if (!posting.forGoogle) return null;
  const { job, place } = posting;
  const url = client.url + place.path;
  const remote = job.workplace?.toLowerCase() === "remote";
  const region = place.area !== place.country ? place.area : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    "@id": `${url}#jobposting`,
    title: job.title,
    description: cleanJobHtml(posting.description) || job.title,
    identifier: { "@type": "PropertyValue", name: client.name, value: place.posting },
    ...(job.opened ? { datePosted: job.opened } : {}),
    employmentType: EMPLOYMENT.find(([word]) => word.test(job.hours ?? ""))?.[1] ?? "OTHER",
    hiringOrganization: { "@type": "Organization", name: client.name, sameAs: client.url },
    ...(place.city || !remote
      ? {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              ...(place.city ? { addressLocality: place.city } : {}),
              ...(region ? { addressRegion: region } : {}),
              ...(place.country ? { addressCountry: codes[place.country] ?? place.country } : {}),
            },
          },
        }
      : {}),
    ...(remote
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: place.country },
        }
      : {}),
    directApply: true,
    url,
  };
}
