import { useEffect, useState } from 'react';
import { AlertTriangle, CalendarPlus, CheckCircle2, ListPlus, Plus, Trash2, X } from 'lucide-react';
import { api } from '../api';
import { useClinic } from '../context/ClinicContext';
import type { Appointment, PaymentMethod } from '../types';
import { addDaysDateInput, combineDateAndTimeIso, formatCurrency, getTodayDateInput } from '../utils';

interface DraftPlanItem {
  treatmentTypeId: number | '';
  procedureName: string;
  toothNumber: string;
  estimatedFee: string;
  recommendedDate: string;
  notes: string;
}

interface CompleteConsultationModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onCompleted: (updated: Appointment) => void;
}

export function CompleteConsultationModal({
  appointment,
  onClose,
  onCompleted,
}: CompleteConsultationModalProps) {
  const { doctors, treatments, settings, role, activeDoctor } = useClinic();

  const [treatmentTypeId, setTreatmentTypeId] = useState<number | ''>('');
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [toothNumber, setToothNumber] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');

  const [totalFee, setTotalFee] = useState('500');
  const [discount, setDiscount] = useState('0');
  const [discountReason, setDiscountReason] = useState('');
  const [amountReceived, setAmountReceived] = useState('500');
  const [amountTouched, setAmountTouched] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [markLinkedPlanCompleted, setMarkLinkedPlanCompleted] = useState(true);

  const [draftPlanItems, setDraftPlanItems] = useState<DraftPlanItem[]>([]);
  const [nextVisitMode, setNextVisitMode] = useState<'none' | 'recommend' | 'schedule'>('none');
  const [followUpDate, setFollowUpDate] = useState(addDaysDateInput(getTodayDateInput(), 7));
  const [followUpTime, setFollowUpTime] = useState('10:30');
  const [followUpDoctorId, setFollowUpDoctorId] = useState<number>(doctors[0]?.id ?? 1);
  const [followUpTreatmentId, setFollowUpTreatmentId] = useState<number | ''>('');
  const [followUpReason, setFollowUpReason] = useState('');
  const [followUpDuration, setFollowUpDuration] = useState(30);
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [followUpAllowOverlap, setFollowUpAllowOverlap] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!appointment) return;
    setError(null);
    setTreatmentTypeId(appointment.treatmentTypeId ?? '');
    setReasonForVisit(appointment.reasonForVisit);
    setToothNumber(appointment.toothNumber ?? '');
    setClinicalNotes(appointment.clinicalNotes ?? '');

    const matchedTreatment = treatments.find((t) => t.id === appointment.treatmentTypeId);
    const defaultFee = matchedTreatment?.defaultFee ?? 500;
    setTotalFee(String(defaultFee));
    setDiscount('0');
    setDiscountReason('');
    setAmountReceived(String(defaultFee));
    setAmountTouched(false);
    setPaymentMethod('Cash');
    setPaymentReference('');
    setPaymentNotes('');
    setMarkLinkedPlanCompleted(Boolean(appointment.procedurePlanItemId));
    setDraftPlanItems([]);
    setNextVisitMode('none');
    setFollowUpDate(addDaysDateInput(getTodayDateInput(), 7));
    setFollowUpTime('10:30');
    setFollowUpDoctorId(appointment.doctorId);
    setFollowUpTreatmentId('');
    setFollowUpReason('');
    setFollowUpDuration(30);
    setFollowUpNotes('');
    setFollowUpAllowOverlap(false);
  }, [appointment, treatments]);

  if (!appointment) return null;

  const numTotal = Math.max(0, Number(totalFee) || 0);
  const numDiscount = Math.max(0, Math.min(numTotal, Number(discount) || 0));
  const netFee = Math.max(0, numTotal - numDiscount);
  const numReceived = Math.max(0, Number(amountReceived) || 0);
  const balanceDue = Math.max(0, netFee - numReceived);

  const handleTotalOrDiscountChange = (nextTotalStr: string, nextDiscountStr: string) => {
    setTotalFee(nextTotalStr);
    setDiscount(nextDiscountStr);
    if (!amountTouched) {
      const t = Math.max(0, Number(nextTotalStr) || 0);
      const d = Math.max(0, Math.min(t, Number(nextDiscountStr) || 0));
      setAmountReceived(String(Math.max(0, t - d)));
    }
  };

  const handleTreatmentSelect = (val: string) => {
    if (!val) {
      setTreatmentTypeId('');
      return;
    }
    const id = Number(val);
    setTreatmentTypeId(id);
    const t = treatments.find((item) => item.id === id);
    if (t) {
      setReasonForVisit(t.name);
      handleTotalOrDiscountChange(String(t.defaultFee), discount);
    }
  };

  const addDraftPlanItem = () => {
    const first = treatments[0];
    setDraftPlanItems((prev) => [
      ...prev,
      {
        treatmentTypeId: first?.id ?? '',
        procedureName: first?.name ?? '',
        toothNumber: toothNumber,
        estimatedFee: String(first?.defaultFee ?? 0),
        recommendedDate: addDaysDateInput(getTodayDateInput(), 7),
        notes: '',
      },
    ]);
  };

  const updateDraftPlanItem = (index: number, patch: Partial<DraftPlanItem>) => {
    setDraftPlanItems((prev) => prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (numReceived > netFee) {
      setError('Fees received cannot exceed the Net Fee.');
      return;
    }

    setSaving(true);
    try {
      const updated = await api.completeAppointment(appointment.id, {
        treatmentTypeId: treatmentTypeId === '' ? null : treatmentTypeId,
        reasonForVisit: reasonForVisit || null,
        toothNumber: toothNumber || null,
        clinicalNotes: clinicalNotes || null,
        totalFee: numTotal,
        discount: numDiscount,
        discountReason: discountReason || null,
        amountReceived: numReceived,
        paymentMethod,
        paymentReference: paymentReference || null,
        paymentNotes: paymentNotes || null,
        recordedByRole: role,
        recordedByName: role === 'Doctor' ? activeDoctor?.name ?? appointment.doctorName : role,
        markLinkedPlanItemCompleted: markLinkedPlanCompleted,
        addProcedurePlanItems: draftPlanItems
          .filter((d) => d.procedureName.trim())
          .map((d) => ({
            doctorId: appointment.doctorId,
            treatmentTypeId: d.treatmentTypeId === '' ? null : d.treatmentTypeId,
            procedureName: d.procedureName.trim(),
            toothNumber: d.toothNumber.trim() || null,
            estimatedFee: Math.max(0, Number(d.estimatedFee) || 0),
            notes: d.notes.trim() || null,
            recommendedDate: d.recommendedDate || null,
          })),
        followUpRecommendedDate: nextVisitMode === 'recommend' ? followUpDate : null,
        followUpNotes: nextVisitMode !== 'none' ? followUpNotes || followUpReason || null : null,
        scheduleNextVisit:
          nextVisitMode === 'schedule'
            ? {
                doctorId: followUpDoctorId,
                treatmentTypeId: followUpTreatmentId === '' ? null : followUpTreatmentId,
                procedurePlanItemId: null,
                reasonForVisit: followUpReason || null,
                scheduledStart: combineDateAndTimeIso(followUpDate, followUpTime),
                durationMinutes: followUpDuration,
                callNotes: followUpNotes || null,
                allowOverlap: followUpAllowOverlap,
              }
            : null,
      });
      onCompleted(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete consultation.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="backdrop">
      <div className="modal" style={{ maxWidth: 760 }}>
        <div className="modal-header">
          <div>
            <h3 className="card-title">
              <CheckCircle2 size={18} color="var(--emerald)" /> Complete Consultation & Enter Fees
            </h3>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
              Patient: <strong>{appointment.patientName}</strong> ({appointment.patientPhone}) · {appointment.doctorName}
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {appointment.patientMedicalNotes && (
              <div className="alert alert-warning">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Medical Alert:</strong> {appointment.patientMedicalNotes}
                </div>
              </div>
            )}

            {error && (
              <div className="alert alert-error">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            {/* Clinical Summary */}
            <div className="section-box">
              <div className="form-label" style={{ marginBottom: 8 }}>1. Consultation & Treatment Performed</div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Procedure / Treatment</label>
                  <select
                    className="select"
                    value={treatmentTypeId}
                    onChange={(e) => handleTreatmentSelect(e.target.value)}
                  >
                    <option value="">Custom / Consultation</option>
                    {treatments.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({formatCurrency(t.defaultFee, settings.currencySymbol)})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Tooth # (optional)</label>
                  <input
                    className="input"
                    value={toothNumber}
                    onChange={(e) => setToothNumber(e.target.value)}
                    placeholder="e.g. #36, Upper Right"
                  />
                </div>
                <div className="form-group full">
                  <label className="form-label">Visit Description</label>
                  <input
                    className="input"
                    value={reasonForVisit}
                    onChange={(e) => setReasonForVisit(e.target.value)}
                  />
                </div>
                <div className="form-group full">
                  <label className="form-label">Clinical Notes</label>
                  <textarea
                    className="textarea"
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    placeholder="Findings, procedure notes, prescription advice..."
                  />
                </div>
                {appointment.procedurePlanItemId && (
                  <label className="form-group full" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={markLinkedPlanCompleted}
                      onChange={(e) => setMarkLinkedPlanCompleted(e.target.checked)}
                    />
                    <span style={{ fontSize: 13 }}>Mark linked Procedure Plan step as Completed</span>
                  </label>
                )}
              </div>
            </div>

            {/* Fee & Payment Entry */}
            <div className="section-box section-box-accent">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span className="form-label" style={{ color: 'var(--primary-text)' }}>
                  2. Fees & Payment Received ({settings.currencySymbol})
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => {
                      setAmountTouched(true);
                      setAmountReceived(String(netFee));
                    }}
                  >
                    Full ({formatCurrency(netFee, settings.currencySymbol)})
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => {
                      setAmountTouched(true);
                      setAmountReceived(String(Math.round(netFee / 2)));
                    }}
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => {
                      setAmountTouched(true);
                      setAmountReceived('0');
                    }}
                  >
                    Pay Later ({settings.currencySymbol}0)
                  </button>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Total Fee ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    className="input tabular"
                    value={totalFee}
                    onChange={(e) => handleTotalOrDiscountChange(e.target.value, discount)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Discount ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    className="input tabular"
                    value={discount}
                    onChange={(e) => handleTotalOrDiscountChange(totalFee, e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Fees Received Now ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    className="input tabular"
                    style={{ fontWeight: 700, borderColor: 'var(--primary)' }}
                    value={amountReceived}
                    onChange={(e) => {
                      setAmountTouched(true);
                      setAmountReceived(e.target.value);
                    }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select
                    className="select"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI / QR</option>
                    <option value="Card">Card</option>
                    <option value="BankTransfer">Bank Transfer</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reference / Transaction ID</label>
                  <input
                    className="input"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="Optional UPI ref / card slip"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Discount / Payment Note</label>
                  <input
                    className="input"
                    value={paymentNotes || discountReason}
                    onChange={(e) => {
                      setPaymentNotes(e.target.value);
                      if (numDiscount > 0) setDiscountReason(e.target.value);
                    }}
                    placeholder="Optional note"
                  />
                </div>
              </div>

              <div
                style={{
                  marginTop: 12,
                  paddingTop: 10,
                  borderTop: '1px solid var(--accent-panel-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                  fontSize: 13,
                }}
              >
                <span>
                  Net Fee: <strong className="tabular">{formatCurrency(netFee, settings.currencySymbol)}</strong>
                </span>
                <span>
                  Received:{' '}
                  <strong className="tabular" style={{ color: 'var(--emerald)' }}>
                    {formatCurrency(numReceived, settings.currencySymbol)}
                  </strong>
                </span>
                <span>
                  Balance Due:{' '}
                  <strong className="tabular" style={{ color: balanceDue > 0 ? 'var(--rose)' : 'var(--emerald)' }}>
                    {formatCurrency(balanceDue, settings.currencySymbol)}
                  </strong>
                </span>
              </div>
            </div>

            {/* Add to Procedure Plan */}
            <div className="section-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ListPlus size={15} /> 3. Add to Patient Procedure Plan (Optional)
                </span>
                <button type="button" className="btn btn-sm btn-secondary" onClick={addDraftPlanItem}>
                  <Plus size={14} /> Add Planned Procedure
                </button>
              </div>
              {draftPlanItems.length === 0 ? (
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  No upcoming procedures added. Click "Add Planned Procedure" if further treatment (e.g. Crown, Filling) is needed.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {draftPlanItems.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        padding: 10,
                        display: 'grid',
                        gridTemplateColumns: '2fr 1fr 1fr 1fr auto',
                        gap: 8,
                        alignItems: 'end',
                      }}
                    >
                      <div className="form-group">
                        <label className="form-label">Procedure</label>
                        <select
                          className="select"
                          value={item.treatmentTypeId}
                          onChange={(e) => {
                            const tid = e.target.value ? Number(e.target.value) : '';
                            const t = treatments.find((x) => x.id === tid);
                            updateDraftPlanItem(idx, {
                              treatmentTypeId: tid,
                              procedureName: t ? t.name : item.procedureName,
                              estimatedFee: t ? String(t.defaultFee) : item.estimatedFee,
                            });
                          }}
                        >
                          <option value="">Custom</option>
                          {treatments.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Tooth #</label>
                        <input
                          className="input"
                          value={item.toothNumber}
                          onChange={(e) => updateDraftPlanItem(idx, { toothNumber: e.target.value })}
                          placeholder="#36"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Est. Fee ({settings.currencySymbol})</label>
                        <input
                          type="number"
                          className="input tabular"
                          value={item.estimatedFee}
                          onChange={(e) => updateDraftPlanItem(idx, { estimatedFee: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Target Date</label>
                        <input
                          type="date"
                          className="input"
                          value={item.recommendedDate}
                          onChange={(e) => updateDraftPlanItem(idx, { recommendedDate: e.target.value })}
                        />
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setDraftPlanItems((p) => p.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={15} color="var(--rose)" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Schedule Next Visit */}
            <div className="section-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <span className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CalendarPlus size={15} /> 4. Next Visit / Follow-Up Scheduling
                </span>
                <div className="role-pill-group">
                  <button
                    type="button"
                    className={`role-pill ${nextVisitMode === 'none' ? 'active' : ''}`}
                    onClick={() => setNextVisitMode('none')}
                  >
                    None
                  </button>
                  <button
                    type="button"
                    className={`role-pill ${nextVisitMode === 'recommend' ? 'active' : ''}`}
                    onClick={() => setNextVisitMode('recommend')}
                  >
                    Ask Reception to Book
                  </button>
                  <button
                    type="button"
                    className={`role-pill ${nextVisitMode === 'schedule' ? 'active' : ''}`}
                    onClick={() => setNextVisitMode('schedule')}
                  >
                    Book Next Visit Now
                  </button>
                </div>
              </div>

              {nextVisitMode === 'recommend' && (
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Recommended Follow-Up Date</label>
                    <input
                      type="date"
                      className="input"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Follow-Up Instructions</label>
                    <input
                      className="input"
                      value={followUpNotes}
                      onChange={(e) => setFollowUpNotes(e.target.value)}
                      placeholder="e.g. Crown impression after 7 days"
                    />
                  </div>
                </div>
              )}

              {nextVisitMode === 'schedule' && (
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Next Visit Date</label>
                    <input
                      type="date"
                      className="input"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Time Slot</label>
                    <input
                      type="time"
                      className="input"
                      value={followUpTime}
                      onChange={(e) => setFollowUpTime(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Doctor</label>
                    <select
                      className="select"
                      value={followUpDoctorId}
                      onChange={(e) => setFollowUpDoctorId(Number(e.target.value))}
                    >
                      {doctors.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Planned Procedure</label>
                    <select
                      className="select"
                      value={followUpTreatmentId}
                      onChange={(e) => {
                        const tid = e.target.value ? Number(e.target.value) : '';
                        setFollowUpTreatmentId(tid);
                        const t = treatments.find((x) => x.id === tid);
                        if (t) {
                          setFollowUpReason(t.name);
                          setFollowUpDuration(t.defaultDurationMinutes);
                        }
                      }}
                    >
                      <option value="">Follow-up Consultation</option>
                      {treatments.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reason / Notes</label>
                    <input
                      className="input"
                      value={followUpReason}
                      onChange={(e) => setFollowUpReason(e.target.value)}
                      placeholder="e.g. Zirconia Crown Prep"
                    />
                  </div>
                  <div className="form-group" style={{ justifyContent: 'flex-end' }}>
                    <label style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={followUpAllowOverlap}
                        onChange={(e) => setFollowUpAllowOverlap(e.target.checked)}
                      />
                      Allow overlap if slot busy
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={saving}>
              {saving ? 'Saving...' : 'Complete Visit & Save Fee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
