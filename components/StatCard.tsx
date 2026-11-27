import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GlassCard } from './GlassCard';
import { THEME } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  iconName: keyof typeof Ionicons.glyphMap;
  accentColor?: string;
  badgeText?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtext,
  iconName,
  accentColor,
  badgeText,
}) => {
  const { colors } = useTheme();
  const effectiveAccent = accentColor || colors.electricCyanText;

  return (
    <GlassCard style={styles.card} variant="normal">
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconWrapper,
            {
              backgroundColor: `${effectiveAccent}18`,
              borderColor: `${effectiveAccent}40`,
            },
          ]}
        >
          <Ionicons name={iconName} size={20} color={effectiveAccent} />
        </View>
        {badgeText ? (
          <View
            style={[
              styles.badge,
              {
                backgroundColor: `${effectiveAccent}15`,
                borderColor: `${effectiveAccent}35`,
              },
            ]}
          >
            <Text style={[styles.badgeText, { color: effectiveAccent }]}>{badgeText}</Text>
          </View>
        ) : null}
      </View>

      <Text style={[styles.valueText, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.labelText, { color: colors.textSecondary }]}>{label}</Text>
      {subtext ? <Text style={[styles.subtext, { color: colors.textMuted }]}>{subtext}</Text> : null}
    </GlassCard>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 105,
    padding: THEME.spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: THEME.spacing.sm,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  valueText: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  labelText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  subtext: {
    fontSize: 10,
    marginTop: 2,
  },
});
