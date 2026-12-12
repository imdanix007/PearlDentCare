import { useEffect, useState } from 'react';
import { Moon, Palette, Plus, Save, Settings as SettingsIcon, Stethoscope, Tag } from 'lucide-react';
import { api } from '../api';
import { useClinic } from '../context/ClinicContext';
import { CLINIC_THEMES } from '../themes';
import type { Doctor, TreatmentType } from '../types';
import { formatCurrency } from '../utils';

export function SettingsPage() {
  const { settings, refreshBootstrap, themeId, setThemeId } = useClinic();

  const [clinicName, setClinicName] = useState(settings.clinicName);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [requirePin, setRequirePin] = useState(settings.requirePin);
  const [receptionistPin, setReceptionistPin] = useState('');
  const [adminPin, setAdminPin] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [allDoctors, setAllDoctors] = useState<Doctor[]>([]);
  const [allTreatments, setAllTreatments] = useState<TreatmentType[]>([]);

  // Quick Add Doctor
  const [docName, setDocName] = useState('');
  const [docSpecialty, setDocSpecialty] = useState('');
  const [docPhone, setDocPhone] = useState('');
  const [docColor, setDocColor] = useState('#0284c7');

  // Quick Add Treatment
  const [trName, setTrName] = useState('');
  const [trFee, setTrFee] = useState('500');
  const [trMins, setTrMins] = useState('30');

  const loadCatalogs = async () => {
    const [docs, treats] = await Promise.all([api.getDoctors(true), api.getTreatments(true)]);
    setAllDoctors(docs);
    setAllTreatments(treats);
  };

  useEffect(() => {
    setClinicName(settings.clinicName);
    setAddress(settings.address);
    setPhone(settings.phone);
    setCurrencySymbol(settings.currencySymbol);
    setRequirePin(settings.requirePin);
  }, [settings]);

  useEffect(() => {
    void loadCatalogs();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setStatusMsg(null);
    try {
      await api.updateSettings({
        clinicName,
        address,
        phone,
        currencySymbol,
        requirePin,
        receptionistPin: receptionistPin || null,
        adminPin: adminPin || null,
      });
      setReceptionistPin('');
      setAdminPin('');
      await refreshBootstrap();
      setStatusMsg('Clinic settings saved.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;
    await api.createDoctor({
      name: docName,
      specialty: docSpecialty || 'General Dentistry',
      phone: docPhone,
      colorTag: docColor,
      workStartTime: '09:00:00',
      workEndTime: '19:00:00',
      slotMinutes: 30,
      isActive: true,
      pin: null,
    });
    setDocName('');
    setDocSpecialty('');
    setDocPhone('');
    await Promise.all([loadCatalogs(), refreshBootstrap()]);
  };

  const handleAddTreatment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trName.trim()) return;
    await api.createTreatment({
      name: trName,
      defaultFee: Math.max(0, Number(trFee) || 0),
      defaultDurationMinutes: Math.max(15, Number(trMins) || 30),
      isActive: true,
    });
    setTrName('');
    setTrFee('500');
    await Promise.all([loadCatalogs(), refreshBootstrap()]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Clinic Settings & Catalogs</h1>
          <p className="page-subtitle">
            Manage clinic profile, currency, optional role PINs, doctors, and dental procedure fees.
          </p>
        </div>
      </div>

      {statusMsg && <div className="alert alert-info">{statusMsg}</div>}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Palette size={16} color="var(--primary)" /> Appearance & Color Theme
          </h3>
        </div>
        <div className="card-body">
          <div className="theme-grid">
            {CLINIC_THEMES.map((t) => (
              <button
                type="button"
                key={t.id}
                className={`theme-card ${themeId === t.id ? 'active' : ''}`}
                onClick={() => setThemeId(t.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <span style={{ fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {t.isDark && <Moon size={13} />}
                    {t.name}
                  </span>
                  <span className="theme-swatch-row">
                    {t.swatches.map((color, idx) => (
                      <span key={idx} className="theme-swatch-dot" style={{ background: color }} />
                    ))}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.subtitle}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <SettingsIcon size={16} color="var(--primary)" /> Clinic Profile & Access PINs
          </h3>
        </div>
        <form onSubmit={handleSaveSettings} className="card-body">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Clinic Name</label>
              <input className="input" value={clinicName} onChange={(e) => setClinicName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Currency Symbol</label>
              <input className="input" value={currencySymbol} onChange={(e) => setCurrencySymbol(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">New Receptionist PIN (default: 1234)</label>
              <input
                type="password"
                className="input"
                value={receptionistPin}
                onChange={(e) => setReceptionistPin(e.target.value)}
                placeholder="Leave blank to keep existing"
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Admin PIN (default: 9999)</label>
              <input
                type="password"
                className="input"
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                placeholder="Leave blank to keep existing"
              />
            </div>
            <div className="form-group full">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13.5 }}>
                <input
                  type="checkbox"
                  checked={requirePin}
                  onChange={(e) => setRequirePin(e.target.checked)}
                />
                Require PIN when switching roles
              </label>
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <button type="submit" className="btn btn-primary" disabled={savingSettings}>
              <Save size={15} /> {savingSettings ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
        {/* Doctors */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Stethoscope size={16} color="var(--primary)" /> Dentists ({allDoctors.length})
            </h3>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {allDoctors.map((d) => (
              <div
                key={d.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '8px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="doctor-dot" style={{ background: d.colorTag }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>{d.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.specialty}</div>
                  </div>
                </div>
                <span className="badge badge-completed">{d.slotMinutes}m slots</span>
              </div>
            ))}

            <form onSubmit={handleAddDoctor} className="section-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="form-label">Add Dentist</div>
              <input
                className="input"
                placeholder="Dr. Name *"
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                required
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  placeholder="Specialty"
                  value={docSpecialty}
                  onChange={(e) => setDocSpecialty(e.target.value)}
                />
                <input
                  type="color"
                  value={docColor}
                  onChange={(e) => setDocColor(e.target.value)}
                  style={{ width: 44, height: 36, padding: 2, border: '1px solid var(--border-strong)', borderRadius: 6 }}
                />
              </div>
              <button type="submit" className="btn btn-sm btn-secondary">
                <Plus size={14} /> Add Doctor
              </button>
            </form>
          </div>
        </div>

        {/* Treatments */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Tag size={16} color="var(--primary)" /> Treatment & Fee Catalog ({allTreatments.length})
            </h3>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {allTreatments.map((t) => (
                <div
                  key={t.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    padding: '7px 12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{t.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.defaultDurationMinutes} mins</div>
                  </div>
                  <strong className="tabular">{formatCurrency(t.defaultFee, settings.currencySymbol)}</strong>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddTreatment} className="section-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="form-label">Add Procedure</div>
              <input
                className="input"
                placeholder="Procedure Name *"
                value={trName}
                onChange={(e) => setTrName(e.target.value)}
                required
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="input tabular"
                  placeholder={`Fee (${settings.currencySymbol})`}
                  value={trFee}
                  onChange={(e) => setTrFee(e.target.value)}
                />
                <input
                  type="number"
                  min="15"
                  step="15"
                  className="input tabular"
                  placeholder="Mins"
                  value={trMins}
                  onChange={(e) => setTrMins(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-sm btn-secondary">
                <Plus size={14} /> Add Procedure
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
