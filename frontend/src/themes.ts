export type ThemeId =
  | 'clinical-teal'
  | 'sapphire'
  | 'emerald-studio'
  | 'warm-ivory'
  | 'midnight-dark';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  swatches: [string, string, string]; // [background, surface, primary]
}

export const CLINIC_THEMES: ThemeDefinition[] = [
  {
    id: 'clinical-teal',
    name: 'Clinical Teal',
    subtitle: 'Seafoam teal canvas & porcelain cards',
    isDark: false,
    swatches: ['#dff0ee', '#f8fdfc', '#0d9488'],
  },
  {
    id: 'sapphire',
    name: 'Sapphire Medical',
    subtitle: 'Cool azure canvas & royal blue',
    isDark: false,
    swatches: ['#dbe7fa', '#f7faff', '#2563eb'],
  },
  {
    id: 'emerald-studio',
    name: 'Emerald Studio',
    subtitle: 'Botanical sage canvas & emerald',
    isDark: false,
    swatches: ['#d8efe3', '#f7fcf9', '#059669'],
  },
  {
    id: 'warm-ivory',
    name: 'Warm Ivory',
    subtitle: 'Warm sandstone canvas & bronze',
    isDark: false,
    swatches: ['#ede2d0', '#fcf9f2', '#b45309'],
  },
  {
    id: 'midnight-dark',
    name: 'Midnight Slate',
    subtitle: 'Low-glare dark clinical mode',
    isDark: true,
    swatches: ['#0b1120', '#111827', '#14b8a6'],
  },
];

export const DEFAULT_THEME_ID: ThemeId = 'clinical-teal';
export const THEME_STORAGE_KEY = 'pearldentcare_theme';
