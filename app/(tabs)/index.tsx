import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeContainer } from '../../components/SafeContainer';
import { GlassCard } from '../../components/GlassCard';
import { StatCard } from '../../components/StatCard';
import { THEME } from '../../constants/theme';
import { ROLE_PRESETS } from '../../constants/mockData';
import { InterviewSession, UserStats } from '../../types/interview';
import { getInterviewSessions, getUserStats } from '../../services/storageService';
import { isGeminiConfigured, syncGeminiApiKey } from '../../services/geminiService';
import { formatDate, getScoreBadgeStyle } from '../../utils/formatting';
import { hapticsService } from '../../services/hapticsService';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export default function HomeScreen() {
  const router = useRouter();
  const { appTheme, colors, gradients, isDark } = useTheme();
  const { user } = useAuth();
  const [stats, setStats] = useState<UserStats>({
    totalInterviews: 0,
    averageScore: 0,
    currentStreak: 0,
    bestScore: 0,
  });
  const [recentSessions, setRecentSessions] = useState<InterviewSession[]>([]);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [aiOnline, setAiOnline] = useState<boolean>(isGeminiConfigured());

  const loadData = useCallback(async () => {
    await syncGeminiApiKey();
    setAiOnline(isGeminiConfigured());
    const [loadedStats, loadedSessions] = await Promise.all([
      getUserStats(),
      getInterviewSessions(),
    ]);
    setStats(loadedStats);
    setRecentSessions(loadedSessions.slice(0, 5));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleStartInterview = (presetRole?: string) => {
    hapticsService.medium();
    if (presetRole) {
      router.push({
        pathname: '/(tabs)/setup',
        params: { initialRole: presetRole },
      });
    } else if (user?.preferences?.defaultInterviewMode === 'resume') {
      router.push({
        pathname: '/(tabs)/setup',
        params: { mode: 'resume' },
      });
    } else {
      router.push('/(tabs)/setup');
    }
  };

  const handleStartResumeMode = () => {
    hapticsService.medium();
    router.push({
      pathname: '/(tabs)/setup',
      params: { mode: 'resume' },
    });
  };

  const handleOpenSession = (sessionId: string) => {
    hapticsService.light();
    router.push({
      pathname: '/result',
      params: { id: sessionId },
    });
  };

  return (
    <SafeContainer>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.electricCyanText}
          />
        }
      >
        {/* Top Header Bar */}
        <View style={styles.header}>
          <View>
            <View style={styles.brandRow}>
              <Text style={[styles.brandName, { color: colors.textPrimary }]}>PrepPulse</Text>
              <Text style={[styles.brandAI, { color: colors.electricCyanText }]}>AI</Text>
              <View
                style={[
                  styles.aiStatusBadge,
                  {
                    backgroundColor: aiOnline ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.14)',
                    borderColor: aiOnline ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)',
                  },
                ]}
              >
                <View
                  style={[
                    styles.aiStatusDot,
                    { backgroundColor: aiOnline ? colors.success : colors.danger },
                  ]}
                />
                <Text
                  style={[
                    styles.aiStatusText,
                    { color: aiOnline ? colors.success : colors.danger },
                  ]}
                >
                  {aiOnline ? 'Gemini AI Active' : 'API Key Missing'}
                </Text>
              </View>
            </View>
            <Text style={[styles.greetingText, { color: colors.textSecondary }]}>
              Welcome back, {user?.name ? user.name.split(' ')[0] : 'Candidate'}
            </Text>
          </View>

          <View style={styles.headerRightActions}>
            <TouchableOpacity
              activeOpacity={0.7}
              style={[
                styles.headerIconBtn,
                {
                  backgroundColor: colors.subtleSurface,
                  borderColor: colors.subtleBorder,
                },
              ]}
              onPress={() => {
                hapticsService.light();
                router.push('/settings');
              }}
            >
              <Ionicons name="settings-outline" size={19} color={colors.textPrimary} />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.profileBadge}
              onPress={() => {
                hapticsService.light();
                router.push('/profile');
              }}
            >
              <LinearGradient
                colors={gradients.primaryCTA}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.avatarGradient}
              >
                <Text style={styles.avatarLetter}>
                  {user?.avatarInitials || (user?.name ? user.name.slice(0, 2).toUpperCase() : 'P')}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Stats Grid */}
        <View style={styles.statsRow}>
          <StatCard
            label="Total Sessions"
            value={stats.totalInterviews}
            iconName="layers-outline"
            accentColor={colors.electricCyanText}
            subtext="Mock interviews"
          />
          <StatCard
            label="Average Score"
            value={stats.averageScore ? `${stats.averageScore}%` : '--'}
            iconName="trophy-outline"
            accentColor={colors.neonPurpleText}
            subtext={stats.bestScore ? `Best: ${stats.bestScore}%` : 'No data yet'}
          />
          <StatCard
            label="Day Streak"
            value={stats.currentStreak ? `${stats.currentStreak}d` : '0d'}
            iconName="flame-outline"
            accentColor={colors.warning}
            subtext="Practice streak"
          />
        </View>

        {/* Mode 1 CTA: Role-Based Interview */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => handleStartInterview()}
          style={styles.ctaHeroContainer}
        >
          <GlassCard style={styles.ctaCard} glowColor="purple" variant="elevated">
            <LinearGradient
              colors={gradients.heroCard}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFillObject}
            />

            <View style={styles.ctaContentRow}>
              <View style={styles.ctaTextCol}>
                <View
                  style={[
                    styles.ctaBadge,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255, 255, 255, 0.14)'
                        : 'rgba(124, 58, 237, 0.12)',
                    },
                  ]}
                >
                  <Ionicons
                    name="sparkles"
                    size={12}
                    color={isDark ? '#FFFFFF' : colors.neonPurple}
                  />
                  <Text
                    style={[
                      styles.ctaBadgeText,
                      { color: isDark ? '#FFFFFF' : colors.neonPurple },
                    ]}
                  >
                    MODE 1 • ADAPTIVE SIMULATOR
                  </Text>
                </View>
                <Text style={[styles.ctaTitle, { color: colors.textPrimary }]}>
                  Role-Based Interview
                </Text>
                <Text style={[styles.ctaSubtitle, { color: colors.textSecondary }]}>
                  Role-tailored technical & behavioral questions evaluated in real time by Gemini AI.
                </Text>
              </View>

              <LinearGradient
                colors={gradients.primaryCTA}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.ctaActionBtn, appTheme.shadows.neonPurple]}
              >
                <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
              </LinearGradient>
            </View>
          </GlassCard>
        </TouchableOpacity>

        {/* Mode 2 CTA: Resume Grounded Interview & AI Coach */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => handleStartResumeMode()}
          style={styles.ctaHeroContainer}
        >
          <GlassCard style={styles.ctaCard} glowColor="cyan" variant="elevated">
            <LinearGradient
              colors={isDark ? ['#0B1320', '#111D30'] : ['#F0FDF4', '#E0F2FE']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFillObject}
            />

            <View style={styles.ctaContentRow}>
              <View style={styles.ctaTextCol}>
                <View
                  style={[
                    styles.ctaBadge,
                    {
                      backgroundColor: 'rgba(6, 182, 212, 0.16)',
                      borderColor: 'rgba(6, 182, 212, 0.35)',
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="document-text"
                    size={12}
                    color={colors.electricCyanText}
                  />
                  <Text
                    style={[
                      styles.ctaBadgeText,
                      { color: colors.electricCyanText },
                    ]}
                  >
                    MODE 2 • RESUME COACH & VETTING
                  </Text>
                </View>
                <Text style={[styles.ctaTitle, { color: colors.textPrimary }]}>
                  Resume Interview & Audit
                </Text>
                <Text style={[styles.ctaSubtitle, { color: colors.textSecondary }]}>
                  Upload PDF/TXT resume to test project depth or get instant 0-100 ATS scores with STAR rewrites.
                </Text>
              </View>

              <View
                style={[
                  styles.ctaActionBtn,
                  {
                    backgroundColor: colors.electricCyanText,
                  },
                ]}
              >
                <Ionicons name="sparkles" size={18} color="#FFFFFF" />
              </View>
            </View>
          </GlassCard>
        </TouchableOpacity>

        {/* Quick Launch Roles */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Quick Start Roles</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.electricCyanText }]}>
            1-Tap Launch
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rolesScrollContent}
        >
          {ROLE_PRESETS.slice(0, 4).map((role) => (
            <TouchableOpacity
              key={role.id}
              activeOpacity={0.8}
              onPress={() => handleStartInterview(role.title)}
            >
              <GlassCard style={styles.rolePresetCard} variant="subtle">
                <View
                  style={[
                    styles.roleBadgeContainer,
                    { backgroundColor: `${colors.electricCyan}18` },
                  ]}
                >
                  <Text style={[styles.roleCategory, { color: colors.electricCyanText }]}>
                    {role.badge}
                  </Text>
                </View>
                <Text style={[styles.roleTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {role.title}
                </Text>
                <Text style={[styles.roleDesc, { color: colors.textMuted }]} numberOfLines={2}>
                  {role.description}
                </Text>
              </GlassCard>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Recent Sessions List */}
        <View style={styles.sectionHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Recent Sessions</Text>
          </View>
          {recentSessions.length > 0 ? (
            <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
              <Text style={[styles.seeAllText, { color: colors.electricCyanText }]}>
                See all ({stats.totalInterviews})
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {recentSessions.length === 0 ? (
          <GlassCard style={styles.emptyCard} variant="subtle">
            <View
              style={[
                styles.emptyIconContainer,
                { backgroundColor: `${colors.electricCyan}18` },
              ]}
            >
              <Ionicons name="bulb-outline" size={32} color={colors.electricCyanText} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No Mock Interviews Yet
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textMuted }]}>
              Configure your role, experience level, and start your first AI-evaluated interview today.
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => handleStartInterview()}
              style={[
                styles.emptyCta,
                {
                  backgroundColor: colors.neonPurple,
                  shadowColor: colors.neonPurple,
                },
              ]}
            >
              <Text style={styles.emptyCtaText}>Start First Interview</Text>
            </TouchableOpacity>
          </GlassCard>
        ) : (
          recentSessions.map((session) => {
            const badgeStyle = getScoreBadgeStyle(session.scorecard?.overallScore || 0);
            const roleName = session.config.customRole || session.config.role;

            return (
              <TouchableOpacity
                key={session.id}
                activeOpacity={0.8}
                onPress={() => handleOpenSession(session.id)}
              >
                <GlassCard style={styles.sessionCard} variant="normal">
                  <View style={styles.sessionLeft}>
                    <View
                      style={[
                        styles.sessionIconWrapper,
                        {
                          backgroundColor: `${colors.electricCyan}16`,
                          borderColor: `${colors.electricCyan}35`,
                        },
                      ]}
                    >
                      <Ionicons name="briefcase-outline" size={18} color={colors.electricCyanText} />
                    </View>
                    <View style={styles.sessionInfo}>
                      <Text
                        style={[styles.sessionRoleText, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {roleName}
                      </Text>
                      <View style={styles.sessionMetaRow}>
                        <Text style={[styles.sessionDateText, { color: colors.textMuted }]}>
                          {formatDate(session.createdAt)}
                        </Text>
                        <Text style={[styles.metaDot, { color: colors.textMuted }]}>•</Text>
                        <Text style={[styles.sessionLevelText, { color: colors.electricCyanText }]}>
                          {session.config.experienceLevel}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.scoreBadge,
                      {
                        backgroundColor: badgeStyle.bgColor,
                        borderColor: badgeStyle.borderColor,
                      },
                    ]}
                  >
                    <Text style={[styles.scoreBadgeNumber, { color: badgeStyle.textColor }]}>
                      {session.scorecard?.overallScore ?? 0}
                    </Text>
                    <Text style={[styles.scoreBadgeMax, { color: badgeStyle.textColor }]}>
                      /100
                    </Text>
                  </View>
                </GlassCard>
              </TouchableOpacity>
            );
          })
        )}

        {/* Bottom spacer for floating tab bar */}
        <View style={{ height: 100 }} />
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
    paddingTop: THEME.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: THEME.spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  brandName: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  brandAI: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  aiStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  aiStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  aiStatusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  greetingText: {
    fontSize: 13,
    marginTop: 2,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
  },
  avatarGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statsRow: {
    flexDirection: 'row',
    gap: THEME.spacing.sm,
    marginBottom: THEME.spacing.lg,
  },
  ctaHeroContainer: {
    marginBottom: THEME.spacing.xl,
  },
  ctaCard: {
    padding: THEME.spacing.lg,
  },
  ctaContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctaTextCol: {
    flex: 1,
    marginRight: THEME.spacing.md,
  },
  ctaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 8,
  },
  ctaBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  ctaTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  ctaSubtitle: {
    fontSize: 12,
    marginTop: 4,
    lineHeight: 17,
  },
  ctaActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: THEME.spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
  },
  rolesScrollContent: {
    paddingRight: THEME.spacing.lg,
    gap: THEME.spacing.sm,
    marginBottom: THEME.spacing.xl,
  },
  rolePresetCard: {
    width: 140,
    padding: THEME.spacing.md,
  },
  roleBadgeContainer: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginBottom: 8,
  },
  roleCategory: {
    fontSize: 9,
    fontWeight: '800',
  },
  roleTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  roleDesc: {
    fontSize: 10,
    marginTop: 4,
    lineHeight: 14,
  },
  sessionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: THEME.spacing.md,
    marginBottom: THEME.spacing.sm,
  },
  sessionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: THEME.spacing.sm,
  },
  sessionIconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionRoleText: {
    fontSize: 14,
    fontWeight: '700',
  },
  sessionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  sessionDateText: {
    fontSize: 11,
  },
  metaDot: {
    fontSize: 10,
    marginHorizontal: 5,
  },
  sessionLevelText: {
    fontSize: 11,
    fontWeight: '600',
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  scoreBadgeNumber: {
    fontSize: 15,
    fontWeight: '900',
  },
  scoreBadgeMax: {
    fontSize: 10,
    fontWeight: '600',
    opacity: 0.7,
    marginLeft: 1,
  },
  emptyCard: {
    alignItems: 'center',
    padding: THEME.spacing.xl,
    marginTop: THEME.spacing.xs,
  },
  emptyIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: THEME.spacing.md,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: THEME.spacing.lg,
  },
  emptyCta: {
    paddingHorizontal: THEME.spacing.lg,
    paddingVertical: 10,
    borderRadius: THEME.borderRadius.md,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  emptyCtaText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
