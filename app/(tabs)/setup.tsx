import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeContainer } from '../../components/SafeContainer';
import { GlassCard } from '../../components/GlassCard';
import { THEME } from '../../constants/theme';
import { ROLE_PRESETS } from '../../constants/mockData';
import {
  ExperienceLevel,
  InterviewType,
  InterviewConfig,
  InterviewMode,
  ResumePayload,
} from '../../types/interview';
import { isGeminiConfigured, syncGeminiApiKey } from '../../services/geminiService';
import { pickResumeDocument, formatFileSize } from '../../utils/documentPicker';
import { hapticsService } from '../../services/hapticsService';
import { speechService } from '../../services/speechService';
import { Toast } from '../../components/Toast';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

const EXPERIENCE_LEVELS: { id: ExperienceLevel; label: string; sub: string }[] = [
  { id: 'Fresher', label: 'Fresher', sub: '0-1 Yr' },
  { id: '1-3 Yrs', label: 'Mid-Level', sub: '1-3 Yrs' },
  { id: 'Senior', label: 'Senior', sub: '4+ Yrs' },
];

const INTERVIEW_TYPES: { id: InterviewType; label: string; icon: keyof typeof Ionicons.glyphMap; desc: string }[] = [
  { id: 'Technical', label: 'Technical', icon: 'code-slash', desc: 'Architecture, coding & core fundamentals' },
  { id: 'Behavioral', label: 'Behavioral', icon: 'people', desc: 'STAR method, leadership & scenarios' },
  { id: 'HR', label: 'HR & Culture', icon: 'heart-circle', desc: 'Communication, values & workplace fit' },
  { id: 'Mixed', label: 'Comprehensive', icon: 'sparkles', desc: 'Balanced technical & situational mix' },
];

