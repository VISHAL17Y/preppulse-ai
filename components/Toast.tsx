import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import { hapticsService } from '../services/hapticsService';
import { useTheme } from '../context/ThemeContext';

export interface ToastProps {
  visible: boolean;
  type?: 'error' | 'warning' | 'info' | 'success';
  title?: string;
  message: string;
  onDismiss: () => void;
  actionText?: string;
  onAction?: () => void;
  duration?: number;
}

export function Toast({
  visible,
  type = 'error',
  title,
  message,
  onDismiss,
  actionText,
  onAction,
  duration = 6000,
}: ToastProps) {
  const { colors, isGlassy, isDark } = useTheme();
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 80,
          friction: 10,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();

      if (duration > 0) {
        const timer = setTimeout(() => {
          handleDismiss();
        }, duration);
        return () => clearTimeout(timer);
      }
    } else {
      handleDismissAnimation();
    }
  }, [visible]);

  const handleDismissAnimation = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -120,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      callback?.();
    });
  };

  const handleDismiss = () => {
    handleDismissAnimation(onDismiss);
  };

  if (!visible) return null;

  const getThemeProps = () => {
    switch (type) {
      case 'warning':
        return {
          icon: 'warning-outline' as const,
          color: colors.warning,
          bg: 'rgba(245, 158, 11, 0.14)',
          border: 'rgba(245, 158, 11, 0.45)',
          defaultTitle: 'Notice',
        };
      case 'success':
        return {
          icon: 'checkmark-circle-outline' as const,
          color: colors.success,
          bg: 'rgba(16, 185, 129, 0.14)',
          border: 'rgba(16, 185, 129, 0.45)',
          defaultTitle: 'Success',
        };
      case 'info':
        return {
          icon: 'information-circle-outline' as const,
          color: colors.electricCyanText,
          bg: 'rgba(6, 182, 212, 0.14)',
          border: 'rgba(6, 182, 212, 0.45)',
          defaultTitle: 'Information',
        };
      case 'error':
      default:
        return {
          icon: 'alert-circle-outline' as const,
          color: colors.danger,
          bg: 'rgba(239, 68, 68, 0.14)',
          border: 'rgba(239, 68, 68, 0.5)',
          defaultTitle: 'Error',
        };
    }
  };

  const currentTheme = getThemeProps();

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY }],
          opacity,
        },
      ]}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.toastCard,
          {
            backgroundColor: colors.toastBg,
            borderColor: currentTheme.border,
            shadowOpacity: isDark ? 0.55 : 0.14,
          },
          isGlassy &&
            Platform.OS === 'web' &&
            ({ backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' } as any),
        ]}
      >
        <View style={[styles.accentStrip, { backgroundColor: currentTheme.color }]} />

        <View style={styles.contentRow}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: currentTheme.bg, borderColor: currentTheme.border },
            ]}
          >
            <Ionicons name={currentTheme.icon} size={20} color={currentTheme.color} />
          </View>

          <View style={styles.textContainer}>
            <Text style={[styles.titleText, { color: currentTheme.color }]}>
              {title || currentTheme.defaultTitle}
            </Text>
            <Text style={[styles.messageText, { color: colors.textSecondary }]} numberOfLines={4}>
              {message}
            </Text>

            {actionText && onAction ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  hapticsService.medium();
                  onAction();
                  handleDismiss();
                }}
                style={[
                  styles.actionBtn,
                  {
                    borderColor: currentTheme.color,
                    backgroundColor: colors.subtleSurface,
                  },
                ]}
              >
                <Ionicons name="refresh-outline" size={13} color={currentTheme.color} />
                <Text style={[styles.actionBtnText, { color: currentTheme.color }]}>
                  {actionText}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              hapticsService.light();
              handleDismiss();
            }}
            style={styles.closeBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="close" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 16 : 48,
    left: 16,
    right: 16,
    zIndex: 99999,
    alignItems: 'center',
  },
  toastCard: {
    width: '100%',
    maxWidth: 540,
    borderRadius: THEME.borderRadius.lg,
    borderWidth: 1.5,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 20,
  },
  accentStrip: {
    height: 3,
    width: '100%',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    gap: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  textContainer: {
    flex: 1,
  },
  titleText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  messageText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: THEME.borderRadius.sm,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
    marginLeft: 4,
  },
});
