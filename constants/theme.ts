export type ThemeMode = 'light' | 'dark' | 'glassy';

export interface AppTheme {
  mode: ThemeMode;
  isDark: boolean;
  isGlassy: boolean;
  statusBarStyle: 'light' | 'dark';
  colors: {
    background: string;
    backgroundSecondary: string;
    backgroundTertiary: string;
    glassSurface: string;
    glassSurfaceHover: string;
    glassSurfaceElevated: string;
    glassSurfaceSubtle: string;
    glassBorder: string;
    glassBorderHighlight: string;
    subtleSurface: string;
    subtleBorder: string;
    divider: string;
    trackBg: string;
    trackBorder: string;
    tabBarBg: string;
    tabBarBorder: string;
    toastBg: string;
    idealText: string;

    neonPurple: string;
    neonPurpleLight: string;
    neonPurpleDark: string;
    neonPurpleText: string;
    neonPurpleGlow: string;
    neonIndigo: string;
    neonIndigoLight: string;

    electricCyan: string;
    electricCyanLight: string;
    electricCyanDark: string;
    electricCyanText: string;
    electricCyanGlow: string;

    success: string;
    successGlow: string;
    warning: string;
    warningGlow: string;
    danger: string;
    dangerGlow: string;

    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    textDisabled: string;
    onPrimary: string;
  };
  gradients: {
    backdrop: [string, string, string];
    primaryCTA: [string, string];
    primaryCTADisabled: [string, string];
    heroCard: [string, string, string];
    glassSheen: [string, string];
    cyanAccent: [string, string];
    scoreGauge: [string, string, string];
  };
  orbs: {
    topColor: string;
    bottomColor: string;
    midColor: string;
  };
  shadows: {
    glass: {
      shadowColor: string;
      shadowOffset: { width: number; height: number };
      shadowOpacity: number;
      shadowRadius: number;
      elevation: number;
    };
    neonPurple: {
      shadowColor: string;
      shadowOffset: { width: number; height: number };
      shadowOpacity: number;
      shadowRadius: number;
      elevation: number;
    };
    electricCyan: {
      shadowColor: string;
      shadowOffset: { width: number; height: number };
      shadowOpacity: number;
      shadowRadius: number;
      elevation: number;
    };
  };
}

