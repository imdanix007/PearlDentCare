import { useState } from 'react';
import {
  BarChart3,
  Calendar,
  Settings,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react';
import { BookingDrawer, type BookingPrefill } from './components/BookingDrawer';
import { CollectPaymentModal } from './components/CollectPaymentModal';
import { CompleteConsultationModal } from './components/CompleteConsultationModal';
import { PatientDetailDrawer } from './components/PatientDetailDrawer';
import { PinModal } from './components/PinModal';
import { ReceiptModal } from './components/ReceiptModal';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { ClinicProvider, useClinic } from './context/ClinicContext';
import { AccountingPage } from './pages/AccountingPage';
import { DoctorQueuePage } from './pages/DoctorQueuePage';
import { PatientsPage } from './pages/PatientsPage';
import { SchedulePage } from './pages/SchedulePage';
import { SettingsPage } from './pages/SettingsPage';
import type { Appointment, ClinicRole } from './types';

type TabKey = 'schedule' | 'doctor-queue' | 'patients' | 'accounting' | 'settings';

function AppContent() {
  const { role, doctors, activeDoctorId, switchRole, setActiveDoctorId, settings } = useClinic();
  const [activeTab, setActiveTab] = useState<TabKey>('schedule');

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill | null>(null);
  const [completingAppt, setCompletingAppt] = useState<Appointment | null>(null);
  const [receiptAppt, setReceiptAppt] = useState<Appointment | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [collectTarget, setCollectTarget] = useState<{
    appointmentId: number;
    patientName: string;
    reasonForVisit: string;
    balanceDue: number;
  } | null>(null);

  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const bumpRefresh = () => setRefreshTrigger((n) => n + 1);

  const handleRoleClick = (nextRole: ClinicRole) => {
    switchRole(nextRole);
    if (nextRole === 'Doctor') {
      setActiveTab('doctor-queue');
    } else if (nextRole === 'Receptionist' && activeTab === 'doctor-queue') {
      setActiveTab('schedule');
    } else if (nextRole === 'Admin') {
      setActiveTab('accounting');
    }
  };

  const openBooking = (prefill?: BookingPrefill) => {
    setBookingPrefill(prefill ?? null);
    setBookingOpen(true);
  };

  return (
    <div className="app-shell">
      <header className="topbar no-print">
        <div className="brand">
          <div className="brand-icon">
            <Sparkles size={18} />
          </div>
          <div>
            <span>{settings.clinicName}</span>
            <span className="brand-sub">Dental Appointments & Accounting</span>
          </div>
        </div>

        <nav className="nav-tabs">
          <button
            className={`nav-tab ${activeTab === 'schedule' ? 'active' : ''}`}
            onClick={() => setActiveTab('schedule')}
          >
            <Calendar size={15} /> Schedule
          </button>
          <button
            className={`nav-tab ${activeTab === 'doctor-queue' ? 'active' : ''}`}
            onClick={() => setActiveTab('doctor-queue')}
          >
            <Stethoscope size={15} /> Doctor Queue
          </button>
          <button
            className={`nav-tab ${activeTab === 'patients' ? 'active' : ''}`}
            onClick={() => setActiveTab('patients')}
          >
            <Users size={15} /> Patients & Plans
          </button>
          <button
            className={`nav-tab ${activeTab === 'accounting' ? 'active' : ''}`}
            onClick={() => setActiveTab('accounting')}
          >
            <BarChart3 size={15} /> Accounting
          </button>
          <button
            className={`nav-tab ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <Settings size={15} /> Settings
          </button>
        </nav>

        <div className="role-bar">
          <ThemeSwitcher />
          <div className="role-pill-group">
            {(['Receptionist', 'Doctor', 'Admin'] as ClinicRole[]).map((r) => (
              <button
                key={r}
                className={`role-pill ${role === r ? 'active' : ''}`}
                onClick={() => handleRoleClick(r)}
              >
                {r === 'Admin' && <ShieldCheck size={13} />}
                {r}
              </button>
            ))}
          </div>

          {role === 'Doctor' && doctors.length > 0 && (
            <select
              className="select"
              style={{ width: 'auto', padding: '5px 10px', fontSize: 12.5 }}
              value={activeDoctorId ?? ''}
              onChange={(e) => setActiveDoctorId(Number(e.target.value))}
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </header>

      <main className={`main-content ${receiptAppt ? 'no-print' : ''}`}>
        {activeTab === 'schedule' && (
          <SchedulePage
            onOpenBooking={openBooking}
            onOpenComplete={(a) => setCompletingAppt(a)}
            onOpenPatient={(id) => setSelectedPatientId(id)}
            onOpenReceipt={(a) => setReceiptAppt(a)}
            onOpenCollectDue={(t) => setCollectTarget(t)}
            refreshTrigger={refreshTrigger}
          />
        )}

        {activeTab === 'doctor-queue' && (
          <DoctorQueuePage
            onOpenComplete={(a) => setCompletingAppt(a)}
            onOpenPatient={(id) => setSelectedPatientId(id)}
            refreshTrigger={refreshTrigger}
          />
        )}

        {activeTab === 'patients' && (
          <PatientsPage
            onOpenPatient={(id) => setSelectedPatientId(id)}
            onOpenBooking={openBooking}
            refreshTrigger={refreshTrigger}
          />
        )}

        {activeTab === 'accounting' && (
          <AccountingPage
            onOpenCollectDue={(t) => setCollectTarget(t)}
            onOpenPatient={(id) => setSelectedPatientId(id)}
            refreshTrigger={refreshTrigger}
          />
        )}

        {activeTab === 'settings' && <SettingsPage />}
      </main>

      <PatientDetailDrawer
        patientId={selectedPatientId}
        onClose={() => setSelectedPatientId(null)}
        onScheduleVisit={(prefill) => openBooking(prefill)}
        onOpenReceipt={(a) => setReceiptAppt(a)}
        onCollectDue={(target) => setCollectTarget(target)}
        refreshTrigger={refreshTrigger}
      />

      <BookingDrawer
        open={bookingOpen}
        prefill={bookingPrefill}
        onClose={() => setBookingOpen(false)}
        onSaved={() => bumpRefresh()}
      />

      <CompleteConsultationModal
        appointment={completingAppt}
        onClose={() => setCompletingAppt(null)}
        onCompleted={() => bumpRefresh()}
      />

      <CollectPaymentModal
        target={collectTarget}
        onClose={() => setCollectTarget(null)}
        onCollected={() => bumpRefresh()}
      />

      <ReceiptModal appointment={receiptAppt} onClose={() => setReceiptAppt(null)} />

      <PinModal />
    </div>
  );
}

export function App() {
  return (
    <ClinicProvider>
      <AppContent />
    </ClinicProvider>
  );
}

export default App;
