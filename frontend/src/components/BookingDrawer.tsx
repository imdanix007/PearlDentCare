import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calendar, Phone, Plus, Search, UserPlus, X } from 'lucide-react';
import { api } from '../api';
import { useClinic } from '../context/ClinicContext';
import type { Appointment, PatientSummary } from '../types';
import {
  buildTimeSlots,
  combineDateAndTimeIso,
  formatCurrency,
  getTodayDateInput,
  toDateInput,
  toTimeHHmm,
} from '../utils';

export interface BookingPrefill {
  appointment?: Appointment;
  patient?: { id: number; fullName: string; phone: string; outstandingBalance?: number };
  doctorId?: number;
  date?: string;
  treatmentTypeId?: number | null;
  procedurePlanItemId?: number | null;
  reasonForVisit?: string;
  callNotes?: string;
  sourceFollowUpAppointmentId?: number | null;
}

interface BookingDrawerProps {
  open: boolean;
  prefill?: BookingPrefill | null;
  onClose: () => void;
  onSaved: (appt: Appointment) => void;
}

export function BookingDrawer({ open, prefill, onClose, onSaved }: BookingDrawerProps) {
  const { doctors, treatments, settings } = useClinic();
  const isEditing = Boolean(prefill?.appointment);

  const [patientQuery, setPatientQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PatientSummary[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<{
    id: number;
    fullName: string;
    phone: string;
    outstandingBalance?: number;
  } | null>(null);
  const [isNewPatient, setIsNewPatient] = useState(false);

  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newGender, setNewGender] = useState('');
  const [newMedicalNotes, setNewMedicalNotes] = useState('');

  const [doctorId, setDoctorId] = useState<number>(doctors[0]?.id ?? 1);
  const [dateStr, setDateStr] = useState<string>(getTodayDateInput());
  const [timeSlot, setTimeSlot] = useState<string>('10:00');
  const [treatmentTypeId, setTreatmentTypeId] = useState<number | ''>('');
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [callNotes, setCallNotes] = useState('');
  const [allowOverlap, setAllowOverlap] = useState(false);

  const [dayAppointments, setDayAppointments] = useState<Appointment[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setAllowOverlap(false);

    if (prefill?.appointment) {
      const a = prefill.appointment;
      setSelectedPatient({ id: a.patientId, fullName: a.patientName, phone: a.patientPhone });
      setIsNewPatient(false);
      setDoctorId(a.doctorId);
      setDateStr(toDateInput(a.scheduledStart));
      setTimeSlot(toTimeHHmm(a.scheduledStart));
      setTreatmentTypeId(a.treatmentTypeId ?? '');
      setReasonForVisit(a.reasonForVisit);
      const mins = Math.max(
        15,
        Math.round((new Date(a.scheduledEnd).getTime() - new Date(a.scheduledStart).getTime()) / 60000)
      );
      setDurationMinutes(mins);
      setCallNotes(a.callNotes ?? '');
    } else {
      setSelectedPatient(prefill?.patient ?? null);
      setIsNewPatient(false);
      setPatientQuery('');
      setNewName('');
      setNewPhone('');
      setNewGender('');
      setNewMedicalNotes('');
      setDoctorId(prefill?.doctorId ?? doctors[0]?.id ?? 1);
      setDateStr(prefill?.date ?? getTodayDateInput());
      setTimeSlot('10:00');
      setTreatmentTypeId(prefill?.treatmentTypeId ?? treatments[0]?.id ?? '');
      setReasonForVisit(prefill?.reasonForVisit ?? '');
      setDurationMinutes(
        treatments.find((t) => t.id === (prefill?.treatmentTypeId ?? treatments[0]?.id))
          ?.defaultDurationMinutes ?? 30
      );
      setCallNotes(prefill?.callNotes ?? '');
    }
  }, [open, prefill, doctors, treatments]);

  useEffect(() => {
    if (!open || selectedPatient || isNewPatient) return;
    const handle = setTimeout(async () => {
      try {
        const list = await api.getPatients(patientQuery);
        setSearchResults(list.slice(0, 8));
      } catch {
        setSearchResults([]);
      }
    }, 180);
    return () => clearTimeout(handle);
  }, [open, patientQuery, selectedPatient, isNewPatient]);

  useEffect(() => {
    if (!open || !dateStr || !doctorId) return;
    api
      .getAppointments({ date: dateStr, doctorId })
      .then((list) => setDayAppointments(list))
      .catch(() => setDayAppointments([]));
  }, [open, dateStr, doctorId]);

  const activeDoctor = doctors.find((d) => d.id === doctorId);
  const slots = useMemo(() => {
    if (!activeDoctor) return [];
    return buildTimeSlots(
      activeDoctor.workStartTime,
      activeDoctor.workEndTime,
      activeDoctor.slotMinutes
    );
  }, [activeDoctor]);

  const isSlotBooked = (slot: string): boolean => {
    const startMs = new Date(combineDateAndTimeIso(dateStr, slot)).getTime();
    const endMs = startMs + durationMinutes * 60000;
    return dayAppointments.some((a) => {
      if (prefill?.appointment && a.id === prefill.appointment.id) return false;
      if (a.status === 'Cancelled' || a.status === 'NoShow') return false;
      const aStart = new Date(a.scheduledStart).getTime();
      const aEnd = new Date(a.scheduledEnd).getTime();
      return aStart < endMs && aEnd > startMs;
    });
  };

  if (!open) return null;

  const handleTreatmentChange = (val: string) => {
    if (!val) {
      setTreatmentTypeId('');
      return;
    }
    const id = Number(val);
    setTreatmentTypeId(id);
    const t = treatments.find((item) => item.id === id);
    if (t) {
      setDurationMinutes(t.defaultDurationMinutes);
      if (!reasonForVisit) {
        setReasonForVisit(t.name);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isEditing && !selectedPatient && !isNewPatient) {
      setError('Please select an existing patient or create a new patient.');
      return;
    }

    setSaving(true);
    try {
      const scheduledStart = combineDateAndTimeIso(dateStr, timeSlot);
      if (isEditing && prefill?.appointment) {
        const updated = await api.updateAppointment(prefill.appointment.id, {
          doctorId,
          treatmentTypeId: treatmentTypeId === '' ? null : treatmentTypeId,
          procedurePlanItemId: prefill.appointment.procedurePlanItemId,
          reasonForVisit: reasonForVisit || null,
          scheduledStart,
          durationMinutes,
          callNotes: callNotes || null,
          allowOverlap,
        });
        onSaved(updated);
      } else {
        const created = await api.createAppointment({
          patientId: selectedPatient?.id ?? null,
          newPatient: isNewPatient
            ? {
                fullName: newName,
                phone: newPhone,
                gender: newGender || null,
                medicalNotes: newMedicalNotes || null,
              }
            : null,
          doctorId,
          treatmentTypeId: treatmentTypeId === '' ? null : treatmentTypeId,
          procedurePlanItemId: prefill?.procedurePlanItemId ?? null,
          reasonForVisit: reasonForVisit || null,
          scheduledStart,
          durationMinutes,
          callNotes: callNotes || null,
          allowOverlap,
          sourceFollowUpAppointmentId: prefill?.sourceFollowUpAppointmentId ?? null,
        });
        onSaved(created);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save appointment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="backdrop backdrop-drawer">
      <div className="drawer">
        <div className="modal-header">
          <h3 className="card-title">
            <Calendar size={18} color="var(--primary)" />
            {isEditing
              ? 'Reschedule / Update Appointment'
              : prefill?.sourceFollowUpAppointmentId || prefill?.procedurePlanItemId
              ? 'Schedule Next Visit'
              : 'New Appointment (Phone / Walk-In)'}
          </h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {error && (
              <div className="alert alert-error">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            {/* Patient Selector */}
            <div className="section-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span className="form-label">1. Caller / Patient</span>
                {!isEditing && !selectedPatient && (
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => {
                      setIsNewPatient(!isNewPatient);
                      if (!isNewPatient && /^\d/.test(patientQuery.trim())) {
                        setNewPhone(patientQuery.trim());
                      }
                    }}
                  >
                    {isNewPatient ? (
                      <>
                        <Search size={13} /> Search Existing
                      </>
                    ) : (
                      <>
                        <UserPlus size={13} /> New Caller
                      </>
                    )}
                  </button>
                )}
              </div>

              {selectedPatient ? (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'var(--bg-surface)',
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{selectedPatient.fullName}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', gap: 10 }}>
                      <span>
                        <Phone size={12} style={{ verticalAlign: -2 }} /> {selectedPatient.phone}
                      </span>
                      {selectedPatient.outstandingBalance && selectedPatient.outstandingBalance > 0 ? (
                        <span className="badge badge-unpaid">
                          Due: {formatCurrency(selectedPatient.outstandingBalance, settings.currencySymbol)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  {!isEditing && (
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => setSelectedPatient(null)}
                    >
                      Change
                    </button>
                  )}
                </div>
              ) : isNewPatient ? (
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input
                      className="input"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Kavita Joshi"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone Number *</label>
                    <input
                      className="input"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="+91 98..."
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select className="select" value={newGender} onChange={(e) => setNewGender(e.target.value)}>
                      <option value="">Optional</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Medical Notes / Allergies</label>
                    <input
                      className="input"
                      value={newMedicalNotes}
                      onChange={(e) => setNewMedicalNotes(e.target.value)}
                      placeholder="e.g. Penicillin allergy"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ position: 'relative' }}>
                    <Search
                      size={15}
                      style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-muted)' }}
                    />
                    <input
                      className="input"
                      style={{ paddingLeft: 32 }}
                      placeholder="Type caller phone number or name..."
                      value={patientQuery}
                      onChange={(e) => setPatientQuery(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 180, overflowY: 'auto' }}>
                    {searchResults.map((p) => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => setSelectedPatient(p)}
                        style={{
                          textAlign: 'left',
                          padding: '8px 10px',
                          background: 'var(--bg-surface)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border)',
                          borderRadius: 7,
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600 }}>{p.fullName}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.phone}</div>
                        </div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          {p.outstandingBalance > 0 && (
                            <span className="badge badge-unpaid">
                              Due {formatCurrency(p.outstandingBalance, settings.currencySymbol)}
                            </span>
                          )}
                          <Plus size={15} color="var(--primary)" />
                        </div>
                      </button>
                    ))}
                    {searchResults.length === 0 && (
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '6px 2px' }}>
                        No matching patient found. Click <strong>New Caller</strong> above to register.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Doctor, Date, Treatment */}
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">2. Doctor *</label>
                <select
                  className="select"
                  value={doctorId}
                  onChange={(e) => setDoctorId(Number(e.target.value))}
                  required
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Date *</label>
                <input
                  type="date"
                  className="input"
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Procedure / Consultation Type</label>
                <select
                  className="select"
                  value={treatmentTypeId}
                  onChange={(e) => handleTreatmentChange(e.target.value)}
                >
                  <option value="">Custom / General</option>
                  {treatments.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({formatCurrency(t.defaultFee, settings.currencySymbol)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Duration (mins)</label>
                <select
                  className="select"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                >
                  <option value={15}>15 mins</option>
                  <option value={30}>30 mins</option>
                  <option value={45}>45 mins</option>
                  <option value={60}>60 mins</option>
                  <option value={90}>90 mins</option>
                </select>
              </div>

              <div className="form-group full">
                <label className="form-label">Reason for Visit</label>
                <input
                  className="input"
                  value={reasonForVisit}
                  onChange={(e) => setReasonForVisit(e.target.value)}
                  placeholder="e.g. Tooth pain lower molar, Follow-up crown prep"
                />
              </div>
            </div>

            {/* Slot Picker */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <label className="form-label">3. Select Time Slot ({timeSlot})</label>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={allowOverlap}
                    onChange={(e) => setAllowOverlap(e.target.checked)}
                  />
                  Emergency override (allow overlap)
                </label>
              </div>
              <div className="slot-grid">
                {slots.map((slot) => {
                  const booked = isSlotBooked(slot);
                  return (
                    <button
                      type="button"
                      key={slot}
                      disabled={booked && !allowOverlap}
                      className={`slot-chip ${timeSlot === slot ? 'selected' : ''} ${booked ? 'booked' : ''}`}
                      onClick={() => setTimeSlot(slot)}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Reception / Call Notes</label>
              <textarea
                className="textarea"
                value={callNotes}
                onChange={(e) => setCallNotes(e.target.value)}
                placeholder="Symptoms mentioned on call, preferences, etc."
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Update Appointment' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
