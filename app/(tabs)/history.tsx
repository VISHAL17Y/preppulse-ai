import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeContainer } from '../../components/SafeContainer';
import { GlassCard } from '../../components/GlassCard';
import { THEME } from '../../constants/theme';
import { InterviewSession, UserStats } from '../../types/interview';
import {
  getInterviewSessions,
  deleteInterviewSession,
  clearAllSessions,
  getUserStats,
} from '../../services/storageService';
import { formatDate, getScoreBadgeStyle, formatDuration } from '../../utils/formatting';
import { hapticsService } from '../../services/hapticsService';
import { useTheme } from '../../context/ThemeContext';

export default function HistoryScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [stats, setStats] = useState<UserStats>({
    totalInterviews: 0,
    averageScore: 0,
    currentStreak: 0,
    bestScore: 0,
  });
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFilter, setSelectedFilter] = useState<'All' | 'Technical' | 'Behavioral' | 'Mixed'>('All');
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    const [loadedSessions, loadedStats] = await Promise.all([
      getInterviewSessions(),
      getUserStats(),
    ]);
    setSessions(loadedSessions);
    setStats(loadedStats);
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

  const handleOpenScorecard = (sessionId: string) => {
    hapticsService.light();
    router.push({
      pathname: '/result',
      params: { id: sessionId },
    });
  };

  const handleDeleteSession = (session: InterviewSession) => {
    hapticsService.warning();
    const roleName = session.config.customRole || session.config.role;
    const performDelete = async () => {
      await deleteInterviewSession(session.id);
      await loadData();
      hapticsService.medium();
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Delete Session?\nRemove the scorecard for ${roleName}?`)) {
        performDelete();
      }
      return;
    }

    Alert.alert(
      'Delete Session?',
      `Are you sure you want to remove the scorecard for ${roleName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: performDelete },
      ]
    );
  };

  const handleClearAll = () => {
    hapticsService.warning();
    const performClear = async () => {
      await clearAllSessions();
      await loadData();
      hapticsService.heavy();
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Clear All History?\nThis will permanently delete all past mock interview sessions.')) {
        performClear();
      }
      return;
    }

    Alert.alert(
      'Clear All History?',
      'This will permanently delete all past mock interview sessions and reset your stats. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear All', style: 'destructive', onPress: performClear },
      ]
    );
  };

  const filteredSessions = sessions.filter((s) => {
    const role = (s.config.customRole || s.config.role).toLowerCase();
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      query === '' ||
      role.includes(query) ||
      s.config.experienceLevel.toLowerCase().includes(query);
    const matchesType = selectedFilter === 'All' || s.config.interviewType === selectedFilter;
    return matchesSearch && matchesType;
  });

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
        {/* Top Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Interview History</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Review past evaluations, track progress & identify patterns.
            </Text>
          </View>
          {sessions.length > 0 ? (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleClearAll}
              style={[
                styles.clearAllBtn,
                {
                  backgroundColor: `${colors.danger}16`,
                  borderColor: `${colors.danger}40`,
                },
              ]}
            >
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Analytics Summary Banner */}
        <GlassCard style={styles.analyticsCard} glowColor="purple" variant="elevated">
          <View style={styles.analyticsRow}>
            <View style={styles.analyticsCol}>
              <Text style={[styles.analyticsVal, { color: colors.textPrimary }]}>
                {stats.totalInterviews}
              </Text>
              <Text style={[styles.analyticsLabel, { color: colors.textMuted }]}>Interviews</Text>
            </View>
            <View style={[styles.analyticsDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.analyticsCol}>
              <Text style={[styles.analyticsVal, { color: colors.electricCyanText }]}>
                {stats.averageScore ? `${stats.averageScore}%` : '--'}
              </Text>
              <Text style={[styles.analyticsLabel, { color: colors.textMuted }]}>Avg Score</Text>
            </View>
            <View style={[styles.analyticsDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.analyticsCol}>
              <Text style={[styles.analyticsVal, { color: colors.success }]}>
                {stats.bestScore ? `${stats.bestScore}%` : '--'}
              </Text>
              <Text style={[styles.analyticsLabel, { color: colors.textMuted }]}>Best Score</Text>
            </View>
            <View style={[styles.analyticsDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.analyticsCol}>
              <Text style={[styles.analyticsVal, { color: colors.warning }]}>
                {stats.currentStreak ? `${stats.currentStreak}d` : '0d'}
              </Text>
              <Text style={[styles.analyticsLabel, { color: colors.textMuted }]}>Streak</Text>
            </View>
          </View>
        </GlassCard>

        {/* Search & Filter Bar */}
        <View style={styles.searchContainer}>
          <GlassCard style={styles.searchCard} variant="subtle">
            <Ionicons name="search" size={16} color={colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: colors.textPrimary }]}
              placeholder="Filter by role or level..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </GlassCard>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}
          >
            {(['All', 'Technical', 'Behavioral', 'Mixed'] as const).map((filter) => {
              const isActive = selectedFilter === filter;
              return (
                <TouchableOpacity
                  key={filter}
                  activeOpacity={0.8}
                  onPress={() => {
                    hapticsService.selection();
                    setSelectedFilter(filter);
                  }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: isActive ? colors.neonPurple : colors.subtleSurface,
                      borderColor: isActive ? colors.neonPurpleLight : colors.subtleBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: isActive ? '#FFFFFF' : colors.textSecondary },
                      isActive && { fontWeight: '700' },
                    ]}
                  >
                    {filter}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Session List */}
        {filteredSessions.length === 0 ? (
          <GlassCard style={styles.emptyCard} variant="subtle">
            <View
              style={[
                styles.emptyIconContainer,
                { backgroundColor: `${colors.electricCyan}18` },
              ]}
            >
              <Ionicons name="folder-open-outline" size={32} color={colors.electricCyanText} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              {searchQuery ? 'No matching interviews' : 'No Past Sessions Yet'}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
              {searchQuery
                ? 'Try adjusting your search query or filter type.'
                : 'Take your first AI mock interview to generate instant scorecards and track your progress over time.'}
            </Text>
            {!searchQuery ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push('/(tabs)/setup')}
                style={[styles.startBtn, { backgroundColor: colors.neonPurple }]}
              >
                <Text style={styles.startBtnText}>Start Mock Interview</Text>
              </TouchableOpacity>
            ) : null}
          </GlassCard>
        ) : (
          filteredSessions.map((session) => {
            const badgeStyle = getScoreBadgeStyle(session.scorecard?.overallScore || 0);
            const roleName = session.config.customRole || session.config.role;

            return (
              <TouchableOpacity
                key={session.id}
                activeOpacity={0.8}
                onPress={() => handleOpenScorecard(session.id)}
              >
                <GlassCard style={styles.sessionCard} variant="normal">
                  <View style={styles.sessionHeaderRow}>
                    <View style={styles.roleContainer}>
                      <Text
                        style={[styles.roleTitle, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {roleName}
                      </Text>
                      <View style={styles.metaRow}>
                        <View
                          style={[
                            styles.badgePill,
                            {
                              backgroundColor: `${colors.neonPurple}18`,
                              borderColor: `${colors.neonPurple}40`,
                            },
                          ]}
                        >
                          <Text style={[styles.badgePillText, { color: colors.neonPurpleText }]}>
                            {session.config.experienceLevel}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.badgePill,
                            {
                              backgroundColor: `${colors.electricCyan}16`,
                              borderColor: `${colors.electricCyan}38`,
                            },
                          ]}
                        >
                          <Text style={[styles.badgePillText, { color: colors.electricCyanText }]}>
                            {session.config.interviewType}
                          </Text>
                        </View>
                        <Text style={[styles.metaTime, { color: colors.textMuted }]}>
                          {formatDuration(session.totalTimeSeconds)}
                        </Text>
                      </View>
                    </View>

                    {/* Score Badge */}
                    <View
                      style={[
                        styles.scoreBadge,
                        {
                          backgroundColor: isDark ? badgeStyle.bgColor : `${badgeStyle.textColor}15`,
                          borderColor: badgeStyle.borderColor,
                        },
                      ]}
                    >
                      <Text style={[styles.scoreBadgeVal, { color: badgeStyle.textColor }]}>
                        {session.scorecard?.overallScore ?? 0}
                      </Text>
                      <Text style={[styles.scoreBadgeMax, { color: badgeStyle.textColor }]}>
                        /100
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[styles.sessionSummary, { color: colors.textSecondary }]}
                    numberOfLines={2}
                  >
                    {session.scorecard?.summary}
                  </Text>

                  <View style={[styles.sessionFooterRow, { borderTopColor: colors.divider }]}>
                    <Text style={[styles.dateText, { color: colors.textMuted }]}>
                      {formatDate(session.createdAt)}
                    </Text>

                    <View style={styles.footerActions}>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => handleDeleteSession(session)}
                        style={styles.deleteBtn}
                      >
                        <Ionicons name="trash-outline" size={15} color={colors.textMuted} />
                      </TouchableOpacity>

                      <View style={styles.viewLink}>
                        <Text style={[styles.viewLinkText, { color: colors.electricCyanText }]}>
                          View Scorecard
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={13}
                          color={colors.electricCyanText}
                        />
                      </View>
                    </View>
                  </View>
                </GlassCard>
              </TouchableOpacity>
            );
          })
        )}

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
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  clearAllBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyticsCard: {
    paddingVertical: THEME.spacing.md,
    paddingHorizontal: THEME.spacing.md,
    marginBottom: THEME.spacing.lg,
  },
  analyticsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  analyticsCol: {
    alignItems: 'center',
  },
  analyticsVal: {
    fontSize: 18,
    fontWeight: '900',
  },
  analyticsLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  analyticsDivider: {
    width: 1,
    height: 26,
  },
  searchContainer: {
    marginBottom: THEME.spacing.md,
  },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: THEME.spacing.md,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  filterChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.borderRadius.md,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  sessionCard: {
    padding: THEME.spacing.md,
    marginBottom: THEME.spacing.md,
  },
  sessionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  roleContainer: {
    flex: 1,
    marginRight: THEME.spacing.md,
  },
  roleTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  badgePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  metaTime: {
    fontSize: 11,
    marginLeft: 4,
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  scoreBadgeVal: {
    fontSize: 16,
    fontWeight: '900',
  },
  scoreBadgeMax: {
    fontSize: 10,
    fontWeight: '600',
    opacity: 0.7,
    marginLeft: 1,
  },
  sessionSummary: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 10,
  },
  sessionFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  dateText: {
    fontSize: 11,
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deleteBtn: {
    padding: 4,
  },
  viewLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewLinkText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyCard: {
    alignItems: 'center',
    padding: THEME.spacing.xl,
    marginTop: THEME.spacing.lg,
  },
  emptyIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: THEME.spacing.md,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: THEME.spacing.lg,
  },
  startBtn: {
    paddingHorizontal: THEME.spacing.lg,
    paddingVertical: 10,
    borderRadius: THEME.borderRadius.md,
  },
  startBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
