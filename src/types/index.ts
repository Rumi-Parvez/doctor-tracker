export type Role =
  | "SUPER_ADMIN"
  | "BRANCH_MANAGER"
  | "DOCTOR"
  | "RECEPTIONIST"
  | "LAB_TECHNICIAN"
  | "LAB_REVIEWER"
  | "ACCOUNTANT"
  | "PATIENT";

export type AccountStatus = "ACTIVE" | "SUSPENDED";

export interface Branch {
  id: string;
  organizationId?: string;
  name: string;
  code: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  openTime: string;
  closeTime: string;
  timezone: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  organization?: { id: string; name: string; currency: string; timezone: string };
  _count?: { staff: number; appointments: number; doctorAssignments: number; invoices: number };
}

export interface Organization {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  logo?: string;
  currency?: string;
  timezone?: string;
  branches: Branch[];
}

export interface Specialization {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  isActive: boolean;
  doctorCount?: number;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  avatar: string;
  role: Role;
  status: AccountStatus;
  branchId: string | null;
  branch?: { id: string; name: string; code: string } | null;
  patientId?: string;
  patientCode?: string;
  doctorId?: string;
  doctorCode?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PatientProfile {
  id: string;
  patientCode: string;
  userId: string;
  dateOfBirth: string | null;
  gender: string;
  bloodGroup: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  branchId: string | null;
  createdAt: string;
  updatedAt?: string;
  user?: User;
  branch?: { id: string; name: string; code: string } | null;
  _count?: { appointments: number; consultations: number; invoices: number; reports: number };
  appointments?: Appointment[];
  invoices?: Invoice[];
}

export interface DoctorAssignment {
  id: string;
  doctorId: string;
  branchId: string;
  consultationFee: number;
  isActive: boolean;
  branch: Pick<Branch, "id" | "name" | "code"> & Partial<Branch>;
}

export interface Doctor {
  id: string;
  doctorCode: string;
  userId: string;
  specializationId: string;
  qualifications: string;
  experienceYears: number;
  consultationFee: number;
  bio: string;
  languages: string;
  isActive: boolean;
  user: { id: string; fullName: string; avatar: string; phone?: string; email?: string };
  specialization: Specialization;
  assignments: DoctorAssignment[];
  schedules?: DoctorSchedule[];
}

export interface Me extends User {
  permissions: string[];
  patient?: PatientProfile;
  doctor?: Doctor;
}

export interface DoctorSchedule {
  id: string;
  doctorId: string;
  branchId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDuration: number;
  breakStart: string | null;
  breakEnd: string | null;
  isActive: boolean;
  branch?: { id: string; name: string; code: string; timezone?: string };
}

export interface ScheduleException {
  id: string;
  doctorId: string;
  branchId: string;
  date: string;
  isClosed: boolean;
  startTime: string | null;
  endTime: string | null;
  note: string;
  branch?: { id: string; name: string; code: string };
}

export interface DoctorLeave {
  id: string;
  doctorId: string;
  branchId: string | null;
  startDate: string;
  endDate: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  doctor?: { id: string; user: { id: string; fullName: string; avatar?: string }; specialization?: Specialization };
  branch?: { id: string; name: string; code: string } | null;
  requestedBy?: { id: string; fullName: string } | null;
  reviewedBy?: { id: string; fullName: string } | null;
}

export type SlotStatus = "available" | "booked" | "held" | "past";

export interface Slot {
  startTime: string;
  endTime: string;
  startsAt: string;
  endsAt: string;
  status: SlotStatus;
  reason: string | null;
  available: boolean;
}

export interface DayAvailability {
  doctor: { id: string; fullName: string; doctorCode: string; specialization: string; consultationFee: number; avatar?: string };
  branch: { id: string; name: string; code: string; timezone: string; address: string; city: string };
  date: string;
  dayOfWeek: number;
  timezone: string;
  disabled: boolean;
  reason: string | null;
  slots: Slot[];
}

export interface MonthDay {
  date: string;
  dayOfWeek: number;
  disabled: boolean;
  reason: string | null;
  availableCount: number;
  totalCount: number;
}

export interface MonthAvailability {
  doctor: { id: string; fullName: string; doctorCode: string; specialization: string; consultationFee: number };
  branch: { id: string; name: string; code: string; timezone: string };
  month: string;
  days: MonthDay[];
}

export interface SlotHold {
  id: string;
  doctorId: string;
  branchId: string;
  patientId: string | null;
  startsAt: string;
  endsAt: string;
  expiresAt: string;
  expiresInSeconds: number;
  status: string;
}

export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "WAITING"
  | "IN_CONSULTATION"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW"
  | "RESCHEDULED";

export interface QueueEntry {
  id: string;
  branchId: string;
  doctorId: string;
  appointmentId: string;
  patientId: string;
  queueDate: string;
  queueNumber: number;
  status: "WAITING" | "CALLED" | "IN_CONSULTATION" | "COMPLETED" | "SKIPPED";
  priority: number;
  checkedInAt: string;
  calledAt: string | null;
  completedAt: string | null;
  patient?: { id: string; patientCode: string; user?: { id: string; fullName: string; avatar?: string; phone?: string } };
  doctor?: { id: string; user: { id: string; fullName: string; avatar?: string }; specialization?: { id: string; name: string } };
  branch?: { id: string; name: string; code: string; timezone?: string };
  appointment?: { id: string; appointmentCode: string; startsAt: string; endsAt: string; status?: string };
}

export interface Consultation {
  id: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  symptoms: string;
  diagnosis: string;
  notes: string;
  followUpInstructions: string;
  followUpDate: string | null;
  createdAt: string;
  updatedAt?: string;
  appointment?: { id: string; appointmentCode: string; startsAt: string; status: string; branchId: string; branch?: { id: string; name: string; code: string } };
  patient?: PatientProfile;
  doctor?: { id: string; user: { id: string; fullName: string; avatar?: string }; specialization?: Specialization };
  orders?: DiagnosticOrder[];
}

export interface Appointment {
  id: string;
  appointmentCode: string;
  bookingReference: string;
  patientId: string;
  doctorId: string;
  branchId: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  consultationFee: number;
  notes: string;
  bookedById: string | null;
  rescheduledFromId?: string | null;
  cancelReason?: string;
  checkedInAt: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  patient?: PatientProfile;
  doctor?: Doctor;
  branch?: Branch;
  bookedBy?: { id: string; fullName: string; role: Role } | null;
  history?: { id: string; fromStatus: string | null; toStatus: string; note: string; createdAt: string }[];
  queueEntry?: QueueEntry | null;
  consultation?: Consultation | null;
  invoices?: Invoice[];
  invoice?: Invoice | null;
}

export interface DiagnosticCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  isActive?: boolean;
  tests?: DiagnosticTest[];
}

