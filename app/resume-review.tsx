import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeContainer } from '../components/SafeContainer';
import { GlassCard } from '../components/GlassCard';
import { CircularScoreGauge } from '../components/CircularScoreGauge';
import { Toast } from '../components/Toast';
import { useTheme } from '../context/ThemeContext';
import { ResumePayload, ResumeReviewReport, InterviewConfig } from '../types/interview';
import { analyzeResumeWithGemini } from '../services/geminiService';
import { hapticsService } from '../services/hapticsService';
import { getScoreColor } from '../utils/formatting';

export default function ResumeReviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    resumeJson?: string;
    targetRole?: string;
    experienceLevel?: string;
    interviewType?: string;
  }>();
  const { appTheme, colors, gradients, isDark } = useTheme();

  const [resume, setResume] = useState<ResumePayload | null>(null);
  const [report, setReport] = useState<ResumeReviewReport | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [toast, setToast] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type?: 'error' | 'warning' | 'info' | 'success';
    actionText?: string;
    onAction?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
  });

  const runAnalysis = useCallback(async (resData: ResumePayload) => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const result = await analyzeResumeWithGemini(resData, params.targetRole);
      setReport(result);
      hapticsService.success();
    } catch (err: any) {
      console.error('[PrepPulse AI] Resume analysis error:', err);
      const msg = err?.message || 'Could not complete resume audit with Gemini AI.';
      setErrorMessage(msg);
      hapticsService.warning();
      setToast({
        visible: true,
        title: 'Audit Failed',
        message: msg,
        type: 'error',
        actionText: 'Retry',
        onAction: () => runAnalysis(resData),
      });
    } finally {
      setIsLoading(false);
    }
  }, [params.targetRole]);

  useEffect(() => {
    if (params.resumeJson) {
      try {
        const parsed: ResumePayload = JSON.parse(params.resumeJson);
        setResume(parsed);
        runAnalysis(parsed);
      } catch (err) {
        setErrorMessage('Invalid resume payload provided.');
        setIsLoading(false);
      }
    } else {
      setErrorMessage('No resume was provided. Please go to Setup and select or paste a resume.');
      setIsLoading(false);
    }
  }, [params.resumeJson, runAnalysis]);

  const handleStartInterview = () => {
    if (!resume) {
      setToast({
        visible: true,
        title: 'Missing Resume',
        message: 'No resume is attached to start the interview.',
        type: 'warning',
      });
      return;
    }
    hapticsService.medium();
    const config: InterviewConfig = {
      mode: 'resume',
      role: report?.targetRole || params.targetRole || 'Software Professional',
      experienceLevel: (params.experienceLevel as any) || '1-3 Yrs',
      interviewType: (params.interviewType as any) || 'Mixed',
      resume,
    };

    router.push({
      pathname: '/interview',
      params: {
        configJson: JSON.stringify(config),
      },
    });
  };

  const getTierFromScore = (score: number) => {
    if (score >= 88) return 'Top 5% Ready • Strong Hire';
    if (score >= 75) return 'Competitive Profile • Minor Gaps';
    if (score >= 60) return 'Foundational • Needs Metrics';
    return 'Overhaul Recommended • Missing Impact';
  };

  return (
    <SafeContainer>
      {/* Top Navigation Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => {
            hapticsService.light();
            router.back();
          }}
          activeOpacity={0.7}
          style={[styles.backBtn, { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder }]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.topBarTitleCol}>
          <Text style={[styles.topBarTitle, { color: colors.textPrimary }]}>AI Resume Coach</Text>
          <Text style={[styles.topBarSub, { color: colors.electricCyanText }]}>
            {params.targetRole || 'Target Role Analysis'}
          </Text>
        </View>

        <View style={styles.topBarRightSlot} />
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.neonPurple} />
          <Text style={[styles.loadingTitle, { color: colors.textPrimary }]}>
            Gemini AI is Auditing Your Resume
          </Text>
          <Text style={[styles.loadingSub, { color: colors.textSecondary }]}>
            Evaluating quantifiable metric density, STAR impact structure, and ATS keyword relevance...
          </Text>
        </View>
      ) : errorMessage && !report ? (
        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={54} color={colors.danger} />
          <Text style={[styles.errorTitle, { color: colors.textPrimary }]}>Audit Unavailable</Text>
          <Text style={[styles.errorDesc, { color: colors.textSecondary }]}>{errorMessage}</Text>
          <TouchableOpacity
            style={[styles.retryBtn, { backgroundColor: colors.neonPurple }]}
            onPress={() => resume && runAnalysis(resume)}
          >
            <Ionicons name="refresh" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.retryBtnText}>Retry Audit</Text>
          </TouchableOpacity>
        </View>
      ) : report ? (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Readiness Score Card */}
          <GlassCard style={styles.scoreCard} glowColor="cyan" variant="elevated">
            <View style={styles.gaugeContainer}>
              <CircularScoreGauge
                score={report.readinessScore}
                size={170}
                strokeWidth={14}
                tier={getTierFromScore(report.readinessScore)}
              />
            </View>

            <View style={styles.verdictContainer}>
              <View
                style={[
                  styles.scoreBadge,
                  {
                    backgroundColor:
                      report.readinessScore >= 75
                        ? 'rgba(16, 185, 129, 0.12)'
                        : report.readinessScore >= 60
                        ? 'rgba(245, 158, 11, 0.12)'
                        : 'rgba(239, 68, 68, 0.12)',
                    borderColor: getScoreColor(report.readinessScore),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.scoreBadgeText,
                    { color: getScoreColor(report.readinessScore) },
                  ]}
                >
                  {getTierFromScore(report.readinessScore)}
                </Text>
              </View>

              <Text style={[styles.verdictText, { color: colors.textPrimary }]}>
                {report.verdict}
              </Text>
            </View>
          </GlassCard>

          {/* 2. Standout Strengths */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="shield-checkmark" size={18} color={colors.success} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Key Profile Strengths
              </Text>
            </View>
            <GlassCard style={styles.sectionCard} variant="subtle">
              {report.strengths.map((str, idx) => (
                <View key={`str-${idx}`} style={styles.bulletRow}>
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={colors.success}
                    style={styles.bulletIcon}
                  />
                  <Text style={[styles.bulletText, { color: colors.textPrimary }]}>{str}</Text>
                </View>
              ))}
            </GlassCard>
          </View>

          {/* 3. Critical Gaps & Weaknesses */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="warning" size={18} color={colors.warning} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Critical Gaps to Fix
              </Text>
            </View>
            <GlassCard style={styles.sectionCard} variant="subtle">
              {report.criticalGaps.map((gap, idx) => (
                <View key={`gap-${idx}`} style={styles.bulletRow}>
                  <Ionicons
                    name="alert-circle"
                    size={16}
                    color={colors.warning}
                    style={styles.bulletIcon}
                  />
                  <Text style={[styles.bulletText, { color: colors.textPrimary }]}>{gap}</Text>
                </View>
              ))}
            </GlassCard>
          </View>

          {/* 4. Actionable Bullet Rewrites (Before vs After) */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="sparkles" size={18} color={colors.neonPurple} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Actionable STAR Bullet Rewrites
              </Text>
            </View>
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              Transform generic responsibilities into high-impact, metric-driven achievements.
            </Text>

            {report.bulletRewrites.map((item, idx) => (
              <GlassCard key={`rw-${idx}`} style={styles.rewriteCard} variant="subtle">
                {/* Before Box */}
                <View
                  style={[
                    styles.diffBox,
                    {
                      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.08)' : 'rgba(239, 68, 68, 0.06)',
                      borderColor: 'rgba(239, 68, 68, 0.3)',
                    },
                  ]}
                >
                  <View style={styles.diffTagRow}>
                    <Ionicons name="close-circle" size={13} color={colors.danger} />
                    <Text style={[styles.diffTagText, { color: colors.danger }]}>
                      BEFORE (Generic / Passive)
                    </Text>
                  </View>
                  <Text style={[styles.diffContent, { color: colors.textPrimary }]}>
                    "{item.before}"
                  </Text>
                </View>

                {/* Arrow Connector */}
                <View style={styles.diffArrowRow}>
                  <Ionicons name="arrow-down" size={16} color={colors.neonPurple} />
                </View>

                {/* After Box */}
                <View
                  style={[
                    styles.diffBox,
                    {
                      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.06)',
                      borderColor: 'rgba(16, 185, 129, 0.35)',
                    },
                  ]}
                >
                  <View style={styles.diffTagRow}>
                    <Ionicons name="checkmark-done" size={13} color={colors.success} />
                    <Text style={[styles.diffTagText, { color: colors.success }]}>
                      AFTER (STAR / Quantified Impact)
                    </Text>
                  </View>
                  <Text style={[styles.diffContent, { color: colors.textPrimary, fontWeight: '600' }]}>
                    "{item.after}"
                  </Text>
                </View>

                {/* Why this wins */}
                {item.reason ? (
                  <View style={styles.reasonRow}>
                    <Ionicons name="bulb-outline" size={13} color={colors.electricCyanText} />
                    <Text style={[styles.reasonText, { color: colors.textSecondary }]}>
                      <Text style={{ color: colors.electricCyanText, fontWeight: '700' }}>
                        Why this wins:{' '}
                      </Text>
                      {item.reason}
                    </Text>
                  </View>
                ) : null}
              </GlassCard>
            ))}
          </View>

          {/* 5. ATS Keyword Recommendations */}
          {report.atsKeywords && report.atsKeywords.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Ionicons name="search" size={18} color={colors.electricCyanText} />
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  Essential ATS & Role Keywords
                </Text>
              </View>
              <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
                Recruiters and ATS parsers filter candidates for these key competencies:
              </Text>
              <View style={styles.keywordGrid}>
                {report.atsKeywords.map((kw, idx) => (
                  <View
                    key={`kw-${idx}`}
                    style={[
                      styles.keywordChip,
                      {
                        backgroundColor: colors.subtleSurface,
                        borderColor: colors.subtleBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name="pricetag-outline"
                      size={11}
                      color={colors.electricCyanText}
                      style={{ marginRight: 5 }}
                    />
                    <Text style={[styles.keywordText, { color: colors.textPrimary }]}>{kw}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Bottom Space for Floating Button */}
          <View style={{ height: 140 }} />
        </ScrollView>
      ) : null}

      {/* Floating Bottom Action CTA */}
      {report && (
        <View
          style={[
            styles.floatingBar,
            {
              backgroundColor: isDark ? 'rgba(9, 9, 14, 0.94)' : 'rgba(249, 249, 252, 0.94)',
              borderTopColor: colors.subtleBorder,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.ctaButton}
            activeOpacity={0.88}
            onPress={handleStartInterview}
          >
            <LinearGradient
              colors={gradients.primaryCTA}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.ctaGradient, appTheme.shadows.neonPurple]}
            >
              <Ionicons name="chatbubbles" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.ctaButtonText}>Practice Interview on This Resume →</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      <Toast
        visible={toast.visible}
        title={toast.title}
        message={toast.message}
        type={toast.type}
        actionText={toast.actionText}
        onAction={toast.onAction}
        onDismiss={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </SafeContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitleCol: {
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 12,
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  topBarSub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  topBarRightSlot: {
    width: 40,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  loadingTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 18,
    textAlign: 'center',
  },
  loadingSub: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 14,
  },
  errorDesc: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 18,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  scoreCard: {
    padding: 20,
    alignItems: 'center',
    borderRadius: 20,
    marginBottom: 20,
  },
  gaugeContainer: {
    marginVertical: 6,
  },
  verdictContainer: {
    alignItems: 'center',
    marginTop: 12,
    width: '100%',
  },
  scoreBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  scoreBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  verdictText: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  section: {
    marginBottom: 22,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  sectionSubtitle: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 10,
  },
  sectionCard: {
    padding: 16,
    borderRadius: 16,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 4,
  },
  bulletIcon: {
    marginRight: 8,
    marginTop: 2,
  },
  bulletText: {
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },
  rewriteCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 14,
  },
  diffBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  diffTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  diffTagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginLeft: 4,
  },
  diffContent: {
    fontSize: 13,
    lineHeight: 19,
  },
  diffArrowRow: {
    alignItems: 'center',
    marginVertical: 6,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  reasonText: {
    fontSize: 12,
    lineHeight: 17,
    marginLeft: 6,
    flex: 1,
  },
  keywordGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  keywordChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  keywordText: {
    fontSize: 12,
    fontWeight: '600',
  },
  floatingBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: 1,
  },
  ctaButton: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  ctaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
