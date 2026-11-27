import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { THEME, ThemeMode } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { hapticsService } from '../services/hapticsService';
import { GlassCard } from './GlassCard';

interface ThemeOptionConfig {
  id: ThemeMode;
  label: string;
  shortLabel: string;
  swatchBg: [string, string];
  swatchCardBg: string;
  swatchCardBorder: string;
  swatchAccent: string;
  swatchLine: string;
  isGlassyPreview?: boolean;
}

const THEME_OPTIONS: ThemeOptionConfig[] = [
  {
    id: 'light',
    label: '☀️ Light Mode',
    shortLabel: 'Crisp Off-White',
    swatchBg: ['#F5F3FF', '#F9F9FC'],
    swatchCardBg: '#FFFFFF',
    swatchCardBorder: '#E5E7EB',
    swatchAccent: '#7C3AED',
    swatchLine: '#111827',
  },
  {
    id: 'dark',
    label: '🌙 Dark Mode',
    shortLabel: 'Midnight Carbon',
    swatchBg: ['#111124', '#09090E'],
    swatchCardBg: '#151525',
    swatchCardBorder: 'rgba(139, 92, 246, 0.45)',
    swatchAccent: '#8B5CF6',
    swatchLine: '#F3F4F6',
  },
  {
    id: 'glassy',
    label: '✨ Glassy Mode',
    shortLabel: 'Frosted Blur',
    swatchBg: ['#2E1065', '#083344'],
    swatchCardBg: 'rgba(255, 255, 255, 0.14)',
    swatchCardBorder: 'rgba(255, 255, 255, 0.35)',
    swatchAccent: '#22D3EE',
    swatchLine: '#FFFFFF',
    isGlassyPreview: true,
  },
];

interface OptionCardProps {
  option: ThemeOptionConfig;
  isSelected: boolean;
  onSelect: (mode: ThemeMode) => void;
}

const ThemeOptionCard: React.FC<OptionCardProps> = ({ option, isSelected, onSelect }) => {
  const { colors, isDark, isGlassy } = useTheme();
  const scale = useSharedValue(isSelected ? 1.02 : 1);
  const ringOpacity = useSharedValue(isSelected ? 1 : 0);

  useEffect(() => {
    scale.value = withSpring(isSelected ? 1.03 : 1, {
      damping: 14,
      stiffness: 180,
    });
    ringOpacity.value = withTiming(isSelected ? 1 : 0, { duration: 220 });
  }, [isSelected]);

  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const activeRingColor = option.id === 'glassy' ? colors.electricCyan : colors.neonPurple;

  return (
    <Animated.View style={[styles.optionWrapper, animatedCardStyle]}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => onSelect(option.id)}
        style={[
          styles.optionCard,
          {
            backgroundColor: isSelected
              ? isDark
                ? 'rgba(139, 92, 246, 0.14)'
                : 'rgba(124, 58, 237, 0.08)'
              : colors.subtleSurface,
            borderColor: isSelected ? activeRingColor : colors.subtleBorder,
            borderWidth: isSelected ? 2 : 1,
          },
          isSelected && {
            shadowColor: activeRingColor,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: isDark ? 0.45 : 0.22,
            shadowRadius: 10,
            elevation: 6,
          },
          isGlassy &&
            Platform.OS === 'web' &&
            ({ backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' } as any),
        ]}
      >
        {/* Visual Theme Swatch Preview */}
        <View style={[styles.swatchFrame, { borderColor: option.swatchCardBorder }]}>
          <LinearGradient
            colors={option.swatchBg}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />

          {/* Decorative ambient orbs inside Glassy swatch */}
          {option.isGlassyPreview ? (
            <>
              <View style={styles.swatchOrbTop} />
              <View style={styles.swatchOrbBottom} />
            </>
          ) : null}

          {/* Swatch mini UI card */}
          <View
            style={[
              styles.swatchMiniCard,
              {
                backgroundColor: option.swatchCardBg,
                borderColor: option.swatchCardBorder,
              },
            ]}
          >
            <View style={[styles.swatchLineLong, { backgroundColor: option.swatchLine }]} />
            <View style={[styles.swatchLineShort, { backgroundColor: option.swatchAccent }]} />
          </View>

          {/* Active Checkmark */}
          {isSelected ? (
            <View style={[styles.activeBadge, { backgroundColor: activeRingColor }]}>
              <Ionicons name="checkmark" size={10} color="#FFFFFF" />
            </View>
          ) : null}
        </View>

        <Text
          style={[
            styles.optionLabel,
            {
              color: isSelected ? colors.textPrimary : colors.textSecondary,
              fontWeight: isSelected ? '800' : '600',
            },
          ]}
          numberOfLines={1}
        >
          {option.label}
        </Text>
        <Text style={[styles.optionSub, { color: colors.textMuted }]} numberOfLines={1}>
          {option.shortLabel}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

export const ThemeSelector: React.FC = () => {
  const { theme, setTheme, colors } = useTheme();

  const handleSelect = (mode: ThemeMode) => {
    hapticsService.selection();
    setTheme(mode);
  };

  return (
    <GlassCard style={styles.container} variant="normal">
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons name="color-palette-outline" size={16} color={colors.neonPurpleText} />
          <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>
            THEME SELECTION
          </Text>
        </View>
        <View
          style={[
            styles.currentPill,
            {
              backgroundColor: `${colors.neonPurple}18`,
              borderColor: `${colors.neonPurple}40`,
            },
          ]}
        >
          <Text style={[styles.currentPillText, { color: colors.neonPurpleText }]}>
            {theme === 'light' ? 'Light' : theme === 'glassy' ? 'Glassy' : 'Dark'}
          </Text>
        </View>
      </View>

      <View style={styles.cardsRow}>
        {THEME_OPTIONS.map((option) => (
          <ThemeOptionCard
            key={option.id}
            option={option}
            isSelected={theme === option.id}
            onSelect={handleSelect}
          />
        ))}
      </View>
    </GlassCard>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: THEME.spacing.md,
    marginBottom: THEME.spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: THEME.spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  currentPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: THEME.borderRadius.full,
    borderWidth: 1,
  },
  currentPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  optionWrapper: {
    flex: 1,
  },
  optionCard: {
    borderRadius: THEME.borderRadius.md,
    padding: 8,
    alignItems: 'center',
  },
  swatchFrame: {
    width: '100%',
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 6,
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 6,
  },
  swatchOrbTop: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.7)',
  },
  swatchOrbBottom: {
    position: 'absolute',
    bottom: -6,
    left: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(6, 182, 212, 0.65)',
  },
  swatchMiniCard: {
    borderRadius: 5,
    borderWidth: 1,
    padding: 5,
    gap: 4,
  },
  swatchLineLong: {
    height: 4,
    width: '78%',
    borderRadius: 2,
    opacity: 0.85,
  },
  swatchLineShort: {
    height: 4,
    width: '48%',
    borderRadius: 2,
  },
  activeBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    fontSize: 11,
    textAlign: 'center',
  },
  optionSub: {
    fontSize: 9.5,
    marginTop: 1,
    textAlign: 'center',
  },
});
