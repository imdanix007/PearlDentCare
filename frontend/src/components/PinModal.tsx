import { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export function PinModal() {
  const { pinModalState, confirmPinAndSwitch, cancelPinModal, doctors } = useClinic();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!pinModalState?.open) return null;

  const targetDoctor =
    pinModalState.targetRole === 'Doctor'
      ? doctors.find((d) => d.id === pinModalState.targetDoctorId)
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const err = await confirmPinAndSwitch(pin);
    setSubmitting(false);
    if (err) {
      setError(err);
    } else {
      setPin('');
    }
  };

  return (
    <div className="backdrop">
      <div className="modal" style={{ maxWidth: 380 }}>
        <div className="modal-header">
          <h3 className="card-title">
            <Lock size={17} /> Enter PIN to Switch Role
          </h3>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setPin('');
              setError(null);
              cancelPinModal();
            }}
          >
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Switching to <strong>{pinModalState.targetRole}</strong>
              {targetDoctor ? ` (${targetDoctor.name})` : ''}.
            </div>
            {error && <div className="alert alert-error">{error}</div>}
            <div className="form-group">
              <label className="form-label">4-Digit PIN</label>
              <input
                type="password"
                className="input"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter PIN (e.g. 1234 or 9999)"
                autoFocus
                required
              />
            </div>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setPin('');
                setError(null);
                cancelPinModal();
              }}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Verifying...' : 'Unlock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