export interface DiagnosticTest {
  id: string;
  categoryId: string;
  code: string;
  name: string;
  description: string;
  price: number;
  turnaroundHours: number;
  isActive: boolean;
  category?: DiagnosticCategory;
}

export interface LabResult {
  id: string;
  orderItemId: string;
  value: string;
  unit: string;
  referenceRange: string;
  flag: "NORMAL" | "HIGH" | "LOW" | "CRITICAL" | "ABNORMAL";
  enteredById?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DiagnosticOrderItem {
  id: string;
  orderId: string;
  testId: string;
  price: number;
  status: string;
  test: DiagnosticTest;
  result: LabResult | null;
}

export interface DiagnosticOrder {
  id: string;
  orderCode: string;
  patientId: string;
  doctorId: string | null;
  branchId: string;
  consultationId: string | null;
  appointmentId: string | null;
  status: string;
  notes: string;
  totalAmount: number;
  createdAt: string;
  updatedAt?: string;
  patient?: PatientProfile;
  doctor?: { id: string; user: { id: string; fullName: string }; specialization?: Specialization } | null;
  branch?: { id: string; name: string; code: string; timezone?: string };
  items: DiagnosticOrderItem[];
  samples?: { id: string; sampleCode: string; sampleType: string; status: string; collectedAt?: string; collectedBy?: { fullName: string } }[];
  report?: MedicalReport | null;
  invoice?: Invoice | null;
}

export interface MedicalReport {
  id: string;
  reportCode: string;
  orderId: string;
  patientId: string;
  branchId: string;
  doctorId: string | null;
  status: "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "PUBLISHED";
  summary: string;
  findings: string;
  reviewedById: string | null;
  reviewedAt: string | null;
  reviewNote: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt?: string;
  patient?: PatientProfile;
  doctor?: { id: string; user: { id: string; fullName: string }; specialization?: Specialization } | null;
  branch?: { id: string; name: string; code: string };
  reviewedBy?: { id: string; fullName: string } | null;
  revisions?: { id: string; revisionNo: number; note: string; content: unknown; createdAt: string; changedBy?: { id: string; fullName: string } }[];
  order?: DiagnosticOrder;
}

export type InvoiceStatus = "UNPAID" | "PARTIAL" | "PAID" | "CANCELLED";
export type PaymentMethod = "CASH" | "CARD" | "BKASH" | "NAGAD" | "BANK";

export interface InvoiceItem {
  id?: string;
  invoiceId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total?: number;
}

export interface Payment {
  id: string;
  paymentNumber: string;
  invoiceId: string;
  amount: number;
  method: PaymentMethod;
  status: string;
  note: string;
  paidAt: string;
  receivedBy?: { id: string; fullName: string } | null;
}

export interface Refund {
  id: string;
  refundNumber: string;
  invoiceId: string;
  paymentId: string | null;
  amount: number;
  reason: string;
  status: "REQUESTED" | "APPROVED" | "REJECTED" | "COMPLETED";
  requestedById?: string;
  reviewedById?: string | null;
  reviewedAt?: string | null;
  note?: string;
  createdAt: string;
  updatedAt?: string;
  invoice?: Invoice;
  payment?: Payment | null;
  requestedBy?: { id: string; fullName: string } | null;
  reviewedBy?: { id: string; fullName: string } | null;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  patientId: string;
  branchId: string;
  appointmentId: string | null;
  orderId: string | null;
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  balance: number;
  status: InvoiceStatus;
  createdAt: string;
  updatedAt?: string;
  patient?: PatientProfile;
  branch?: { id: string; name: string; code: string };
  appointment?: { id: string; appointmentCode: string; startsAt: string; status: string } | null;
  order?: { id: string; orderCode: string; status: string } | null;
  createdBy?: { id: string; fullName: string } | null;
  items?: InvoiceItem[];
  payments?: Payment[];
  refunds?: Refund[];
}

export interface ArticleCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  articleCount?: number;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  categoryId: string;
  authorId: string;
  status: "DRAFT" | "SUBMITTED" | "PUBLISHED" | "REJECTED";
  rejectionReason?: string;
  submittedAt?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  author?: {
    id: string;
    fullName: string;
    avatar: string;
    role: Role;
    doctor?: { id: string; specialization?: { name: string } } | null;
  };
  category?: { id: string; name: string; slug: string };
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  resourceType?: string | null;
  resourceId?: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  description: string;
  metadata?: Record<string, unknown> | null;
  branchId?: string | null;
  createdAt: string;
  actor?: { id: string; fullName: string; email: string; role: Role } | null;
  branch?: { id: string; name: string; code: string } | null;
}

