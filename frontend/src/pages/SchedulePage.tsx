import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  FileText,
  IndianRupee,
  PhoneCall,
  Plus,
  Printer,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { api } from '../api';
import type { BookingPrefill } from '../components/BookingDrawer';
import { AppointmentStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { useClinic } from '../context/ClinicContext';
import type { Appointment } from '../types';
import {
  addDaysDateInput,
  formatCurrency,
  formatDateOnly,
  formatTime,
  getTodayDateInput,
  waitMinutesSince,
} from '../utils';

interface SchedulePageProps {
  onOpenBooking: (prefill?: BookingPrefill) => void;
  onOpenComplete: (appt: Appointment) => void;
  onOpenPatient: (patientId: number) => void;
  onOpenReceipt: (appt: Appointment) => void;
  onOpenCollectDue: (target: {
    appointmentId: number;
    patientName: string;
    reasonForVisit: string;
    balanceDue: number;
  }) => void;
  refreshTrigger: number;
}

export function SchedulePage({
  onOpenBooking,
  onOpenComplete,
  onOpenPatient,
  onOpenReceipt,
  onOpenCollectDue,
  refreshTrigger,
}: SchedulePageProps) {
  const { doctors, settings } = useClinic();
  const [selectedDate, setSelectedDate] = useState(getTodayDateInput());
  const [filterDoctorId, setFilterDoctorId] = useState<number | ''>('');
  const [viewMode, setViewMode] = useState<'columns' | 'list'>('columns');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pendingFollowUps, setPendingFollowUps] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [appts, followUps] = await Promise.all([
        api.getAppointments({
          date: selectedDate,
          doctorId: filterDoctorId === '' ? undefined : filterDoctorId,
        }),
        api.getAppointments({ pendingFollowUps: true }),
      ]);
      setAppointments(appts);
      setPendingFollowUps(followUps);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load schedule.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, filterDoctorId]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshTrigger]);

  const handleStatusChange = async (apptId: number, status: Appointment['status']) => {
    try {
      await api.updateAppointmentStatus(apptId, status);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const visibleDoctors =
    filterDoctorId === '' ? doctors : doctors.filter((d) => d.id === filterDoctorId);

  const counts = {
    total: appointments.filter((a) => a.status !== 'Cancelled' && a.status !== 'NoShow').length,
    waiting: appointments.filter((a) => a.status === 'Waiting').length,
    inConsult: appointments.filter((a) => a.status === 'InConsultation').length,
    completed: appointments.filter((a) => a.status === 'Completed').length,
  };

  const renderActions = (a: Appointment) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
      {a.status === 'Scheduled' && (
        <>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => handleStatusChange(a.id, 'Waiting')}
          >
            <UserCheck size={13} /> Check In
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => onOpenBooking({ appointment: a })}
          >
            <Edit3 size={13} /> Reschedule
          </button>
          <button
            className="btn btn-sm btn-ghost"
            onClick={() => handleStatusChange(a.id, 'Cancelled')}
            title="Cancel appointment"
          >
            <XCircle size={13} color="var(--rose)" />
          </button>
        </>
      )}
      {a.status === 'Waiting' && (
        <>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => handleStatusChange(a.id, 'InConsultation')}
          >
            Start Consult
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => onOpenBooking({ appointment: a })}
          >
            Edit
          </button>
        </>
      )}
      {a.status === 'InConsultation' && (
        <button className="btn btn-sm btn-success" onClick={() => onOpenComplete(a)}>
          Complete & Enter Fees
        </button>
      )}
      {a.status === 'Completed' && a.balanceDue > 0 && (
        <button
          className="btn btn-sm btn-success"
          onClick={() =>
            onOpenCollectDue({
              appointmentId: a.id,
              patientName: a.patientName,
              reasonForVisit: a.reasonForVisit,
              balanceDue: a.balanceDue,
            })
          }
        >
          <IndianRupee size={13} /> Collect Due ({formatCurrency(a.balanceDue, settings.currencySymbol)})
        </button>
      )}
      {a.status === 'Completed' && (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => onOpenReceipt(a)}
        >
          <Printer size={13} /> Receipt
        </button>
      )}
      <button
        className="btn btn-sm btn-ghost"
        onClick={() => onOpenPatient(a.patientId)}
        title="Patient & Procedure Plan"
      >
        <FileText size={13} /> Plan / History
      </button>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clinic Schedule & Front Desk</h1>
          <p className="page-subtitle">
            Answer incoming calls, check patients in, and manage next-visit follow-ups.
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => onOpenBooking({ date: selectedDate, doctorId: filterDoctorId || undefined })}
        >
          <PhoneCall size={15} /> New Appointment (Call)
        </button>
      </div>

      {/* Summary Bar */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Active Appointments</div>
          <div className="kpi-value">{counts.total}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Waiting Room</div>
          <div className="kpi-value" style={{ color: 'var(--amber)' }}>{counts.waiting}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">In Consultation</div>
          <div className="kpi-value" style={{ color: 'var(--purple)' }}>{counts.inConsult}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Completed</div>
          <div className="kpi-value" style={{ color: 'var(--emerald)' }}>{counts.completed}</div>
        </div>
      </div>

      {/* Pending Follow-Ups Banner */}
      {pendingFollowUps.length > 0 && (
        <div className="card followup-banner">
          <div className="card-header" style={{ borderBottomColor: 'var(--info-panel-border)' }}>
            <h3 className="card-title" style={{ color: 'var(--info-panel-text)' }}>
              <CalendarPlus size={17} /> Pending Next-Visit Follow-Ups ({pendingFollowUps.length})
            </h3>
            <span style={{ fontSize: 12.5, color: 'var(--info-panel-text)' }}>
              Recommended by doctors — book before patient leaves or call back
            </span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pendingFollowUps.map((f) => (
              <div
                key={f.id}
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--info-panel-border)',
                  borderRadius: 9,
                  padding: '10px 14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {f.patientName}{' '}
                    <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>({f.patientPhone})</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    Recommended by {f.doctorName} for{' '}
                    <strong>{f.followUpRecommendedDate ? formatDateOnly(f.followUpRecommendedDate) : 'Soon'}</strong>
                    {f.followUpNotes ? ` · ${f.followUpNotes}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => onOpenPatient(f.patientId)}
                  >
                    Procedure Plan
                  </button>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() =>
                      onOpenBooking({
                        patient: { id: f.patientId, fullName: f.patientName, phone: f.patientPhone },
                        doctorId: f.doctorId,
                        date: f.followUpRecommendedDate ?? addDaysDateInput(getTodayDateInput(), 7),
                        reasonForVisit: f.followUpNotes ?? `Follow-up: ${f.reasonForVisit}`,
                        callNotes: f.followUpNotes ?? undefined,
                        sourceFollowUpAppointmentId: f.id,
                      })
                    }
                  >
                    <Plus size={14} /> Schedule Next Visit
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Controls */}
      <div
        className="card"
        style={{
          marginBottom: 16,
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setSelectedDate(addDaysDateInput(selectedDate, -1))}
          >
            <ChevronLeft size={15} />
          </button>
          <input
            type="date"
            className="input"
            style={{ width: 'auto' }}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setSelectedDate(addDaysDateInput(selectedDate, 1))}
          >
            <ChevronRight size={15} />
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setSelectedDate(getTodayDateInput())}
          >
            Today
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 'auto' }}
            value={filterDoctorId}
            onChange={(e) => setFilterDoctorId(e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">All Doctors</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <div className="role-pill-group">
            <button
              className={`role-pill ${viewMode === 'columns' ? 'active' : ''}`}
              onClick={() => setViewMode('columns')}
            >
              Doctor Columns
            </button>
            <button
              className={`role-pill ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              List View
            </button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 14 }}>{error}</div>}

      {loading ? (
        <div className="card empty-state">Loading schedule...</div>
      ) : viewMode === 'columns' ? (
        <div className="doctor-columns">
          {visibleDoctors.map((doc) => {
            const docAppts = appointments.filter((a) => a.doctorId === doc.id);
            return (
              <div key={doc.id} className="doctor-col">
                <div className="doctor-col-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="doctor-dot" style={{ background: doc.colorTag }} />
                    <div>
                      <div style={{ fontWeight: 600 }}>{doc.name}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{doc.specialty}</div>
                    </div>
                  </div>
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => onOpenBooking({ date: selectedDate, doctorId: doc.id })}
                  >
                    <Plus size={13} /> Book
                  </button>
                </div>

                <div className="appt-list">
                  {docAppts.length === 0 ? (
                    <div className="empty-state" style={{ padding: '24px 12px', fontSize: 13 }}>
                      No appointments for this day.
                    </div>
                  ) : (
                    docAppts.map((a) => (
                      <div
                        key={a.id}
                        className="appt-card"
                        style={{ borderLeftColor: doc.colorTag }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <div className="tabular" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Clock size={12} />
                            {formatTime(a.scheduledStart)} – {formatTime(a.scheduledEnd)}
                          </div>
                          <AppointmentStatusBadge status={a.status} />
                        </div>

                        <div style={{ fontWeight: 700, fontSize: 14.5, marginTop: 6 }}>
                          {a.patientName}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {a.patientPhone} · {a.reasonForVisit}
                        </div>

                        {a.status === 'Waiting' && a.checkedInAt && (
                          <div style={{ fontSize: 12, color: 'var(--amber)', fontWeight: 600, marginTop: 4 }}>
                            Waiting {waitMinutesSince(a.checkedInAt)} mins
                          </div>
                        )}

                        {a.callNotes && (
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                            Note: {a.callNotes}
                          </div>
                        )}

                        {a.status === 'Completed' && (
                          <div
                            style={{
                              marginTop: 8,
                              paddingTop: 7,
                              borderTop: '1px dashed var(--border)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: 12.5,
                            }}
                          >
                            <span className="tabular">
                              Fee: <strong>{formatCurrency(a.netFee, settings.currencySymbol)}</strong> · Paid:{' '}
                              <strong style={{ color: 'var(--emerald)' }}>
                                {formatCurrency(a.amountPaid, settings.currencySymbol)}
                              </strong>
                            </span>
                            <PaymentStatusBadge status={a.paymentStatus} />
                          </div>
                        )}

                        {renderActions(a)}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Visit / Procedure</th>
                  <th>Status</th>
                  <th>Fee / Payment</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty-state">
                      <Calendar size={22} style={{ marginBottom: 6 }} />
                      <div>No appointments scheduled for {formatDateOnly(selectedDate)}.</div>
                    </td>
                  </tr>
                ) : (
                  appointments.map((a) => (
                    <tr key={a.id}>
                      <td className="tabular" style={{ fontWeight: 600 }}>
                        {formatTime(a.scheduledStart)}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{a.patientName}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{a.patientPhone}</div>
                      </td>
                      <td>{a.doctorName}</td>
                      <td>{a.reasonForVisit}</td>
                      <td>
                        <AppointmentStatusBadge status={a.status} />
                      </td>
                      <td className="tabular">
                        {a.status === 'Completed' ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span>
                              {formatCurrency(a.amountPaid, settings.currencySymbol)} /{' '}
                              {formatCurrency(a.netFee, settings.currencySymbol)}
                            </span>
                            <PaymentStatusBadge status={a.paymentStatus} />
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                      <td>{renderActions(a)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
