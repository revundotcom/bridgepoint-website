import { notFound } from "next/navigation";
import { areaPage } from "@/careers-site/place-pages";
import { placeMetadata } from "@/careers-site/routes";

export const dynamic = "force-dynamic";
type Props = { params: { area: string } };

export async function generateMetadata({ params }: Props) {
  return placeMetadata(params.area);
}

export default async function AreaPage({ params }: Props) {
  return (await areaPage(params.area)) ?? notFound();
}
