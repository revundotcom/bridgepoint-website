import { page } from "./board";
import { PlacePage } from "./place-page";
import { findArea } from "./routes";
import { inSentence } from "./types";

/** The open jobs in one country, or one province or state; null when there are none. */
export async function areaPage(areaSlug: string) {
  const area = await findArea(areaSlug);
  if (!area) return null;
  return (
    <PlacePage
      place={inSentence(area.name)}
      jobs={area.jobs}
      crumbs={[{ label: "Jobs", href: page() }, { label: area.name }]}
      linksTitle="By city"
      links={area.cities}
    />
  );
}

/** The open jobs in one city; null when there are none. */
export async function cityPage(areaSlug: string, citySlug: string) {
  const area = await findArea(areaSlug);
  const city = area?.cities.find((c) => c.slug === citySlug);
  if (!area || !city) return null;
  return (
    <PlacePage
      place={city.name}
      jobs={city.jobs}
      crumbs={[
        { label: "Jobs", href: page() },
        { label: area.name, href: area.path },
        { label: city.name },
      ]}
      linksTitle={`Elsewhere in ${inSentence(area.name)}`}
      links={area.cities.filter((c) => c.slug !== city.slug)}
    />
  );
}
