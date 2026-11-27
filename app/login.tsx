import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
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
import { hapticsService } from '../services/hapticsService';
import { THEME } from '../constants/theme';

type AuthMode = 'signin' | 'signup';

export default function LoginScreen() {
  const router = useRouter();
  const { login, signup, loginAsGuest } = useAuth();
  const { appTheme, colors, gradients, isDark } = useTheme();
  const scrollViewRef = React.useRef<ScrollView | null>(null);

  React.useEffect(() => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
  }, []);

  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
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

  const handleAuthSubmit = async () => {
    hapticsService.medium();
    setIsSubmitting(true);

    try {
      if (mode === 'signin') {
        const res = await login(email, password);
        if (res.success) {
          hapticsService.success();
          router.replace('/(tabs)');
        } else {
          hapticsService.warning();
          setToast({
            visible: true,
            title: 'Sign In Failed',
            message: res.error || 'Could not verify credentials.',
            type: 'error',
          });
        }
      } else {
        const res = await signup(name, email, password);
        if (res.success) {
          hapticsService.success();
          router.replace('/(tabs)');
        } else {
          hapticsService.warning();
          setToast({
            visible: true,
            title: 'Sign Up Failed',
            message: res.error || 'Could not create account.',
            type: 'error',
          });
        }
      }
    } catch (err: any) {
      setToast({
        visible: true,
        title: 'Authentication Error',
        message: err?.message || 'Unexpected error occurred.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuestAccess = async () => {
    hapticsService.success();
    setIsSubmitting(true);
    try {
      await loginAsGuest();
      router.replace('/(tabs)');
    } catch (err: any) {
      setToast({
        visible: true,
        title: 'Guest Access Error',
        message: err?.message || 'Could not initialize guest session.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeContainer>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand Hero Header */}
          <View style={styles.heroSection}>
            <LinearGradient
              colors={gradients.primaryCTA}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.logoBadge, appTheme.shadows.neonPurple]}
            >
              <Ionicons name="sparkles" size={28} color="#FFFFFF" />
            </LinearGradient>

            <View style={styles.brandTitleRow}>
              <Text style={[styles.brandTitleMain, { color: colors.textPrimary }]}>PrepPulse</Text>
              <Text style={[styles.brandTitleAi, { color: colors.electricCyanText }]}>AI</Text>
            </View>

            <Text style={[styles.brandTagline, { color: colors.textSecondary }]}>
              Master Your Next Interview with AI
            </Text>
            <Text style={[styles.brandSubtext, { color: colors.textMuted }]}>
              Adaptive conversational questions, live voice evaluation & instant resume coaching.
            </Text>
          </View>

          {/* Form Card */}
          <GlassCard style={styles.formCard} glowColor="purple" variant="elevated">
            {/* Mode Switcher Tabs */}
            <View
              style={[
                styles.tabContainer,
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
                  setMode('signin');
                }}
                style={[
                  styles.tabBtn,
                  mode === 'signin' && {
                    backgroundColor: colors.neonPurple,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    { color: mode === 'signin' ? '#FFFFFF' : colors.textSecondary },
                    mode === 'signin' && styles.tabBtnTextActive,
                  ]}
                >
                  Sign In
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  hapticsService.selection();
                  setMode('signup');
                }}
                style={[
                  styles.tabBtn,
                  mode === 'signup' && {
                    backgroundColor: colors.neonPurple,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    { color: mode === 'signup' ? '#FFFFFF' : colors.textSecondary },
                    mode === 'signup' && styles.tabBtnTextActive,
                  ]}
                >
                  Create Account
                </Text>
              </TouchableOpacity>
            </View>

            {/* Input Fields */}
            <View style={styles.inputsSection}>
              {mode === 'signup' && (
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                    Full Name
                  </Text>
                  <View
                    style={[
                      styles.inputWrapper,
                      {
                        backgroundColor: colors.subtleSurface,
                        borderColor: colors.subtleBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name="person-outline"
                      size={18}
                      color={colors.electricCyanText}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[styles.inputField, { color: colors.textPrimary }]}
                      placeholder="e.g. Alex Johnson"
                      placeholderTextColor={colors.textMuted}
                      value={name}
                      onChangeText={setName}
                      autoCapitalize="words"
                    />
                  </View>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Email Address
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      backgroundColor: colors.subtleSurface,
                      borderColor: colors.subtleBorder,
                    },
                  ]}
                >
                  <Ionicons
                    name="mail-outline"
                    size={18}
                    color={colors.electricCyanText}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.inputField, { color: colors.textPrimary }]}
                    placeholder="candidate@example.com"
                    placeholderTextColor={colors.textMuted}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Password</Text>
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      backgroundColor: colors.subtleSurface,
                      borderColor: colors.subtleBorder,
                    },
                  ]}
                >
                  <Ionicons
                    name="lock-closed-outline"
                    size={18}
                    color={colors.electricCyanText}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.inputField, { color: colors.textPrimary, flex: 1 }]}
                    placeholder="••••••••"
                    placeholderTextColor={colors.textMuted}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    activeOpacity={0.7}
                    style={styles.eyeBtn}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Primary Action Submit */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleAuthSubmit}
              disabled={isSubmitting}
              style={[styles.submitBtn, isSubmitting && { opacity: 0.7 }]}
            >
              <LinearGradient
                colors={gradients.primaryCTA}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.submitGradient, appTheme.shadows.neonPurple]}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.submitText}>
                      {mode === 'signin' ? 'Sign In to PrepPulse' : 'Create Candidate Account'}
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={18}
                      color="#FFFFFF"
                      style={{ marginLeft: 6 }}
                    />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: colors.subtleBorder }]} />
              <Text style={[styles.dividerText, { color: colors.textMuted }]}>OR</Text>
              <View style={[styles.dividerLine, { backgroundColor: colors.subtleBorder }]} />
            </View>

            {/* Secondary One-Tap Guest Access for Recruiters */}
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={handleGuestAccess}
              disabled={isSubmitting}
              style={[
                styles.guestBtn,
                {
                  backgroundColor: colors.subtleSurface,
                  borderColor: colors.electricCyanText,
                },
              ]}
            >
              <Ionicons
                name="flash"
                size={18}
                color={colors.electricCyanText}
                style={{ marginRight: 8 }}
              />
              <View style={styles.guestTextCol}>
                <Text style={[styles.guestBtnTitle, { color: colors.textPrimary }]}>
                  Continue as Guest (Instant Access)
                </Text>
                <Text style={[styles.guestBtnSub, { color: colors.electricCyanText }]}>
                  1-Tap instant access for recruiters & demo evaluators
                </Text>
              </View>
            </TouchableOpacity>
          </GlassCard>

          {/* Trust Footer */}
          <View style={styles.footer}>
            <View style={styles.securityRow}>
              <Ionicons name="shield-checkmark-outline" size={14} color={colors.success} />
              <Text style={[styles.securityText, { color: colors.textMuted }]}>
                No backend setup required • Ready to run out of the box
              </Text>
            </View>
            <Text style={[styles.versionText, { color: colors.textMuted }]}>
              PrepPulse AI v1.0.0
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Toast
        visible={toast.visible}
        type={toast.type || 'error'}
        title={toast.title}
        message={toast.message}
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
    paddingHorizontal: 22,
    paddingTop: 36,
    paddingBottom: 40,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandTitleMain: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  brandTitleAi: {
    fontSize: 26,
    fontWeight: '900',
    marginLeft: 3,
  },
  brandTagline: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
  brandSubtext: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    textAlign: 'center',
    maxWidth: 320,
  },
  formCard: {
    padding: 20,
    borderRadius: 22,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    marginBottom: 18,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 10,
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tabBtnTextActive: {
    fontWeight: '800',
  },
  inputsSection: {
    gap: 14,
    marginBottom: 20,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 48,
  },
  inputIcon: {
    marginRight: 10,
  },
  inputField: {
    flex: 1,
    fontSize: 14,
    height: '100%',
  },
  eyeBtn: {
    padding: 6,
  },
  submitBtn: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  submitGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '800',
    marginHorizontal: 10,
    letterSpacing: 0.5,
  },
  guestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  guestTextCol: {
    flex: 1,
  },
  guestBtnTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  guestBtnSub: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
    gap: 6,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  securityText: {
    fontSize: 11,
  },
  versionText: {
    fontSize: 11,
    opacity: 0.7,
  },
});
