import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Moon, Palette, Sun } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { CLINIC_THEMES } from '../themes';

export function ThemeSwitcher() {
  const { themeId, setThemeId } = useClinic();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const activeTheme = CLINIC_THEMES.find((t) => t.id === themeId) ?? CLINIC_THEMES[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div className="theme-menu-wrap" ref={wrapRef}>
      <button
        type="button"
        className="theme-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-label="Change color theme"
        title={`Theme: ${activeTheme.name}`}
      >
        {activeTheme.isDark ? <Moon size={14} /> : <Sun size={14} />}
        <span
          className="theme-swatch-dot"
          style={{ background: activeTheme.swatches[2] }}
        />
        <span className="theme-trigger-label">{activeTheme.name}</span>
        <ChevronDown size={13} />
      </button>

      {open && (
        <div className="theme-popover" role="menu">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 8px 6px',
              fontSize: 11.5,
              fontWeight: 600,
              color: 'var(--text-muted)',
              borderBottom: '1px solid var(--border)',
              marginBottom: 4,
            }}
          >
            <Palette size={13} /> Clinic Appearance
          </div>
          {CLINIC_THEMES.map((t) => (
            <button
              type="button"
              key={t.id}
              className={`theme-option ${t.id === themeId ? 'active' : ''}`}
              onClick={() => {
                setThemeId(t.id);
                setOpen(false);
              }}
              role="menuitemradio"
              aria-checked={t.id === themeId}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 5 }}>
                  {t.isDark && <Moon size={12} />}
                  {t.name}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.subtitle}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="theme-swatch-row">
                  {t.swatches.map((color, idx) => (
                    <span key={idx} className="theme-swatch-dot" style={{ background: color }} />
                  ))}
                </span>
                {t.id === themeId && <Check size={14} />}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
