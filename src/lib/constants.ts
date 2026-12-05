export const DEMO_ACCOUNTS = [
  {
    role: "Admin",
    email: "admin@doctortracker.com",
    password: "Admin@123",
    description: "Platform management and analytics",
  },
  {
    role: "Doctor",
    email: "sarah.ahmed@doctortracker.com",
    password: "Doctor@123",
    description: "Assigned patients and articles",
  },
  {
    role: "Patient",
    email: "patient1@doctortracker.com",
    password: "Patient@123",
    description: "Discovery, following, and care",
  },
] as const;

export const SPECIALIZATIONS = [
  "Cardiology",
  "Dermatology",
  "Neurology",
  "Pediatrics",
  "Orthopedics",
  "General Medicine",
  "Psychiatry",
  "Endocrinology",
  "Gastroenterology",
  "Pulmonology",
  "Ophthalmology",
  "ENT",
] as const;

export const CARE_STATUSES = ["active", "follow_up_required", "completed", "archived"] as const;

export const ARTICLE_STATUSES = ["draft", "pending", "published", "rejected", "unpublished"] as const;
