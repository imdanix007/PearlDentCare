import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api';
import { CLINIC_THEMES, DEFAULT_THEME_ID, THEME_STORAGE_KEY, type ThemeId } from '../themes';
import type { ClinicRole, ClinicSettings, Doctor, TreatmentType } from '../types';

interface ClinicContextValue {
  role: ClinicRole;
  activeDoctorId: number | null;
  activeDoctor: Doctor | null;
  doctors: Doctor[];
  treatments: TreatmentType[];
  settings: ClinicSettings;
  loadingBootstrap: boolean;
  themeId: ThemeId;
  setThemeId: (nextTheme: ThemeId) => void;
  switchRole: (nextRole: ClinicRole, nextDoctorId?: number | null) => void;
  setActiveDoctorId: (doctorId: number) => void;
  refreshBootstrap: () => Promise<void>;
  pinModalState: {
    open: boolean;
    targetRole: ClinicRole;
    targetDoctorId: number | null;
  } | null;
  confirmPinAndSwitch: (pin: string) => Promise<string | null>;
  cancelPinModal: () => void;
}

const defaultSettings: ClinicSettings = {
  clinicName: 'SmileCare Dental Clinic',
  address: '',
  phone: '',
  currencySymbol: '₹',
  requirePin: false,
  hasReceptionistPin: false,
  hasAdminPin: false,
};

const ClinicContext = createContext<ClinicContextValue | undefined>(undefined);

export function ClinicProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<ClinicRole>('Receptionist');
  const [activeDoctorId, setActiveDoctorIdState] = useState<number | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [treatments, setTreatments] = useState<TreatmentType[]>([]);
  const [settings, setSettings] = useState<ClinicSettings>(defaultSettings);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [themeId, setThemeIdState] = useState<ThemeId>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(THEME_STORAGE_KEY) : null;
    return CLINIC_THEMES.some((t) => t.id === saved) ? (saved as ThemeId) : DEFAULT_THEME_ID;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeId);
    window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
  }, [themeId]);

  const setThemeId = useCallback((nextTheme: ThemeId) => {
    setThemeIdState(nextTheme);
  }, []);
  const [pinModalState, setPinModalState] = useState<{
    open: boolean;
    targetRole: ClinicRole;
    targetDoctorId: number | null;
  } | null>(null);

  const refreshBootstrap = useCallback(async () => {
    try {
      const [docs, treats, cfg] = await Promise.all([
        api.getDoctors(false),
        api.getTreatments(false),
        api.getSettings(),
      ]);
      setDoctors(docs);
      setTreatments(treats);
      setSettings(cfg);
      setActiveDoctorIdState((prev) => {
        if (prev && docs.some((d) => d.id === prev)) return prev;
        return docs[0]?.id ?? null;
      });
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const switchRole = useCallback(
    (nextRole: ClinicRole, nextDoctorId?: number | null) => {
      const resolvedDocId = nextDoctorId ?? activeDoctorId ?? doctors[0]?.id ?? null;
      if (settings.requirePin) {
        setPinModalState({
          open: true,
          targetRole: nextRole,
          targetDoctorId: nextRole === 'Doctor' ? resolvedDocId : null,
        });
        return;
      }
      setRole(nextRole);
      if (nextRole === 'Doctor' && resolvedDocId) {
        setActiveDoctorIdState(resolvedDocId);
      }
    },
    [activeDoctorId, doctors, settings.requirePin]
  );

  const setActiveDoctorId = useCallback(
    (doctorId: number) => {
      if (settings.requirePin && role === 'Doctor' && doctorId !== activeDoctorId) {
        setPinModalState({
          open: true,
          targetRole: 'Doctor',
          targetDoctorId: doctorId,
        });
        return;
      }
      setActiveDoctorIdState(doctorId);
    },
    [activeDoctorId, role, settings.requirePin]
  );

  const confirmPinAndSwitch = useCallback(
    async (pin: string): Promise<string | null> => {
      if (!pinModalState) return null;
      try {
        const res = await api.verifyPin({
          role: pinModalState.targetRole,
          doctorId: pinModalState.targetDoctorId,
          pin,
        });
        if (!res.valid) {
          return 'Incorrect PIN. Please try again.';
        }
        setRole(pinModalState.targetRole);
        if (pinModalState.targetRole === 'Doctor' && pinModalState.targetDoctorId) {
          setActiveDoctorIdState(pinModalState.targetDoctorId);
        }
        setPinModalState(null);
        return null;
      } catch (err) {
        return err instanceof Error ? err.message : 'Unable to verify PIN.';
      }
    },
    [pinModalState]
  );

  const cancelPinModal = useCallback(() => setPinModalState(null), []);

  const activeDoctor = doctors.find((d) => d.id === activeDoctorId) ?? null;

  return (
    <ClinicContext.Provider
      value={{
        role,
        activeDoctorId,
        activeDoctor,
        doctors,
        treatments,
        settings,
        loadingBootstrap,
        themeId,
        setThemeId,
        switchRole,
        setActiveDoctorId,
        refreshBootstrap,
        pinModalState,
        confirmPinAndSwitch,
        cancelPinModal,
      }}
    >
      {children}
    </ClinicContext.Provider>
  );
}

export function useClinic() {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinic must be used within ClinicProvider');
  return ctx;
}
