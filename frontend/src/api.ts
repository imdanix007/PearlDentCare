import type {
  AccountingSummary,
  Appointment,
  AppointmentStatus,
  ClinicSettings,
  Doctor,
  Expense,
  PatientDetail,
  PatientSummary,
  Payment,
  PaymentMethod,
  ProcedurePlanItem,
  ProcedurePlanStatus,
  TreatmentType,
} from './types';
import { getLocalTzOffsetMinutes } from './utils';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string };
      if (body?.message) message = body.message;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

export const api = {
  // Doctors
  getDoctors: (includeInactive = false) =>
    request<Doctor[]>(`/api/doctors?includeInactive=${includeInactive}`),
  createDoctor: (payload: Omit<Doctor, 'id' | 'hasPin'> & { pin?: string | null }) =>
    request<Doctor>('/api/doctors', { method: 'POST', body: JSON.stringify(payload) }),
  updateDoctor: (id: number, payload: Omit<Doctor, 'id' | 'hasPin'> & { pin?: string | null }) =>
    request<Doctor>(`/api/doctors/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Treatments
  getTreatments: (includeInactive = false) =>
    request<TreatmentType[]>(`/api/treatments?includeInactive=${includeInactive}`),
  createTreatment: (payload: Omit<TreatmentType, 'id'>) =>
    request<TreatmentType>('/api/treatments', { method: 'POST', body: JSON.stringify(payload) }),
  updateTreatment: (id: number, payload: Omit<TreatmentType, 'id'>) =>
    request<TreatmentType>(`/api/treatments/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Patients
  getPatients: (search = '') =>
    request<PatientSummary[]>(`/api/patients?search=${encodeURIComponent(search)}`),
  getPatient: (id: number) => request<PatientDetail>(`/api/patients/${id}`),
  createPatient: (payload: {
    fullName: string;
    phone: string;
    email?: string | null;
    dateOfBirth?: string | null;
    gender?: string | null;
    medicalNotes?: string | null;
  }) => request<PatientSummary>('/api/patients', { method: 'POST', body: JSON.stringify(payload) }),
  updatePatient: (
    id: number,
    payload: {
      fullName: string;
      phone: string;
      email?: string | null;
      dateOfBirth?: string | null;
      gender?: string | null;
      medicalNotes?: string | null;
    }
  ) => request<PatientSummary>(`/api/patients/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Procedure Plans (shared Doctor & Receptionist)
  getProcedurePlan: (patientId: number) =>
    request<ProcedurePlanItem[]>(`/api/patients/${patientId}/procedure-plan`),
  addProcedurePlanItem: (
    patientId: number,
    payload: {
      doctorId?: number | null;
      treatmentTypeId?: number | null;
      procedureName: string;
      toothNumber?: string | null;
      estimatedFee: number;
      status: ProcedurePlanStatus;
      notes?: string | null;
      recommendedDate?: string | null;
      updatedByRole?: string;
    }
  ) =>
    request<ProcedurePlanItem>(`/api/patients/${patientId}/procedure-plan`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProcedurePlanItem: (
    itemId: number,
    payload: {
      doctorId?: number | null;
      treatmentTypeId?: number | null;
      procedureName: string;
      toothNumber?: string | null;
      estimatedFee: number;
      status: ProcedurePlanStatus;
      notes?: string | null;
      recommendedDate?: string | null;
      updatedByRole?: string;
    }
  ) =>
    request<ProcedurePlanItem>(`/api/procedure-plan/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteProcedurePlanItem: (itemId: number) =>
    request<void>(`/api/procedure-plan/${itemId}`, { method: 'DELETE' }),

  // Appointments
  getAppointments: (params: {
    date?: string;
    doctorId?: number;
    status?: AppointmentStatus;
    pendingFollowUps?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params.date) qs.set('date', params.date);
    if (params.doctorId) qs.set('doctorId', String(params.doctorId));
    if (params.status) qs.set('status', params.status);
    if (params.pendingFollowUps) qs.set('pendingFollowUps', 'true');
    qs.set('tzOffsetMinutes', String(getLocalTzOffsetMinutes()));
    return request<Appointment[]>(`/api/appointments?${qs.toString()}`);
  },
  createAppointment: (payload: {
    patientId?: number | null;
    newPatient?: {
      fullName: string;
      phone: string;
      dateOfBirth?: string | null;
      gender?: string | null;
      medicalNotes?: string | null;
    } | null;
    doctorId: number;
    treatmentTypeId?: number | null;
    procedurePlanItemId?: number | null;
    reasonForVisit?: string | null;
    scheduledStart: string;
    durationMinutes?: number | null;
    callNotes?: string | null;
    allowOverlap?: boolean;
    sourceFollowUpAppointmentId?: number | null;
  }) => request<Appointment>('/api/appointments', { method: 'POST', body: JSON.stringify(payload) }),
  updateAppointment: (
    id: number,
    payload: {
      doctorId: number;
      treatmentTypeId?: number | null;
      procedurePlanItemId?: number | null;
      reasonForVisit?: string | null;
      scheduledStart: string;
      durationMinutes: number;
      callNotes?: string | null;
      allowOverlap?: boolean;
    }
  ) => request<Appointment>(`/api/appointments/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateAppointmentStatus: (id: number, status: AppointmentStatus, reason?: string) =>
    request<Appointment>(`/api/appointments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    }),
  completeAppointment: (
    id: number,
    payload: {
      treatmentTypeId?: number | null;
      reasonForVisit?: string | null;
      toothNumber?: string | null;
      clinicalNotes?: string | null;
      totalFee: number;
      discount: number;
      discountReason?: string | null;
      amountReceived: number;
      paymentMethod: PaymentMethod;
      paymentReference?: string | null;
      paymentNotes?: string | null;
      recordedByRole?: string;
      recordedByName?: string;
      markLinkedPlanItemCompleted: boolean;
      addProcedurePlanItems?: Array<{
        doctorId?: number | null;
        treatmentTypeId?: number | null;
        procedureName: string;
        toothNumber?: string | null;
        estimatedFee: number;
        notes?: string | null;
        recommendedDate?: string | null;
      }>;
      followUpRecommendedDate?: string | null;
      followUpNotes?: string | null;
      scheduleNextVisit?: {
        doctorId: number;
        treatmentTypeId?: number | null;
        procedurePlanItemId?: number | null;
        reasonForVisit?: string | null;
        scheduledStart: string;
        durationMinutes: number;
        callNotes?: string | null;
        allowOverlap?: boolean;
      } | null;
    }
  ) => request<Appointment>(`/api/appointments/${id}/complete`, { method: 'POST', body: JSON.stringify(payload) }),

  // Payments
  getPayments: (params: { from?: string; to?: string; doctorId?: number; method?: PaymentMethod }) => {
    const qs = new URLSearchParams();
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    if (params.doctorId) qs.set('doctorId', String(params.doctorId));
    if (params.method) qs.set('method', params.method);
    qs.set('tzOffsetMinutes', String(getLocalTzOffsetMinutes()));
    return request<Payment[]>(`/api/payments?${qs.toString()}`);
  },
  collectPayment: (payload: {
    appointmentId: number;
    amount: number;
    paymentMethod: PaymentMethod;
    referenceNumber?: string | null;
    notes?: string | null;
    recordedByRole?: string;
    recordedByName?: string;
  }) => request<Payment>('/api/payments', { method: 'POST', body: JSON.stringify(payload) }),

  // Expenses
  getExpenses: (params: { from?: string; to?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    if (params.category) qs.set('category', params.category);
    return request<Expense[]>(`/api/expenses?${qs.toString()}`);
  },
  createExpense: (payload: Omit<Expense, 'id' | 'createdAt'>) =>
    request<Expense>('/api/expenses', { method: 'POST', body: JSON.stringify(payload) }),
  updateExpense: (id: number, payload: Omit<Expense, 'id' | 'createdAt'>) =>
    request<Expense>(`/api/expenses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteExpense: (id: number) => request<void>(`/api/expenses/${id}`, { method: 'DELETE' }),

  // Accounting
  getAccountingSummary: (from: string, to: string) =>
    request<AccountingSummary>(
      `/api/accounting/summary?from=${from}&to=${to}&tzOffsetMinutes=${getLocalTzOffsetMinutes()}`
    ),
  getExportCsvUrl: (from: string, to: string) =>
    `/api/accounting/export?from=${from}&to=${to}&tzOffsetMinutes=${getLocalTzOffsetMinutes()}`,

  // Settings & PIN
  getSettings: () => request<ClinicSettings>('/api/settings'),
  updateSettings: (payload: {
    clinicName: string;
    address: string;
    phone: string;
    currencySymbol: string;
    requirePin: boolean;
    receptionistPin?: string | null;
    adminPin?: string | null;
  }) => request<ClinicSettings>('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  verifyPin: (payload: { role: string; doctorId?: number | null; pin: string }) =>
    request<{ valid: boolean }>('/api/roles/verify-pin', { method: 'POST', body: JSON.stringify(payload) }),
};
