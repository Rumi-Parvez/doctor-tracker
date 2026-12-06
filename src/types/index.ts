export type Role = "admin" | "doctor" | "patient";
export type AccountStatus = "active" | "suspended" | "pending";
export type CareStatus = "active" | "follow_up_required" | "completed" | "archived";
export type ArticleStatus = "draft" | "pending" | "published" | "rejected" | "unpublished";

export interface DoctorProfile {
  specialization: string;
  hospital: string;
  qualification: string;
  experienceYears: number;
  bio: string;
}

export interface PatientProfile {
  dateOfBirth?: string | null;
  gender?: string;
  condition?: string;
  assignedDoctorIds: (string | User)[];
  careStatus: CareStatus;
}

export interface User {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  avatar?: string;
  role: Role;
  status: AccountStatus;
  doctorProfile?: DoctorProfile;
  patientProfile?: PatientProfile;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
  followerCount?: number;
  patientCount?: number;
  stats?: {
    followerCount: number;
    patientCount: number;
    publishedArticles: number;
  };
  isFollowing?: boolean;
  assignedDoctors?: User[];
  canManageCare?: boolean;
  careHistory?: CareHistory[];
  articleStats?: Record<string, number>;
  followedAt?: string;
}

export interface Doctor extends User {
  followerCount?: number;
  patientCount?: number;
  stats?: { followerCount: number; patientCount: number; publishedArticles: number };
  isFollowing?: boolean;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  status: "active" | "inactive";
  articleCount?: number;
  createdAt?: string;
}

export interface Article {
  _id: string;
  title: string;
  slug: string;
  description: string;
  coverImage?: string;
  content: string;
  categoryId?: Category | string;
  authorId?: User | string;
  status: ArticleStatus;
  reviewNote?: string;
  publishedAt?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
  views: number;
}

export interface CareHistory {
  _id: string;
  patientId?: string | User;
  changedBy?: User;
  oldStatus: CareStatus;
  newStatus: CareStatus;
  note?: string;
  createdAt: string;
}

export interface Activity {
  _id: string;
  actorId?: User;
  actorRole: Role;
  action: string;
  targetType: string;
  targetId?: string;
  description: string;
  createdAt: string;
}

export interface AnalyticsAdminOverview {
  totalUsers: number;
  totalDoctors: number;
  totalPatients: number;
  activeUsers: number;
  suspendedUsers: number;
  pendingUsers: number;
  totalArticles: number;
  pendingArticles: number;
  publishedArticles: number;
  rejectedArticles: number;
  draftArticles: number;
  unpublishedArticles: number;
  newUsersInRange: number;
  newDoctorsInRange: number;
  newPatientsInRange: number;
  totalFollows: number;
  totalCategories: number;
  range: string;
}

export interface RegistrationPoint {
  date: string;
  doctors: number;
  patients: number;
}

export interface DoctorOverview {
  totalAssignedPatients: number;
  activePatients: number;
  followUpRequired: number;
  completedPatients: number;
  archivedPatients: number;
  totalPublishedArticles: number;
  totalFollowers: number;
  careStatus: Record<string, number>;
  articleStats: Record<string, number>;
  recentPatients: User[];
  followUpPatients: User[];
  recentArticles: Article[];
  recentActivities: Activity[];
  recentHistory: CareHistory[];
  patientTrend: { date: string; count: number }[];
}

export interface PatientOverview {
  profile: User;
  assignedDoctors: User[];
  careStatus: CareStatus;
  followingCount: number;
  following: User[];
  followingArticles: Article[];
  recommendedDoctors: User[];
  latestArticles: Article[];
  careHistory: CareHistory[];
}
