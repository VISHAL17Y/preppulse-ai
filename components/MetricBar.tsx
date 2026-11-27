import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { THEME } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

interface MetricBarProps {
  label: string;
  score: number; // 0 - 100
  accentColor?: 'purple' | 'cyan' | 'pink';
  description?: string;
}

export const MetricBar: React.FC<MetricBarProps> = ({
  label,
  score,
  accentColor = 'cyan',
  description,
}) => {
  const { colors, isDark } = useTheme();
  const animatedWidth = useSharedValue(0);

  useEffect(() => {
    animatedWidth.value = withTiming(Math.min(Math.max(score, 0), 100), {
      duration: 1100,
      easing: Easing.out(Easing.cubic),
    });
  }, [score]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      width: `${animatedWidth.value}%`,
    };
  });

  const getGradientColors = (): [string, string] => {
    switch (accentColor) {
      case 'purple':
        return isDark ? ['#8B5CF6', '#A78BFA'] : ['#7C3AED', '#8B5CF6'];
      case 'pink':
        return isDark ? ['#EC4899', '#F472B6'] : ['#DB2777', '#EC4899'];
      default:
        return isDark ? ['#06B6D4', '#22D3EE'] : ['#0891B2', '#06B6D4'];
    }
  };

  const getTextColor = (): string => {
    switch (accentColor) {
      case 'purple':
        return colors.neonPurpleText;
      case 'pink':
        return isDark ? '#F472B6' : '#DB2777';
      default:
        return colors.electricCyanText;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.scoreText, { color: getTextColor() }]}>{score}%</Text>
      </View>

      <View
        style={[
          styles.track,
          {
            backgroundColor: colors.trackBg,
            borderColor: colors.trackBorder,
          },
        ]}
      >
        <Animated.View style={[styles.fillContainer, animatedStyle]}>
          <LinearGradient
            colors={getGradientColors()}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradient}
          />
        </Animated.View>
      </View>

      {description ? (
        <Text style={[styles.description, { color: colors.textMuted }]}>{description}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: THEME.spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  scoreText: {
    fontSize: 14,
    fontWeight: '800',
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1,
  },
  fillContainer: {
    height: '100%',
    borderRadius: 4,
  },
  gradient: {
    flex: 1,
    borderRadius: 4,
  },
  description: {
    fontSize: 11,
    marginTop: 4,
  },
});