export interface AnalyticsKpis {
  totalPatients: number;
  totalAppointments: number;
  todayAppointments: number;
  completedToday: number;
  upcomingAppointments: number;
  waitingQueue: number;
  activeDoctors: number;
  completionRate: number;
  consultationRevenueTotal: number;
  revenueToday: number;
  paymentsToday: number;
  revenueThisMonth: number;
  outstandingBalance: number;
  outstandingInvoices: number;
  pendingLabOrders: number;
  pendingReports: number;
}

export interface AnalyticsSummary {
  scope: { role: Role; branchId: string | null; branchName: string | null; timezone: string; today: string; days: number };
  kpis: AnalyticsKpis;
  appointmentStatus: { status: string; count: number }[];
  trends: { date: string; appointments: number; completed: number; revenue: number; payments: number }[];
  topDoctors: { doctorId: string; fullName: string; avatar: string; specialization: string; completedAppointments: number; consultationRevenue: number }[];
  topTests: { testId: string; code: string; name: string; timesOrdered: number; revenue: number }[];
  branchPerformance: {
    branchId: string;
    name: string;
    code: string;
    city: string;
    isActive: boolean;
    appointments: number;
    completed: number;
    revenueThisMonth: number;
    outstanding: number;
    pendingLabOrders: number;
  }[];
  recentAppointments: { id: string; appointmentCode: string; startsAt: string; status: string; patientName: string; doctorName: string; branchName: string }[];
  recentActivity: { id: string; action: string; description: string; actorName: string; actorRole: Role | null; createdAt: string }[];
}

export interface PublicQueueDisplay {
  branch: { id: string; name: string; code: string; timezone: string };
  date: string;
  serving: {
    id: string;
    queueNumber: number;
    status: string;
    priority: number;
    patientName: string;
    doctorName: string;
    specialization: string;
    checkedInAt: string;
    calledAt: string | null;
  }[];
  waiting: PublicQueueDisplay["serving"];
}
