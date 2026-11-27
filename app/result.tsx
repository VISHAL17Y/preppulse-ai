import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeContainer } from '../components/SafeContainer';
import { GlassCard } from '../components/GlassCard';
import { CircularScoreGauge } from '../components/CircularScoreGauge';
import { MetricBar } from '../components/MetricBar';
import { QuestionAccordion } from '../components/QuestionAccordion';
import { THEME } from '../constants/theme';
import { InterviewSession } from '../types/interview';
import { getInterviewSessionById, getInterviewSessions } from '../services/storageService';
import { formatDate, formatDuration } from '../utils/formatting';
import { shareInterviewReport } from '../utils/shareReport';
import { hapticsService } from '../services/hapticsService';
import { useTheme } from '../context/ThemeContext';

export default function ResultScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { appTheme, colors, gradients, isDark } = useTheme();

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function fetchSession() {
      setLoading(true);
      if (params.id) {
        const found = await getInterviewSessionById(params.id);
        if (found) {
          setSession(found);
          setLoading(false);
          return;
        }
      }

      const sessions = await getInterviewSessions();
      if (sessions.length > 0) {
        setSession(sessions[0]);
      }
      setLoading(false);
    }

    fetchSession();
  }, [params.id]);

  const handleShare = async () => {
    hapticsService.medium();
    if (session) {
      await shareInterviewReport(session);
    }
  };

  const handleReturnHome = () => {
    hapticsService.light();
    router.replace('/(tabs)');
  };

  const handleRetake = () => {
    hapticsService.medium();
    if (session) {
      router.push({
        pathname: '/(tabs)/setup',
        params: { initialRole: session.config.customRole || session.config.role },
      });
    } else {
      router.push('/(tabs)/setup');
    }
  };

  if (loading) {
    return (
      <SafeContainer>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.electricCyanText} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading AI Scorecard...
          </Text>
        </View>
      </SafeContainer>
    );
  }

  if (!session) {
    return (
      <SafeContainer>
        <View style={styles.emptyContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.warning} />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Scorecard Not Found</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            We could not find the requested interview scorecard session.
          </Text>
          <TouchableOpacity
            style={[styles.homeBtn, { backgroundColor: colors.neonPurple }]}
            onPress={() => router.replace('/(tabs)')}
          >
            <Text style={styles.homeBtnText}>Return to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </SafeContainer>
    );
  }

  const { scorecard, config } = session;
  const roleName = config.customRole || config.role;

  const getGaugeCardGradient = (): [string, string, string] => {
    if (!isDark) {
      return scorecard.overallScore <= 40
        ? ['rgba(239, 68, 68, 0.08)', '#FFFFFF', 'rgba(139, 92, 246, 0.04)']
        : scorecard.overallScore <= 70
        ? ['rgba(245, 158, 11, 0.08)', '#FFFFFF', 'rgba(139, 92, 246, 0.04)']
        : ['rgba(16, 185, 129, 0.08)', '#FFFFFF', 'rgba(6, 182, 212, 0.06)'];
    }
    return scorecard.overallScore <= 40
      ? ['rgba(239, 68, 68, 0.14)', 'rgba(139, 92, 246, 0.06)', 'rgba(10, 10, 15, 0.72)']
      : scorecard.overallScore <= 70
      ? ['rgba(245, 158, 11, 0.14)', 'rgba(139, 92, 246, 0.08)', 'rgba(10, 10, 15, 0.72)']
      : ['rgba(16, 185, 129, 0.14)', 'rgba(6, 182, 212, 0.10)', 'rgba(10, 10, 15, 0.72)'];
  };

  return (
    <SafeContainer>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Navigation Bar */}
        <View style={styles.navBar}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleReturnHome}
            style={[
              styles.backButton,
              {
                backgroundColor: colors.subtleSurface,
                borderColor: colors.subtleBorder,
              },
            ]}
          >
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.navTitle, { color: colors.textPrimary }]}>
            Performance Scorecard
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleShare}
            style={[
              styles.shareButton,
              {
                backgroundColor: `${colors.electricCyan}18`,
                borderColor: `${colors.electricCyan}40`,
              },
            ]}
          >
            <Ionicons name="share-outline" size={20} color={colors.electricCyanText} />
          </TouchableOpacity>
        </View>

        {/* Role & Session Banner */}
        <View style={styles.roleHeader}>
          <View style={styles.roleBadgeRow}>
            <View
              style={[
                styles.roleBadge,
                {
                  backgroundColor: `${colors.neonPurple}18`,
                  borderColor: `${colors.neonPurple}40`,
                },
              ]}
            >
              <Text style={[styles.roleBadgeText, { color: colors.neonPurpleText }]}>
                {config.experienceLevel}
              </Text>
            </View>
            <View
              style={[
                styles.typeBadge,
                {
                  backgroundColor: `${colors.electricCyan}18`,
                  borderColor: `${colors.electricCyan}38`,
                },
              ]}
            >
              <Text style={[styles.typeBadgeText, { color: colors.electricCyanText }]}>
                {config.interviewType}
              </Text>
            </View>
            <Text style={[styles.dateText, { color: colors.textMuted }]}>
              {formatDate(session.createdAt)}
            </Text>
          </View>
          <Text style={[styles.roleTitle, { color: colors.textPrimary }]}>{roleName}</Text>
        </View>

        {/* Hero Score Gauge Card */}
        <GlassCard
          style={styles.gaugeCard}
          glowColor={scorecard.overallScore <= 40 ? 'none' : scorecard.overallScore <= 70 ? 'purple' : 'cyan'}
          variant="elevated"
        >
          <LinearGradient
            colors={getGaugeCardGradient()}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />

          <View style={styles.gaugeWrapper}>
            <CircularScoreGauge
              score={scorecard.overallScore}
              tier={scorecard.tier}
              size={190}
              strokeWidth={14}
            />
          </View>

          <View style={[styles.gaugeFooter, { borderTopColor: colors.divider }]}>
            <View style={styles.gaugeFooterItem}>
              <Ionicons name="time-outline" size={14} color={colors.textMuted} />
              <Text style={[styles.gaugeFooterText, { color: colors.textSecondary }]}>
                {formatDuration(session.totalTimeSeconds)} duration
              </Text>
            </View>
            <View style={styles.gaugeFooterItem}>
              <Ionicons name="help-circle-outline" size={14} color={colors.textMuted} />
              <Text style={[styles.gaugeFooterText, { color: colors.textSecondary }]}>
                {session.questions.length} questions
              </Text>
            </View>
          </View>
        </GlassCard>

        {/* Executive Summary */}
        <GlassCard style={styles.summaryCard} variant="normal">
          <View style={styles.summaryHeader}>
            <Ionicons name="sparkles" size={16} color={colors.electricCyanText} />
            <Text style={[styles.summaryTitle, { color: colors.electricCyanText }]}>
              AI Bar Raiser Summary
            </Text>
          </View>
          <Text style={[styles.summaryText, { color: colors.textPrimary }]}>
            {scorecard.summary}
          </Text>
        </GlassCard>

        {/* Metric Breakdown Bars */}
        <GlassCard style={styles.breakdownCard} variant="normal">
          <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
            Competency Breakdown
          </Text>
          <MetricBar
            label="Technical Accuracy"
            score={scorecard.technicalAccuracy}
            accentColor="cyan"
            description="Domain fundamentals, architectural choices, and algorithmic reasoning"
          />
          <MetricBar
            label="Communication Clarity"
            score={scorecard.communicationClarity}
            accentColor="purple"
            description="Articulation, structured narrative, and concise explanations"
          />
          <MetricBar
            label="Answer Structure (STAR)"
            score={scorecard.answerStructure}
            accentColor="pink"
            description="Situation, Task, Action, Result framework compliance and quantifiable impacts"
          />
        </GlassCard>

        {/* Strengths & Improvements */}
        <View style={styles.insightsRow}>
          <GlassCard style={styles.insightCard} variant="subtle">
            <View style={styles.insightHeader}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={[styles.insightTitle, { color: colors.success }]}>Key Strengths</Text>
            </View>
            {scorecard.topStrengths.map((str, idx) => (
              <View key={idx} style={styles.bulletRow}>
                <Text style={[styles.bulletDot, { color: colors.success }]}>•</Text>
                <Text style={[styles.bulletText, { color: colors.textSecondary }]}>{str}</Text>
              </View>
            ))}
          </GlassCard>

          <GlassCard style={styles.insightCard} variant="subtle">
            <View style={styles.insightHeader}>
              <Ionicons name="trending-up" size={16} color={colors.warning} />
              <Text style={[styles.insightTitle, { color: colors.warning }]}>
                Growth Priorities
              </Text>
            </View>
            {scorecard.keyImprovements.map((imp, idx) => (
              <View key={idx} style={styles.bulletRow}>
                <Text style={[styles.bulletDot, { color: colors.warning }]}>•</Text>
                <Text style={[styles.bulletText, { color: colors.textSecondary }]}>{imp}</Text>
              </View>
            ))}
          </GlassCard>
        </View>

        {/* Question-by-Question Deep Dive */}
        <View style={styles.deepDiveHeader}>
          <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
            Question-by-Question Analysis
          </Text>
          <Text style={[styles.deepDiveSub, { color: colors.textMuted }]}>
            Tap any question to inspect candidate answers, AI critiques & ideal exemplars.
          </Text>
        </View>

        {scorecard.questionFeedback.map((item, index) => (
          <QuestionAccordion key={item.questionId || index} item={item} index={index} />
        ))}

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleReturnHome}
            style={[styles.saveHomeBtn, appTheme.shadows.neonPurple]}
          >
            <LinearGradient
              colors={gradients.primaryCTA}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.actionGradient}
            >
              <Ionicons name="home-outline" size={18} color="#FFFFFF" />
              <Text style={styles.actionBtnText}>Save & Return Home</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleRetake}
            style={[
              styles.retakeBtn,
              {
                backgroundColor: `${colors.electricCyan}16`,
                borderColor: `${colors.electricCyan}38`,
              },
            ]}
          >
            <Ionicons name="refresh-outline" size={18} color={colors.electricCyanText} />
            <Text style={[styles.retakeBtnText, { color: colors.electricCyanText }]}>
              Retake Role
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeContainer>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: THEME.spacing.lg,
    paddingTop: THEME.spacing.sm,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: THEME.spacing.md,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  shareButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleHeader: {
    marginBottom: THEME.spacing.md,
  },
  roleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 11,
    marginLeft: 'auto',
  },
  roleTitle: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  gaugeCard: {
    paddingVertical: THEME.spacing.xl,
    paddingHorizontal: THEME.spacing.lg,
    marginBottom: THEME.spacing.lg,
    alignItems: 'center',
  },
  gaugeWrapper: {
    marginVertical: 10,
  },
  gaugeFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    width: '100%',
  },
  gaugeFooterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gaugeFooterText: {
    fontSize: 12,
    fontWeight: '600',
  },
  summaryCard: {
    padding: THEME.spacing.lg,
    marginBottom: THEME.spacing.lg,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  summaryText: {
    fontSize: 13,
    lineHeight: 20,
  },
  breakdownCard: {
    padding: THEME.spacing.lg,
    marginBottom: THEME.spacing.lg,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
    letterSpacing: -0.2,
  },
  insightsRow: {
    gap: THEME.spacing.md,
    marginBottom: THEME.spacing.xl,
  },
  insightCard: {
    padding: THEME.spacing.md,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  insightTitle: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  bulletDot: {
    fontSize: 14,
    marginRight: 6,
    lineHeight: 18,
  },
  bulletText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  deepDiveHeader: {
    marginBottom: THEME.spacing.md,
  },
  deepDiveSub: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  actionsContainer: {
    marginTop: THEME.spacing.md,
    gap: 12,
  },
  saveHomeBtn: {
    borderRadius: THEME.borderRadius.lg,
    overflow: 'hidden',
  },
  actionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
  },
  actionBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  retakeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: THEME.borderRadius.lg,
    borderWidth: 1,
  },
  retakeBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: THEME.spacing.xl,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  homeBtn: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: THEME.borderRadius.md,
  },
  homeBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
