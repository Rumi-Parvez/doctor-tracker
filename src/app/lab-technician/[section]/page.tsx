import { notFound } from "next/navigation";
import { PortalSection } from "@/components/portal/portal-router";
import { isValidSection } from "@/lib/portal-sections";

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!isValidSection("LAB_TECHNICIAN", section)) notFound();
  return <PortalSection role="LAB_TECHNICIAN" section={section} />;
}
