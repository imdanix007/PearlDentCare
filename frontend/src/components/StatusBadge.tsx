import type { AppointmentStatus, PaymentStatus, ProcedurePlanStatus } from '../types';

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  const labels: Record<AppointmentStatus, string> = {
    Scheduled: 'Scheduled',
    Waiting: 'Waiting',
    InConsultation: 'In Consult',
    Completed: 'Completed',
    Cancelled: 'Cancelled',
    NoShow: 'No-Show',
  };

  return <span className={`badge badge-${status.toLowerCase()}`}>{labels[status]}</span>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
}

export function PlanStatusBadge({ status }: { status: ProcedurePlanStatus }) {
  const map: Record<ProcedurePlanStatus, string> = {
    Planned: 'badge-scheduled',
    InProgress: 'badge-inconsultation',
    Completed: 'badge-completed',
    Cancelled: 'badge-cancelled',
  };
  const label: Record<ProcedurePlanStatus, string> = {
    Planned: 'Planned',
    InProgress: 'In Progress',
    Completed: 'Completed',
    Cancelled: 'Cancelled',
  };
  return <span className={`badge ${map[status]}`}>{label[status]}</span>;
}
