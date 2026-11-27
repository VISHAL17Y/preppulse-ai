import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

let hapticsEnabled = true;

export const hapticsService = {
  setEnabled: (enabled: boolean) => {
    hapticsEnabled = enabled;
  },

  isEnabled: () => hapticsEnabled,

  light: async () => {
    if (!hapticsEnabled || Platform.OS === 'web') return;
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (_) {}
  },

  medium: async () => {
    if (!hapticsEnabled || Platform.OS === 'web') return;
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (_) {}
  },

  heavy: async () => {
    if (!hapticsEnabled || Platform.OS === 'web') return;
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch (_) {}
  },

  selection: async () => {
    if (!hapticsEnabled || Platform.OS === 'web') return;
    try {
      await Haptics.selectionAsync();
    } catch (_) {}
  },

  success: async () => {
    if (!hapticsEnabled || Platform.OS === 'web') return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (_) {}
  },

  warning: async () => {
    if (!hapticsEnabled || Platform.OS === 'web') return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch (_) {}
  },
};
