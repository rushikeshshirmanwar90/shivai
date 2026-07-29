/**
 * SHIVAI Construction — Design System
 *
 * A single, restrained source of truth for the app's visual language.
 * Direction: "Deep Navy + Slate", flat & minimal (no gradients, 1px borders,
 * very subtle shadows). Use these tokens instead of hardcoding hex values so
 * the look stays consistent and is easy to re-theme later.
 */

// ── Raw palette ──────────────────────────────────────────────────────────────
export const palette = {
  // Brand — deep navy
  navy900: '#0F2238',
  navy: '#1E3A5F', // primary brand
  navy700: '#2A4D7A',

  // Accent — used for links / primary CTAs
  accent: '#2563EB',
  accentDark: '#1D4ED8',
  accentSoft: '#EFF6FF',

  // Neutrals — slate scale
  ink: '#0F172A', // primary text
  slate700: '#334155',
  slate500: '#64748B', // secondary text
  slate400: '#94A3B8', // muted / placeholder
  slate300: '#CBD5E1', // strong border
  slate200: '#E2E8F0', // default border
  slate100: '#F1F5F9', // subtle fill
  slate50: '#F8FAFC', // app background
  white: '#FFFFFF',

  // Semantic — used sparingly, only for status
  success: '#16A34A',
  successSoft: '#F0FDF4',
  successText: '#166534',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  warningText: '#92400E',
  error: '#DC2626',
  errorSoft: '#FEF2F2',
  errorText: '#991B1B',
} as const;

// ── Semantic tokens ──────────────────────────────────────────────────────────
export const colors = {
  primary: palette.navy,
  primaryDark: palette.navy900,
  primaryLight: palette.navy700,

  accent: palette.accent,
  accentDark: palette.accentDark,
  accentSoft: palette.accentSoft,

  background: palette.slate50,
  surface: palette.white,
  surfaceAlt: palette.slate100,

  border: palette.slate200,
  borderStrong: palette.slate300,

  text: palette.ink,
  textSecondary: palette.slate500,
  textMuted: palette.slate400,
  textInverse: palette.white,

  success: palette.success,
  successSoft: palette.successSoft,
  successText: palette.successText,
  warning: palette.warning,
  warningSoft: palette.warningSoft,
  warningText: palette.warningText,
  error: palette.error,
  errorSoft: palette.errorSoft,
  errorText: palette.errorText,
} as const;

// ── Spacing (4pt scale) ──────────────────────────────────────────────────────
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
} as const;

// ── Radius ───────────────────────────────────────────────────────────────────
export const radius = {
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  full: 999,
} as const;

// ── Typography ───────────────────────────────────────────────────────────────
export const typography = {
  // Sizes
  display: 28,
  h1: 24,
  h2: 20,
  h3: 18,
  body: 15,
  bodyLg: 16,
  caption: 13,
  small: 12,
  // Weights
  weightRegular: '400' as const,
  weightMedium: '500' as const,
  weightSemibold: '600' as const,
  weightBold: '700' as const,
};

// ── Shadows (flat & minimal — barely-there elevation) ────────────────────────
export const shadow = {
  none: {},
  card: {
    shadowColor: palette.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  raised: {
    shadowColor: palette.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
} as const;

export const theme = { colors, palette, spacing, radius, typography, shadow };
export default theme;
