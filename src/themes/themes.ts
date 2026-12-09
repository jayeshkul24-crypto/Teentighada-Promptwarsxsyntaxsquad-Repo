import type { EventType } from '../types/planner';

export type ThemeId =
  | 'classic-trio'
  | 'midnight-neon'
  | 'sunset-mela'
  | 'paper-ink'
  | 'forest-calm'
  | 'retro-arcade';

export type ThemeMode = 'light' | 'dark';

export interface ThemeVariantTokens {
  bg: string;
  surface: string;
  surfaceSolid: string;
  text: string;
  muted: string;
  border: string;
  primary: string;
  primaryText: string;
  secondary: string;
  accent: string;
  chartPalette: [string, string, string, string, string, string];
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  subtitle: string;
  swatch: [string, string, string];
  fontStyle: 'sans' | 'mono' | 'serif' | 'arcade';
  pattern: 'blobs' | 'grid' | 'rangoli' | 'paper' | 'organic' | 'scanlines';
  light: ThemeVariantTokens;
  dark: ThemeVariantTokens;
}

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  'classic-trio': {
    id: 'classic-trio',
    name: 'Classic Trio',
    subtitle: 'Indigo, amber & crimson',
    swatch: ['#3B2FBF', '#F5A623', '#E5384F'],
    fontStyle: 'sans',
    pattern: 'blobs',
    light: {
      bg: '#F6F7FB',
      surface: 'rgba(255, 255, 255, 0.84)',
      surfaceSolid: '#FFFFFF',
      text: '#0F172A',
      muted: '#475569',
      border: 'rgba(203, 213, 225, 0.85)',
      primary: '#3B2FBF',
      primaryText: '#FFFFFF',
      secondary: '#F5A623',
      accent: '#E5384F',
      chartPalette: ['#3B2FBF', '#F5A623', '#E5384F', '#0D9488', '#4F46E5', '#EA580C'],
    },
    dark: {
      bg: '#090C15',
      surface: 'rgba(19, 24, 38, 0.82)',
      surfaceSolid: '#131826',
      text: '#F1F5F9',
      muted: '#94A3B8',
      border: 'rgba(51, 65, 85, 0.65)',
      primary: '#6366F1',
      primaryText: '#FFFFFF',
      secondary: '#F5A623',
      accent: '#FB7185',
      chartPalette: ['#6366F1', '#F5A623', '#FB7185', '#2DD4BF', '#818CF8', '#FB923C'],
    },
  },
  'midnight-neon': {
    id: 'midnight-neon',
    name: 'Midnight Neon',
    subtitle: 'Cyber grid, cyan & magenta',
    swatch: ['#090D16', '#00D1FF', '#FF2E93'],
    fontStyle: 'mono',
    pattern: 'grid',
    light: {
      bg: '#F0F6FC',
      surface: 'rgba(255, 255, 255, 0.88)',
      surfaceSolid: '#FFFFFF',
      text: '#0B1324',
      muted: '#334155',
      border: 'rgba(148, 163, 184, 0.7)',
      primary: '#0369A1',
      primaryText: '#FFFFFF',
      secondary: '#BE185D',
      accent: '#0284C7',
      chartPalette: ['#0369A1', '#BE185D', '#0D9488', '#6D28D9', '#0284C7', '#DB2777'],
    },
    dark: {
      bg: '#05070E',
      surface: 'rgba(12, 18, 32, 0.86)',
      surfaceSolid: '#0C1220',
      text: '#ECFEFF',
      muted: '#94A3B8',
      border: 'rgba(34, 211, 238, 0.3)',
      primary: '#06B6D4',
      primaryText: '#042F2E',
      secondary: '#F472B6',
      accent: '#22D3EE',
      chartPalette: ['#22D3EE', '#F472B6', '#A78BFA', '#34D399', '#38BDF8', '#FB7185'],
    },
  },
  'sunset-mela': {
    id: 'sunset-mela',
    name: 'Sunset Mela',
    subtitle: 'Saffron, pink & maroon',
    swatch: ['#EA580C', '#DB2777', '#881337'],
    fontStyle: 'sans',
    pattern: 'rangoli',
    light: {
      bg: '#FFF8F3',
      surface: 'rgba(255, 252, 249, 0.88)',
      surfaceSolid: '#FFFCF9',
      text: '#2A0E14',
      muted: '#6B3A42',
      border: 'rgba(251, 146, 60, 0.4)',
      primary: '#C2410C',
      primaryText: '#FFFFFF',
      secondary: '#BE185D',
      accent: '#881337',
      chartPalette: ['#C2410C', '#BE185D', '#881337', '#D97706', '#E11D48', '#B45309'],
    },
    dark: {
      bg: '#1A0B10',
      surface: 'rgba(38, 16, 24, 0.86)',
      surfaceSolid: '#261018',
      text: '#FFF1F2',
      muted: '#FDA4AF',
      border: 'rgba(244, 114, 182, 0.28)',
      primary: '#FB923C',
      primaryText: '#1A0B10',
      secondary: '#F472B6',
      accent: '#FBBF24',
      chartPalette: ['#FB923C', '#F472B6', '#FBBF24', '#FB7185', '#FDBA74', '#E879F9'],
    },
  },
  'paper-ink': {
    id: 'paper-ink',
    name: 'Paper & Ink',
    subtitle: 'Editorial broadsheet & red ink',
    swatch: ['#F7F5EF', '#111827', '#C81E1E'],
    fontStyle: 'serif',
    pattern: 'paper',
    light: {
      bg: '#F7F4EC',
      surface: 'rgba(255, 254, 250, 0.92)',
      surfaceSolid: '#FFFEFA',
      text: '#111827',
      muted: '#4B5563',
      border: 'rgba(17, 24, 39, 0.2)',
      primary: '#111827',
      primaryText: '#FFFFFF',
      secondary: '#C81E1E',
      accent: '#B91C1C',
      chartPalette: ['#111827', '#C81E1E', '#4B5563', '#991B1B', '#374151', '#DC2626'],
    },
    dark: {
      bg: '#161513',
      surface: 'rgba(29, 27, 24, 0.9)',
      surfaceSolid: '#1D1B18',
      text: '#F5F3EC',
      muted: '#B5B0A4',
      border: 'rgba(245, 243, 236, 0.2)',
      primary: '#E5E0D5',
      primaryText: '#161513',
      secondary: '#F87171',
      accent: '#EF4444',
      chartPalette: ['#E5E0D5', '#F87171', '#A8A29E', '#FCA5A5', '#D6D3D1', '#EF4444'],
    },
  },
  'forest-calm': {
    id: 'forest-calm',
    name: 'Forest Calm',
    subtitle: 'Sage green, cream & terracotta',
    swatch: ['#2D6A4F', '#F6F7F2', '#C2593F'],
    fontStyle: 'sans',
    pattern: 'organic',
    light: {
      bg: '#F4F7F2',
      surface: 'rgba(252, 253, 250, 0.88)',
      surfaceSolid: '#FCFDFA',
      text: '#132A1E',
      muted: '#3F5E4D',
      border: 'rgba(45, 106, 79, 0.24)',
      primary: '#2D6A4F',
      primaryText: '#FFFFFF',
      secondary: '#C2593F',
      accent: '#40916C',
      chartPalette: ['#2D6A4F', '#C2593F', '#40916C', '#B45309', '#1B4332', '#D97706'],
    },
    dark: {
      bg: '#0D1712',
      surface: 'rgba(18, 32, 25, 0.88)',
      surfaceSolid: '#122019',
      text: '#ECFDF5',
      muted: '#A7F3D0',
      border: 'rgba(82, 183, 136, 0.28)',
      primary: '#52B788',
      primaryText: '#081C15',
      secondary: '#EA8C6E',
      accent: '#74C69D',
      chartPalette: ['#52B788', '#EA8C6E', '#74C69D', '#FBBF24', '#34D399', '#FDBA74'],
    },
  },
  'retro-arcade': {
    id: 'retro-arcade',
    name: 'Retro Arcade',
    subtitle: 'Pixel borders & primary colors',
    swatch: ['#1D4ED8', '#FACC15', '#EF4444'],
    fontStyle: 'arcade',
    pattern: 'scanlines',
    light: {
      bg: '#F4F4F0',
      surface: 'rgba(255, 255, 255, 0.96)',
      surfaceSolid: '#FFFFFF',
      text: '#111111',
      muted: '#3F3F46',
      border: '#111111',
      primary: '#1D4ED8',
      primaryText: '#FFFFFF',
      secondary: '#D97706',
      accent: '#DC2626',
      chartPalette: ['#1D4ED8', '#DC2626', '#D97706', '#15803D', '#7E22CE', '#0284C7'],
    },
    dark: {
      bg: '#101018',
      surface: 'rgba(24, 24, 38, 0.94)',
      surfaceSolid: '#181826',
      text: '#FAFAFA',
      muted: '#D4D4D8',
      border: '#FACC15',
      primary: '#FACC15',
      primaryText: '#111111',
      secondary: '#60A5FA',
      accent: '#F87171',
      chartPalette: ['#FACC15', '#60A5FA', '#F87171', '#4ADE80', '#C084FC', '#38BDF8'],
    },
  },
};

