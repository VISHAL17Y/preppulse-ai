import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppTheme, THEME, THEMES, ThemeMode } from '../constants/theme';

const THEME_STORAGE_KEY = '@preppulse_theme_mode_v1';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  appTheme: AppTheme;
  colors: AppTheme['colors'];
  gradients: AppTheme['gradients'];
  isDark: boolean;
  isGlassy: boolean;
  isThemeLoaded: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark',
  setTheme: () => {},
  appTheme: THEMES.dark,
  colors: THEMES.dark.colors,
  gradients: THEMES.dark.gradients,
  isDark: true,
  isGlassy: false,
  isThemeLoaded: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('dark');
  const [isThemeLoaded, setIsThemeLoaded] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (!mounted) return;
        if (stored === 'light' || stored === 'dark' || stored === 'glassy') {
          setThemeState(stored);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsThemeLoaded(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const setTheme = (nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
    AsyncStorage.setItem(THEME_STORAGE_KEY, nextTheme).catch((err) => {
      console.warn('[ThemeContext] Failed to persist theme mode:', err);
    });
  };

  const activeTheme = THEMES[theme] || THEMES.dark;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        appTheme: activeTheme,
        colors: activeTheme.colors,
        gradients: activeTheme.gradients,
        isDark: activeTheme.isDark,
        isGlassy: activeTheme.isGlassy,
        isThemeLoaded,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export { THEME };
