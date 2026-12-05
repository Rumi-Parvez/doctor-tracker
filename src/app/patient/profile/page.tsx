"use client";

import { UserRound } from "lucide-react";
import { AccountSettings } from "@/components/account-settings";
import { PageHeader } from "@/components/ui-kit";

export default function PatientProfilePage() {
  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="My profile"
        description="Keep your personal details up to date. Doctor assignments and care status are managed by your clinic."
        icon={UserRound}
      />
      <AccountSettings role="patient" />
    </div>
  );
}
