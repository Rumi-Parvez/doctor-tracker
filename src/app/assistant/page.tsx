import { Suspense } from "react";
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell";
import { AssistantWorkspace } from "@/components/portal/assistant-workspace";
import { FullPageLoader } from "@/components/ui-kit";

export const metadata = {
  title: "AI Support Assistant",
  description: "Ask CarePoint AI about appointments, diagnostic tests, branches, invoices, and role-based workflows.",
};

export default function AssistantPage() {
  return (
    <PublicShell>
      <PublicPageHeader
        eyebrow="24/7 Digital Help Desk"
        title="CarePoint AI Support"
        description="Get instant, role-aware guidance on booking appointments, reading lab reports, printing invoices, and navigating every CarePoint portal."
      />
      <section className="page-shell py-8 sm:py-10 lg:py-12">
        <Suspense fallback={<FullPageLoader label="Loading AI Assistant..." />}>
          <AssistantWorkspace compactHeader />
        </Suspense>
      </section>
    </PublicShell>
  );
}
