import { notFound } from "next/navigation";
import { PortalSection } from "@/components/portal/portal-router";
import { isValidSection } from "@/lib/portal-sections";

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!isValidSection("SUPER_ADMIN", section)) notFound();
  return <PortalSection role="SUPER_ADMIN" section={section} />;
}
