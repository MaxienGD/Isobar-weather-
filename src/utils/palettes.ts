import { AtmosphereTone, PalettePreset } from '../types/weather';

export interface PaletteTokens {
  id: PalettePreset;
  label: string;
  swatchLight: string;
  swatchDark: string;
  accentHexLight: string;
  accentHexDark: string;
  accentTextLight: string;
  accentTextDark: string;
  softBgLight: string;
  softBgDark: string;
  borderLight: string;
  borderDark: string;
  rangeFromLight: string;
  rangeToLight: string;
  rangeFromDark: string;
  rangeToDark: string;
}

export const PALETTE_OPTIONS: { id: PalettePreset; label: string; swatch: string }[] = [
  { id: 'yuletide', label: 'Holiday', swatch: '#be123c' },
  { id: 'auto', label: 'Dynamic', swatch: '#0284c7' },
  { id: 'sage', label: 'Pine', swatch: '#15803d' },
  { id: 'amber', label: 'Gold', swatch: '#d97706' },
  { id: 'indigo', label: 'Silent', swatch: '#4f46e5' },
];

const PRESET_MAP: Record<Exclude<PalettePreset, 'auto'>, PaletteTokens> = {
  yuletide: {
    id: 'yuletide',
    label: 'Holiday',
    swatchLight: '#be123c',
    swatchDark: '#fb7185',
    accentHexLight: '#be123c',
    accentHexDark: '#fb7185',
    accentTextLight: '#9f1239',
    accentTextDark: '#fda4af',
    softBgLight: 'rgba(190, 18, 60, 0.08)',
    softBgDark: 'rgba(244, 63, 94, 0.14)',
    borderLight: 'rgba(190, 18, 60, 0.35)',
    borderDark: 'rgba(251, 113, 133, 0.35)',
    rangeFromLight: '#15803d',
    rangeToLight: '#be123c',
    rangeFromDark: '#34d399',
    rangeToDark: '#fb7185',
  },
  ocean: {
    id: 'ocean',
    label: 'Ocean',
    swatchLight: '#0284c7',
    swatchDark: '#38bdf8',
    accentHexLight: '#0284c7',
    accentHexDark: '#38bdf8',
    accentTextLight: '#0369a1',
    accentTextDark: '#38bdf8',
    softBgLight: 'rgba(2, 132, 199, 0.08)',
    softBgDark: 'rgba(56, 189, 248, 0.12)',
    borderLight: 'rgba(2, 132, 199, 0.35)',
    borderDark: 'rgba(56, 189, 248, 0.35)',
    rangeFromLight: '#0284c7',
    rangeToLight: '#f59e0b',
    rangeFromDark: '#38bdf8',
    rangeToDark: '#fbbf24',
  },
  sage: {
    id: 'sage',
    label: 'Pine',
    swatchLight: '#15803d',
    swatchDark: '#34d399',
    accentHexLight: '#15803d',
    accentHexDark: '#34d399',
    accentTextLight: '#166534',
    accentTextDark: '#34d399',
    softBgLight: 'rgba(21, 128, 61, 0.08)',
    softBgDark: 'rgba(52, 211, 153, 0.12)',
    borderLight: 'rgba(21, 128, 61, 0.35)',
    borderDark: 'rgba(52, 211, 153, 0.35)',
    rangeFromLight: '#15803d',
    rangeToLight: '#d97706',
    rangeFromDark: '#34d399',
    rangeToDark: '#fbbf24',
  },
  amber: {
    id: 'amber',
    label: 'Gold',
    swatchLight: '#d97706',
    swatchDark: '#fbbf24',
    accentHexLight: '#d97706',
    accentHexDark: '#fbbf24',
    accentTextLight: '#b45309',
    accentTextDark: '#fbbf24',
    softBgLight: 'rgba(217, 119, 6, 0.08)',
    softBgDark: 'rgba(251, 191, 36, 0.12)',
    borderLight: 'rgba(217, 119, 6, 0.35)',
    borderDark: 'rgba(251, 191, 36, 0.35)',
    rangeFromLight: '#15803d',
    rangeToLight: '#d97706',
    rangeFromDark: '#34d399',
    rangeToDark: '#fbbf24',
  },
  indigo: {
    id: 'indigo',
    label: 'Silent',
    swatchLight: '#4f46e5',
    swatchDark: '#818cf8',
    accentHexLight: '#4f46e5',
    accentHexDark: '#818cf8',
    accentTextLight: '#4338ca',
    accentTextDark: '#a5b4fc',
    softBgLight: 'rgba(79, 70, 229, 0.08)',
    softBgDark: 'rgba(129, 140, 248, 0.14)',
    borderLight: 'rgba(79, 70, 229, 0.35)',
    borderDark: 'rgba(129, 140, 248, 0.35)',
    rangeFromLight: '#4f46e5',
    rangeToLight: '#be123c',
    rangeFromDark: '#818cf8',
    rangeToDark: '#fb7185',
  },
};

export function resolvePaletteTokens(
  preset: PalettePreset,
  tone: AtmosphereTone = 'clear',
  isDay = true
): PaletteTokens {
  if (preset !== 'auto') {
    return PRESET_MAP[preset];
  }
  if (!isDay || tone === 'storm') return PRESET_MAP.indigo;
  if (tone === 'clear') return PRESET_MAP.amber;
  if (tone === 'fog') return PRESET_MAP.sage;
  return PRESET_MAP.yuletide;
}
