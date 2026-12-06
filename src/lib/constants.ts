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

export const COMMON_CONDITIONS = [
  "Hypertension",
  "Type 2 Diabetes",
  "Migraine Care",
  "Knee Rehabilitation",
  "Allergic Dermatitis",
  "Preventive Checkup",
  "Thyroid Follow-up",
  "Asthma Management",
] as const;

export const DATE_FILTER_OPTIONS = [
  { value: "", label: "All dates" },
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "1y", label: "Last 12 months" },
  { value: "custom", label: "Custom range" },
] as const;
