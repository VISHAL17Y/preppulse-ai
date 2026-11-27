import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeContainer } from '../components/SafeContainer';
import { GlassCard } from '../components/GlassCard';
import { Toast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getUserStats } from '../services/storageService';
import { UserStats, ExperienceLevel } from '../types/interview';
import { ROLE_PRESETS } from '../constants/mockData';
import { hapticsService } from '../services/hapticsService';
import { THEME } from '../constants/theme';

const EXPERIENCE_OPTIONS: { id: ExperienceLevel; label: string; sub: string }[] = [
  { id: 'Fresher', label: 'Fresher', sub: '0-1 Yr' },
  { id: '1-3 Yrs', label: 'Mid-Level', sub: '1-3 Yrs' },
  { id: 'Senior', label: 'Senior', sub: '4+ Yrs' },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, updateProfile } = useAuth();
  const { appTheme, colors, gradients, isDark } = useTheme();

  const [name, setName] = useState<string>(user?.name || '');
  const [targetRole, setTargetRole] = useState<string>(user?.targetRole || 'Software Engineer');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    user?.experienceLevel || '1-3 Yrs'
  );
  const [bio, setBio] = useState<string>(user?.bio || '');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const [stats, setStats] = useState<UserStats>({
    totalInterviews: 0,
    averageScore: 0,
    currentStreak: 0,
    bestScore: 0,
  });

  const [toast, setToast] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type?: 'error' | 'warning' | 'info' | 'success';
  }>({
    visible: false,
    title: '',
    message: '',
  });

  useEffect(() => {
    if (user) {
      setName(user.name);
      setTargetRole(user.targetRole || 'Software Engineer');
      setExperienceLevel(user.experienceLevel || '1-3 Yrs');
      setBio(user.bio || '');
    }
  }, [user]);

  const loadStats = useCallback(async () => {
    try {
      const s = await getUserStats();
      setStats(s);
    } catch (_) {}
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleSave = async () => {
    if (!name.trim()) {
      hapticsService.warning();
      setToast({
        visible: true,
        title: 'Name Required',
        message: 'Please enter your candidate name.',
        type: 'warning',
      });
      return;
    }

    hapticsService.medium();
    setIsSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        targetRole: targetRole.trim(),
        experienceLevel,
        bio: bio.trim(),
      });
      hapticsService.success();
      setToast({
        visible: true,
        title: 'Profile Updated',
        message: 'Your candidate details and interview preferences have been saved.',
        type: 'success',
      });
    } catch (err: any) {
      setToast({
        visible: true,
        title: 'Save Failed',
        message: err?.message || 'Could not save profile changes.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const initials = user?.avatarInitials || (name ? name.slice(0, 2).toUpperCase() : 'CP');

  return (
    <SafeContainer>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Header Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => {
              hapticsService.light();
              router.back();
            }}
            activeOpacity={0.7}
            style={[
              styles.navBtn,
              { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder },
            ]}
          >
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </TouchableOpacity>

          <View style={styles.topBarTitleCol}>
            <Text style={[styles.topBarTitle, { color: colors.textPrimary }]}>
              Candidate Profile
            </Text>
            <Text style={[styles.topBarSub, { color: colors.electricCyanText }]}>
              {user?.isGuest ? 'Guest Session' : 'Active Account'}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => {
              hapticsService.light();
              router.push('/settings');
            }}
            activeOpacity={0.7}
            style={[
              styles.navBtn,
              { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder },
            ]}
          >
            <Ionicons name="settings-outline" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 1. Profile Header Card */}
          <GlassCard style={styles.headerCard} glowColor="purple" variant="elevated">
            <View style={styles.avatarRow}>
              <LinearGradient
                colors={gradients.primaryCTA}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.avatarCircle, appTheme.shadows.neonPurple]}
              >
                <Text style={styles.avatarText}>{initials}</Text>
              </LinearGradient>

              <View style={styles.avatarInfoCol}>
                <View style={styles.nameRow}>
                  <Text style={[styles.userName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {user?.name || 'Candidate'}
                  </Text>
                  {user?.isGuest ? (
                    <View
                      style={[
                        styles.badgePill,
                        {
                          backgroundColor: 'rgba(245, 158, 11, 0.14)',
                          borderColor: 'rgba(245, 158, 11, 0.35)',
                        },
                      ]}
                    >
                      <Text style={[styles.badgeText, { color: colors.warning }]}>Guest</Text>
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.badgePill,
                        {
                          backgroundColor: 'rgba(16, 185, 129, 0.14)',
                          borderColor: 'rgba(16, 185, 129, 0.35)',
                        },
                      ]}
                    >
                      <Ionicons
                        name="checkmark-circle"
                        size={11}
                        color={colors.success}
                        style={{ marginRight: 3 }}
                      />
                      <Text style={[styles.badgeText, { color: colors.success }]}>Verified</Text>
                    </View>
                  )}
                </View>

                <Text style={[styles.userEmail, { color: colors.textSecondary }]}>
                  {user?.email || 'guest@preppulse.ai'}
                </Text>

                <View style={styles.tagRow}>
                  <View
                    style={[
                      styles.roleTag,
                      { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder },
                    ]}
                  >
                    <Ionicons
                      name="briefcase-outline"
                      size={12}
                      color={colors.electricCyanText}
                      style={{ marginRight: 4 }}
                    />
                    <Text style={[styles.roleTagText, { color: colors.textPrimary }]}>
                      {user?.targetRole || 'Software Engineer'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.roleTag,
                      { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder },
                    ]}
                  >
                    <Ionicons
                      name="ribbon-outline"
                      size={12}
                      color={colors.neonPurpleText}
                      style={{ marginRight: 4 }}
                    />
                    <Text style={[styles.roleTagText, { color: colors.textPrimary }]}>
                      {user?.experienceLevel || '1-3 Yrs'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </GlassCard>

          {/* 2. Career Performance Stats Row */}
          <View style={styles.statsRow}>
            <GlassCard style={styles.statBox} variant="subtle">
              <Ionicons name="layers-outline" size={18} color={colors.electricCyanText} />
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                {stats.totalInterviews}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Interviews</Text>
            </GlassCard>

            <GlassCard style={styles.statBox} variant="subtle">
              <Ionicons name="trophy-outline" size={18} color={colors.neonPurpleText} />
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                {stats.averageScore ? `${stats.averageScore}%` : '--'}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Avg Score</Text>
            </GlassCard>

            <GlassCard style={styles.statBox} variant="subtle">
              <Ionicons name="star-outline" size={18} color={colors.warning} />
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                {stats.bestScore ? `${stats.bestScore}%` : '--'}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Best Score</Text>
            </GlassCard>
          </View>

          {/* 3. Editable Profile Preferences Form */}
          <GlassCard style={styles.formCard} variant="subtle">
            <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
              Target Role & Background
            </Text>

            {/* Name Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Full Name</Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder },
                ]}
              >
                <TextInput
                  style={[styles.inputField, { color: colors.textPrimary }]}
                  placeholder="Your Full Name"
                  placeholderTextColor={colors.textMuted}
                  value={name}
                  onChangeText={setName}
                />
              </View>
            </View>

            {/* Default Target Role Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Default Target Job Role
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder },
                ]}
              >
                <TextInput
                  style={[styles.inputField, { color: colors.textPrimary }]}
                  placeholder="e.g. Frontend Engineer, ML Engineer..."
                  placeholderTextColor={colors.textMuted}
                  value={targetRole}
                  onChangeText={setTargetRole}
                />
              </View>

              {/* Quick Preset Role Chips */}
              <View style={styles.presetChipsRow}>
                {ROLE_PRESETS.slice(0, 4).map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    activeOpacity={0.7}
                    onPress={() => {
                      hapticsService.selection();
                      setTargetRole(p.title);
                    }}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor:
                          targetRole === p.title ? colors.neonPurple : colors.subtleSurface,
                        borderColor:
                          targetRole === p.title ? colors.neonPurpleLight : colors.subtleBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        { color: targetRole === p.title ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {p.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Seniority Segmented */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Seniority Level
              </Text>
              <View
                style={[
                  styles.segmentedRow,
                  { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder },
                ]}
              >
                {EXPERIENCE_OPTIONS.map((lvl) => {
                  const isSelected = experienceLevel === lvl.id;
                  return (
                    <TouchableOpacity
                      key={lvl.id}
                      activeOpacity={0.8}
                      onPress={() => {
                        hapticsService.selection();
                        setExperienceLevel(lvl.id);
                      }}
                      style={[
                        styles.segmentBtn,
                        isSelected && {
                          backgroundColor: colors.neonPurple,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentBtnText,
                          { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                          isSelected && styles.segmentBtnTextActive,
                        ]}
                      >
                        {lvl.label}
                      </Text>
                      <Text
                        style={[
                          styles.segmentBtnSub,
                          { color: isSelected ? 'rgba(255, 255, 255, 0.8)' : colors.textMuted },
                        ]}
                      >
                        {lvl.sub}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Bio / Candidate Headline */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Candidate Headline / Bio
              </Text>
              <View
                style={[
                  styles.bioWrapper,
                  { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder },
                ]}
              >
                <TextInput
                  style={[styles.bioInput, { color: colors.textPrimary }]}
                  placeholder="Brief summary of your background, core tech stack, or career goals..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={4}
                  value={bio}
                  onChangeText={setBio}
                />
              </View>
            </View>

            {/* Save Profile Button */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleSave}
              disabled={isSaving}
              style={[styles.saveBtn, isSaving && { opacity: 0.7 }]}
            >
              <LinearGradient
                colors={gradients.primaryCTA}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.saveGradient, appTheme.shadows.neonPurple]}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons
                      name="save-outline"
                      size={18}
                      color="#FFFFFF"
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.saveBtnText}>Save Profile Preferences</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </GlassCard>

          {/* Quick link to Settings */}
          <TouchableOpacity
            style={[
              styles.settingsLinkBtn,
              { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder },
            ]}
            onPress={() => {
              hapticsService.light();
              router.push('/settings');
            }}
            activeOpacity={0.7}
          >
            <View style={styles.settingsLinkLeft}>
              <Ionicons
                name="options-outline"
                size={18}
                color={colors.electricCyanText}
                style={{ marginRight: 10 }}
              />
              <Text style={[styles.settingsLinkText, { color: colors.textPrimary }]}>
                AI Audio & System Settings
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      <Toast
        visible={toast.visible}
        type={toast.type || 'info'}
        title={toast.title}
        message={toast.message}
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
    paddingVertical: 12,
    justifyContent: 'space-between',
  },
  navBtn: {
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
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  topBarSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },
  headerCard: {
    padding: 18,
    borderRadius: 20,
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
  },
  avatarInfoCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userName: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  userEmail: {
    fontSize: 12,
    marginTop: 2,
    marginBottom: 8,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  roleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  roleTagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderRadius: 16,
  },
  statValue: {
    fontSize: 17,
    fontWeight: '800',
    marginTop: 6,
  },
  statLabel: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  formCard: {
    padding: 18,
    borderRadius: 20,
    marginBottom: 14,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  inputWrapper: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
    justifyContent: 'center',
  },
  inputField: {
    fontSize: 13,
  },
  presetChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  segmentedRow: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 9,
  },
  segmentBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  segmentBtnTextActive: {
    fontWeight: '800',
  },
  segmentBtnSub: {
    fontSize: 9.5,
    marginTop: 1,
  },
  bioWrapper: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
  },
  bioInput: {
    fontSize: 12.5,
    lineHeight: 18,
    minHeight: 70,
    textAlignVertical: 'top',
  },
  saveBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 6,
  },
  saveGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  settingsLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  settingsLinkLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingsLinkText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
