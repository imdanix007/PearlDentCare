export type AppointmentStatus =
  | 'Scheduled'
  | 'Waiting'
  | 'InConsultation'
  | 'Completed'
  | 'Cancelled'
  | 'NoShow';

export type PaymentStatus = 'Pending' | 'Paid' | 'Partial' | 'Unpaid';

export type PaymentMethod = 'Cash' | 'Card' | 'UPI' | 'BankTransfer';

export type ProcedurePlanStatus = 'Planned' | 'InProgress' | 'Completed' | 'Cancelled';

export type ClinicRole = 'Receptionist' | 'Doctor' | 'Admin';

export interface Doctor {
  id: number;
  name: string;
  specialty: string;
  phone: string;
  colorTag: string;
  workStartTime: string;
  workEndTime: string;
  slotMinutes: number;
  hasPin: boolean;
  isActive: boolean;
}

export interface TreatmentType {
  id: number;
  name: string;
  defaultFee: number;
  defaultDurationMinutes: number;
  isActive: boolean;
}

export interface ProcedurePlanItem {
  id: number;
  patientId: number;
  doctorId: number | null;
  doctorName: string | null;
  treatmentTypeId: number | null;
  procedureName: string;
  toothNumber: string | null;
  estimatedFee: number;
  status: ProcedurePlanStatus;
  notes: string | null;
  recommendedDate: string | null;
  updatedByRole: string | null;
  updatedAt: string;
}

export interface Payment {
  id: number;
  appointmentId: number;
  patientId: number;
  patientName: string;
  patientPhone: string;
  doctorId: number;
  doctorName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber: string | null;
  notes: string | null;
  recordedByRole: string;
  recordedByName: string;
  recordedAt: string;
}

export interface Appointment {
  id: number;
  patientId: number;
  patientName: string;
  patientPhone: string;
  patientMedicalNotes: string | null;
  doctorId: number;
  doctorName: string;
  doctorColorTag: string;
  treatmentTypeId: number | null;
  treatmentName: string | null;
  procedurePlanItemId: number | null;
  reasonForVisit: string;
  scheduledStart: string;
  scheduledEnd: string;
  status: AppointmentStatus;
  checkedInAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  callNotes: string | null;
  clinicalNotes: string | null;
  toothNumber: string | null;
  followUpRecommendedDate: string | null;
  followUpNotes: string | null;
  followUpBooked: boolean;
  nextAppointmentId: number | null;
  totalFee: number;
  discount: number;
  discountReason: string | null;
  netFee: number;
  amountPaid: number;
  balanceDue: number;
  paymentStatus: PaymentStatus;
  payments: Payment[];
}

export interface PatientSummary {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  medicalNotes: string | null;
  lastVisitAt: string | null;
  outstandingBalance: number;
  plannedProceduresCount: number;
}

export interface PatientDetail {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  medicalNotes: string | null;
  outstandingBalance: number;
  procedurePlan: ProcedurePlanItem[];
  appointments: Appointment[];
}

export interface Expense {
  id: number;
  expenseDate: string;
  category: string;
  description: string;
  vendor: string | null;
  amount: number;
  paymentMethod: PaymentMethod;
  notes: string | null;
  createdAt: string;
}

export interface AccountingSummary {
  fromDate: string;
  toDate: string;
  totalBilled: number;
  totalCollected: number;
  totalExpenses: number;
  netIncome: number;
  totalOutstandingDues: number;
  completedVisitsCount: number;
  byPaymentMethod: Array<{ method: PaymentMethod; totalAmount: number; count: number }>;
  byDoctor: Array<{
    doctorId: number;
    doctorName: string;
    colorTag: string;
    completedCount: number;
    totalBilled: number;
    totalCollected: number;
    outstandingDue: number;
  }>;
  outstandingDues: Array<{
    appointmentId: number;
    patientId: number;
    patientName: string;
    patientPhone: string;
    doctorId: number;
    doctorName: string;
    reasonForVisit: string;
    completedAt: string | null;
    netFee: number;
    amountPaid: number;
    balanceDue: number;
  }>;
}

export interface ClinicSettings {
  clinicName: string;
  address: string;
  phone: string;
  currencySymbol: string;
  requirePin: boolean;
  hasReceptionistPin: boolean;
  hasAdminPin: boolean;
}
