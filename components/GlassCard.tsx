import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { THEME } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  glowColor?: 'purple' | 'cyan' | 'none';
  variant?: 'normal' | 'elevated' | 'subtle';
  noPadding?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  style,
  glowColor = 'none',
  variant = 'normal',
  noPadding = false,
}) => {
  const { appTheme, colors, gradients, isGlassy, isDark } = useTheme();

  const getBackgroundColor = () => {
    switch (variant) {
      case 'elevated':
        return colors.glassSurfaceElevated;
      case 'subtle':
        return colors.glassSurfaceSubtle;
      default:
        return colors.glassSurface;
    }
  };

  const getBorderColor = () => {
    switch (glowColor) {
      case 'purple':
        return isDark ? 'rgba(139, 92, 246, 0.5)' : 'rgba(124, 58, 237, 0.35)';
      case 'cyan':
        return isDark ? 'rgba(6, 182, 212, 0.5)' : 'rgba(8, 145, 178, 0.35)';
      default:
        return colors.glassBorder;
    }
  };

  const getShadow = () => {
    if (glowColor === 'purple') return appTheme.shadows.neonPurple;
    if (glowColor === 'cyan') return appTheme.shadows.electricCyan;
    return appTheme.shadows.glass;
  };

  const glassyWebBlur =
    isGlassy && Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(22px)',
          WebkitBackdropFilter: 'blur(22px)',
        } as any)
      : undefined;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: getBackgroundColor(),
          borderColor: getBorderColor(),
          padding: noPadding ? 0 : THEME.spacing.lg,
        },
        getShadow(),
        glassyWebBlur,
        style,
      ]}
    >
      <LinearGradient
        colors={gradients.glassSheen}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: THEME.borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
});
