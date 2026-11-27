import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ExperienceLevel, AppLanguage } from '../types/interview';
import { hapticsService } from '../services/hapticsService';
import { speechService } from '../services/speechService';

const AUTH_STORAGE_KEY = '@preppulse_auth_user_v1';
const USERS_DB_STORAGE_KEY = '@preppulse_auth_users_db_v1';

export interface UserPreferences {
  autoReadAloud: boolean;
  hapticFeedback: boolean;
  defaultInterviewMode: 'role' | 'resume';
  language?: AppLanguage;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  password?: string;
  targetRole?: string;
  experienceLevel?: ExperienceLevel;
  bio?: string;
  avatarInitials?: string;
  isGuest?: boolean;
  createdAt: string;
  preferences: UserPreferences;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  autoReadAloud: true,
  hapticFeedback: true,
  defaultInterviewMode: 'role',
  language: 'English',
};

const DEFAULT_GUEST_USER: UserProfile = {
  id: 'guest_user_01',
  name: 'Candidate Guest',
  email: 'guest@preppulse.ai',
  targetRole: 'Full-Stack Developer',
  experienceLevel: '1-3 Yrs',
  bio: 'Preparing for technical architecture and behavioral mock interviews with Gemini AI.',
  avatarInitials: 'CG',
  isGuest: true,
  createdAt: new Date().toISOString(),
  preferences: DEFAULT_PREFERENCES,
};

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signup: (
    name: string,
    email: string,
    password?: string
  ) => Promise<{ success: boolean; error?: string }>;
  loginAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => ({ success: false }),
  signup: async () => ({ success: false }),
  loginAsGuest: async () => {},
  logout: async () => {},
  updateProfile: async () => {},
  updatePreferences: async () => {},
});

function computeInitials(name: string): string {
  if (!name || !name.trim()) return 'P';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Sync preference services when user changes
  const applyPreferences = (prefs: UserPreferences) => {
    if (typeof (hapticsService as any).setEnabled === 'function') {
      (hapticsService as any).setEnabled(prefs.hapticFeedback);
    }
    if (typeof (speechService as any).setAutoReadAloud === 'function') {
      (speechService as any).setAutoReadAloud(prefs.autoReadAloud);
    }
  };

  useEffect(() => {
    let mounted = true;

    async function loadStoredAuth() {
      try {
        const storedJson = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
        if (storedJson && mounted) {
          const parsed: UserProfile = JSON.parse(storedJson);
          setUser(parsed);
          applyPreferences(parsed.preferences || DEFAULT_PREFERENCES);
        }
      } catch (err) {
        console.warn('[AuthContext] Failed to load stored auth session:', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    loadStoredAuth();

    return () => {
      mounted = false;
    };
  }, []);

  const persistSession = async (userObj: UserProfile | null) => {
    setUser(userObj);
    if (userObj) {
      applyPreferences(userObj.preferences || DEFAULT_PREFERENCES);
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userObj));
    } else {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  const login = async (
    email: string,
    password?: string
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, error: 'Please enter a valid email address.' };
    }

    try {
      const dbRaw = await AsyncStorage.getItem(USERS_DB_STORAGE_KEY);
      const db: UserProfile[] = dbRaw ? JSON.parse(dbRaw) : [];

      const found = db.find((u) => u.email.toLowerCase() === cleanEmail);
      if (found) {
        if (found.password && password && found.password !== password) {
          return { success: false, error: 'Incorrect password. Please try again.' };
        }
        await persistSession(found);
        return { success: true };
      }

      // If user doesn't exist yet, auto-create a sleek profile so users and recruiters never get blocked
      const newUser: UserProfile = {
        id: `user_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: cleanEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        email: cleanEmail,
        password: password || undefined,
        targetRole: 'Frontend Engineer',
        experienceLevel: '1-3 Yrs',
        bio: 'Software engineer passionate about building high-impact products.',
        avatarInitials: computeInitials(cleanEmail.split('@')[0]),
        isGuest: false,
        createdAt: new Date().toISOString(),
        preferences: DEFAULT_PREFERENCES,
      };

      db.push(newUser);
      await AsyncStorage.setItem(USERS_DB_STORAGE_KEY, JSON.stringify(db));
      await persistSession(newUser);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Login failed.' };
    }
  };

  const signup = async (
    name: string,
    email: string,
    password?: string
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      return { success: false, error: 'Please enter your full name.' };
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, error: 'Please enter a valid email address.' };
    }
    if (password && password.length < 4) {
      return { success: false, error: 'Password must be at least 4 characters long.' };
    }

    try {
      const dbRaw = await AsyncStorage.getItem(USERS_DB_STORAGE_KEY);
      const db: UserProfile[] = dbRaw ? JSON.parse(dbRaw) : [];

      const existingIndex = db.findIndex((u) => u.email.toLowerCase() === cleanEmail);
      const newUser: UserProfile = {
        id: `user_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: cleanName,
        email: cleanEmail,
        password: password || undefined,
        targetRole: 'Software Engineer',
        experienceLevel: '1-3 Yrs',
        bio: 'Candidate preparing with PrepPulse AI.',
        avatarInitials: computeInitials(cleanName),
        isGuest: false,
        createdAt: new Date().toISOString(),
        preferences: DEFAULT_PREFERENCES,
      };

      if (existingIndex >= 0) {
        db[existingIndex] = { ...db[existingIndex], ...newUser };
      } else {
        db.push(newUser);
      }

      await AsyncStorage.setItem(USERS_DB_STORAGE_KEY, JSON.stringify(db));
      await persistSession(newUser);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Sign up failed.' };
    }
  };

  const loginAsGuest = async () => {
    const guestUser: UserProfile = {
      ...DEFAULT_GUEST_USER,
      createdAt: new Date().toISOString(),
    };
    await persistSession(guestUser);
  };

  const logout = async () => {
    await persistSession(null);
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return;
    const updated: UserProfile = {
      ...user,
      ...updates,
      avatarInitials: updates.name ? computeInitials(updates.name) : user.avatarInitials,
    };
    await persistSession(updated);

    // Also update in DB if registered
    if (!user.isGuest) {
      try {
        const dbRaw = await AsyncStorage.getItem(USERS_DB_STORAGE_KEY);
        if (dbRaw) {
          const db: UserProfile[] = JSON.parse(dbRaw);
          const idx = db.findIndex((u) => u.id === user.id || u.email === user.email);
          if (idx >= 0) {
            db[idx] = updated;
            await AsyncStorage.setItem(USERS_DB_STORAGE_KEY, JSON.stringify(db));
          }
        }
      } catch (_) {}
    }
  };

  const updatePreferences = async (updates: Partial<UserPreferences>) => {
    if (!user) return;
    const updatedPrefs: UserPreferences = {
      ...user.preferences,
      ...updates,
    };
    const updatedUser: UserProfile = {
      ...user,
      preferences: updatedPrefs,
    };
    await persistSession(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        signup,
        loginAsGuest,
        logout,
        updateProfile,
        updatePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
