import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Platform,
  Animated,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeContainer } from '../components/SafeContainer';
import { GlassCard } from '../components/GlassCard';
import { ThemeSelector } from '../components/ThemeSelector';
import { Toast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { hapticsService } from '../services/hapticsService';
import {
  speechService,
  speakWithSelectedVoice,
  VOICE_VARIANTS,
  VOICE_STORAGE_KEY,
  VOICE_SLIDERS_KEY,
  VoiceVariant,
} from '../services/speechService';
import { THEME } from '../constants/theme';

// ─── Voice Card Component ─────────────────────────────────────────────────────

interface VoiceCardProps {
  variant: VoiceVariant;
  isSelected: boolean;
  isPlaying: boolean;
  colors: any;
  onSelect: () => void;
  onDemo: () => void;
}

function VoiceCard({ variant, isSelected, isPlaying, colors, onSelect, onDemo }: VoiceCardProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isPlaying) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isPlaying]);

  const accentColor = variant.colorHex;
  const selectedBg = `${accentColor}18`;
  const selectedBorder = `${accentColor}60`;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onSelect}
      style={[
        styles.voiceCard,
        {
          backgroundColor: isSelected ? selectedBg : colors.glassSurface,
          borderColor: isSelected ? selectedBorder : colors.glassBorder,
        },
      ]}
    >
      {/* Left: Avatar blob */}
      <View
        style={[
          styles.voiceAvatar,
          {
            backgroundColor: `${accentColor}22`,
            borderColor: `${accentColor}50`,
          },
        ]}
      >
        <Animated.View style={{ transform: [{ scale: isPlaying ? pulseAnim : 1 }] }}>
          <Ionicons
            name={
              isPlaying
                ? 'volume-high'
                : variant.gender === 'female'
                ? 'woman-outline'
                : 'man-outline'
            }
            size={22}
            color={accentColor}
          />
        </Animated.View>
      </View>

      {/* Center: Name + persona + locale */}
      <View style={styles.voiceInfo}>
        <View style={styles.voiceNameRow}>
          <Text style={[styles.voiceName, { color: colors.textPrimary }]}>{variant.name}</Text>
          {isSelected && (
            <View style={[styles.activePill, { backgroundColor: `${accentColor}22`, borderColor: `${accentColor}55` }]}>
              <Ionicons name="checkmark-circle" size={10} color={accentColor} />
              <Text style={[styles.activePillText, { color: accentColor }]}>ACTIVE</Text>
            </View>
          )}
        </View>
        <Text style={[styles.voicePersona, { color: colors.textSecondary }]}>{variant.persona}</Text>
        <View style={styles.voiceLocalePill}>
          <Ionicons name="globe-outline" size={10} color={colors.textMuted} style={{ marginRight: 3 }} />
          <Text style={[styles.voiceLocaleText, { color: colors.textMuted }]}>
            {variant.accentLabel}  ·  {variant.locale}
          </Text>
        </View>
      </View>

      {/* Right: Demo button */}
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={(e) => {
          e.stopPropagation?.();
          onDemo();
        }}
        style={[
          styles.demoBtn,
          {
            backgroundColor: isPlaying ? `${accentColor}30` : colors.subtleSurface,
            borderColor: isPlaying ? accentColor : colors.subtleBorder,
          },
        ]}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons
          name={isPlaying ? 'stop-circle-outline' : 'play-circle-outline'}
          size={15}
          color={isPlaying ? accentColor : colors.textSecondary}
        />
        <Text style={[styles.demoBtnText, { color: isPlaying ? accentColor : colors.textSecondary }]}>
          {isPlaying ? 'Stop' : 'Try'}
        </Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// ─── Slider Row Component ─────────────────────────────────────────────────────

interface SliderRowProps {
  label: string;
  value: number;       // 0.0–1.0 normalized
  minLabel: string;
  maxLabel: string;
  accentColor: string;
  colors: any;
  onChange: (val: number) => void;
}

/**
 * Native-compatible tap-based "slider" using segmented step dots.
 * expo-slider is not installed, so we use a 10-step dot tap track.
 */
