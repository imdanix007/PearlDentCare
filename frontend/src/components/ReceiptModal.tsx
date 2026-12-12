import { Printer, X } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import type { Appointment } from '../types';
import { formatCurrency, formatDateOnly, formatDateTime } from '../utils';

interface ReceiptModalProps {
  appointment: Appointment | null;
  onClose: () => void;
}

export function ReceiptModal({ appointment, onClose }: ReceiptModalProps) {
  const { settings } = useClinic();
  if (!appointment) return null;

  return (
    <div className="backdrop print-root">
      <div className="modal receipt-sheet" style={{ maxWidth: 560 }}>
        <div className="modal-header no-print">
          <h3 className="card-title">Patient Fee Receipt</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-sm btn-primary" onClick={() => window.print()}>
              <Printer size={14} /> Print Receipt
            </button>
            <button className="btn btn-ghost btn-sm" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ borderBottom: '2px solid var(--text-primary)', paddingBottom: 10 }}>
            <div style={{ fontSize: 19, fontWeight: 700 }}>{settings.clinicName}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {settings.address} {settings.phone ? `· ${settings.phone}` : ''}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: 13 }}>
            <div>
              <div>
                <strong>Patient:</strong> {appointment.patientName}
              </div>
              <div>
                <strong>Phone:</strong> {appointment.patientPhone}
              </div>
              {appointment.toothNumber && (
                <div>
                  <strong>Tooth #:</strong> {appointment.toothNumber}
                </div>
              )}
            </div>
            <div style={{ textAlign: 'right' }}>
              <div>
                <strong>Receipt #:</strong> DF-{String(appointment.id).padStart(5, '0')}
              </div>
              <div>
                <strong>Doctor:</strong> {appointment.doctorName}
              </div>
              <div>
                <strong>Date:</strong>{' '}
                {appointment.completedAt
                  ? formatDateTime(appointment.completedAt)
                  : formatDateTime(appointment.scheduledStart)}
              </div>
            </div>
          </div>

          <table className="table" style={{ border: '1px solid var(--border)' }}>
            <thead>
              <tr>
                <th>Procedure / Description</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <div style={{ fontWeight: 600 }}>{appointment.reasonForVisit}</div>
                  {appointment.clinicalNotes && (
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {appointment.clinicalNotes}
                    </div>
                  )}
                </td>
                <td style={{ textAlign: 'right' }} className="tabular">
                  {formatCurrency(appointment.totalFee, settings.currencySymbol)}
                </td>
              </tr>
              {appointment.discount > 0 && (
                <tr>
                  <td>Discount {appointment.discountReason ? `(${appointment.discountReason})` : ''}</td>
                  <td style={{ textAlign: 'right', color: 'var(--emerald)' }} className="tabular">
                    -{formatCurrency(appointment.discount, settings.currencySymbol)}
                  </td>
                </tr>
              )}
              <tr style={{ background: 'var(--bg-subtle)' }}>
                <td style={{ fontWeight: 700 }}>Net Fee</td>
                <td style={{ textAlign: 'right', fontWeight: 700 }} className="tabular">
                  {formatCurrency(appointment.netFee, settings.currencySymbol)}
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600, color: 'var(--emerald)' }}>Total Paid</td>
                <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--emerald)' }} className="tabular">
                  {formatCurrency(appointment.amountPaid, settings.currencySymbol)}
                </td>
              </tr>
              {appointment.balanceDue > 0 && (
                <tr>
                  <td style={{ fontWeight: 600, color: 'var(--rose)' }}>Balance Due</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--rose)' }} className="tabular">
                    {formatCurrency(appointment.balanceDue, settings.currencySymbol)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {appointment.payments.length > 0 && (
            <div>
              <div className="form-label" style={{ marginBottom: 6 }}>Payment Breakdown</div>
              {appointment.payments.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12.5,
                    padding: '4px 0',
                    borderBottom: '1px dashed var(--border)',
                  }}
                >
                  <span>
                    {formatDateTime(p.recordedAt)} · {p.paymentMethod}
                    {p.referenceNumber ? ` (${p.referenceNumber})` : ''}
                  </span>
                  <strong className="tabular">{formatCurrency(p.amount, settings.currencySymbol)}</strong>
                </div>
              ))}
            </div>
          )}

          {appointment.followUpRecommendedDate && (
            <div className="alert alert-info" style={{ fontSize: 12.5 }}>
              <div>
                <strong>Next Visit:</strong> {formatDateOnly(appointment.followUpRecommendedDate)}
                {appointment.followUpNotes ? ` — ${appointment.followUpNotes}` : ''}
                {appointment.followUpBooked ? ' (Scheduled)' : ' (Please confirm at reception)'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