export default function SetupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ initialRole?: string; mode?: string }>();
  const { appTheme, colors, gradients, isDark } = useTheme();
  const { user } = useAuth();

  const [activeMode, setActiveMode] = useState<InterviewMode>('role');
  const [selectedRole, setSelectedRole] = useState<string>('Frontend Engineer');
  const [isCustomRole, setIsCustomRole] = useState<boolean>(false);
  const [customRoleText, setCustomRoleText] = useState<string>('');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('1-3 Yrs');
  const [interviewType, setInterviewType] = useState<InterviewType>('Technical');
  const [jobDescription, setJobDescription] = useState<string>('');
  const [isJdExpanded, setIsJdExpanded] = useState<boolean>(false);

  // Resume mode states
  const [uploadedResume, setUploadedResume] = useState<ResumePayload | null>(null);
  const [pastedResumeText, setPastedResumeText] = useState<string>('');
  const [isPastingTextExpanded, setIsPastingTextExpanded] = useState<boolean>(false);
  const [isPickingFile, setIsPickingFile] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(false);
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

  useEffect(() => {
    if (params.mode === 'resume') {
      setActiveMode('resume');
    } else if (user?.preferences?.defaultInterviewMode && !params.mode) {
      setActiveMode(user.preferences.defaultInterviewMode);
    }

    if (params.initialRole) {
      const matchesPreset = ROLE_PRESETS.some((p) => p.title === params.initialRole);
      if (matchesPreset) {
        setSelectedRole(params.initialRole);
        setIsCustomRole(false);
      } else {
        setSelectedRole('Custom');
        setIsCustomRole(true);
        setCustomRoleText(params.initialRole);
      }
    } else if (user?.targetRole) {
      const matchesPreset = ROLE_PRESETS.some((p) => p.title === user.targetRole);
      if (matchesPreset) {
        setSelectedRole(user.targetRole);
        setIsCustomRole(false);
      } else {
        setSelectedRole('Custom');
        setIsCustomRole(true);
        setCustomRoleText(user.targetRole);
      }
    }

    if (user?.experienceLevel) {
      setExperienceLevel(user.experienceLevel);
    }
  }, [params.initialRole, params.mode, user]);

  const handleRoleSelect = (roleTitle: string) => {
    hapticsService.selection();
    setSelectedRole(roleTitle);
    setIsCustomRole(false);
  };

  const handleCustomRoleToggle = () => {
    hapticsService.selection();
    setIsCustomRole(true);
    setSelectedRole('Custom');
  };

  const handlePickDocument = async () => {
    setIsPickingFile(true);
    hapticsService.selection();
    try {
      const picked = await pickResumeDocument();
      if (picked) {
        setUploadedResume(picked);
        hapticsService.success();
        setToast({
          visible: true,
          title: 'Resume Loaded',
          message: `${picked.fileName || 'Document'} is ready for interview & analysis.`,
          type: 'success',
        });
      }
    } catch (err: any) {
      setToast({
        visible: true,
        title: 'Document Error',
        message: err?.message || 'Could not load selected document.',
        type: 'error',
      });
    } finally {
      setIsPickingFile(false);
    }
  };

  const handleRemoveResume = () => {
    hapticsService.selection();
    setUploadedResume(null);
  };

  const getEffectiveResumePayload = (): ResumePayload | null => {
    if (uploadedResume) {
      return {
        ...uploadedResume,
        text: pastedResumeText.trim() || uploadedResume.text,
      };
    }
    if (pastedResumeText.trim()) {
      return {
        fileName: 'Pasted Resume Notes',
        fileType: 'text',
        text: pastedResumeText.trim(),
      };
    }
    return null;
  };

  const trimmedCustomRole = customRoleText.trim();
  const isCustomRoleValid = !isCustomRole || trimmedCustomRole.length > 0;
  const finalRole = isCustomRole ? trimmedCustomRole : selectedRole;

  const handleStartRoleInterview = async () => {
    if (isCustomRole && !trimmedCustomRole) {
      hapticsService.warning();
      setToast({
        visible: true,
        title: 'Custom Role Required',
        message: 'Please enter the specific job title you wish to practice (e.g. Embedded Systems Engineer, UI/UX Designer, Nurse).',
        type: 'warning',
      });
      return;
    }

    if (!finalRole) {
      hapticsService.warning();
      setToast({
        visible: true,
        title: 'Role Required',
        message: 'Please select or type a target job role.',
        type: 'warning',
      });
      return;
    }

    hapticsService.medium();
    setIsLoading(true);

    const config: InterviewConfig = {
      mode: 'role',
      role: finalRole,
      customRole: isCustomRole ? finalRole : undefined,
      experienceLevel,
      interviewType,
      jobDescription: jobDescription.trim() || undefined,
      language: 'English',
    };

    try {
      await syncGeminiApiKey();
      if (!isGeminiConfigured()) {
        throw new Error(
          'Gemini API key is not configured. Please set EXPO_PUBLIC_GEMINI_API_KEY in your .env file.'
        );
      }

      setIsLoading(false);
      router.push({
        pathname: '/interview',
        params: {
          configJson: JSON.stringify(config),
        },
      });
    } catch (error: any) {
      setIsLoading(false);
      hapticsService.warning();
      const rawError = error?.message || 'Could not initialize Gemini Interviewer.';
      setToast({
        visible: true,
        title: 'AI Setup Failed',
        message: rawError,
        type: 'error',
        actionText: 'Retry',
        onAction: () => handleStartRoleInterview(),
      });
    }
  };

  const handleStartResumeInterview = async () => {
    const resumePayload = getEffectiveResumePayload();
    if (!resumePayload) {
      hapticsService.warning();
      setToast({
        visible: true,
        title: 'Resume Required',
        message: 'Please upload a PDF/TXT resume or paste your resume text to start a resume-grounded interview.',
        type: 'warning',
      });
      return;
    }

    hapticsService.medium();
    setIsLoading(true);

    const config: InterviewConfig = {
      mode: 'resume',
      role: finalRole || 'Software Professional',
      customRole: isCustomRole ? finalRole : undefined,
      experienceLevel,
      interviewType,
      resume: resumePayload,
      language: 'English',
    };

    try {
      await syncGeminiApiKey();
      if (!isGeminiConfigured()) {
        throw new Error(
          'Gemini API key is not configured. Please set EXPO_PUBLIC_GEMINI_API_KEY in your .env file.'
        );
      }

      setIsLoading(false);
      router.push({
        pathname: '/interview',
        params: {
          configJson: JSON.stringify(config),
        },
      });
    } catch (error: any) {
      setIsLoading(false);
      hapticsService.warning();
      const rawError = error?.message || 'Could not initialize Gemini Interviewer.';
      setToast({
        visible: true,
        title: 'AI Setup Failed',
        message: rawError,
        type: 'error',
        actionText: 'Retry',
        onAction: () => handleStartResumeInterview(),
      });
    }
  };

  const handleAnalyzeResume = async () => {
    const resumePayload = getEffectiveResumePayload();
    if (!resumePayload) {
      hapticsService.warning();
      setToast({
        visible: true,
        title: 'Resume Required',
        message: 'Please upload a PDF/TXT resume or paste your resume text to analyze with AI.',
        type: 'warning',
      });
      return;
    }

    hapticsService.medium();
    router.push({
      pathname: '/resume-review',
      params: {
        resumeJson: JSON.stringify(resumePayload),
        targetRole: finalRole || 'Software Professional',
        experienceLevel,
        interviewType,
      },
    });
  };

  return (
    <SafeContainer>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Interview Setup</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Choose your practice mode and configure your session.
          </Text>
        </View>

        {/* Mode Switcher Segmented Control */}
        <View style={styles.modeSwitcherContainer}>
          <View
            style={[
              styles.modeSwitcher,
              {
                backgroundColor: colors.subtleSurface,
                borderColor: colors.subtleBorder,
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                hapticsService.selection();
                setActiveMode('role');
              }}
              style={[
                styles.modeButton,
                activeMode === 'role' && {
                  backgroundColor: colors.neonPurple,
                  shadowColor: colors.neonPurple,
                  shadowOpacity: 0.35,
                  shadowRadius: 8,
                },
              ]}
            >
              <Ionicons
                name="briefcase-outline"
                size={16}
                color={activeMode === 'role' ? '#FFFFFF' : colors.textSecondary}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.modeButtonText,
                  { color: activeMode === 'role' ? '#FFFFFF' : colors.textSecondary },
                  activeMode === 'role' && styles.modeButtonTextActive,
                ]}
              >
                Role-Based
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                hapticsService.selection();
                setActiveMode('resume');
              }}
              style={[
                styles.modeButton,
                activeMode === 'resume' && {
                  backgroundColor: colors.neonPurple,
                  shadowColor: colors.neonPurple,
                  shadowOpacity: 0.35,
                  shadowRadius: 8,
                },
              ]}
            >
              <Ionicons
                name="document-text-outline"
                size={16}
                color={activeMode === 'resume' ? '#FFFFFF' : colors.textSecondary}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.modeButtonText,
                  { color: activeMode === 'resume' ? '#FFFFFF' : colors.textSecondary },
                  activeMode === 'resume' && styles.modeButtonTextActive,
                ]}
              >
                Resume Coach & Interview
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* RESUME MODE SPECIFIC UI */}
        {activeMode === 'resume' ? (
          <View style={styles.resumeContainer}>
            {/* Upload Box / File Pill */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                1. Upload or Paste Resume
              </Text>

              {uploadedResume ? (
                <GlassCard style={styles.filePillCard} glowColor="cyan" variant="elevated">
                  <View style={styles.filePillRow}>
                    <View
                      style={[
                        styles.fileIconBadge,
                        {
                          backgroundColor:
                            uploadedResume.fileType === 'pdf'
                              ? 'rgba(239, 68, 68, 0.14)'
                              : 'rgba(16, 185, 129, 0.14)',
                          borderColor:
                            uploadedResume.fileType === 'pdf'
                              ? 'rgba(239, 68, 68, 0.4)'
                              : 'rgba(16, 185, 129, 0.4)',
                        },
                      ]}
                    >
                      <Ionicons
                        name={uploadedResume.fileType === 'pdf' ? 'document-text' : 'code-working'}
                        size={22}
                        color={uploadedResume.fileType === 'pdf' ? colors.danger : colors.success}
                      />
                    </View>

                    <View style={styles.fileInfoCol}>
                      <Text
                        style={[styles.fileNameText, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {uploadedResume.fileName || 'Uploaded Resume'}
                      </Text>
                      <Text style={[styles.fileMetaText, { color: colors.textSecondary }]}>
                        {uploadedResume.fileType?.toUpperCase()}
                        {uploadedResume.fileSize ? ` • ${formatFileSize(uploadedResume.fileSize)}` : ''} • Ready
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={handleRemoveResume}
                      activeOpacity={0.7}
                      style={styles.fileRemoveBtn}
                    >
                      <Ionicons name="close-circle" size={22} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                </GlassCard>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handlePickDocument}
                  style={[
                    styles.uploadDropzone,
                    {
                      backgroundColor: colors.subtleSurface,
                      borderColor: colors.neonPurpleLight,
                    },
                  ]}
                >
                  {isPickingFile ? (
                    <ActivityIndicator size="small" color={colors.neonPurple} />
                  ) : (
                    <>
                      <View
                        style={[
                          styles.uploadIconCircle,
                          { backgroundColor: isDark ? 'rgba(139, 92, 246, 0.18)' : 'rgba(139, 92, 246, 0.1)' },
                        ]}
                      >
                        <Ionicons name="cloud-upload-outline" size={28} color={colors.neonPurple} />
                      </View>
                      <Text style={[styles.uploadPromptTitle, { color: colors.textPrimary }]}>
                        Select Resume Document
                      </Text>
                      <Text style={[styles.uploadPromptSub, { color: colors.textSecondary }]}>
                        Supports PDF & TXT documents (Gemini Multimodal Native)
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              {/* Paste Resume Option */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setIsPastingTextExpanded(!isPastingTextExpanded)}
                style={styles.pasteToggleRow}
              >
                <Ionicons
                  name={isPastingTextExpanded ? 'chevron-down' : 'chevron-forward'}
                  size={14}
                  color={colors.electricCyanText}
                />
                <Text style={[styles.pasteToggleText, { color: colors.electricCyanText }]}>
                  {isPastingTextExpanded
                    ? 'Hide pasted resume text'
                    : uploadedResume
                    ? 'Or append additional resume notes/text...'
                    : 'Or paste resume text directly...'}
                </Text>
              </TouchableOpacity>

              {isPastingTextExpanded && (
                <GlassCard style={styles.pasteInputCard} variant="subtle">
                  <TextInput
                    style={[styles.pasteInput, { color: colors.textPrimary }]}
                    placeholder="Paste your resume experience, projects, skills, or education here..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                    numberOfLines={5}
                    value={pastedResumeText}
                    onChangeText={setPastedResumeText}
                  />
                </GlassCard>
              )}
            </View>

            {/* Target Role Focus for Resume */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                2. Target Job Role for Evaluation
              </Text>
              <View style={styles.roleGrid}>
                {ROLE_PRESETS.slice(0, 5).map((preset) => {
                  const isSelected = !isCustomRole && selectedRole === preset.title;
                  return (
                    <TouchableOpacity
                      key={preset.id}
                      activeOpacity={0.8}
                      onPress={() => handleRoleSelect(preset.title)}
                      style={[
                        styles.roleChip,
                        {
                          backgroundColor: isSelected ? colors.neonPurple : colors.subtleSurface,
                          borderColor: isSelected ? colors.neonPurpleLight : colors.subtleBorder,
                        },
                        isSelected && appTheme.shadows.neonPurple,
                      ]}
                    >
                      <Text
                        style={[
                          styles.roleChipText,
                          { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                          isSelected && styles.roleChipTextSelected,
                        ]}
                      >
                        {preset.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleCustomRoleToggle}
                  style={[
                    styles.roleChip,
                    {
                      backgroundColor: isCustomRole ? colors.neonPurple : colors.subtleSurface,
                      borderColor: isCustomRole ? colors.neonPurpleLight : colors.subtleBorder,
                    },
                    isCustomRole && appTheme.shadows.neonPurple,
                  ]}
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={14}
                    color={isCustomRole ? '#FFFFFF' : colors.textSecondary}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[
                      styles.roleChipText,
                      { color: isCustomRole ? '#FFFFFF' : colors.textSecondary },
                      isCustomRole && styles.roleChipTextSelected,
                    ]}
                  >
                    Custom Role...
                  </Text>
                </TouchableOpacity>
              </View>

              {isCustomRole && (
                <GlassCard style={styles.customInputCard} variant="subtle">
                  <TextInput
                    style={[styles.customInput, { color: colors.textPrimary }]}
                    placeholder="e.g. Distributed Systems Engineer, Product Designer..."
                    placeholderTextColor={colors.textMuted}
                    value={customRoleText}
                    onChangeText={setCustomRoleText}
                  />
                </GlassCard>
              )}
            </View>

            {/* Seniority & Interview Focus */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                3. Seniority Level
              </Text>
              <View
                style={[
                  styles.segmentedContainer,
                  {
                    backgroundColor: colors.subtleSurface,
                    borderColor: colors.subtleBorder,
                  },
                ]}
              >
                {EXPERIENCE_LEVELS.map((lvl) => {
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
                        styles.segmentButton,
                        isSelected && {
                          backgroundColor: colors.neonPurple,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentButtonText,
                          { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                          isSelected && styles.segmentButtonTextActive,
                        ]}
                      >
                        {lvl.label}
                      </Text>
                      <Text
                        style={[
                          styles.segmentButtonSub,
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

            {/* Dual Actions for Resume Mode */}
            <View style={styles.resumeActionsContainer}>
              {/* Action 1: Start Resume Grounded Interview */}
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleStartResumeInterview}
                style={styles.actionBtnWrapper}
              >
                <LinearGradient
                  colors={gradients.primaryCTA}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.actionBtnGradient, appTheme.shadows.neonPurple]}
                >
                  <Ionicons name="chatbubbles" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.actionBtnText}>Start Resume Interview</Text>
                </LinearGradient>
              </TouchableOpacity>

              {/* Action 2: Analyze & Improve Resume */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleAnalyzeResume}
                style={styles.actionBtnWrapper}
              >
                <View
                  style={[
                    styles.secondaryActionBtn,
                    {
                      backgroundColor: colors.subtleSurface,
                      borderColor: colors.electricCyanText,
                    },
                  ]}
                >
                  <Ionicons
                    name="sparkles"
                    size={18}
                    color={colors.electricCyanText}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={[styles.secondaryActionText, { color: colors.textPrimary }]}>
                    Analyze & Improve Resume (Coach)
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* ROLE-BASED MODE SPECIFIC UI */
          <View>
            {/* 1. Target Role Selector */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                1. Target Role
              </Text>
              <View style={styles.roleGrid}>
                {ROLE_PRESETS.map((preset) => {
                  const isSelected = !isCustomRole && selectedRole === preset.title;
                  return (
                    <TouchableOpacity
                      key={preset.id}
                      activeOpacity={0.8}
                      onPress={() => handleRoleSelect(preset.title)}
                      style={[
                        styles.roleChip,
                        {
                          backgroundColor: isSelected ? colors.neonPurple : colors.subtleSurface,
                          borderColor: isSelected ? colors.neonPurpleLight : colors.subtleBorder,
                        },
                        isSelected && appTheme.shadows.neonPurple,
                      ]}
                    >
                      <Text
                        style={[
                          styles.roleChipText,
                          { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                          isSelected && styles.roleChipTextSelected,
                        ]}
                      >
                        {preset.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                {/* Custom Role Chip */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleCustomRoleToggle}
                  style={[
                    styles.roleChip,
                    {
                      backgroundColor: isCustomRole ? colors.neonPurple : colors.subtleSurface,
                      borderColor: isCustomRole ? colors.neonPurpleLight : colors.subtleBorder,
                    },
                    isCustomRole && appTheme.shadows.neonPurple,
                  ]}
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={14}
                    color={isCustomRole ? '#FFFFFF' : colors.textSecondary}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[
                      styles.roleChipText,
                      { color: isCustomRole ? '#FFFFFF' : colors.textSecondary },
                      isCustomRole && styles.roleChipTextSelected,
                    ]}
                  >
                    Custom Role...
                  </Text>
                </TouchableOpacity>
              </View>

              {isCustomRole ? (
                <View>
                  <GlassCard style={styles.customInputCard} variant="subtle">
                    <TextInput
                      style={[styles.customInput, { color: colors.textPrimary }]}
                      placeholder="e.g. Embedded Systems Engineer, UI/UX Designer, Nurse, SEO Specialist..."
                      placeholderTextColor={colors.textMuted}
                      value={customRoleText}
                      onChangeText={setCustomRoleText}
                      autoFocus
                    />
                  </GlassCard>
                  {!trimmedCustomRole && (
                    <View style={styles.customRoleHintRow}>
                      <Ionicons name="information-circle-outline" size={13} color={colors.warning} />
                      <Text style={[styles.customRoleHintText, { color: colors.warning }]}>
                        Please enter the specific job title to practice.
                      </Text>
                    </View>
                  )}
                </View>
              ) : null}
            </View>

            {/* 2. Experience Level */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                2. Seniority Level
              </Text>
              <View
                style={[
                  styles.segmentedContainer,
                  {
                    backgroundColor: colors.subtleSurface,
                    borderColor: colors.subtleBorder,
                  },
                ]}
              >
                {EXPERIENCE_LEVELS.map((lvl) => {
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
                        styles.segmentButton,
                        isSelected && {
                          backgroundColor: colors.neonPurple,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentButtonText,
                          { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                          isSelected && styles.segmentButtonTextActive,
                        ]}
                      >
                        {lvl.label}
                      </Text>
                      <Text
                        style={[
                          styles.segmentButtonSub,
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

            {/* 3. Interview Focus */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                3. Interview Focus
              </Text>
              <View style={styles.typeGrid}>
                {INTERVIEW_TYPES.map((type) => {
                  const isSelected = interviewType === type.id;
                  return (
                    <TouchableOpacity
                      key={type.id}
                      activeOpacity={0.8}
                      onPress={() => {
                        hapticsService.selection();
                        setInterviewType(type.id);
                      }}
                      style={{ flex: 1, minWidth: '45%' }}
                    >
                      <GlassCard
                        style={[
                          styles.typeCard,
                          isSelected && {
                            borderColor: colors.neonPurpleLight,
                          },
                        ]}
                        glowColor={isSelected ? 'purple' : 'none'}
                        variant={isSelected ? 'elevated' : 'subtle'}
                      >
                        <View
                          style={[
                            styles.typeIconWrapper,
                            {
                              backgroundColor: isSelected
                                ? colors.neonPurple
                                : colors.subtleSurface,
                            },
                          ]}
                        >
                          <Ionicons
                            name={type.icon}
                            size={16}
                            color={isSelected ? '#FFFFFF' : colors.electricCyanText}
                          />
                        </View>
                        <Text
                          style={[
                            styles.typeTitle,
                            { color: isSelected ? colors.neonPurpleLight : colors.textPrimary },
                          ]}
                        >
                          {type.label}
                        </Text>
                        <Text
                          style={[styles.typeDesc, { color: colors.textSecondary }]}
                          numberOfLines={2}
                        >
                          {type.desc}
                        </Text>
                      </GlassCard>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 4. Optional Context */}
            <View style={styles.section}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  hapticsService.selection();
                  setIsJdExpanded(!isJdExpanded);
                }}
                style={styles.jdAccordionHeader}
              >
                <Text style={[styles.sectionLabelInline, { color: colors.textSecondary }]}>
                  4. Job Description & Notes (Optional)
                </Text>
                <Ionicons
                  name={isJdExpanded ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>

              {isJdExpanded && (
                <GlassCard style={styles.jdCard} variant="subtle">
                  <TextInput
                    style={[styles.jdInput, { color: colors.textPrimary }]}
                    placeholder="Paste relevant job descriptions or specific tech stack focus..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                    numberOfLines={4}
                    value={jobDescription}
                    onChangeText={setJobDescription}
                    textAlignVertical="top"
                  />
                </GlassCard>
              )}
            </View>

            {/* Start Button for Role Mode */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleStartRoleInterview}
              disabled={isLoading || !isCustomRoleValid}
              style={[
                styles.launchBtnContainer,
                (!isCustomRoleValid || isLoading) && { opacity: 0.6 },
              ]}
            >
              <LinearGradient
                colors={gradients.primaryCTA}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.launchGradient}
              >
                {isLoading ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator color="#FFFFFF" size="small" />
                    <Text style={styles.launchBtnText}>Launching AI Interviewer...</Text>
                  </View>
                ) : !isCustomRoleValid ? (
                  <View style={styles.loadingRow}>
                    <Ionicons name="alert-circle-outline" size={18} color={colors.textMuted} />
                    <Text style={[styles.launchBtnText, { color: colors.textMuted }]}>
                      Enter Custom Role to Start
                    </Text>
                  </View>
                ) : (
                  <View style={styles.loadingRow}>
                    <Ionicons name="chatbubbles-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.launchBtnText}>Start Live AI Interview</Text>
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>
            <Text style={[styles.dynamicSessionHint, { color: colors.textMuted }]}>
              Adaptive multi-turn conversation • Answer at your pace & grade anytime
            </Text>
          </View>
        )}

        {/* Bottom spacer for floating tab bar */}
        <View style={{ height: 140 }} />
      </ScrollView>

      {/* Error / Alert Toast */}
      <Toast
        visible={toast.visible}
        type={toast.type || 'error'}
        title={toast.title}
        message={toast.message}
        actionText={toast.actionText}
        onAction={toast.onAction}
        onDismiss={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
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
    paddingBottom: 140,
  },
  header: {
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
  modeSwitcherContainer: {
    marginBottom: THEME.spacing.lg,
  },
  modeSwitcher: {
    flexDirection: 'row',
    borderRadius: THEME.borderRadius.lg,
    padding: 4,
    borderWidth: 1,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: THEME.borderRadius.md,
  },
  modeButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  modeButtonTextActive: {
    fontWeight: '800',
  },
  resumeContainer: {
    marginTop: 4,
  },
  uploadDropzone: {
    borderRadius: THEME.borderRadius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 26,
    paddingHorizontal: 16,
  },
  uploadIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  uploadPromptTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  uploadPromptSub: {
    fontSize: 11,
    marginTop: 4,
    textAlign: 'center',
  },
  filePillCard: {
    padding: 14,
    borderRadius: THEME.borderRadius.lg,
  },
  filePillRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fileIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  fileInfoCol: {
    flex: 1,
  },
  fileNameText: {
    fontSize: 14,
    fontWeight: '700',
  },
  fileMetaText: {
    fontSize: 11,
    marginTop: 2,
  },
  fileRemoveBtn: {
    padding: 6,
  },
  pasteToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 4,
  },
  pasteToggleText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  pasteInputCard: {
    marginTop: 8,
    padding: 12,
    borderRadius: THEME.borderRadius.md,
  },
  pasteInput: {
    fontSize: 12,
    lineHeight: 18,
    minHeight: 90,
    textAlignVertical: 'top',
  },
  resumeActionsContainer: {
    marginTop: 10,
    gap: 12,
  },
  actionBtnWrapper: {
    borderRadius: THEME.borderRadius.lg,
    overflow: 'hidden',
  },
  actionBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: THEME.borderRadius.lg,
    borderWidth: 1.5,
  },
  secondaryActionText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  section: {
    marginBottom: THEME.spacing.xl,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: THEME.spacing.sm,
  },
  sectionLabelInline: {
    fontSize: 13,
    fontWeight: '700',
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.borderRadius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  roleChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  roleChipTextSelected: {
    fontWeight: '700',
  },
  customInputCard: {
    marginTop: THEME.spacing.sm,
    padding: 10,
  },
  customInput: {
    fontSize: 13,
  },
  segmentedContainer: {
    flexDirection: 'row',
    borderRadius: THEME.borderRadius.md,
    padding: 4,
    borderWidth: 1,
  },
  segmentButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: THEME.borderRadius.sm,
  },
  segmentButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  segmentButtonTextActive: {
    fontWeight: '800',
  },
  segmentButtonSub: {
    fontSize: 10,
    marginTop: 2,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  typeCard: {
    padding: THEME.spacing.md,
    borderRadius: THEME.borderRadius.md,
    minHeight: 110,
  },
  typeIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  typeTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  typeDesc: {
    fontSize: 10,
    marginTop: 4,
    lineHeight: 14,
  },
  jdAccordionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  jdCard: {
    marginTop: THEME.spacing.sm,
    padding: THEME.spacing.md,
  },
  jdInput: {
    fontSize: 12,
    lineHeight: 18,
    minHeight: 80,
  },
  launchBtnContainer: {
    marginTop: THEME.spacing.sm,
    borderRadius: THEME.borderRadius.lg,
    overflow: 'hidden',
  },
  launchGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  launchBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  customRoleHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  customRoleHintText: {
    fontSize: 11,
    fontWeight: '500',
  },
  dynamicSessionHint: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
    fontWeight: '500',
  },
});
