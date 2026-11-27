import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { getScoreColor } from '../utils/formatting';
import { useTheme } from '../context/ThemeContext';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface CircularScoreGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  tier?: string;
}

export const CircularScoreGauge: React.FC<CircularScoreGaugeProps> = ({
  score,
  size = 180,
  strokeWidth = 14,
  tier,
}) => {
  const { colors } = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(Math.min(Math.max(score, 0), 100) / 100, {
      duration: 1400,
      easing: Easing.out(Easing.cubic),
    });
  }, [score]);

  const animatedProps = useAnimatedProps(() => {
    const strokeDashoffset = circumference * (1 - progress.value);
    return {
      strokeDashoffset,
    };
  });

  const scoreColor = getScoreColor(score);

  const getGradientStops = () => {
    if (score <= 40) {
      return { stop1: '#EF4444', stop2: '#DC2626' };
    }
    if (score <= 70) {
      return { stop1: '#F59E0B', stop2: '#D97706' };
    }
    return { stop1: '#10B981', stop2: '#06B6D4' };
  };

  const { stop1, stop2 } = getGradientStops();

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={stop1} />
            <Stop offset="100%" stopColor={stop2} />
          </LinearGradient>
        </Defs>

        {/* Background track circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.trackBg}
          strokeWidth={strokeWidth}
          fill="transparent"
        />

        {/* Animated Progress circle */}
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#scoreGradient)"
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
          strokeLinecap="round"
          fill="transparent"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>

      {/* Center content */}
      <View style={styles.centerContainer}>
        <Text style={[styles.scoreNumber, { color: scoreColor }]}>{score}</Text>
        <Text style={[styles.maxScore, { color: colors.textMuted }]}>/ 100</Text>
        {tier ? (
          <View
            style={[
              styles.tierBadge,
              {
                borderColor: `${scoreColor}45`,
                backgroundColor: `${scoreColor}14`,
              },
            ]}
          >
            <Text style={[styles.tierText, { color: scoreColor }]} numberOfLines={1}>
              {tier}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    alignSelf: 'center',
  },
  centerContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  scoreNumber: {
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -1,
  },
  maxScore: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: -4,
  },
  tierBadge: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  tierText: {
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
});
