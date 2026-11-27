import AsyncStorage from '@react-native-async-storage/async-storage';
import { InterviewSession, UserStats } from '../types/interview';

const SESSIONS_STORAGE_KEY = '@preppulse_interview_sessions_v1';

export async function getInterviewSessions(): Promise<InterviewSession[]> {
  try {
    const raw = await AsyncStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const sessions: InterviewSession[] = JSON.parse(raw);
    // Sort descending by date
    return sessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    console.error('[StorageService] Error reading interview sessions:', err);
    return [];
  }
}

export async function getInterviewSessionById(id: string): Promise<InterviewSession | null> {
  try {
    const sessions = await getInterviewSessions();
    return sessions.find(s => s.id === id) || null;
  } catch (err) {
    console.error('[StorageService] Error getting interview session by ID:', err);
    return null;
  }
}

export async function saveInterviewSession(session: InterviewSession): Promise<void> {
  try {
    const existing = await getInterviewSessions();
    // Prepend new session (or update if already exists)
    const filtered = existing.filter(s => s.id !== session.id);
    const updated = [session, ...filtered];
    await AsyncStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('[StorageService] Error saving interview session:', err);
  }
}

export async function deleteInterviewSession(id: string): Promise<void> {
  try {
    const existing = await getInterviewSessions();
    const updated = existing.filter(s => s.id !== id);
    await AsyncStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('[StorageService] Error deleting interview session:', err);
  }
}

export async function clearAllSessions(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SESSIONS_STORAGE_KEY);
  } catch (err) {
    console.error('[StorageService] Error clearing all sessions:', err);
  }
}

export async function getUserStats(): Promise<UserStats> {
  const sessions = await getInterviewSessions();
  if (sessions.length === 0) {
    return {
      totalInterviews: 0,
      averageScore: 0,
      currentStreak: 0,
      bestScore: 0,
    };
  }

  const scores = sessions.map(s => s.scorecard?.overallScore || 0);
  const totalInterviews = sessions.length;
  const bestScore = Math.max(...scores);
  const averageScore = Math.round(scores.reduce((a, b) => a + b, 0) / totalInterviews);

  // Compute streak in days
  const dateSet = new Set(
    sessions.map(s => {
      const d = new Date(s.createdAt);
      return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    })
  );

  let currentStreak = 0;
  const today = new Date();
  
  for (let i = 0; i < 30; i++) {
    const checkDate = new Date();
    checkDate.setDate(today.getDate() - i);
    const key = `${checkDate.getFullYear()}-${checkDate.getMonth() + 1}-${checkDate.getDate()}`;
    if (dateSet.has(key)) {
      currentStreak++;
    } else if (i === 0) {
      // If no interview today, check if yesterday had one to maintain streak
      continue;
    } else {
      break;
    }
  }

  return {
    totalInterviews,
    averageScore,
    currentStreak: Math.max(currentStreak, 1),
    bestScore,
    lastInterviewDate: sessions[0]?.createdAt,
  };
}
