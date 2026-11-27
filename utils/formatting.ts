import { THEME } from '../constants/theme';

export function formatDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[d.getMonth()];
    const day = d.getDate();
    const hours = d.getHours();
    const minutes = d.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHours = hours % 12 || 12;

    return `${month} ${day}, ${d.getFullYear()} • ${formattedHours}:${minutes} ${ampm}`;
  } catch (_) {
    return 'Recent Session';
  }
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function getScoreColor(score: number): string {
  if (score >= 71) return THEME.colors.success; // Emerald #10B981 for 71-100
  if (score >= 41) return THEME.colors.warning; // Amber #F59E0B for 41-70
  return THEME.colors.danger; // Red #EF4444 for 0-40
}

export function getScoreBadgeStyle(score: number) {
  if (score >= 71) {
    return {
      textColor: THEME.colors.success,
      bgColor: 'rgba(16, 185, 129, 0.16)',
      borderColor: 'rgba(16, 185, 129, 0.4)',
    };
  }
  if (score >= 41) {
    return {
      textColor: THEME.colors.warning,
      bgColor: 'rgba(245, 158, 11, 0.16)',
      borderColor: 'rgba(245, 158, 11, 0.4)',
    };
  }
  return {
    textColor: THEME.colors.danger,
    bgColor: 'rgba(239, 68, 68, 0.16)',
    borderColor: 'rgba(239, 68, 68, 0.4)',
  };
}
