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
