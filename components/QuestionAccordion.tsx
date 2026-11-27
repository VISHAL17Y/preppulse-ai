import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GlassCard } from './GlassCard';
import { THEME } from '../constants/theme';
import { QuestionFeedback } from '../types/interview';
import { getScoreColor } from '../utils/formatting';
import { hapticsService } from '../services/hapticsService';
import { useTheme } from '../context/ThemeContext';

interface QuestionAccordionProps {
  item: QuestionFeedback;
  index: number;
}

export const QuestionAccordion: React.FC<QuestionAccordionProps> = ({ item, index }) => {
  const { colors, isDark } = useTheme();
  const [expanded, setExpanded] = useState<boolean>(index === 0);
  const isSkipped =
    item.userAnswer === 'SKIPPED_BY_USER' ||
    item.userAnswer === '(Skipped by Candidate)' ||
    item.feedback === 'No answer was provided for this question.';
  const isZero = item.score === 0 || isSkipped;

  const scoreColor = isZero ? colors.danger : getScoreColor(item.score);

  const toggleExpand = () => {
    hapticsService.selection();
    setExpanded((prev) => !prev);
  };

  return (
    <GlassCard style={styles.card} variant="normal" noPadding>
      {/* Header Row */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={toggleExpand}
        style={styles.headerPressable}
      >
        <View style={styles.headerLeft}>
          <View style={[styles.indexCircle, { backgroundColor: colors.subtleSurface }]}>
            <Text style={[styles.indexText, { color: colors.textSecondary }]}>{index + 1}</Text>
          </View>
          <View style={styles.questionTextContainer}>
            <Text
              style={[styles.questionText, { color: colors.textPrimary }]}
              numberOfLines={expanded ? undefined : 2}
            >
              {item.questionText}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {isSkipped ? (
            <View
              style={[
                styles.skippedBadge,
                {
                  backgroundColor: `${colors.danger}16`,
                  borderColor: `${colors.danger}45`,
                },
              ]}
            >
              <Text style={[styles.skippedBadgeText, { color: colors.danger }]}>Skipped</Text>
            </View>
          ) : null}
          <View
            style={[
              styles.scorePill,
              { borderColor: `${scoreColor}40`, backgroundColor: `${scoreColor}14` },
            ]}
          >
            <Text style={[styles.scorePillText, { color: scoreColor }]}>{item.score}</Text>
          </View>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={colors.textMuted}
            style={{ marginLeft: 6 }}
          />
        </View>
      </TouchableOpacity>

      {/* Expanded Details */}
      {expanded ? (
        <View style={[styles.contentContainer, { borderTopColor: colors.divider }]}>
          {/* Candidate's Answer */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <Ionicons name="person-outline" size={14} color={colors.textSecondary} />
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                Your Response
              </Text>
            </View>
            <View
              style={[
                styles.answerBox,
                {
                  backgroundColor: colors.subtleSurface,
                  borderColor: colors.subtleBorder,
                },
                isSkipped && {
                  backgroundColor: isDark ? 'rgba(239, 68, 68, 0.06)' : 'rgba(220, 38, 38, 0.06)',
                  borderColor: isDark ? 'rgba(239, 68, 68, 0.25)' : 'rgba(220, 38, 38, 0.25)',
                },
              ]}
            >
              <Text
                style={[
                  styles.answerText,
                  { color: colors.textSecondary },
                  isSkipped && { color: colors.danger, fontStyle: 'italic' },
                ]}
              >
                {isSkipped
                  ? '(Candidate skipped this question without submitting an answer)'
                  : item.userAnswer}
              </Text>
            </View>
          </View>

          {/* AI Constructive Critique */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <Ionicons name="sparkles" size={14} color={colors.neonPurpleText} />
              <Text style={[styles.sectionTitle, { color: colors.neonPurpleText }]}>
                AI Constructive Feedback
              </Text>
            </View>
            <View
              style={[
                styles.feedbackBox,
                {
                  backgroundColor: isDark
                    ? 'rgba(139, 92, 246, 0.09)'
                    : 'rgba(124, 58, 237, 0.06)',
                  borderColor: isDark
                    ? 'rgba(139, 92, 246, 0.28)'
                    : 'rgba(124, 58, 237, 0.22)',
                },
              ]}
            >
              <Text style={[styles.feedbackText, { color: colors.textPrimary }]}>
                {item.feedback}
              </Text>
            </View>
          </View>

          {/* Ideal Answer Card */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <Ionicons name="checkmark-done-circle" size={15} color={colors.electricCyanText} />
              <Text style={[styles.sectionTitle, { color: colors.electricCyanText }]}>
                Ideal Exemplary Answer
              </Text>
            </View>
            <View
              style={[
                styles.idealBox,
                {
                  backgroundColor: isDark
                    ? 'rgba(6, 182, 212, 0.08)'
                    : 'rgba(8, 145, 178, 0.06)',
                  borderColor: isDark
                    ? 'rgba(6, 182, 212, 0.35)'
                    : 'rgba(8, 145, 178, 0.25)',
                },
              ]}
            >
              <Text style={[styles.idealText, { color: colors.idealText }]}>
                {item.idealAnswer}
              </Text>
            </View>
          </View>
        </View>
      ) : null}
    </GlassCard>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: THEME.spacing.md,
  },
  headerPressable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: THEME.spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    marginRight: THEME.spacing.sm,
  },
  indexCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  indexText: {
    fontSize: 11,
    fontWeight: '700',
  },
  questionTextContainer: {
    flex: 1,
  },
  questionText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  skippedBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  skippedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  scorePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  scorePillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  contentContainer: {
    paddingHorizontal: THEME.spacing.md,
    paddingBottom: THEME.spacing.md,
    borderTopWidth: 1,
    paddingTop: THEME.spacing.sm,
  },
  sectionBlock: {
    marginTop: THEME.spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  answerBox: {
    borderRadius: THEME.borderRadius.md,
    padding: 10,
    borderWidth: 1,
  },
  answerText: {
    fontSize: 12,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  feedbackBox: {
    borderRadius: THEME.borderRadius.md,
    padding: 10,
    borderWidth: 1,
  },
  feedbackText: {
    fontSize: 12,
    lineHeight: 18,
  },
  idealBox: {
    borderRadius: THEME.borderRadius.md,
    padding: 10,
    borderWidth: 1,
  },
  idealText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
