export type UserRole = 'consumer' | 'franchisee' | 'admin' | 'developer';

export type BookingStatus =
  | 'Booked'
  | 'Phlebotomist Assigned'
  | 'Sample Collected'
  | 'Testing in Lab'
  | 'Report Ready';

export type CollectionMode = 'Home Collection' | 'Lab Visit' | 'Self-Collection Micro-Kit';

export type PaymentMethod = 'UPI' | 'Card' | 'NetBanking' | 'PayOnCollection';

export interface TestParameter {
  id: string;
  name: string;
  unit: string;
  refMin?: number;
  refMax?: number;
  refIntervalLabel: string;
  optimalMin?: number;
  optimalMax?: number;
  optimalLabel?: string;
  method?: string;
}

export interface LabTest {
  id: string;
  code: string;
  name: string;
  category:
    | 'Hematology'
    | 'Cardiac & Lipid'
    | 'Diabetes'
    | 'Thyroid'
    | 'Liver & Kidney'
    | 'Vitamins & Nutrition'
    | 'Fever & Infection'
    | 'Urine & Routine';
  description: string;
  symptomsKeywords: string[];
  sampleType: 'Whole Blood (EDTA)' | 'Serum' | 'Fluoride Plasma' | 'Urine' | 'Blood & Urine';
  fastingRequired: string;
  turnaroundTime: string;
  mrp: number;
  price: number;
  franchisePrice?: number;
  available: boolean;
  imageUrl?: string;
  parameters: TestParameter[];
}

export interface HealthPackage {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  category: 'Full Body' | 'Senior Care' | 'Fever Panel' | 'Diabetes & Heart';
  includedTestIds: string[];
  totalParametersCount: number;
  fastingRequired: string;
  turnaroundTime: string;
  mrp: number;
  price: number;
  franchisePrice?: number;
  available: boolean;
  imageUrl?: string;
  highlights: string[];
}

export interface CartItem {
  itemId: string;
  itemType: 'test' | 'package';
  name: string;
  price: number;
  mrp: number;
  parametersCount: number;
  fastingRequired: string;
  turnaroundTime: string;
}

export interface PatientInfo {
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  referringDoctor?: string;
  familyMemberId?: string;
}

export interface ParameterResultValue {
  parameterId: string;
  parameterName: string;
  testName: string;
  value: string;
  unit: string;
  refIntervalLabel: string;
  optimalLabel?: string;
  flag: 'Normal' | 'High' | 'Low' | 'Borderline';
  method?: string;
}

export interface DoctorActionPlan {
  summaryHeadline: string;
  dietFocus: string[];
  lifestyleSteps: string[];
  retestInDays: number;
  videoConsultBooked?: {
    doctorName: string;
    slot: string;
    bookedAt: string;
  };
}

export interface LabReport {
  reportNumber: string;
  generatedAt: string;
  verifiedBy: string;
  verifiedTitle: string;
  clinicalNotes: string;
  pdfAttachmentName?: string;
  pdfDataUrl?: string;
  results: ParameterResultValue[];
  actionPlan?: DoctorActionPlan;
}

export interface CustodyTelemetry {
  vacutainerBarcode: string;
  coldChainTempC: number;
  coldChainStatus: '2°C-8°C Verified' | 'Ambient Micro-Kit' | 'Awaiting Pickup';
  collectedAt?: string;
  labAccessionedAt?: string;
  analyzerId?: string;
}

export interface MicroKitTracking {
  kitBarcode: string;
  kitActivated: boolean;
  returnPickupScheduled?: string;
  kitStage: 'Kit Dispatched' | 'Kit Delivered' | 'Sample Activated' | 'Return In Transit' | 'Received at Lab';
}

export interface Booking {
  id: string;
  createdAt: string;
  userId: string;
  patient: PatientInfo;
  items: CartItem[];
  collectionMode: CollectionMode;
  collectionDate: string;
  collectionSlot: string;
  address: string;
  pincode: string;
  phlebotomistId?: string;
  phlebotomistName?: string;
  phlebotomistPhone?: string;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: 'Paid' | 'Pending Collection';
  paidAmount?: number;
  paymentDueDate?: string;
  paymentCollectedAt?: string;
  lastWhatsappReminderAt?: string;
  reminderCount?: number;
  transactionRef?: string;
  couponCode?: string;
  subtotal: number;
  discount: number;
  collectionFee: number;
  gstAmount: number;
  totalAmount: number;
  orderType?: 'consumer' | 'franchisee';
  franchiseeId?: string;
  franchiseeName?: string;
  retailTotal?: number;
  partnerMargin?: number;
  custodyTelemetry?: CustodyTelemetry;
  microKit?: MicroKitTracking;
  report?: LabReport;
}

export interface WhatsAppDispatchLog {
  id: string;
  bookingId: string;
  patientName: string;
  phone: string;
  dueAmount: number;
  dueDate: string;
  servicesSummary: string;
  messageText: string;
  sentAt: string;
  triggeredBy: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  relation: 'Self' | 'Mother' | 'Father' | 'Spouse' | 'Child';
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: string;
  phone: string;
  nextCheckupDue: string;
  biologicalAgeDelta?: number; // e.g. -2 years vs chronological age
}

export interface BiomarkerHistorySeries {
  id: string;
  memberId: string;
  parameterId: string;
  parameterName: string;
  unit: string;
  standardRangeLabel: string;
  optimalRangeLabel: string;
  optimalMin: number;
  optimalMax: number;
  points: Array<{
    date: string;
    value: number;
  }>;
}

export interface PrescriptionRequest {
  id: string;
  createdAt: string;
  patientName: string;
  phone: string;
  pincode: string;
  notes: string;
  fileName: string;
  fileDataUrl?: string;
  status: 'Pending Review' | 'Converted to Booking' | 'Declined';
  convertedBookingId?: string;
}

export interface Coupon {
  code: string;
  description: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrder: number;
  active: boolean;
}

export interface Phlebotomist {
  id: string;
  name: string;
  phone: string;
  zone: string;
  active: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  centerName?: string;
  centerCode?: string;
  status: 'Active' | 'Suspended';
  passwordHint: string;
  permissions: {
    manageBookings: boolean;
    uploadReports: boolean;
    toggleCatalog: boolean;
    manageCoupons: boolean;
  };
  createdAt: string;
}

export interface CmsConfig {
  labName: string;
  logoUrl?: string;
  tagline: string;
  accreditationText: string;
  helplinePhone: string;
  contactPerson?: string;
  supportEmail: string;
  labAddress: string;
  heroTitle: string;
  heroSubtitle: string;
  homeCollectionFee: number;
  freeCollectionThreshold: number;
  serviceablePincodes: string[];
}

export interface PaymentConfig {
  razorpayKeyId: string;
  upiMerchantVpa: string;
  upiMerchantName: string;
  gstRatePercent: number;
  gstin: string;
  smsNotifications: boolean;
  whatsappNotifications: boolean;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  details: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
