export interface BrochureSubsection {
  title: string;
  items: string[];
}

export interface BrochureSection {
  id: 'customer' | 'admin' | 'developer';
  badge: string;
  title: string;
  subtitle: string;
  accentHex: string;
  subsections: BrochureSubsection[];
}

export const DEVELOPER_CREDIT = {
  label: 'Developer',
  name: 'Mr. Mithlesh Kumar',
  website: 'www.mithleshkumar.in',
  phone: '+917541014272',
};

export const BROCHURE_SECTIONS: BrochureSection[] = [
  {
    id: 'customer',
    badge: 'SECTION 01',
    title: 'Customer Panel Features (Patient Storefront & Portal)',
    subtitle: 'Complete online test booking, live sample tracking, digital reports, and preventive health tools.',
    accentHex: '#0369a1',
    subsections: [
      {
        title: 'A. Tests & Packages (Home Storefront)',
        items: [
          'Full Body & Preventive Health Packages with MRP discount, savings %, and included parameter counts.',
          'Individual Pathology Tests Catalog with instant keyword search and category filters (Blood, Diabetes, Thyroid, Liver, Kidney, Vitamins).',
          'Package Comparison Matrix to compare multiple health checkup packages side-by-side before booking.',
          'Test Preparation & Turnaround Info showing fasting instructions, sample type, and same-day reporting time.',
          'Doorstep Pincode Serviceability Checker to verify 60-90 minute home collection availability by 6-digit pincode.',
          'Scannable User Access QR Code modal with printable QR standee and portal link sharing.',
        ],
      },
      {
        title: 'B. Cart & 3-Step Online Booking',
        items: [
          '3 Flexible Collection Modes: Home Sample Collection (free above Rs. 499), Lab Visit (Station Road, Near Siswan Dhala), or Self-Collection Micro-Kit.',
          'Patient & Family Member Selector with collection date and convenient morning/evening time slots.',
          'Promo Coupon Code Support & Multiple Payment Methods: UPI / QR Code, Debit/Credit Card, Net Banking, or Pay on Collection.',
        ],
      },
      {
        title: 'C. Upload Prescription (Upload Rx)',
        items: [
          '1-Click Doctor Prescription Upload (photo or PDF) with patient mobile and pincode so lab staff can prepare the test booking.',
        ],
      },
      {
        title: 'D. My Reports & Live Sample Tracking',
        items: [
          'Live Sample Custody Timeline: Booked -> Phlebotomist Assigned -> Sample Collected -> Testing in Lab -> Report Ready.',
          'MD-Verified Digital & Printable PDF Reports with normal/optimal vs. high/low color flags, diet/lifestyle action plan, and follow-up doctor consult booking.',
          'Self-Collection Micro-Kit barcode activation and return courier pickup scheduling.',
        ],
      },
      {
        title: 'E. Family Health Vault & Free Health Tools',
        items: [
          'Family Health Vault to store multiple family members and view historical biomarker trend graphs (HbA1c, Cholesterol, Hb, Vitamin D).',
          'BMI & BMR Metabolic Calculator, Hydration & Blood Sugar Risk Checker, and Smart Test Suggester.',
        ],
      },
    ],
  },
  {
    id: 'admin',
    badge: 'SECTION 02',
    title: 'Admin Panel Features (Lab Operations & Finance)',
    subtitle: 'End-to-end daily reception workflow, sample queue, digital report publishing, catalog control, and due recovery.',
    accentHex: '#0f766e',
    subsections: [
      {
        title: 'A. Dashboard Overview & Alerts',
        items: [
          'Real-time KPI cards for Active Bookings, Pending Prescriptions, Pending Sample Pickups, Pending Reports, and Received vs. Pending Due Revenue.',
          'Payment Delay Alert banner with 1-click bulk WhatsApp reminders for overdue and due-today patient accounts.',
        ],
      },
      {
        title: 'B. Bookings, Samples & Prescription Requests',
        items: [
          'Update booking status step-by-step from Booked to Report Ready and assign phlebotomists for home pickups.',
          'Filter and search bookings by status, collection mode, patient name, or booking ID.',
          'Review uploaded patient prescriptions and convert them into confirmed bookings in 1 click.',
        ],
      },
      {
        title: 'C. Report Entry & Digital Publishing',
        items: [
          'Structured parameter value entry per patient booking with automatic High/Low reference-range flagging.',
          'Add clinical notes and publish verified reports directly to the customer portal.',
        ],
      },
      {
        title: 'D. Products & Coupons (Catalog Manager)',
        items: [
          'Add New Tests & Packages with name, photo upload/URL, price, MRP, parameters, fasting rules, and description—Publish Live or Save as Draft.',
          'Edit existing products individually, toggle Publish/Pause availability, or remove discontinued items.',
          'Create and toggle discount coupons (flat Rs. off or percentage discount with minimum order rules).',
        ],
      },
      {
        title: 'E. Finance & Due Tracker',
        items: [
          'Complete ledger of Total Billed, Received Amount, Pending Dues, and Delayed/Overdue Accounts with status filter tabs.',
          'Record partial or full cash/UPI/card payments with transaction reference updates.',
          '1-Click Individual & Bulk WhatsApp Payment Reminders pre-filled with Patient Name, Services, Due Date, Amount, and Lab UPI ID.',
        ],
      },
    ],
  },
  {
    id: 'developer',
    badge: 'SECTION 03',
    title: 'Developer Panel Features (Super Admin Controls)',
    subtitle: 'Full system configuration, master catalog CRUD, staff RBAC permissions, gateway APIs, and audit compliance.',
    accentHex: '#1e293b',
    subsections: [
      {
        title: 'A. Master Tests & Packages CRUD',
        items: [
          'Full create, edit, and delete access over master pathology tests, codes, sample types, turnaround times, and biomarker parameter intervals.',
          'Centralized overview of all health packages, MRP vs. selling price margins, and parameter counts.',
        ],
      },
      {
        title: 'B. Users & RBAC Role Permissions',
        items: [
          'Create new Lab Admin staff accounts with email, mobile number, and initial passcode.',
          'Granular permission toggles per admin (Manage Bookings, Upload Reports, Toggle Catalog, Manage Coupons) plus Active/Suspended status control.',
        ],
      },
      {
        title: 'C. CMS, Branding, Pincodes & Payment APIs',
        items: [
          'Update Lab Name, Owner Name, Mobile Number, Email, Address, Logo path, Hero text, and Home Collection fee thresholds live.',
          'Manage serviceable 6-digit pincodes, Razorpay Key ID, UPI Merchant VPA, GSTIN, and automated SMS/WhatsApp notification toggles.',
        ],
      },
      {
        title: 'D. Revenue Analytics & Immutable Audit Logs',
        items: [
          'Collected Online Revenue vs. Pending Pay-on-Collection breakdown and top tests/packages revenue bars.',
          'Immutable system audit trail logging bookings, report publications, payment collections, catalog edits, and CMS updates.',
        ],
      },
    ],
  },
];
