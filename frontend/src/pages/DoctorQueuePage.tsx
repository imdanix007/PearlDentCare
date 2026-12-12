import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  IndianRupee,
  Play,
  Stethoscope,
} from 'lucide-react';
import { api } from '../api';
import { AppointmentStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { useClinic } from '../context/ClinicContext';
import type { Appointment } from '../types';
import { formatCurrency, formatTime, getTodayDateInput, waitMinutesSince } from '../utils';

interface DoctorQueuePageProps {
  onOpenComplete: (appt: Appointment) => void;
  onOpenPatient: (patientId: number) => void;
  refreshTrigger: number;
}

export function DoctorQueuePage({
  onOpenComplete,
  onOpenPatient,
  refreshTrigger,
}: DoctorQueuePageProps) {
  const { doctors, activeDoctorId, activeDoctor, setActiveDoctorId, settings } = useClinic();
  const [selectedDate, setSelectedDate] = useState(getTodayDateInput());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    if (!activeDoctorId) return;
    setLoading(true);
    setError(null);
    try {
      const list = await api.getAppointments({ date: selectedDate, doctorId: activeDoctorId });
      setAppointments(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load doctor queue.');
    } finally {
      setLoading(false);
    }
  }, [activeDoctorId, selectedDate]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue, refreshTrigger]);

  const handleStartConsult = async (apptId: number) => {
    try {
      await api.updateAppointmentStatus(apptId, 'InConsultation');
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start consultation.');
    }
  };

  const priorityOrder: Record<Appointment['status'], number> = {
    InConsultation: 0,
    Waiting: 1,
    Scheduled: 2,
    Completed: 3,
    Cancelled: 4,
    NoShow: 5,
  };

  const sorted = [...appointments].sort((a, b) => {
    const diff = priorityOrder[a.status] - priorityOrder[b.status];
    if (diff !== 0) return diff;
    return new Date(a.scheduledStart).getTime() - new Date(b.scheduledStart).getTime();
  });

  const completedList = appointments.filter((a) => a.status === 'Completed');
  const todayBilled = completedList.reduce((acc, a) => acc + a.netFee, 0);
  const todayCollected = completedList.reduce((acc, a) => acc + a.amountPaid, 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Stethoscope size={22} color="var(--primary)" />
            {activeDoctor ? `${activeDoctor.name}'s Queue` : 'Doctor Consultation Queue'}
          </h1>
          <p className="page-subtitle">
            Conduct consultations, enter fees received, update procedure plans, and schedule next visits.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 'auto' }}
            value={activeDoctorId ?? ''}
            onChange={(e) => setActiveDoctorId(Number(e.target.value))}
          >
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            className="input"
            style={{ width: 'auto' }}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Waiting / Active</div>
          <div className="kpi-value" style={{ color: 'var(--amber)' }}>
            {appointments.filter((a) => a.status === 'Waiting' || a.status === 'InConsultation').length}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Completed Visits</div>
          <div className="kpi-value" style={{ color: 'var(--emerald)' }}>{completedList.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Billed Today</div>
          <div className="kpi-value">{formatCurrency(todayBilled, settings.currencySymbol)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Fees Collected</div>
          <div className="kpi-value" style={{ color: 'var(--primary)' }}>
            {formatCurrency(todayCollected, settings.currencySymbol)}
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 14 }}>{error}</div>}

      {loading ? (
        <div className="card empty-state">Loading queue...</div>
      ) : sorted.length === 0 ? (
        <div className="card empty-state">No patients scheduled for this doctor on {selectedDate}.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {sorted.map((a) => (
            <div
              key={a.id}
              className="card"
              style={{
                padding: '15px 18px',
                borderLeft: `5px solid ${
                  a.status === 'InConsultation'
                    ? 'var(--purple)'
                    : a.status === 'Waiting'
                    ? 'var(--amber)'
                    : a.status === 'Completed'
                    ? 'var(--emerald)'
                    : 'var(--border-strong)'
                }`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span className="tabular" style={{ fontWeight: 600, color: 'var(--text-secondary)', fontSize: 13 }}>
                      <Clock size={13} style={{ verticalAlign: -2 }} /> {formatTime(a.scheduledStart)} –{' '}
                      {formatTime(a.scheduledEnd)}
                    </span>
                    <AppointmentStatusBadge status={a.status} />
                    {a.status === 'Waiting' && a.checkedInAt && (
                      <span style={{ fontSize: 12, color: 'var(--amber)', fontWeight: 600 }}>
                        Checked in {waitMinutesSince(a.checkedInAt)}m ago
                      </span>
                    )}
                    {a.status === 'Completed' && <PaymentStatusBadge status={a.paymentStatus} />}
                  </div>

                  <div style={{ fontSize: 16.5, fontWeight: 700, marginTop: 6 }}>
                    {a.patientName}{' '}
                    <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>
                      ({a.patientPhone})
                    </span>
                  </div>

                  <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                    <strong>Procedure / Reason:</strong> {a.reasonForVisit}
                    {a.toothNumber ? ` · Tooth ${a.toothNumber}` : ''}
                  </div>

                  {a.patientMedicalNotes && (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        marginTop: 6,
                        padding: '3px 9px',
                        borderRadius: 6,
                        background: 'var(--amber-soft)',
                        color: 'var(--amber-text)',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      <AlertTriangle size={13} /> Medical Alert: {a.patientMedicalNotes}
                    </div>
                  )}

                  {a.callNotes && (
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 5 }}>
                      Front desk note: {a.callNotes}
                    </div>
                  )}

                  {a.status === 'Completed' && (
                    <div style={{ fontSize: 13, marginTop: 8 }} className="tabular">
                      Net Fee: <strong>{formatCurrency(a.netFee, settings.currencySymbol)}</strong> · Received:{' '}
                      <strong style={{ color: 'var(--emerald)' }}>
                        {formatCurrency(a.amountPaid, settings.currencySymbol)}
                      </strong>
                      {a.balanceDue > 0 && (
                        <>
                          {' '}
                          · Due:{' '}
                          <strong style={{ color: 'var(--rose)' }}>
                            {formatCurrency(a.balanceDue, settings.currencySymbol)}
                          </strong>
                        </>
                      )}
                      {a.followUpBooked && (
                        <span className="badge badge-completed" style={{ marginLeft: 8 }}>
                          Next Visit Scheduled
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => onOpenPatient(a.patientId)}
                  >
                    <FileText size={14} /> Procedure Plan & History
                  </button>

                  {(a.status === 'Scheduled' || a.status === 'Waiting') && (
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => handleStartConsult(a.id)}
                    >
                      <Play size={14} /> Start Consultation
                    </button>
                  )}

                  {a.status === 'InConsultation' && (
                    <button
                      className="btn btn-success"
                      onClick={() => onOpenComplete(a)}
                    >
                      <CheckCircle2 size={15} /> Complete & Enter Fees
                    </button>
                  )}

                  {a.status === 'Scheduled' || a.status === 'Waiting' ? (
                    <button
                      className="btn btn-sm btn-success"
                      onClick={() => onOpenComplete(a)}
                    >
                      <IndianRupee size={14} /> Quick Complete & Fee
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
