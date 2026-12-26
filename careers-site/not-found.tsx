import Link from "next/link";
import { page } from "./board";
import { CareersFrame } from "./frame";
import { SiteTitle, secondaryButton } from "./pieces";

/** An address among the jobs that is not there: most often a job since filled. */
export function CareersNotFound() {
  return (
    <CareersFrame>
    <section className="site-page py-24 md:py-32">
      <SiteTitle className="max-w-2xl text-site-ink">This page is no longer here</SiteTitle>
      <p className="mt-5 max-w-xl text-site-lead text-site-mute">
        The job may have been filled, or the link may be wrong.
      </p>
      <Link href={page()} className={`mt-8 ${secondaryButton}`}>
        See the open jobs
      </Link>
    </section>
    </CareersFrame>
  );
}