export const THEMES: Record<ThemeMode, AppTheme> = {
  light: {
    mode: 'light',
    isDark: false,
    isGlassy: false,
    statusBarStyle: 'dark',
    colors: {
      background: '#F9F9FC',
      backgroundSecondary: '#FFFFFF',
      backgroundTertiary: '#F3F4F8',
      glassSurface: '#FFFFFF',
      glassSurfaceHover: '#F5F3FF',
      glassSurfaceElevated: '#FFFFFF',
      glassSurfaceSubtle: '#F8F8FC',
      glassBorder: 'rgba(139, 92, 246, 0.16)',
      glassBorderHighlight: 'rgba(139, 92, 246, 0.35)',
      subtleSurface: '#F3F4F8',
      subtleBorder: '#E5E7EB',
      divider: '#E5E7EB',
      trackBg: '#E5E7EB',
      trackBorder: '#D1D5DB',
      tabBarBg: 'rgba(255, 255, 255, 0.94)',
      tabBarBorder: 'rgba(139, 92, 246, 0.18)',
      toastBg: 'rgba(255, 255, 255, 0.98)',
      idealText: '#0C4A6E',

      neonPurple: '#7C3AED',
      neonPurpleLight: '#8B5CF6',
      neonPurpleDark: '#5B21B6',
      neonPurpleText: '#6D28D9',
      neonPurpleGlow: 'rgba(124, 58, 237, 0.22)',
      neonIndigo: '#4F46E5',
      neonIndigoLight: '#6366F1',

      electricCyan: '#06B6D4',
      electricCyanLight: '#0891B2',
      electricCyanDark: '#0E7490',
      electricCyanText: '#0891B2',
      electricCyanGlow: 'rgba(6, 182, 212, 0.2)',

      success: '#059669',
      successGlow: 'rgba(16, 185, 129, 0.18)',
      warning: '#D97706',
      warningGlow: 'rgba(245, 158, 11, 0.18)',
      danger: '#DC2626',
      dangerGlow: 'rgba(239, 68, 68, 0.18)',

      textPrimary: '#111827',
      textSecondary: '#4B5563',
      textMuted: '#6B7280',
      textDisabled: '#9CA3AF',
      onPrimary: '#FFFFFF',
    },
    gradients: {
      backdrop: ['#F4F2FF', '#F9F9FC', '#F0F9FF'],
      primaryCTA: ['#7C3AED', '#6D28D9'],
      primaryCTADisabled: ['#E5E7EB', '#D1D5DB'],
      heroCard: ['#F5F3FF', '#FFFFFF', '#ECFEFF'],
      glassSheen: ['rgba(139, 92, 246, 0.03)', 'rgba(255, 255, 255, 0.0)'],
      cyanAccent: ['#0891B2', '#0E7490'],
      scoreGauge: ['#0891B2', '#7C3AED', '#DB2777'],
    },
    orbs: {
      topColor: 'rgba(139, 92, 246, 0.08)',
      bottomColor: 'rgba(6, 182, 212, 0.07)',
      midColor: 'rgba(139, 92, 246, 0.04)',
    },
    shadows: {
      glass: {
        shadowColor: '#3B0764',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.06,
        shadowRadius: 14,
        elevation: 3,
      },
      neonPurple: {
        shadowColor: '#7C3AED',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 14,
        elevation: 6,
      },
      electricCyan: {
        shadowColor: '#0891B2',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.18,
        shadowRadius: 14,
        elevation: 6,
      },
    },
  },

  dark: {
    mode: 'dark',
    isDark: true,
    isGlassy: false,
    statusBarStyle: 'light',
    colors: {
      background: '#09090E',
      backgroundSecondary: '#11111D',
      backgroundTertiary: '#151525',
      glassSurface: 'rgba(21, 21, 37, 0.78)',
      glassSurfaceHover: 'rgba(28, 28, 49, 0.9)',
      glassSurfaceElevated: '#151525',
      glassSurfaceSubtle: 'rgba(21, 21, 37, 0.58)',
      glassBorder: 'rgba(139, 92, 246, 0.30)',
      glassBorderHighlight: 'rgba(139, 92, 246, 0.50)',
      subtleSurface: 'rgba(21, 21, 37, 0.7)',
      subtleBorder: 'rgba(139, 92, 246, 0.25)',
      divider: 'rgba(139, 92, 246, 0.18)',
      trackBg: 'rgba(255, 255, 255, 0.08)',
      trackBorder: 'rgba(139, 92, 246, 0.2)',
      tabBarBg: 'rgba(15, 15, 28, 0.94)',
      tabBarBorder: 'rgba(139, 92, 246, 0.32)',
      toastBg: 'rgba(17, 17, 31, 0.96)',
      idealText: '#E0F2FE',

      neonPurple: '#8B5CF6',
      neonPurpleLight: '#A78BFA',
      neonPurpleDark: '#6D28D9',
      neonPurpleText: '#A78BFA',
      neonPurpleGlow: 'rgba(139, 92, 246, 0.35)',
      neonIndigo: '#6366F1',
      neonIndigoLight: '#818CF8',

      electricCyan: '#06B6D4',
      electricCyanLight: '#22D3EE',
      electricCyanDark: '#0891B2',
      electricCyanText: '#22D3EE',
      electricCyanGlow: 'rgba(6, 182, 212, 0.35)',

      success: '#10B981',
      successGlow: 'rgba(16, 185, 129, 0.25)',
      warning: '#F59E0B',
      warningGlow: 'rgba(245, 158, 11, 0.25)',
      danger: '#EF4444',
      dangerGlow: 'rgba(239, 68, 68, 0.25)',

      textPrimary: '#F3F4F6',
      textSecondary: '#9CA3AF',
      textMuted: '#6B7280',
      textDisabled: '#4B5563',
      onPrimary: '#FFFFFF',
    },
    gradients: {
      backdrop: ['#121223', '#09090E', '#0A0D18'],
      primaryCTA: ['#8B5CF6', '#6366F1'],
      primaryCTADisabled: ['#26243D', '#1B1A2E'],
      heroCard: ['rgba(139, 92, 246, 0.28)', 'rgba(21, 21, 37, 0.85)', 'rgba(9, 9, 14, 0.95)'],
      glassSheen: ['rgba(139, 92, 246, 0.07)', 'rgba(21, 21, 37, 0.0)'],
      cyanAccent: ['#06B6D4', '#0891B2'],
      scoreGauge: ['#06B6D4', '#8B5CF6', '#EC4899'],
    },
    orbs: {
      topColor: 'rgba(139, 92, 246, 0.08)',
      bottomColor: 'rgba(6, 182, 212, 0.06)',
      midColor: 'rgba(99, 102, 241, 0.05)',
    },
    shadows: {
      glass: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.45,
        shadowRadius: 18,
        elevation: 6,
      },
      neonPurple: {
        shadowColor: '#8B5CF6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.38,
        shadowRadius: 14,
        elevation: 8,
      },
      electricCyan: {
        shadowColor: '#06B6D4',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.38,
        shadowRadius: 14,
        elevation: 8,
      },
    },
  },

  glassy: {
    mode: 'glassy',
    isDark: true,
    isGlassy: true,
    statusBarStyle: 'light',
    colors: {
      background: '#06060C',
      backgroundSecondary: '#0E0B1E',
      backgroundTertiary: '#141229',
      glassSurface: 'rgba(255, 255, 255, 0.04)',
      glassSurfaceHover: 'rgba(255, 255, 255, 0.09)',
      glassSurfaceElevated: 'rgba(255, 255, 255, 0.07)',
      glassSurfaceSubtle: 'rgba(255, 255, 255, 0.03)',
      glassBorder: 'rgba(255, 255, 255, 0.15)',
      glassBorderHighlight: 'rgba(255, 255, 255, 0.32)',
      subtleSurface: 'rgba(255, 255, 255, 0.05)',
      subtleBorder: 'rgba(255, 255, 255, 0.15)',
      divider: 'rgba(255, 255, 255, 0.12)',
      trackBg: 'rgba(255, 255, 255, 0.09)',
      trackBorder: 'rgba(255, 255, 255, 0.16)',
      tabBarBg: 'rgba(255, 255, 255, 0.08)',
      tabBarBorder: 'rgba(255, 255, 255, 0.20)',
      toastBg: 'rgba(24, 18, 48, 0.80)',
      idealText: '#E0F2FE',

      neonPurple: '#8B5CF6',
      neonPurpleLight: '#C4B5FD',
      neonPurpleDark: '#7C3AED',
      neonPurpleText: '#C4B5FD',
      neonPurpleGlow: 'rgba(139, 92, 246, 0.45)',
      neonIndigo: '#6366F1',
      neonIndigoLight: '#818CF8',

      electricCyan: '#06B6D4',
      electricCyanLight: '#22D3EE',
      electricCyanDark: '#0891B2',
      electricCyanText: '#22D3EE',
      electricCyanGlow: 'rgba(6, 182, 212, 0.45)',

      success: '#10B981',
      successGlow: 'rgba(16, 185, 129, 0.3)',
      warning: '#F59E0B',
      warningGlow: 'rgba(245, 158, 11, 0.3)',
      danger: '#EF4444',
      dangerGlow: 'rgba(239, 68, 68, 0.3)',

      textPrimary: '#FFFFFF',
      textSecondary: '#CBD5E1',
      textMuted: '#94A3B8',
      textDisabled: '#64748B',
      onPrimary: '#FFFFFF',
    },
    gradients: {
      backdrop: ['#1E1144', '#080914', '#072235'],
      primaryCTA: ['rgba(139, 92, 246, 0.88)', 'rgba(6, 182, 212, 0.78)'],
      primaryCTADisabled: ['rgba(255, 255, 255, 0.09)', 'rgba(255, 255, 255, 0.04)'],
      heroCard: ['rgba(139, 92, 246, 0.22)', 'rgba(6, 182, 212, 0.14)', 'rgba(255, 255, 255, 0.03)'],
      glassSheen: ['rgba(255, 255, 255, 0.12)', 'rgba(255, 255, 255, 0.0)'],
      cyanAccent: ['rgba(6, 182, 212, 0.85)', 'rgba(139, 92, 246, 0.75)'],
      scoreGauge: ['#22D3EE', '#A78BFA', '#F472B6'],
    },
    orbs: {
      topColor: 'rgba(139, 92, 246, 0.32)',
      bottomColor: 'rgba(6, 182, 212, 0.28)',
      midColor: 'rgba(236, 72, 153, 0.16)',
    },
    shadows: {
      glass: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 24,
        elevation: 8,
      },
      neonPurple: {
        shadowColor: '#8B5CF6',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.55,
        shadowRadius: 18,
        elevation: 10,
      },
      electricCyan: {
        shadowColor: '#06B6D4',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.52,
        shadowRadius: 18,
        elevation: 10,
      },
    },
  },
};

export const THEME = {
  ...THEMES.dark,
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 22,
    full: 9999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
};
