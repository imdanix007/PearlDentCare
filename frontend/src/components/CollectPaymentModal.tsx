import { useEffect, useState } from 'react';
import { AlertTriangle, IndianRupee, X } from 'lucide-react';
import { api } from '../api';
import { useClinic } from '../context/ClinicContext';
import type { PaymentMethod } from '../types';
import { formatCurrency } from '../utils';

interface CollectPaymentTarget {
  appointmentId: number;
  patientName: string;
  reasonForVisit: string;
  balanceDue: number;
}

interface CollectPaymentModalProps {
  target: CollectPaymentTarget | null;
  onClose: () => void;
  onCollected: () => void;
}

export function CollectPaymentModal({ target, onClose, onCollected }: CollectPaymentModalProps) {
  const { settings, role, activeDoctor } = useClinic();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!target) return;
    setAmount(String(target.balanceDue));
    setMethod('Cash');
    setReference('');
    setNotes('');
    setError(null);
  }, [target]);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const num = Number(amount);
    if (!num || num <= 0 || num > target.balanceDue) {
      setError(`Enter an amount between 1 and ${formatCurrency(target.balanceDue, settings.currencySymbol)}.`);
      return;
    }

    setSaving(true);
    try {
      await api.collectPayment({
        appointmentId: target.appointmentId,
        amount: num,
        paymentMethod: method,
        referenceNumber: reference || null,
        notes: notes || null,
        recordedByRole: role,
        recordedByName: role === 'Doctor' ? activeDoctor?.name ?? 'Doctor' : role,
      });
      onCollected();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="backdrop">
      <div className="modal" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <h3 className="card-title">
            <IndianRupee size={17} color="var(--emerald)" /> Collect Balance Due
          </h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="section-box">
              <div style={{ fontWeight: 600 }}>{target.patientName}</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{target.reasonForVisit}</div>
              <div style={{ marginTop: 6, fontSize: 13 }}>
                Outstanding Balance:{' '}
                <strong className="tabular" style={{ color: 'var(--rose)' }}>
                  {formatCurrency(target.balanceDue, settings.currencySymbol)}
                </strong>
              </div>
            </div>

            {error && (
              <div className="alert alert-error">
                <AlertTriangle size={15} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Amount Received ({settings.currencySymbol})</label>
              <input
                type="number"
                step="any"
                min="1"
                max={target.balanceDue}
                className="input tabular"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Payment Method</label>
              <select
                className="select"
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI / QR</option>
                <option value="Card">Card</option>
                <option value="BankTransfer">Bank Transfer</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Reference # (optional)</label>
              <input
                className="input"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="UPI Ref / Slip #"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Notes</label>
              <input
                className="input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Balance settled at front desk"
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={saving}>
              {saving ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
