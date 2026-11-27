import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { SafeContainer } from '../components/SafeContainer';
import { GlassCard } from '../components/GlassCard';
import { THEME } from '../constants/theme';
import {
  ChatMessage,
  InterviewConfig,
  InterviewSession,
} from '../types/interview';
import { speechService, speakWithSelectedVoice } from '../services/speechService';
import { hapticsService } from '../services/hapticsService';
import {
  buildInterviewTranscriptPairs,
  evaluateInterviewSession,
  generateNextInterviewTurn,
  transcribeAudioWithGemini,
} from '../services/geminiService';
import { saveInterviewSession } from '../services/storageService';
import { formatDuration } from '../utils/formatting';
import { Toast } from '../components/Toast';
import { useTheme } from '../context/ThemeContext';

const MIN_ANSWERS_TO_FINISH = 2;

export default function InterviewRoomScreen() {
  const router = useRouter();
  const { appTheme, colors, gradients, isDark, isGlassy } = useTheme();
  const params = useLocalSearchParams<{ configJson?: string }>();

  const config: InterviewConfig = params.configJson
    ? JSON.parse(params.configJson)
    : {
        role: 'Software Engineer',
        experienceLevel: '1-3 Yrs',
        interviewType: 'Technical',
      };

  if (!config.language) {
    config.language = speechService.getLanguage();
  }

  const roleName = (config.customRole?.trim() || config.role).trim();

  // Conversational Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAiThinking, setIsAiThinking] = useState<boolean>(true);
  const [currentTextAnswer, setCurrentTextAnswer] = useState<string>('');
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  // Voice Recording states
  const recordingRef = useRef<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [speechNotice, setSpeechNotice] = useState<string>('');
  const recordingTimerRef = useRef<any>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const thinkingDotAnim = useRef(new Animated.Value(0.35)).current;

  // Session Timer & Evaluation states
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    type?: 'error' | 'warning' | 'info' | 'success';
    title: string;
    message: string;
    actionText?: string;
    onAction?: () => void;
  }>({
    visible: false,
    type: 'error',
    title: '',
    message: '',
  });

  const scrollViewRef = useRef<ScrollView | null>(null);
  const lastSpokenMessageIdRef = useRef<string | null>(null);

  // Completed user turns count
  const userRepliesCount = messages.filter((m) => m.sender === 'user').length;
  const canFinishAndGrade = userRepliesCount >= MIN_ANSWERS_TO_FINISH && !isAiThinking && !isTranscribing && !isRecording;
  const awaitingUserReply =
    !isAiThinking &&
    messages.length > 0 &&
    messages[messages.length - 1]?.sender === 'ai';

  // Session elapsed stopwatch
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Pulse animation while recording
  useEffect(() => {
    if (!isRecording) {
      pulseAnim.setValue(1);
      return;
    }
    const animLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.35,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    );
    animLoop.start();
    return () => animLoop.stop();
  }, [isRecording]);

  // Typing / thinking indicator animation
  useEffect(() => {
    if (!isAiThinking) {
      thinkingDotAnim.setValue(0.35);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(thinkingDotAnim, {
          toValue: 1,
          duration: 550,
          useNativeDriver: true,
        }),
        Animated.timing(thinkingDotAnim, {
          toValue: 0.35,
          duration: 550,
          useNativeDriver: true,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [isAiThinking]);

  // Auto-scroll chat to latest message or thinking indicator
  useEffect(() => {
    const scrollTimer = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
    return () => clearTimeout(scrollTimer);
  }, [messages.length, isAiThinking, isTranscribing, speechNotice]);

  // Cleanup active recording safely
  const cleanupRecording = () => {
    if (recordingRef.current) {
      recordingRef.current.stopAndUnloadAsync().catch(() => {});
      recordingRef.current = null;
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  // Unmount cleanup
  useEffect(() => {
    return () => {
      speechService.stop();
      setSpeakingMessageId(null);
      cleanupRecording();
    };
  }, []);

  // Fetch Turn 1 (Greeting + Opening Question) on mount
  const fetchOpeningTurn = async () => {
    setIsAiThinking(true);
    try {
      const openingText = await generateNextInterviewTurn(config, []);
      const firstMsg: ChatMessage = {
        id: `ai-1-${Date.now()}`,
        sender: 'ai',
        text: openingText,
        timestamp: Date.now(),
      };
      setMessages([firstMsg]);
      setIsAiThinking(false);
    } catch (err: any) {
      setIsAiThinking(false);
      hapticsService.warning();
      setToast({
        visible: true,
        title: 'AI Interviewer Unavailable',
        message: err?.message || 'Could not start the conversational interview.',
        actionText: 'Retry',
        onAction: () => fetchOpeningTurn(),
      });
    }
  };

  useEffect(() => {
    fetchOpeningTurn();
  }, []);

  // Automatically read aloud each NEW AI message once on arrival
  const latestAiMsg = [...messages].reverse().find((m) => m.sender === 'ai');

  useEffect(() => {
    if (!latestAiMsg) return;
    if (lastSpokenMessageIdRef.current === latestAiMsg.id) return;
    lastSpokenMessageIdRef.current = latestAiMsg.id;

    if (!speechService.isAutoReadAloudEnabled()) return;

    const timer = setTimeout(() => {
      setSpeakingMessageId(latestAiMsg.id);
      speakWithSelectedVoice(
        latestAiMsg.text,
        () => setSpeakingMessageId((curr) => (curr === latestAiMsg.id ? null : curr)),
        () => setSpeakingMessageId((curr) => (curr === latestAiMsg.id ? null : curr))
      );
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [latestAiMsg?.id]);

  // Manual Replay / Mute toggle per AI message bubble
  const handleToggleSpeakMessage = (msg: ChatMessage) => {
    hapticsService.selection();
    if (speakingMessageId === msg.id) {
      speechService.stop();
      setSpeakingMessageId(null);
    } else {
      speechService.stop();
      setSpeakingMessageId(msg.id);
      speakWithSelectedVoice(
        msg.text,
        () => setSpeakingMessageId((curr) => (curr === msg.id ? null : curr)),
        () => setSpeakingMessageId((curr) => (curr === msg.id ? null : curr))
      );
    }
  };

  // Real Audio Recording via expo-av + Gemini Transcription
  const startRecording = async () => {
    speechService.stop();
    setSpeakingMessageId(null);
    setSpeechNotice('');

    try {
      const perm = await Audio.requestPermissionsAsync();
      if (perm.status !== 'granted') {
        hapticsService.warning();
        setToast({
          visible: true,
          title: 'Microphone Permission Needed',
          message: 'Please grant microphone permissions in settings to record your answer.',
        });
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const newRecording = new Audio.Recording();
      await newRecording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await newRecording.startAsync();

      recordingRef.current = newRecording;
      setIsRecording(true);
      setRecordingSeconds(0);
      hapticsService.medium();

      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('[PrepPulse AI] Error starting recording:', err);
      setIsRecording(false);
      setToast({
        visible: true,
        title: 'Microphone Error',
        message: err?.message || 'Could not access microphone.',
      });
    }
  };

  const stopRecording = async () => {
    const activeRecording = recordingRef.current;
    if (!activeRecording) return;

    hapticsService.light();
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setIsRecording(false);

    try {
      await activeRecording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = activeRecording.getURI();
      recordingRef.current = null;

      if (!uri) {
        setSpeechNotice('No speech detected. Please try again or type your answer.');
        return;
      }

      setIsTranscribing(true);

      let base64Audio = '';
      let mimeType = 'audio/mp4';

      if (Platform.OS === 'web') {
        const response = await fetch(uri);
        const blob = await response.blob();
        mimeType = blob.type || 'audio/webm';
        base64Audio = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const res = reader.result as string;
            resolve(res && res.includes(',') ? res.split(',')[1] : res || '');
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } else {
        base64Audio = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        mimeType = Platform.OS === 'ios' ? 'audio/m4a' : 'audio/mp4';
      }

      if (!base64Audio || base64Audio.trim().length === 0) {
        setIsTranscribing(false);
        setSpeechNotice('No speech detected. Please try again or type your answer.');
        return;
      }

      const transcript = await transcribeAudioWithGemini(base64Audio, mimeType);
      setIsTranscribing(false);

      if (transcript && transcript.trim().length > 0) {
        hapticsService.success();
        setSpeechNotice('');
        setCurrentTextAnswer((prev) => {
          const trimmed = prev.trim();
          return trimmed.length > 0 ? `${trimmed} ${transcript.trim()}` : transcript.trim();
        });
      } else {
        hapticsService.warning();
        setSpeechNotice('No speech detected. Please try again or type your answer.');
      }
    } catch (err: any) {
      console.error('[PrepPulse AI] Audio transcription error:', err);
      setIsTranscribing(false);
      setToast({
        visible: true,
        title: 'Audio Processing Failed',
        message: err?.message || 'Could not process voice recording. Please type your answer.',
      });
    }
  };

  const handleToggleRecording = () => {
    speechService.stop();
    setSpeakingMessageId(null);

    if (isTranscribing || isAiThinking) return;
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  // Send User Turn -> Request AI Follow-Up
  const requestAiFollowUp = async (
    priorMessages: ChatMessage[],
    latestTurn: { text: string; isSkipped?: boolean }
  ) => {
    setIsAiThinking(true);
    try {
      const nextAiText = await generateNextInterviewTurn(config, priorMessages, latestTurn);
      const nextAiMsg: ChatMessage = {
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'ai',
        text: nextAiText,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, nextAiMsg]);
      setIsAiThinking(false);
    } catch (err: any) {
      setIsAiThinking(false);
      hapticsService.warning();
      setToast({
        visible: true,
        title: 'Connection Interrupted',
        message: err?.message || 'Gemini failed to respond. Tap Retry to continue.',
        actionText: 'Retry Response',
        onAction: () => requestAiFollowUp(priorMessages, latestTurn),
      });
    }
  };

  const handleSendAnswer = async (isSkipping: boolean = false) => {
    const trimmed = currentTextAnswer.trim();
    if (!isSkipping && !trimmed) {
      hapticsService.warning();
      return;
    }
    if (isAiThinking || isTranscribing || isRecording || !awaitingUserReply) {
      return;
    }

    hapticsService.light();
    speechService.stop();
    setSpeakingMessageId(null);
    setSpeechNotice('');

    const priorSnapshot = [...messages];
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      text: isSkipping ? 'Skipped this question' : trimmed,
      timestamp: Date.now(),
      isSkipped: isSkipping,
    };

    if (!isSkipping) {
      setCurrentTextAnswer('');
    }
    setMessages((prev) => [...prev, userMsg]);

    await requestAiFollowUp(priorSnapshot, {
      text: isSkipping ? '' : trimmed,
      isSkipped: isSkipping,
    });
  };

  // Finish Interview & Evaluate Full Conversation
  const handleEndAndGrade = async () => {
    if (!canFinishAndGrade) {
      hapticsService.warning();
      setToast({
        visible: true,
        type: 'info',
        title: 'Keep Going!',
        message: `Please answer at least ${MIN_ANSWERS_TO_FINISH} questions before ending for grading.`,
      });
      return;
    }

    speechService.stop();
    setSpeakingMessageId(null);
    cleanupRecording();
    setIsEvaluating(true);
    hapticsService.success();

    const { questions, answers } = buildInterviewTranscriptPairs(config, messages);

    try {
      const { scorecard } = await evaluateInterviewSession(config, questions, answers);

      const session: InterviewSession = {
        id: `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        createdAt: new Date().toISOString(),
        config,
        questions,
        answers,
        scorecard,
        totalTimeSeconds: elapsedSeconds,
      };

      await saveInterviewSession(session);
      setIsEvaluating(false);

      router.replace({
        pathname: '/result',
        params: { id: session.id },
      });
    } catch (err: any) {
      setIsEvaluating(false);
      hapticsService.warning();
      setToast({
        visible: true,
        title: 'Evaluation Failed',
        message: err?.message || 'Gemini could not evaluate this conversation.',
        actionText: 'Retry Evaluation',
        onAction: () => handleEndAndGrade(),
      });
    }
  };

  const handleExitInterview = () => {
    hapticsService.warning();
    if (Platform.OS === 'web') {
      if (window.confirm('Exit Live Interview?\nYour current conversation progress will not be saved.')) {
        speechService.stop();
        cleanupRecording();
        router.back();
      }
      return;
    }

    Alert.alert(
      'Exit Live Interview?',
      'Are you sure you want to exit? Your current conversation progress will not be saved.',
      [
        { text: 'Continue Interview', style: 'cancel' },
        {
          text: 'Exit',
          style: 'destructive',
          onPress: () => {
            speechService.stop();
            cleanupRecording();
            router.back();
          },
        },
      ]
    );
  };

  if (isEvaluating) {
    return (
      <SafeContainer>
        <View style={styles.evaluatingContainer}>
          <View
            style={[
              styles.evaluatingIconCircle,
              {
                backgroundColor: `${colors.electricCyan}18`,
                borderColor: `${colors.electricCyan}45`,
              },
            ]}
          >
            <ActivityIndicator size="large" color={colors.electricCyanText} />
          </View>
          <Text style={[styles.evaluatingTitle, { color: colors.textPrimary }]}>
            AI Bar Raiser Evaluating
          </Text>
          <Text style={[styles.evaluatingSubtitle, { color: colors.textSecondary }]}>
            Grading all {userRepliesCount} interview responses for depth, clarity & accuracy...
          </Text>

          <GlassCard style={styles.evaluatingSteps} variant="subtle">
            <View style={styles.evalStepRow}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={[styles.evalStepText, { color: colors.textPrimary }]}>
                Full transcript compiled ({userRepliesCount} answers)
              </Text>
            </View>
            <View style={styles.evalStepRow}>
              <Ionicons name="checkmark-circle" size={16} color={colors.electricCyanText} />
              <Text style={[styles.evalStepText, { color: colors.textPrimary }]}>
                Scoring competencies & STAR alignment
              </Text>
            </View>
            <View style={styles.evalStepRow}>
              <ActivityIndicator size="small" color={colors.neonPurpleText} />
              <Text style={[styles.evalStepText, { color: colors.textPrimary }]}>
                Generating detailed feedback scorecard
              </Text>
            </View>
          </GlassCard>
        </View>
      </SafeContainer>
    );
  }

  const hasValidInput = currentTextAnswer.trim().length > 0;
  const canSendText = hasValidInput && awaitingUserReply && !isTranscribing && !isRecording;
  const glassyBlurStyle =
    isGlassy && Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(22px)', WebkitBackdropFilter: 'blur(22px)' } as any)
      : undefined;

  return (
    <SafeContainer>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Navigation Header */}
        <View
          style={[
            styles.headerBar,
            {
              borderBottomColor: colors.divider,
              backgroundColor: isGlassy ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleExitInterview}
            style={[
              styles.exitBtn,
              {
                backgroundColor: colors.subtleSurface,
                borderColor: colors.subtleBorder,
              },
            ]}
          >
            <Ionicons name="close" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
              {config.mode === 'resume' && (
                <View
                  style={[
                    styles.resumePillBadge,
                    {
                      backgroundColor: 'rgba(6, 182, 212, 0.16)',
                      borderColor: 'rgba(6, 182, 212, 0.4)',
                    },
                  ]}
                >
                  <Ionicons
                    name="document-text"
                    size={10}
                    color={colors.electricCyanText}
                    style={{ marginRight: 3 }}
                  />
                  <Text style={[styles.resumePillText, { color: colors.electricCyanText }]}>
                    RESUME
                  </Text>
                </View>
              )}
              <Text
                style={[styles.headerRoleTitle, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                {roleName}
              </Text>
            </View>
            <View style={styles.headerMetaRow}>
              <View style={styles.liveDot} />
              <Text style={[styles.headerMetaText, { color: colors.electricCyanText }]}>
                {formatDuration(elapsedSeconds)}
              </Text>
              <Text style={[styles.headerMetaSep, { color: colors.textMuted }]}>•</Text>
              <Text style={[styles.headerMetaCount, { color: colors.textSecondary }]}>
                {userRepliesCount} {userRepliesCount === 1 ? 'answer' : 'answers'}
              </Text>
            </View>
          </View>

          {/* End & Grade Interview CTA */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleEndAndGrade}
            style={[
              styles.endGradeBtn,
              !canFinishAndGrade && { opacity: 0.55 },
              canFinishAndGrade && appTheme.shadows.neonPurple,
            ]}
          >
            <LinearGradient
              colors={canFinishAndGrade ? gradients.primaryCTA : gradients.primaryCTADisabled}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.endGradeGradient}
            >
              <Ionicons
                name="checkmark-done-circle-outline"
                size={14}
                color={canFinishAndGrade ? '#FFFFFF' : colors.textMuted}
              />
              <Text
                style={[
                  styles.endGradeText,
                  { color: canFinishAndGrade ? '#FFFFFF' : colors.textMuted },
                ]}
              >
                End & Grade Interview
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Sub-header guidance bar until 2 answers submitted */}
        {userRepliesCount < MIN_ANSWERS_TO_FINISH ? (
          <View
            style={[
              styles.subNoticeBar,
              {
                backgroundColor: isDark
                  ? 'rgba(139, 92, 246, 0.09)'
                  : 'rgba(124, 58, 237, 0.06)',
                borderBottomColor: colors.divider,
              },
            ]}
          >
            <Ionicons name="chatbubbles-outline" size={13} color={colors.neonPurpleText} />
            <Text style={[styles.subNoticeText, { color: colors.textSecondary }]}>
              Answer at least {MIN_ANSWERS_TO_FINISH} questions to unlock End & Grade ({userRepliesCount}/{MIN_ANSWERS_TO_FINISH})
            </Text>
          </View>
        ) : null}

        {/* Live Conversational Chat Stream */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.chatScroll}
          contentContainerStyle={styles.chatContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg) => {
            if (msg.sender === 'ai') {
              const isThisSpeaking = speakingMessageId === msg.id;
              return (
                <View key={msg.id} style={styles.aiRow}>
                  <View
                    style={[
                      styles.aiAvatar,
                      {
                        backgroundColor: `${colors.electricCyan}22`,
                        borderColor: `${colors.electricCyan}45`,
                      },
                    ]}
                  >
                    <Ionicons name="sparkles" size={14} color={colors.electricCyanText} />
                  </View>

                  <View
                    style={[
                      styles.aiBubble,
                      {
                        backgroundColor: isDark ? colors.glassSurfaceElevated : colors.glassSurface,
                        borderColor: isThisSpeaking ? colors.electricCyan : colors.glassBorder,
                      },
                      appTheme.shadows.glass,
                      glassyBlurStyle,
                    ]}
                  >
                    <View style={styles.aiBubbleHeader}>
                      <Text style={[styles.aiSenderLabel, { color: colors.electricCyanText }]}>
                        AI Interviewer
                      </Text>

                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => handleToggleSpeakMessage(msg)}
                        style={[
                          styles.replayPill,
                          { backgroundColor: colors.subtleSurface },
                          isThisSpeaking && {
                            backgroundColor: `${colors.electricCyan}22`,
                            borderColor: colors.electricCyan,
                            borderWidth: 1,
                          },
                        ]}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <Ionicons
                          name={isThisSpeaking ? 'volume-high' : 'play-circle-outline'}
                          size={13}
                          color={isThisSpeaking ? colors.electricCyanText : colors.textSecondary}
                        />
                        <Text
                          style={[
                            styles.replayPillText,
                            {
                              color: isThisSpeaking
                                ? colors.electricCyanText
                                : colors.textSecondary,
                            },
                          ]}
                        >
                          {isThisSpeaking ? 'Speaking...' : 'Replay'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.aiMessageText, { color: colors.textPrimary }]}>
                      {msg.text}
                    </Text>
                  </View>
                </View>
              );
            }

            // Candidate Message Bubble (Right-aligned)
            return (
              <View key={msg.id} style={styles.userRow}>
                <LinearGradient
                  colors={
                    msg.isSkipped
                      ? gradients.primaryCTADisabled
                      : gradients.primaryCTA
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.userBubble,
                    !msg.isSkipped && appTheme.shadows.neonPurple,
                  ]}
                >
                  <View style={styles.userBubbleHeader}>
                    <Text
                      style={[
                        styles.userSenderLabel,
                        { color: msg.isSkipped ? colors.textMuted : 'rgba(255, 255, 255, 0.8)' },
                      ]}
                    >
                      You
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.userMessageText,
                      { color: msg.isSkipped ? colors.textMuted : '#FFFFFF' },
                      msg.isSkipped && { fontStyle: 'italic' },
                    ]}
                  >
                    {msg.text}
                  </Text>
                </LinearGradient>
              </View>
            );
          })}

          {/* Animated Typing / Thinking Indicator */}
          {isAiThinking ? (
            <View style={styles.aiRow}>
              <View
                style={[
                  styles.aiAvatar,
                  {
                    backgroundColor: `${colors.electricCyan}22`,
                    borderColor: `${colors.electricCyan}45`,
                  },
                ]}
              >
                <Ionicons name="sparkles" size={14} color={colors.electricCyanText} />
              </View>

              <Animated.View
                style={[
                  styles.thinkingBubble,
                  {
                    backgroundColor: isDark ? colors.glassSurfaceElevated : colors.glassSurface,
                    borderColor: colors.glassBorder,
                    opacity: thinkingDotAnim,
                  },
                  glassyBlurStyle,
                ]}
              >
                <ActivityIndicator size="small" color={colors.electricCyanText} />
                <Text style={[styles.thinkingText, { color: colors.textSecondary }]}>
                  AI Interviewer is thinking...
                </Text>
              </Animated.View>
            </View>
          ) : null}
        </ScrollView>

        {/* Bottom Unified Voice + Text Input Bar */}
        <View
          style={[
            styles.bottomDock,
            {
              backgroundColor: colors.tabBarBg,
              borderTopColor: colors.glassBorder,
            },
            glassyBlurStyle,
          ]}
        >
          {/* Recording / Processing / Speech Notice Banner */}
          {isRecording ? (
            <View
              style={[
                styles.statusStrip,
                {
                  backgroundColor: `${colors.danger}16`,
                  borderColor: `${colors.danger}45`,
                },
              ]}
            >
              <Animated.View
                style={[styles.recordingDot, { transform: [{ scale: pulseAnim }] }]}
              />
              <Text style={[styles.statusStripText, { color: colors.danger }]}>
                Recording ({formatDuration(recordingSeconds)}) • Tap mic again to finish
              </Text>
            </View>
          ) : isTranscribing ? (
            <View
              style={[
                styles.statusStrip,
                {
                  backgroundColor: `${colors.electricCyan}16`,
                  borderColor: `${colors.electricCyan}45`,
                },
              ]}
            >
              <ActivityIndicator size="small" color={colors.electricCyanText} />
              <Text style={[styles.statusStripText, { color: colors.electricCyanText }]}>
                Transcribing your voice response...
              </Text>
            </View>
          ) : speechNotice ? (
            <View
              style={[
                styles.statusStrip,
                {
                  backgroundColor: `${colors.warning}16`,
                  borderColor: `${colors.warning}45`,
                },
              ]}
            >
              <Ionicons name="alert-circle-outline" size={14} color={colors.warning} />
              <Text style={[styles.statusStripText, { color: colors.warning }]}>
                {speechNotice}
              </Text>
            </View>
          ) : null}

          <View style={styles.inputRow}>
            {/* Skip current question button */}
            <TouchableOpacity
              activeOpacity={0.75}
              disabled={!awaitingUserReply || isRecording || isTranscribing}
              onPress={() => handleSendAnswer(true)}
              style={[
                styles.skipMiniBtn,
                {
                  backgroundColor: colors.subtleSurface,
                  borderColor: colors.subtleBorder,
                },
                (!awaitingUserReply || isRecording || isTranscribing) && { opacity: 0.4 },
              ]}
            >
              <Text style={[styles.skipMiniText, { color: colors.textSecondary }]}>Skip</Text>
            </TouchableOpacity>

            {/* Text Input */}
            <View
              style={[
                styles.inputBoxWrapper,
                {
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#FFFFFF',
                  borderColor: isFocused ? colors.neonPurple : colors.subtleBorder,
                },
              ]}
            >
              <TextInput
                style={[styles.chatTextInput, { color: colors.textPrimary }]}
                placeholder={
                  isAiThinking
                    ? 'Waiting for AI Interviewer...'
                    : 'Type or speak your answer...'
                }
                placeholderTextColor={colors.textMuted}
                multiline
                editable={!isAiThinking && !isRecording}
                value={currentTextAnswer}
                onChangeText={setCurrentTextAnswer}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                autoCapitalize="sentences"
                autoCorrect={true}
              />
            </View>

            {/* Glowing Neon-Purple Mic Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={isAiThinking || isTranscribing}
              onPress={handleToggleRecording}
              style={[
                styles.micButtonWrapper,
                isRecording
                  ? { shadowColor: colors.danger, shadowOpacity: 0.65 }
                  : appTheme.shadows.neonPurple,
                (isAiThinking || isTranscribing) && { opacity: 0.5 },
              ]}
            >
              <LinearGradient
                colors={
                  isRecording
                    ? ['#EF4444', '#DC2626']
                    : isTranscribing
                    ? ['#06B6D4', '#0284C7']
                    : gradients.primaryCTA
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.micGradient}
              >
                {isTranscribing ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons
                    name={isRecording ? 'stop' : 'mic'}
                    size={20}
                    color="#FFFFFF"
                  />
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Send Answer Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={!canSendText}
              onPress={() => handleSendAnswer(false)}
              style={[
                styles.sendButtonWrapper,
                canSendText && appTheme.shadows.electricCyan,
                !canSendText && { opacity: 0.45 },
              ]}
            >
              <LinearGradient
                colors={canSendText ? gradients.primaryCTA : gradients.primaryCTADisabled}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.sendGradient}
              >
                <Ionicons
                  name="send"
                  size={17}
                  color={canSendText ? '#FFFFFF' : colors.textMuted}
                />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Error / Retry Toast */}
      <Toast
        visible={toast.visible}
        type={toast.type || 'error'}
        title={toast.title}
        message={toast.message}
        actionText={toast.actionText}
        onAction={toast.onAction}
        onDismiss={() => setToast((prev) => ({ ...prev, visible: false, type: 'error' }))}
      />
    </SafeContainer>
  );
}

const styles = StyleSheet.create({
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: THEME.spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  exitBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    paddingHorizontal: 4,
  },
  headerRoleTitle: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  resumePillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    marginRight: 6,
  },
  resumePillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  headerMetaText: {
    fontSize: 11,
    fontWeight: '700',
  },
  headerMetaSep: {
    fontSize: 10,
  },
  headerMetaCount: {
    fontSize: 11,
    fontWeight: '600',
  },
  endGradeBtn: {
    borderRadius: THEME.borderRadius.full,
    overflow: 'hidden',
  },
  endGradeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  endGradeText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  subNoticeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: THEME.spacing.md,
    borderBottomWidth: 1,
  },
  subNoticeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  chatScroll: {
    flex: 1,
  },
  chatContent: {
    paddingHorizontal: THEME.spacing.md,
    paddingTop: THEME.spacing.md,
    paddingBottom: THEME.spacing.xl,
    gap: 14,
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    maxWidth: '92%',
    alignSelf: 'flex-start',
  },
  aiAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  aiBubble: {
    flex: 1,
    borderRadius: THEME.borderRadius.lg,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    padding: 12,
  },
  aiBubbleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
  },
  aiSenderLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  replayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.borderRadius.full,
  },
  replayPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  aiMessageText: {
    fontSize: 14.5,
    lineHeight: 22,
    fontWeight: '500',
  },
  userRow: {
    alignSelf: 'flex-end',
    maxWidth: '84%',
  },
  userBubble: {
    borderRadius: THEME.borderRadius.lg,
    borderTopRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  userBubbleHeader: {
    marginBottom: 3,
  },
  userSenderLabel: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  userMessageText: {
    fontSize: 14,
    lineHeight: 20.5,
    fontWeight: '500',
  },
  thinkingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: THEME.borderRadius.lg,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  thinkingText: {
    fontSize: 13,
    fontWeight: '600',
    fontStyle: 'italic',
  },
  bottomDock: {
    borderTopWidth: 1,
    paddingHorizontal: THEME.spacing.md,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 14 : 12,
  },
  statusStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.borderRadius.md,
    borderWidth: 1,
    marginBottom: 8,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  statusStripText: {
    fontSize: 11.5,
    fontWeight: '600',
    flex: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  skipMiniBtn: {
    height: 42,
    paddingHorizontal: 10,
    borderRadius: THEME.borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipMiniText: {
    fontSize: 12,
    fontWeight: '700',
  },
  inputBoxWrapper: {
    flex: 1,
    borderRadius: THEME.borderRadius.lg,
    borderWidth: 1.2,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
    minHeight: 42,
    maxHeight: 110,
    justifyContent: 'center',
  },
  chatTextInput: {
    fontSize: 14,
    lineHeight: 19,
    maxHeight: 96,
    paddingTop: 0,
    paddingBottom: 0,
  },
  micButtonWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  micGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  sendGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  evaluatingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: THEME.spacing.xl,
  },
  evaluatingIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: THEME.spacing.xl,
  },
  evaluatingTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  evaluatingSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: THEME.spacing.xxl,
    maxWidth: 320,
  },
  evaluatingSteps: {
    width: '100%',
    maxWidth: 340,
    borderRadius: THEME.borderRadius.lg,
    padding: THEME.spacing.lg,
    gap: 16,
  },
  evalStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  evalStepText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
