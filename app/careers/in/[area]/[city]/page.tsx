import { notFound } from "next/navigation";
import { cityPage } from "@/careers-site/place-pages";
import { placeMetadata } from "@/careers-site/routes";

export const dynamic = "force-dynamic";
type Props = { params: { area: string; city: string } };

export async function generateMetadata({ params }: Props) {
  const { area, city } = params;
  return placeMetadata(area, city);
}

export default async function CityPage({ params }: Props) {
  const { area, city } = params;
  return (await cityPage(area, city)) ?? notFound();
}