function SliderRow({ label, value, minLabel, maxLabel, accentColor, colors, onChange }: SliderRowProps) {
  const STEPS = 10;
  const filled = Math.round(value * STEPS);

  return (
    <View style={styles.sliderRow}>
      <View style={styles.sliderLabelRow}>
        <Text style={[styles.sliderLabel, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.sliderValue, { color: accentColor }]}>
          {Math.round(value * 100)}%
        </Text>
      </View>
      <View style={styles.sliderTrack}>
        <Text style={[styles.sliderEdgeLabel, { color: colors.textMuted }]}>{minLabel}</Text>
        <View style={styles.sliderDots}>
          {Array.from({ length: STEPS }).map((_, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => onChange((i + 1) / STEPS)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              style={[
                styles.sliderDot,
                {
                  backgroundColor: i < filled ? accentColor : colors.subtleBorder,
                  width: i < filled ? 10 : 8,
                  height: i < filled ? 10 : 8,
                  borderRadius: 5,
                },
              ]}
            />
          ))}
        </View>
        <Text style={[styles.sliderEdgeLabel, { color: colors.textMuted }]}>{maxLabel}</Text>
      </View>
    </View>
  );
}

// ─── Main Settings Screen ─────────────────────────────────────────────────────

export default function SettingsScreen() {
  const router = useRouter();
  const { user, updatePreferences, logout } = useAuth();
  const { appTheme, colors, isDark } = useTheme();

  const prefs = user?.preferences || {
    autoReadAloud: true,
    hapticFeedback: true,
    defaultInterviewMode: 'role',
  };

  const [autoReadAloud, setAutoReadAloud] = useState<boolean>(prefs.autoReadAloud);
  const [hapticFeedback, setHapticFeedback] = useState<boolean>(prefs.hapticFeedback);
  const [defaultMode, setDefaultMode] = useState<'role' | 'resume'>(prefs.defaultInterviewMode);
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false);

  // Clean up any previously stored legacy language keys on mount
  useEffect(() => {
    AsyncStorage.removeItem('@preppulse_app_language_v1').catch(() => {});
  }, []);

  // AI Voice state
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(speechService.getVoiceId());
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);

  // Per-voice override sliders: pitch (0–1 normalized) and rate (0–1 normalized)
  // We store them as relative offsets applied on top of the voice defaults.
  const [voicePitchOverride, setVoicePitchOverride] = useState<Record<string, number>>({});
  const [voiceRateOverride, setVoiceRateOverride] = useState<Record<string, number>>({});

  const SLIDER_OVERRIDES_KEY = VOICE_SLIDERS_KEY;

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

  // ── Load persisted slider overrides on mount ────────────────────────────────
  useEffect(() => {
    AsyncStorage.getItem(SLIDER_OVERRIDES_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed.pitch) setVoicePitchOverride(parsed.pitch);
        if (parsed.rate) setVoiceRateOverride(parsed.rate);
      })
      .catch(() => {});
  }, []);

  // ── Persist slider overrides whenever they change ───────────────────────────
  const persistSliders = async (
    pitchMap: Record<string, number>,
    rateMap: Record<string, number>
  ) => {
    await AsyncStorage.setItem(SLIDER_OVERRIDES_KEY, JSON.stringify({ pitch: pitchMap, rate: rateMap })).catch(() => {});
  };

  // ── Normalize a voice's pitch/rate into 0-1 range for the slider ────────────
  // Pitch range: 0.5 → 1.5 (UI: Soft → Sharp)
  // Rate range: 0.6 → 1.3 (UI: Slow → Fast)
  const pitchToNorm = (p: number) => Math.min(1, Math.max(0, (p - 0.5) / 1.0));
  const normToPitch = (n: number) => 0.5 + n * 1.0;
  const rateToNorm = (r: number) => Math.min(1, Math.max(0, (r - 0.6) / 0.7));
  const normToRate = (n: number) => 0.6 + n * 0.7;

  const getEffectivePitchNorm = (v: VoiceVariant) =>
    voicePitchOverride[v.id] !== undefined ? voicePitchOverride[v.id] : pitchToNorm(v.pitch);
  const getEffectiveRateNorm = (v: VoiceVariant) =>
    voiceRateOverride[v.id] !== undefined ? voiceRateOverride[v.id] : rateToNorm(v.rate);

  const buildVoiceForDemo = (v: VoiceVariant): VoiceVariant => ({
    ...v,
    pitch: normToPitch(getEffectivePitchNorm(v)),
    rate: normToRate(getEffectiveRateNorm(v)),
  });

  // ── Voice selection ─────────────────────────────────────────────────────────
  const handleSelectVoice = async (voiceId: string) => {
    hapticsService.selection();
    setSelectedVoiceId(voiceId);
    await speechService.persistVoice(voiceId);
    // Also apply any existing slider overrides to the runtime service
    const v = VOICE_VARIANTS.find((x) => x.id === voiceId)!;
    speechService.setVoice(voiceId);
    setToast({
      visible: true,
      title: 'Voice Updated',
      message: `AI Interviewer voice set to ${VOICE_VARIANTS.find((x) => x.id === voiceId)?.name}.`,
      type: 'success',
    });
  };

  // ── Demo / Try button ───────────────────────────────────────────────────────
  const handleDemoVoice = async (variant: VoiceVariant) => {
    hapticsService.light();
    if (playingVoiceId === variant.id) {
      await speechService.stop();
      setPlayingVoiceId(null);
      return;
    }
    await speechService.stop();
    setPlayingVoiceId(variant.id);
    const effective = buildVoiceForDemo(variant);
    speakWithSelectedVoice(
      variant.demoText,
      () => setPlayingVoiceId((curr) => (curr === variant.id ? null : curr)),
      () => setPlayingVoiceId((curr) => (curr === variant.id ? null : curr)),
      effective
    );
  };

  // ── Slider changes ──────────────────────────────────────────────────────────
  const handlePitchChange = (variant: VoiceVariant, norm: number) => {
    const updated = { ...voicePitchOverride, [variant.id]: norm };
    setVoicePitchOverride(updated);
    persistSliders(updated, voiceRateOverride);
    // Apply to runtime service immediately if this is the active voice
    speechService.applySliderOverrides(variant.id, norm, voiceRateOverride[variant.id]);
    if (playingVoiceId === variant.id) {
      speechService.stop().then(() => setPlayingVoiceId(null));
    }
  };

  const handleRateChange = (variant: VoiceVariant, norm: number) => {
    const updated = { ...voiceRateOverride, [variant.id]: norm };
    setVoiceRateOverride(updated);
    persistSliders(voicePitchOverride, updated);
    // Apply to runtime service immediately if this is the active voice
    speechService.applySliderOverrides(variant.id, voicePitchOverride[variant.id], norm);
    if (playingVoiceId === variant.id) {
      speechService.stop().then(() => setPlayingVoiceId(null));
    }
  };

  // ── Other settings handlers ─────────────────────────────────────────────────
  const handleToggleAutoReadAloud = async (val: boolean) => {
    hapticsService.selection();
    setAutoReadAloud(val);
    speechService.setAutoReadAloud(val);
    await updatePreferences({ autoReadAloud: val });
  };

  const handleToggleHaptics = async (val: boolean) => {
    if (val) {
      hapticsService.setEnabled(true);
      hapticsService.medium();
    } else {
      hapticsService.setEnabled(false);
    }
    setHapticFeedback(val);
    await updatePreferences({ hapticFeedback: val });
  };

  const handleSelectDefaultMode = async (m: 'role' | 'resume') => {
    hapticsService.selection();
    setDefaultMode(m);
    await updatePreferences({ defaultInterviewMode: m });
  };

  const handleClearHistory = () => {
    hapticsService.warning();
    if (Platform.OS === 'web') {
      setShowClearConfirm(true);
    } else {
      Alert.alert(
        'Clear Interview History?',
        'All past interview transcripts, scores, and candidate feedback will be permanently deleted from this device.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Clear All', style: 'destructive', onPress: executeClearHistory },
        ]
      );
    }
  };

  const executeClearHistory = async () => {
    setShowClearConfirm(false);
    try {
      await AsyncStorage.removeItem('@preppulse_interview_sessions_v1');
      hapticsService.success();
      setToast({ visible: true, title: 'History Cleared', message: 'All past interview sessions and scorecards have been deleted.', type: 'success' });
    } catch (err: any) {
      setToast({ visible: true, title: 'Clear Error', message: err?.message || 'Could not clear history.', type: 'error' });
    }
  };

  const handleLogout = async () => {
    hapticsService.medium();
    await logout();
    router.replace('/login');
  };

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <SafeContainer>
      {/* Top Header Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => { hapticsService.light(); router.back(); }}
          activeOpacity={0.7}
          style={[styles.navBtn, { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder }]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.topBarTitleCol}>
          <Text style={[styles.topBarTitle, { color: colors.textPrimary }]}>Settings & Preferences</Text>
          <Text style={[styles.topBarSub, { color: colors.electricCyanText }]}>PrepPulse AI</Text>
        </View>

        <View style={styles.rightSlot} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── SECTION 1: APPEARANCE ───────────────────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="color-palette-outline" size={17} color={colors.neonPurpleText} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Appearance</Text>
          </View>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            Switch instantly between Light, Dark, or Cyber Frosted Glass aesthetic.
          </Text>
          <ThemeSelector />
        </View>

        {/* ── SECTION 2: AI VOICE VARIATIONS ─────────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="mic-outline" size={17} color={colors.electricCyanText} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>AI Voice Variations</Text>
          </View>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            Choose your AI Interviewer's voice personality. Tap{' '}
            <Text style={{ color: colors.electricCyanText, fontWeight: '700' }}>Try</Text> to hear a
            live demo, then fine-tune pitch and speed per voice.
          </Text>

          {VOICE_VARIANTS.map((variant, idx) => {
            const isSelected = selectedVoiceId === variant.id;
            const isPlaying = playingVoiceId === variant.id;
            const pitchNorm = getEffectivePitchNorm(variant);
            const rateNorm = getEffectiveRateNorm(variant);

            return (
              <View key={variant.id} style={styles.voiceBlock}>
                <VoiceCard
                  variant={variant}
                  isSelected={isSelected}
                  isPlaying={isPlaying}
                  colors={colors}
                  onSelect={() => handleSelectVoice(variant.id)}
                  onDemo={() => handleDemoVoice(variant)}
                />

                {/* Collapsible sliders — always visible for selected, faded for others */}
                <GlassCard
                  style={[
                    styles.slidersCard,
                    { opacity: isSelected ? 1 : 0.6 },
                  ]}
                  variant="subtle"
                >
                  <SliderRow
                    label="PITCH"
                    value={pitchNorm}
                    minLabel="Soft"
                    maxLabel="Sharp"
                    accentColor={variant.colorHex}
                    colors={colors}
                    onChange={(n) => handlePitchChange(variant, n)}
                  />
                  <View style={[styles.sliderDivider, { backgroundColor: colors.subtleBorder }]} />
                  <SliderRow
                    label="SPEED"
                    value={rateNorm}
                    minLabel="Slow"
                    maxLabel="Fast"
                    accentColor={variant.colorHex}
                    colors={colors}
                    onChange={(n) => handleRateChange(variant, n)}
                  />
                  <View style={styles.localeMetaRow}>
                    <Ionicons name="language-outline" size={11} color={colors.textMuted} />
                    <Text style={[styles.localeMetaText, { color: colors.textMuted }]}>
                      TTS locale: {variant.locale}  ·  Accent: {variant.accentLabel}
                    </Text>
                  </View>
                </GlassCard>

                {idx < VOICE_VARIANTS.length - 1 && (
                  <View style={[styles.voiceSep, { backgroundColor: colors.divider }]} />
                )}
              </View>
            );
          })}
        </View>

        {/* ── SECTION 4: AI INTERVIEW PREFERENCES ─────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="sparkles-outline" size={17} color={colors.electricCyanText} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>AI Interview Preferences</Text>
          </View>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            Configure audio speech synthesis, haptics, and default interview flows.
          </Text>

          <GlassCard style={styles.cardGroup} variant="subtle">
            {/* Auto Read-Aloud Toggle */}
            <View style={styles.toggleRow}>
              <View style={styles.toggleLeft}>
                <Ionicons name="volume-high-outline" size={20} color={colors.electricCyanText} style={styles.toggleIcon} />
                <View style={styles.toggleTextCol}>
                  <Text style={[styles.toggleTitle, { color: colors.textPrimary }]}>Auto Read-Aloud Questions</Text>
                  <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
                    Speaks newly generated AI questions automatically via TTS
                  </Text>
                </View>
              </View>
              <Switch
                value={autoReadAloud}
                onValueChange={handleToggleAutoReadAloud}
                trackColor={{ false: colors.subtleBorder, true: colors.neonPurple }}
                thumbColor="#FFFFFF"
                ios_backgroundColor={colors.subtleBorder}
              />
            </View>

            <View style={[styles.rowDivider, { backgroundColor: colors.subtleBorder }]} />

            {/* Haptic Feedback Toggle */}
            <View style={styles.toggleRow}>
              <View style={styles.toggleLeft}>
                <Ionicons name="phone-portrait-outline" size={20} color={colors.neonPurpleText} style={styles.toggleIcon} />
                <View style={styles.toggleTextCol}>
                  <Text style={[styles.toggleTitle, { color: colors.textPrimary }]}>Haptic Touch Feedback</Text>
                  <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
                    Vibrates on button taps, audio recordings & scorecard releases
                  </Text>
                </View>
              </View>
              <Switch
                value={hapticFeedback}
                onValueChange={handleToggleHaptics}
                trackColor={{ false: colors.subtleBorder, true: colors.neonPurple }}
                thumbColor="#FFFFFF"
                ios_backgroundColor={colors.subtleBorder}
              />
            </View>

            <View style={[styles.rowDivider, { backgroundColor: colors.subtleBorder }]} />

            {/* Default Mode Selector */}
            <View style={styles.modePrefBlock}>
              <Text style={[styles.prefBlockLabel, { color: colors.textSecondary }]}>DEFAULT INTERVIEW MODE</Text>
              <View style={[styles.modePrefSegment, { backgroundColor: colors.subtleSurface, borderColor: colors.subtleBorder }]}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleSelectDefaultMode('role')}
                  style={[styles.modePrefBtn, defaultMode === 'role' && { backgroundColor: colors.neonPurple }]}
                >
                  <Ionicons name="briefcase-outline" size={14} color={defaultMode === 'role' ? '#FFFFFF' : colors.textSecondary} style={{ marginRight: 6 }} />
                  <Text style={[styles.modePrefBtnText, { color: defaultMode === 'role' ? '#FFFFFF' : colors.textSecondary }, defaultMode === 'role' && styles.modePrefBtnTextActive]}>
                    Role-Based
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleSelectDefaultMode('resume')}
                  style={[styles.modePrefBtn, defaultMode === 'resume' && { backgroundColor: colors.neonPurple }]}
                >
                  <Ionicons name="document-text-outline" size={14} color={defaultMode === 'resume' ? '#FFFFFF' : colors.textSecondary} style={{ marginRight: 6 }} />
                  <Text style={[styles.modePrefBtnText, { color: defaultMode === 'resume' ? '#FFFFFF' : colors.textSecondary }, defaultMode === 'resume' && styles.modePrefBtnTextActive]}>
                    Resume-Based
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </GlassCard>
        </View>

        {/* ── SECTION 5: DATA & ACCOUNT MANAGEMENT ─────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="server-outline" size={17} color={colors.warning} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Data & Account Management</Text>
          </View>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            Manage local device storage and user session credentials.
          </Text>

          <GlassCard style={styles.cardGroup} variant="subtle">
            <TouchableOpacity activeOpacity={0.7} onPress={handleClearHistory} style={styles.actionRow}>
              <View style={styles.actionLeft}>
                <View style={[styles.actionIconBox, { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: 'rgba(239, 68, 68, 0.3)' }]}>
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </View>
                <View style={styles.actionTextCol}>
                  <Text style={[styles.actionTitle, { color: colors.danger }]}>Clear Interview History</Text>
                  <Text style={[styles.actionSub, { color: colors.textSecondary }]}>Deletes all saved mock interview sessions & scores</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <View style={[styles.rowDivider, { backgroundColor: colors.subtleBorder }]} />

            <TouchableOpacity activeOpacity={0.7} onPress={handleLogout} style={styles.actionRow}>
              <View style={styles.actionLeft}>
                <View style={[styles.actionIconBox, { backgroundColor: 'rgba(245, 158, 11, 0.12)', borderColor: 'rgba(245, 158, 11, 0.3)' }]}>
                  <Ionicons name="log-out-outline" size={18} color={colors.warning} />
                </View>
                <View style={styles.actionTextCol}>
                  <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>Sign Out / End Session</Text>
                  <Text style={[styles.actionSub, { color: colors.textSecondary }]}>
                    Currently signed in as {user?.email || 'Guest Candidate'}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          </GlassCard>

          {showClearConfirm && (
            <GlassCard style={styles.confirmBox} glowColor="cyan" variant="elevated">
              <Ionicons name="alert-circle" size={24} color={colors.danger} />
              <Text style={[styles.confirmTitle, { color: colors.textPrimary }]}>Confirm Delete All History?</Text>
              <Text style={[styles.confirmText, { color: colors.textSecondary }]}>
                This will permanently delete all mock interview transcripts and scores from your browser.
              </Text>
              <View style={styles.confirmBtnRow}>
                <TouchableOpacity style={[styles.confirmCancelBtn, { borderColor: colors.subtleBorder }]} onPress={() => setShowClearConfirm(false)}>
                  <Text style={[styles.confirmCancelText, { color: colors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.confirmDeleteBtn, { backgroundColor: colors.danger }]} onPress={executeClearHistory}>
                  <Text style={styles.confirmDeleteText}>Delete All</Text>
                </TouchableOpacity>
              </View>
            </GlassCard>
          )}
        </View>

        {/* APP VERSION FOOTER */}
        <View style={styles.footer}>
          <Text style={[styles.appVersion, { color: colors.textPrimary }]}>
            PrepPulse AI <Text style={{ color: colors.electricCyanText }}>v1.0.0</Text>
          </Text>
          <Text style={[styles.buildSubtext, { color: colors.textMuted }]}>
            Powered by Google Gemini Multimodal AI • React Native Expo SDK 52
          </Text>
        </View>

        <View style={{ height: 16 }} />
      </ScrollView>

      {/* ── ABOUT THE DEVELOPER ATTRIBUTION ── */}
      <View style={styles.devAttributionWrapper}>
        <View style={styles.devAttributionContainer}>
          <View style={styles.devHeaderRow}>
            <Image
              source={require('../assets/icon.png')}
              style={styles.devAppIcon}
              resizeMode="contain"
            />
            <View style={styles.devHeaderTitleBox}>
              <Ionicons name="sparkles" size={11} color="#06B6D4" />
              <Text style={styles.devHeaderText}>
                ABOUT THE DEVELOPER
              </Text>
            </View>
          </View>

          <Text style={styles.devAuthorText}>
            Author:{' '}
            <Text style={styles.devAuthorHighlight}>
              Vishal V
            </Text>
          </Text>

          <Text style={styles.devSubtitle}>
            Created with passion for Mock Interviews
          </Text>
        </View>
      </View>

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

