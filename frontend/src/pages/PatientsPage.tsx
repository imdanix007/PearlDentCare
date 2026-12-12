import { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Plus, Search, UserPlus, X } from 'lucide-react';
import { api } from '../api';
import type { BookingPrefill } from '../components/BookingDrawer';
import { useClinic } from '../context/ClinicContext';
import type { PatientSummary } from '../types';
import { formatCurrency, formatDateTime } from '../utils';

interface PatientsPageProps {
  onOpenPatient: (patientId: number) => void;
  onOpenBooking: (prefill: BookingPrefill) => void;
  refreshTrigger: number;
}

export function PatientsPage({ onOpenPatient, onOpenBooking, refreshTrigger }: PatientsPageProps) {
  const { settings } = useClinic();
  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.getPatients(search);
      setPatients(list);
    } catch {
      setPatients([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadPatients();
    }, 150);
    return () => clearTimeout(t);
  }, [loadPatients, refreshTrigger]);

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await api.createPatient({
        fullName,
        phone,
        gender: gender || null,
        medicalNotes: medicalNotes || null,
      });
      setShowAdd(false);
      setFullName('');
      setPhone('');
      setGender('');
      setMedicalNotes('');
      await loadPatients();
      onOpenPatient(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create patient.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Patients & Procedure Plans</h1>
          <p className="page-subtitle">
            Search patients, review visit history, update shared procedure plans, and schedule next visits.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <UserPlus size={15} /> Register Patient
        </button>
      </div>

      <div className="card" style={{ marginBottom: 16, padding: '12px 16px' }}>
        <div style={{ position: 'relative', maxWidth: 420 }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: 10, color: 'var(--text-muted)' }} />
          <input
            className="input"
            style={{ paddingLeft: 34 }}
            placeholder="Search by patient name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Phone</th>
                <th>Medical Notes</th>
                <th>Procedure Plan</th>
                <th>Last Visit</th>
                <th>Outstanding Due</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-state">Loading patients...</td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">No matching patients found.</td>
                </tr>
              ) : (
                patients.map((p) => (
                  <tr key={p.id} className="clickable" onClick={() => onOpenPatient(p.id)}>
                    <td style={{ fontWeight: 600 }}>{p.fullName}</td>
                    <td className="tabular">{p.phone}</td>
                    <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {p.medicalNotes || '—'}
                    </td>
                    <td>
                      {p.plannedProceduresCount > 0 ? (
                        <span className="badge badge-scheduled">{p.plannedProceduresCount} Planned</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>None</span>
                      )}
                    </td>
                    <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {p.lastVisitAt ? formatDateTime(p.lastVisitAt) : 'No visits yet'}
                    </td>
                    <td className="tabular">
                      {p.outstandingBalance > 0 ? (
                        <span className="badge badge-unpaid">
                          {formatCurrency(p.outstandingBalance, settings.currencySymbol)}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--emerald)', fontWeight: 500 }}>Settled</span>
                      )}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => onOpenPatient(p.id)}
                        >
                          Procedure Plan
                        </button>
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => onOpenBooking({ patient: p })}
                        >
                          <CalendarPlus size={13} /> Book
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="backdrop">
          <div className="modal" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <h3 className="card-title">
                <Plus size={17} /> Register New Patient
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowAdd(false)}>
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleCreatePatient}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {error && <div className="alert alert-error">{error}</div>}
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    className="input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number *</label>
                  <input
                    className="input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="select" value={gender} onChange={(e) => setGender(e.target.value)}>
                    <option value="">Optional</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Medical Notes / Allergies</label>
                  <textarea
                    className="textarea"
                    value={medicalNotes}
                    onChange={(e) => setMedicalNotes(e.target.value)}
                    placeholder="Allergies, diabetes, hypertension..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
