"use client";

import { Settings } from "lucide-react";
import { AccountSettings } from "@/components/account-settings";
import { PageHeader } from "@/components/ui-kit";

export default function AdminSettingsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your administrator profile and password."
        icon={Settings}
      />
      <AccountSettings role="admin" />
    </div>
  );
}