// ─── Styles ───────────────────────────────────────────────────────────────────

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
  topBarTitleCol: { alignItems: 'center', flex: 1 },
  topBarTitle: { fontSize: 16, fontWeight: '800', letterSpacing: -0.3 },
  topBarSub: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  rightSlot: { width: 40 },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 },

  section: { marginBottom: 28 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  sectionDesc: { fontSize: 12, lineHeight: 17, marginBottom: 12 },

  // ── Voice card ──────────────────────────────────────────────────────────────
  voiceBlock: { marginBottom: 4 },
  voiceSep: { height: 1, marginVertical: 10, marginHorizontal: 4 },

  voiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 13,
    marginBottom: 6,
    backgroundColor: '#07070E',
  },
  voiceAvatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  voiceInfo: { flex: 1 },
  voiceNameRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 2 },
  voiceName: { fontSize: 15, fontWeight: '800' },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 20,
    borderWidth: 1,
  },
  activePillText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  voicePersona: { fontSize: 12, fontWeight: '500', marginBottom: 3 },
  voiceLocalePill: { flexDirection: 'row', alignItems: 'center' },
  voiceLocaleText: { fontSize: 10.5 },

  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginLeft: 8,
  },
  demoBtnText: { fontSize: 12, fontWeight: '700' },

  // ── Sliders card ────────────────────────────────────────────────────────────
  slidersCard: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 4 },
  sliderDivider: { height: 1, marginVertical: 10 },

  sliderRow: { gap: 6 },
  sliderLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sliderLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  sliderValue: { fontSize: 11, fontWeight: '700' },
  sliderTrack: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sliderEdgeLabel: { fontSize: 9.5, fontWeight: '600', width: 32 },
  sliderDots: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sliderDot: { borderRadius: 5 },

  localeMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  localeMetaText: { fontSize: 10 },

  // ── Generic card group ──────────────────────────────────────────────────────
  cardGroup: { padding: 16, borderRadius: 18 },

  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  toggleLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 12 },
  toggleIcon: { marginRight: 12 },
  toggleTextCol: { flex: 1 },
  toggleTitle: { fontSize: 14, fontWeight: '700' },
  toggleSub: { fontSize: 11, marginTop: 2, lineHeight: 15 },

  rowDivider: { height: 1, marginVertical: 12 },

  modePrefBlock: { paddingTop: 4 },
  prefBlockLabel: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.5, marginBottom: 8 },
  modePrefSegment: { flexDirection: 'row', borderRadius: 12, padding: 3, borderWidth: 1 },
  modePrefBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 9 },
  modePrefBtnText: { fontSize: 12, fontWeight: '600' },
  modePrefBtnTextActive: { fontWeight: '800' },

  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  actionLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 10 },
  actionIconBox: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  actionTextCol: { flex: 1 },
  actionTitle: { fontSize: 14, fontWeight: '700' },
  actionSub: { fontSize: 11, marginTop: 2 },

  confirmBox: { marginTop: 12, padding: 16, borderRadius: 16, alignItems: 'center' },
  confirmTitle: { fontSize: 14, fontWeight: '800', marginTop: 8 },
  confirmText: { fontSize: 12, textAlign: 'center', marginTop: 4, lineHeight: 17 },
  confirmBtnRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  confirmCancelBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  confirmCancelText: { fontSize: 12, fontWeight: '600' },
  confirmDeleteBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  confirmDeleteText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  footer: { alignItems: 'center', marginTop: 10, gap: 4 },
  appVersion: { fontSize: 13, fontWeight: '700' },
  buildSubtext: { fontSize: 11, textAlign: 'center' },

  // ── Developer Attribution ──────────────────────────────────────────────────
  devAttributionWrapper: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 6 : 10,
  },
  devAttributionContainer: {
    backgroundColor: '#07070E',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(6, 182, 212, 0.35)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#06B6D4',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  devHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginBottom: 5,
  },
  devAppIcon: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.45)',
  },
  devHeaderTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  devHeaderText: {
    color: '#06B6D4',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    textShadowColor: 'rgba(6, 182, 212, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  devAuthorText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  devAuthorHighlight: {
    color: '#06B6D4',
    fontWeight: '900',
    textShadowColor: 'rgba(6, 182, 212, 0.95)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  devSubtitle: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '500',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
});