export const THEME_LIST: ThemeDefinition[] = Object.values(THEMES);

export function getAutoThemeForEventType(eventType: EventType): ThemeId {
  switch (eventType) {
    case 'birthday party':
    case 'wedding function':
      return 'sunset-mela';
    case 'college fest':
      return 'midnight-neon';
    case 'workshop':
      return 'paper-ink';
    default:
      return 'classic-trio';
  }
}

// In-memory storage fallback when localStorage is blocked in strict iframes
const memoryStore = new Map<string, string>();

export function safeGetStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryStore.get(key) ?? null;
  }
}

export function safeSetStorage(key: string, value: string): boolean {
  memoryStore.set(key, value);
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return { r, g, b };
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return { r, g, b };
  }
  return null;
}

function relativeLuminance(rgb: { r: number; g: number; b: number }): number {
  const transform = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * transform(rgb.r) + 0.7152 * transform(rgb.g) + 0.0722 * transform(rgb.b);
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  if (!c1 || !c2) return 1;
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function applyThemeToDom(themeId: ThemeId, mode: ThemeMode): void {
  const theme = THEMES[themeId] || THEMES['classic-trio'];
  const tokens = theme[mode];
  const root = document.documentElement;

  root.setAttribute('data-theme', themeId);
  root.setAttribute('data-mode', mode);
  if (mode === 'dark') root.classList.add('dark');
  else root.classList.remove('dark');

  root.style.setProperty('--tt-bg', tokens.bg);
  root.style.setProperty('--tt-surface', tokens.surface);
  root.style.setProperty('--tt-surface-solid', tokens.surfaceSolid);
  root.style.setProperty('--tt-text', tokens.text);
  root.style.setProperty('--tt-muted', tokens.muted);
  root.style.setProperty('--tt-border', tokens.border);
  root.style.setProperty('--tt-primary', tokens.primary);
  root.style.setProperty('--tt-primary-text', tokens.primaryText);
  root.style.setProperty('--tt-secondary', tokens.secondary);
  root.style.setProperty('--tt-accent', tokens.accent);
  tokens.chartPalette.forEach((c, idx) => {
    root.style.setProperty(`--tt-chart-${idx + 1}`, c);
  });
}
