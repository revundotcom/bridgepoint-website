/** Whose jobs these pages show, and where they come from. */
export const client = {
  /** Exactly the client's name in Hyrstack. */
  name: "Bridgepoint Maintenance",
  url: ("https://www.bridgepointmaintenance.com").replace(/\/$/, ""),
  base: "/careers",
  /** This site's addresses end with a slash (next.config). */
  trailingSlash: false,
  /** The picture shown when a link is shared. */
  shareImage: "/logo/og-image.png",
};

/** Hyrstack: the jobs, their videos and the applications. */
export const CAREERS_API_URL = (
  process.env.NEXT_PUBLIC_CAREERS_API_URL || "https://langford.hyrstack.com"
).replace(/\/$/, "");

/** Who receives the applications and writes to the applicant. */
export const HIRING_COMPANY = "Langford Staffing";
