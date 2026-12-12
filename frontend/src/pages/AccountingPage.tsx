import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Download,
  IndianRupee,
  Plus,
  Printer,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { api } from '../api';
import { useClinic } from '../context/ClinicContext';
import type { AccountingSummary, Expense, Payment, PaymentMethod } from '../types';
import {
  addDaysDateInput,
  formatCurrency,
  formatDateOnly,
  formatDateTime,
  getTodayDateInput,
} from '../utils';

const EXPENSE_CATEGORIES = [
  'Dental Lab',
  'Supplies & Consumables',
  'Rent & Utilities',
  'Staff & Payroll',
  'Maintenance',
  'Miscellaneous',
];

interface AccountingPageProps {
  onOpenCollectDue: (target: {
    appointmentId: number;
    patientName: string;
    reasonForVisit: string;
    balanceDue: number;
  }) => void;
  onOpenPatient: (patientId: number) => void;
  refreshTrigger: number;
}

export function AccountingPage({
  onOpenCollectDue,
  onOpenPatient,
  refreshTrigger,
}: AccountingPageProps) {
  const { settings } = useClinic();
  const today = getTodayDateInput();
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'payments' | 'expenses' | 'dues'>('overview');

  const [summary, setSummary] = useState<AccountingSummary | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add expense modal
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expDate, setExpDate] = useState(today);
  const [expCategory, setExpCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [expDesc, setExpDesc] = useState('');
  const [expVendor, setExpVendor] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expMethod, setExpMethod] = useState<PaymentMethod>('Cash');
  const [savingExp, setSavingExp] = useState(false);

  const loadAccounting = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sum, pays, exps] = await Promise.all([
        api.getAccountingSummary(fromDate, toDate),
        api.getPayments({ from: fromDate, to: toDate }),
        api.getExpenses({ from: fromDate, to: toDate }),
      ]);
      setSummary(sum);
      setPayments(pays);
      setExpenses(exps);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load accounting data.');
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    void loadAccounting();
  }, [loadAccounting, refreshTrigger]);

  const setPresetRange = (preset: 'today' | 'week' | 'month') => {
    const t = getTodayDateInput();
    if (preset === 'today') {
      setFromDate(t);
      setToDate(t);
    } else if (preset === 'week') {
      setFromDate(addDaysDateInput(t, -6));
      setToDate(t);
    } else {
      const [y, m] = t.split('-');
      setFromDate(`${y}-${m}-01`);
      setToDate(t);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingExp(true);
    try {
      await api.createExpense({
        expenseDate: expDate,
        category: expCategory,
        description: expDesc,
        vendor: expVendor || null,
        amount: Number(expAmount),
        paymentMethod: expMethod,
        notes: null,
      });
      setShowExpenseModal(false);
      setExpDesc('');
      setExpVendor('');
      setExpAmount('');
      await loadAccounting();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save expense.');
    } finally {
      setSavingExp(false);
    }
  };

  const handleDeleteExpense = async (id: number) => {
    try {
      await api.deleteExpense(id);
      await loadAccounting();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete expense.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clinic Accounting & EOD Closing</h1>
          <p className="page-subtitle">
            Track fees collected by payment mode, doctor revenue, patient dues, and clinic expenses.
          </p>
        </div>

        <div className="no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={() => setShowExpenseModal(true)}>
            <Plus size={15} /> Log Expense
          </button>
          <a
            href={api.getExportCsvUrl(fromDate, toDate)}
            className="btn btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            <Download size={15} /> Export CSV
          </a>
          <button className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Print EOD Report
          </button>
        </div>
      </div>

      {/* Date Range Controls */}
      <div
        className="card no-print"
        style={{
          padding: '12px 16px',
          marginBottom: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div className="role-pill-group">
          <button className="role-pill" onClick={() => setPresetRange('today')}>
            Today
          </button>
          <button className="role-pill" onClick={() => setPresetRange('week')}>
            Last 7 Days
          </button>
          <button className="role-pill" onClick={() => setPresetRange('month')}>
            This Month
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="form-label">From</span>
          <input
            type="date"
            className="input"
            style={{ width: 'auto' }}
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <span className="form-label">To</span>
          <input
            type="date"
            className="input"
            style={{ width: 'auto' }}
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 14 }}>{error}</div>}

      {loading && !summary ? (
        <div className="card empty-state">Loading accounting summary...</div>
      ) : summary ? (
        <>
          {/* KPI Cards */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">
                <span>Fees Collected</span>
                <TrendingUp size={15} color="var(--emerald)" />
              </div>
              <div className="kpi-value" style={{ color: 'var(--emerald)' }}>
                {formatCurrency(summary.totalCollected, settings.currencySymbol)}
              </div>
              <div className="kpi-sub">
                Billed: {formatCurrency(summary.totalBilled, settings.currencySymbol)} ({summary.completedVisitsCount} visits)
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Clinic Expenses</span>
                <TrendingDown size={15} color="var(--rose)" />
              </div>
              <div className="kpi-value" style={{ color: 'var(--rose)' }}>
                {formatCurrency(summary.totalExpenses, settings.currencySymbol)}
              </div>
              <div className="kpi-sub">{expenses.length} entries in range</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Net Clinic Income</span>
                <Wallet size={15} color="var(--primary)" />
              </div>
              <div
                className="kpi-value"
                style={{ color: summary.netIncome >= 0 ? 'var(--primary)' : 'var(--rose)' }}
              >
                {formatCurrency(summary.netIncome, settings.currencySymbol)}
              </div>
              <div className="kpi-sub">Collected minus expenses</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Outstanding Patient Dues</span>
                <AlertCircle size={15} color="var(--amber)" />
              </div>
              <div className="kpi-value" style={{ color: 'var(--amber)' }}>
                {formatCurrency(summary.totalOutstandingDues, settings.currencySymbol)}
              </div>
              <div className="kpi-sub">{summary.outstandingDues.length} unpaid/partial visits</div>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="no-print" style={{ marginBottom: 16 }}>
            <div className="role-pill-group">
              <button
                className={`role-pill ${activeSubTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveSubTab('overview')}
              >
                EOD Breakdown
              </button>
              <button
                className={`role-pill ${activeSubTab === 'payments' ? 'active' : ''}`}
                onClick={() => setActiveSubTab('payments')}
              >
                Payments Ledger ({payments.length})
              </button>
              <button
                className={`role-pill ${activeSubTab === 'expenses' ? 'active' : ''}`}
                onClick={() => setActiveSubTab('expenses')}
              >
                Expenses ({expenses.length})
              </button>
              <button
                className={`role-pill ${activeSubTab === 'dues' ? 'active' : ''}`}
                onClick={() => setActiveSubTab('dues')}
              >
                Outstanding Dues ({summary.outstandingDues.length})
              </button>
            </div>
          </div>

          {activeSubTab === 'overview' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Collections by Payment Mode</h3>
                </div>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Mode</th>
                        <th>Transactions</th>
                        <th style={{ textAlign: 'right' }}>Total Collected</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.byPaymentMethod.map((m) => (
                        <tr key={m.method}>
                          <td style={{ fontWeight: 600 }}>{m.method}</td>
                          <td className="tabular">{m.count}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700 }} className="tabular">
                            {formatCurrency(m.totalAmount, settings.currencySymbol)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Revenue by Doctor</h3>
                </div>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Doctor</th>
                        <th>Visits</th>
                        <th style={{ textAlign: 'right' }}>Billed</th>
                        <th style={{ textAlign: 'right' }}>Collected</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.byDoctor.map((d) => (
                        <tr key={d.doctorId}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                              <span className="doctor-dot" style={{ background: d.colorTag }} />
                              {d.doctorName}
                            </div>
                          </td>
                          <td className="tabular">{d.completedCount}</td>
                          <td style={{ textAlign: 'right' }} className="tabular">
                            {formatCurrency(d.totalBilled, settings.currencySymbol)}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--emerald)' }} className="tabular">
                            {formatCurrency(d.totalCollected, settings.currencySymbol)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'payments' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Fee Receipts Ledger</h3>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date & Time</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Method</th>
                      <th>Recorded By</th>
                      <th>Reference / Note</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="empty-state">No payments recorded in this date range.</td>
                      </tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p.id}>
                          <td className="tabular" style={{ fontSize: 12.5 }}>
                            {formatDateTime(p.recordedAt)}
                          </td>
                          <td>
                            <button
                              className="btn btn-ghost btn-sm"
                              style={{ padding: 0, fontWeight: 600 }}
                              onClick={() => onOpenPatient(p.patientId)}
                            >
                              {p.patientName}
                            </button>
                          </td>
                          <td>{p.doctorName}</td>
                          <td>
                            <span className="badge badge-completed">{p.paymentMethod}</span>
                          </td>
                          <td style={{ fontSize: 12.5 }}>{p.recordedByName} ({p.recordedByRole})</td>
                          <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                            {p.referenceNumber || p.notes || '—'}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--emerald)' }} className="tabular">
                            {formatCurrency(p.amount, settings.currencySymbol)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeSubTab === 'expenses' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Clinic Expenses</h3>
                <button className="btn btn-sm btn-primary" onClick={() => setShowExpenseModal(true)}>
                  <Plus size={14} /> Add Expense
                </button>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Vendor</th>
                      <th>Mode</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                      <th className="no-print"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="empty-state">No expenses logged in this date range.</td>
                      </tr>
                    ) : (
                      expenses.map((ex) => (
                        <tr key={ex.id}>
                          <td className="tabular">{formatDateOnly(ex.expenseDate)}</td>
                          <td>
                            <span className="badge badge-pending">{ex.category}</span>
                          </td>
                          <td style={{ fontWeight: 500 }}>{ex.description}</td>
                          <td style={{ color: 'var(--text-secondary)' }}>{ex.vendor || '—'}</td>
                          <td>{ex.paymentMethod}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--rose)' }} className="tabular">
                            {formatCurrency(ex.amount, settings.currencySymbol)}
                          </td>
                          <td className="no-print" style={{ textAlign: 'right' }}>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleDeleteExpense(ex.id)}
                              title="Delete expense"
                            >
                              <Trash2 size={14} color="var(--rose)" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeSubTab === 'dues' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Outstanding Patient Balances</h3>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Visit / Treatment</th>
                      <th style={{ textAlign: 'right' }}>Net Fee</th>
                      <th style={{ textAlign: 'right' }}>Paid</th>
                      <th style={{ textAlign: 'right' }}>Balance Due</th>
                      <th className="no-print"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.outstandingDues.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="empty-state">No outstanding patient balances!</td>
                      </tr>
                    ) : (
                      summary.outstandingDues.map((d) => (
                        <tr key={d.appointmentId}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{d.patientName}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.patientPhone}</div>
                          </td>
                          <td>{d.doctorName}</td>
                          <td>{d.reasonForVisit}</td>
                          <td style={{ textAlign: 'right' }} className="tabular">
                            {formatCurrency(d.netFee, settings.currencySymbol)}
                          </td>
                          <td style={{ textAlign: 'right', color: 'var(--emerald)' }} className="tabular">
                            {formatCurrency(d.amountPaid, settings.currencySymbol)}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--rose)' }} className="tabular">
                            {formatCurrency(d.balanceDue, settings.currencySymbol)}
                          </td>
                          <td className="no-print" style={{ textAlign: 'right' }}>
                            <button
                              className="btn btn-sm btn-success"
                              onClick={() =>
                                onOpenCollectDue({
                                  appointmentId: d.appointmentId,
                                  patientName: d.patientName,
                                  reasonForVisit: d.reasonForVisit,
                                  balanceDue: d.balanceDue,
                                })
                              }
                            >
                              <IndianRupee size={13} /> Collect
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}

      {showExpenseModal && (
        <div className="backdrop">
          <div className="modal" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <h3 className="card-title">Log Clinic Expense</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowExpenseModal(false)}>
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleAddExpense}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input
                      type="date"
                      className="input"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                      className="select"
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value)}
                    >
                      {EXPENSE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Description *</label>
                    <input
                      className="input"
                      value={expDesc}
                      onChange={(e) => setExpDesc(e.target.value)}
                      placeholder="e.g. Lab crown invoice, dental consumables"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vendor</label>
                    <input
                      className="input"
                      value={expVendor}
                      onChange={(e) => setExpVendor(e.target.value)}
                      placeholder="Optional vendor"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount ({settings.currencySymbol}) *</label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      className="input tabular"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Paid Via</label>
                    <select
                      className="select"
                      value={expMethod}
                      onChange={(e) => setExpMethod(e.target.value as PaymentMethod)}
                    >
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="Card">Card</option>
                      <option value="BankTransfer">Bank Transfer</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowExpenseModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingExp}>
                  {savingExp ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
