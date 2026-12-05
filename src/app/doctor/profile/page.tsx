"use client";

import { UserRound } from "lucide-react";
import { AccountSettings } from "@/components/account-settings";
import { PageHeader } from "@/components/ui-kit";

export default function DoctorProfilePage() {
  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="My profile"
        description="Keep your public doctor profile accurate — patients use it to find and follow you."
        icon={UserRound}
      />
      <AccountSettings role="doctor" />
    </div>
  );
}
