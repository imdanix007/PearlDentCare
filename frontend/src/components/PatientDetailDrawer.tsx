import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Edit3,
  IndianRupee,
  ListChecks,
  Phone,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api';
import { useClinic } from '../context/ClinicContext';
import type { Appointment, PatientDetail, ProcedurePlanItem, ProcedurePlanStatus } from '../types';
import { formatCurrency, formatDateOnly, formatDateTime } from '../utils';
import type { BookingPrefill } from './BookingDrawer';
import { AppointmentStatusBadge, PaymentStatusBadge, PlanStatusBadge } from './StatusBadge';

interface PatientDetailDrawerProps {
  patientId: number | null;
  onClose: () => void;
  onScheduleVisit: (prefill: BookingPrefill) => void;
  onOpenReceipt: (appt: Appointment) => void;
  onCollectDue: (target: {
    appointmentId: number;
    patientName: string;
    reasonForVisit: string;
    balanceDue: number;
  }) => void;
  refreshTrigger?: number;
}

export function PatientDetailDrawer({
  patientId,
  onClose,
  onScheduleVisit,
  onOpenReceipt,
  onCollectDue,
  refreshTrigger = 0,
}: PatientDetailDrawerProps) {
  const { doctors, treatments, settings, role } = useClinic();
  const [detail, setDetail] = useState<PatientDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add / Edit Procedure Plan form
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [planTreatmentId, setPlanTreatmentId] = useState<number | ''>('');
  const [planName, setPlanName] = useState('');
  const [planTooth, setPlanTooth] = useState('');
  const [planFee, setPlanFee] = useState('');
  const [planDoctorId, setPlanDoctorId] = useState<number | ''>('');
  const [planStatus, setPlanStatus] = useState<ProcedurePlanStatus>('Planned');
  const [planDate, setPlanDate] = useState('');
  const [planNotes, setPlanNotes] = useState('');
  const [savingPlan, setSavingPlan] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!patientId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getPatient(patientId);
      setDetail(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load patient details.');
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail, refreshTrigger]);

  if (!patientId) return null;

  const openNewPlanForm = () => {
    const first = treatments[0];
    setEditingPlanId(null);
    setPlanTreatmentId(first?.id ?? '');
    setPlanName(first?.name ?? '');
    setPlanTooth('');
    setPlanFee(String(first?.defaultFee ?? 0));
    setPlanDoctorId(doctors[0]?.id ?? '');
    setPlanStatus('Planned');
    setPlanDate('');
    setPlanNotes('');
    setShowPlanForm(true);
  };

  const openEditPlanForm = (item: ProcedurePlanItem) => {
    setEditingPlanId(item.id);
    setPlanTreatmentId(item.treatmentTypeId ?? '');
    setPlanName(item.procedureName);
    setPlanTooth(item.toothNumber ?? '');
    setPlanFee(String(item.estimatedFee));
    setPlanDoctorId(item.doctorId ?? '');
    setPlanStatus(item.status);
    setPlanDate(item.recommendedDate ?? '');
    setPlanNotes(item.notes ?? '');
    setShowPlanForm(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSavingPlan(true);
    try {
      const payload = {
        doctorId: planDoctorId === '' ? null : planDoctorId,
        treatmentTypeId: planTreatmentId === '' ? null : planTreatmentId,
        procedureName: planName,
        toothNumber: planTooth || null,
        estimatedFee: Math.max(0, Number(planFee) || 0),
        status: planStatus,
        notes: planNotes || null,
        recommendedDate: planDate || null,
        updatedByRole: role,
      };
      if (editingPlanId) {
        await api.updateProcedurePlanItem(editingPlanId, payload);
      } else {
        await api.addProcedurePlanItem(detail.id, payload);
      }
      setShowPlanForm(false);
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save procedure plan item.');
    } finally {
      setSavingPlan(false);
    }
  };

  const handleQuickPlanStatus = async (item: ProcedurePlanItem, nextStatus: ProcedurePlanStatus) => {
    try {
      await api.updateProcedurePlanItem(item.id, {
        doctorId: item.doctorId,
        treatmentTypeId: item.treatmentTypeId,
        procedureName: item.procedureName,
        toothNumber: item.toothNumber,
        estimatedFee: item.estimatedFee,
        status: nextStatus,
        notes: item.notes,
        recommendedDate: item.recommendedDate,
        updatedByRole: role,
      });
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update procedure status.');
    }
  };

  const handleDeletePlan = async (itemId: number) => {
    try {
      await api.deleteProcedurePlanItem(itemId);
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete item.');
    }
  };

  return (
    <div className="backdrop backdrop-drawer">
      <div className="drawer" style={{ maxWidth: 680 }}>
        <div className="modal-header">
          <div>
            <h3 className="card-title">{detail?.fullName ?? 'Patient Record'}</h3>
            {detail && (
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', gap: 12, marginTop: 2 }}>
                <span>
                  <Phone size={12} style={{ verticalAlign: -2 }} /> {detail.phone}
                </span>
                {detail.gender && <span>{detail.gender}</span>}
                {detail.outstandingBalance > 0 && (
                  <span className="badge badge-unpaid">
                    Balance Due: {formatCurrency(detail.outstandingBalance, settings.currencySymbol)}
                  </span>
                )}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {detail && (
              <button
                className="btn btn-sm btn-primary"
                onClick={() =>
                  onScheduleVisit({
                    patient: {
                      id: detail.id,
                      fullName: detail.fullName,
                      phone: detail.phone,
                      outstandingBalance: detail.outstandingBalance,
                    },
                  })
                }
              >
                <CalendarPlus size={14} /> Schedule Next Visit
              </button>
            )}
            <button className="btn btn-ghost btn-sm" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {error && <div className="alert alert-error">{error}</div>}
          {loading && !detail ? (
            <div className="empty-state">Loading patient record...</div>
          ) : detail ? (
            <>
              {detail.medicalNotes && (
                <div className="alert alert-warning">
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong>Medical Notes / Allergies:</strong> {detail.medicalNotes}
                  </div>
                </div>
              )}

              {/* Procedure Plan Section (Shared Doctor & Receptionist) */}
              <div className="card">
                <div className="card-header">
                  <h4 className="card-title">
                    <ListChecks size={16} color="var(--primary)" /> Procedure Plan
                  </h4>
                  <button className="btn btn-sm btn-secondary" onClick={openNewPlanForm}>
                    <Plus size={14} /> Add Procedure
                  </button>
                </div>
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {showPlanForm && (
                    <form
                      onSubmit={handleSavePlan}
                      className="section-box"
                      style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 6 }}
                    >
                      <div className="form-grid">
                        <div className="form-group">
                          <label className="form-label">Treatment Template</label>
                          <select
                            className="select"
                            value={planTreatmentId}
                            onChange={(e) => {
                              const tid = e.target.value ? Number(e.target.value) : '';
                              setPlanTreatmentId(tid);
                              const t = treatments.find((x) => x.id === tid);
                              if (t) {
                                setPlanName(t.name);
                                setPlanFee(String(t.defaultFee));
                              }
                            }}
                          >
                            <option value="">Custom Procedure</option>
                            {treatments.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Procedure Name *</label>
                          <input
                            className="input"
                            value={planName}
                            onChange={(e) => setPlanName(e.target.value)}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Tooth #</label>
                          <input
                            className="input"
                            value={planTooth}
                            onChange={(e) => setPlanTooth(e.target.value)}
                            placeholder="#36"
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Est. Fee ({settings.currencySymbol})</label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            className="input tabular"
                            value={planFee}
                            onChange={(e) => setPlanFee(e.target.value)}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Assigned Doctor</label>
                          <select
                            className="select"
                            value={planDoctorId}
                            onChange={(e) => setPlanDoctorId(e.target.value ? Number(e.target.value) : '')}
                          >
                            <option value="">Any Doctor</option>
                            {doctors.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Target / Recommended Date</label>
                          <input
                            type="date"
                            className="input"
                            value={planDate}
                            onChange={(e) => setPlanDate(e.target.value)}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Status</label>
                          <select
                            className="select"
                            value={planStatus}
                            onChange={(e) => setPlanStatus(e.target.value as ProcedurePlanStatus)}
                          >
                            <option value="Planned">Planned</option>
                            <option value="InProgress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Notes</label>
                          <input
                            className="input"
                            value={planNotes}
                            onChange={(e) => setPlanNotes(e.target.value)}
                            placeholder="Plan notes..."
                          />
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button type="button" className="btn btn-sm btn-secondary" onClick={() => setShowPlanForm(false)}>
                          Cancel
                        </button>
                        <button type="submit" className="btn btn-sm btn-primary" disabled={savingPlan}>
                          {savingPlan ? 'Saving...' : editingPlanId ? 'Update Item' : 'Add to Plan'}
                        </button>
                      </div>
                    </form>
                  )}

                  {detail.procedurePlan.length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                      No procedure plan items recorded yet.
                    </div>
                  ) : (
                    detail.procedurePlan.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 9,
                          padding: '10px 12px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 600 }}>{item.procedureName}</span>
                            {item.toothNumber && <span className="badge badge-pending">{item.toothNumber}</span>}
                            <PlanStatusBadge status={item.status} />
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                            Est. <strong className="tabular">{formatCurrency(item.estimatedFee, settings.currencySymbol)}</strong>
                            {item.doctorName ? ` · ${item.doctorName}` : ''}
                            {item.recommendedDate ? ` · Target: ${formatDateOnly(item.recommendedDate)}` : ''}
                            {item.updatedByRole ? ` · Updated by ${item.updatedByRole}` : ''}
                          </div>
                          {item.notes && <div style={{ fontSize: 12.5, marginTop: 3 }}>{item.notes}</div>}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {(item.status === 'Planned' || item.status === 'InProgress') && (
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() =>
                                onScheduleVisit({
                                  patient: {
                                    id: detail.id,
                                    fullName: detail.fullName,
                                    phone: detail.phone,
                                    outstandingBalance: detail.outstandingBalance,
                                  },
                                  doctorId: item.doctorId ?? undefined,
                                  date: item.recommendedDate ?? undefined,
                                  treatmentTypeId: item.treatmentTypeId,
                                  procedurePlanItemId: item.id,
                                  reasonForVisit: item.toothNumber
                                    ? `${item.procedureName} (${item.toothNumber})`
                                    : item.procedureName,
                                  callNotes: item.notes ?? undefined,
                                })
                              }
                            >
                              <CalendarPlus size={13} /> Schedule Visit
                            </button>
                          )}
                          <select
                            className="select"
                            style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                            value={item.status}
                            onChange={(e) => handleQuickPlanStatus(item, e.target.value as ProcedurePlanStatus)}
                          >
                            <option value="Planned">Planned</option>
                            <option value="InProgress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                          <button className="btn btn-ghost btn-sm" onClick={() => openEditPlanForm(item)} title="Edit">
                            <Edit3 size={14} />
                          </button>
                          <button className="btn btn-ghost btn-sm" onClick={() => handleDeletePlan(item.id)} title="Delete">
                            <Trash2 size={14} color="var(--rose)" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Visit & Fee History */}
              <div className="card">
                <div className="card-header">
                  <h4 className="card-title">Visit & Fee History ({detail.appointments.length})</h4>
                </div>
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {detail.appointments.length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No visits yet.</div>
                  ) : (
                    detail.appointments.map((a) => (
                      <div
                        key={a.id}
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 9,
                          padding: '10px 12px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <div>
                            <div style={{ fontWeight: 600 }}>
                              {a.reasonForVisit} {a.toothNumber ? `(${a.toothNumber})` : ''}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {formatDateTime(a.scheduledStart)} · {a.doctorName}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <AppointmentStatusBadge status={a.status} />
                            {a.status === 'Completed' && <PaymentStatusBadge status={a.paymentStatus} />}
                          </div>
                        </div>

                        {a.clinicalNotes && (
                          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 6 }}>
                            {a.clinicalNotes}
                          </div>
                        )}

                        {a.status === 'Completed' && (
                          <div
                            style={{
                              marginTop: 8,
                              paddingTop: 8,
                              borderTop: '1px dashed var(--border)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: 8,
                              fontSize: 12.5,
                            }}
                          >
                            <div className="tabular">
                              Net: <strong>{formatCurrency(a.netFee, settings.currencySymbol)}</strong> · Paid:{' '}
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
                            </div>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                className="btn btn-sm btn-secondary"
                                onClick={() => onOpenReceipt(a)}
                              >
                                <Printer size={13} /> Receipt
                              </button>
                              {a.balanceDue > 0 && (
                                <button
                                  className="btn btn-sm btn-success"
                                  onClick={() =>
                                    onCollectDue({
                                      appointmentId: a.id,
                                      patientName: detail.fullName,
                                      reasonForVisit: a.reasonForVisit,
                                      balanceDue: a.balanceDue,
                                    })
                                  }
                                >
                                  <IndianRupee size={13} /> Collect Due
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
