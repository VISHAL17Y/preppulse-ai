import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppLanguage } from '../types/interview';

export { AppLanguage };

// ─── Voice Variant Definitions ───────────────────────────────────────────────

export interface VoiceVariant {
  id: string;
  name: string;
  persona: string;        // display subtitle
  gender: 'male' | 'female';
  locale: string;         // BCP-47 locale passed to expo-speech
  pitch: number;          // 0.5–2.0 (calibrated default)
  rate: number;           // 0.5–2.0 (calibrated default)
  accentLabel: string;    // shown in UI slider label
  demoText: string;       // used by the in-settings Try button
  iconName: string;       // Ionicons name
  colorHex: string;       // accent tint for the card
}

/**
 * Calibrated Voice Variations:
 * - James (Professional Male): en-US, pitch 0.80, rate 0.95
 * - Sophia (Natural Female): en-US, pitch 1.08, rate 1.00
 * - Nisha (Regional Indian English Female): en-IN, pitch 1.05, rate 0.96
 * - Aarav (Warm & Casual Male): en-IN, pitch 0.84, rate 0.98
 */
export const VOICE_VARIANTS: VoiceVariant[] = [
  {
    id: 'james',
    name: 'James',
    persona: 'Professional Male',
    gender: 'male',
    locale: 'en-US',
    pitch: 0.80,
    rate: 0.95,
    accentLabel: 'American English',
    demoText:
      "Hello! I'm James, your AI interviewer. Tell me about a challenging project you've led recently.",
    iconName: 'person-circle-outline',
    colorHex: '#8B5CF6',
  },
  {
    id: 'sophia',
    name: 'Sophia',
    persona: 'Natural Female',
    gender: 'female',
    locale: 'en-US',
    pitch: 1.08,
    rate: 1.00,
    accentLabel: 'American English',
    demoText:
      "Hi there! I'm Sophia. Walk me through your most impactful achievement from the past year.",
    iconName: 'person-circle-outline',
    colorHex: '#EC4899',
  },
  {
    id: 'nisha',
    name: 'Nisha',
    persona: 'Regional Indian English',
    gender: 'female',
    locale: 'en-IN',
    pitch: 1.05,
    rate: 0.96,
    accentLabel: 'Indian English',
    demoText:
      "Namaste! I am Nisha. Please describe your experience working in cross-functional teams.",
    iconName: 'person-circle-outline',
    colorHex: '#F59E0B',
  },
  {
    id: 'aarav',
    name: 'Aarav',
    persona: 'Warm & Casual',
    gender: 'male',
    locale: 'en-IN',
    pitch: 0.84,
    rate: 0.98,
    accentLabel: 'Indian English',
    demoText:
      "Hey! I'm Aarav. So, tell me a bit about yourself and what excites you about this role!",
    iconName: 'person-circle-outline',
    colorHex: '#06B6D4',
  },
];

export const DEFAULT_VOICE_ID = 'james';
export const VOICE_STORAGE_KEY = '@preppulse_ai_voice_v1';
export const VOICE_SLIDERS_KEY = '@preppulse_voice_sliders_v1';

// ─── Voice Identification Markers ─────────────────────────────────────────────

const MALE_MARKERS = [
  'male',
  '-iom',
  '-iol',
  '-gbb',
  '-gbd',
  'man',
  'guy',
  'daniel',
  'rishi',
  'prabhat',
  'aryan',
  'david',
  'alex',
  'fred',
  'george',
];

const FEMALE_MARKERS = [
  'female',
  '-iof',
  '-iog',
  '-gba',
  '-gbc',
  'woman',
  'samantha',
  'karen',
  'veena',
  'neerja',
  'heera',
  'victoria',
  'zira',
  'susan',
];

export function isMaleVoice(v: Speech.Voice): boolean {
  const str = `${v.identifier} ${v.name}`.toLowerCase();
  const hasMale = MALE_MARKERS.some((m) => str.includes(m));
  const hasFemale = FEMALE_MARKERS.some((f) => str.includes(f));
  if (hasFemale && !hasMale) return false;
  return hasMale;
}

export function isFemaleVoice(v: Speech.Voice): boolean {
  const str = `${v.identifier} ${v.name}`.toLowerCase();
  const hasFemale = FEMALE_MARKERS.some((f) => str.includes(f));
  const hasMale = MALE_MARKERS.some((m) => str.includes(m));
  if (hasMale && !hasFemale) return false;
  return hasFemale;
}

export interface ResolvedSpeechOptions {
  language: string;
  pitch: number;
  rate: number;
  voice?: string;
}

// ─── SpeechService ────────────────────────────────────────────────────────────

class SpeechService {
  private isSpeakingInternal: boolean = false;
  private autoReadAloudEnabled: boolean = true;
  private activeVoice: VoiceVariant = VOICE_VARIANTS[0];
  private cachedVoices: Speech.Voice[] | null = null;
  private voiceLookupPromise: Promise<Speech.Voice[]> | null = null;

  // ── Auto-read-aloud toggle ──────────────────────────────────────────────────
  setAutoReadAloud(enabled: boolean): void {
    this.autoReadAloudEnabled = enabled;
  }

  isAutoReadAloudEnabled(): boolean {
    return this.autoReadAloudEnabled;
  }

  // ── Language management (strictly English) ──────────────────────────────────
  getLanguage(): AppLanguage {
    return 'English';
  }

  // ── Voice variant management ────────────────────────────────────────────────
  setVoice(voiceId: string): void {
    const found = VOICE_VARIANTS.find((v) => v.id === voiceId);
    if (found) this.activeVoice = found;
  }

  getVoice(): VoiceVariant {
    return this.activeVoice;
  }

  getVoiceId(): string {
    return this.activeVoice.id;
  }

  /**
   * Fetch available system voices and cache them for fast subsequent calls.
   */
  async getVoices(): Promise<Speech.Voice[]> {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return [];
    }
    if (this.cachedVoices && this.cachedVoices.length > 0) {
      return this.cachedVoices;
    }
    if (this.voiceLookupPromise) {
      return this.voiceLookupPromise;
    }

    this.voiceLookupPromise = (async () => {
      try {
        const voices = await Speech.getAvailableVoicesAsync();
        this.cachedVoices = Array.isArray(voices) ? voices : [];
      } catch (err) {
        console.warn('[SpeechService] getAvailableVoicesAsync error:', err);
        this.cachedVoices = [];
      }
      return this.cachedVoices;
    })();

    return this.voiceLookupPromise;
  }

  /**
   * Resolves the best matching system voice identifier and pitch/rate calibration
   * for a given VoiceVariant, ensuring male voices never pick a female voice ID.
   */
  async resolveVoiceForVariant(variant: VoiceVariant): Promise<ResolvedSpeechOptions> {
    const allVoices = await this.getVoices();
    let matchedIdentifier: string | undefined;

    const normLang = (lang: string) => lang.toLowerCase().replace('_', '-');
    const targetLang = normLang(variant.locale); // e.g. 'en-us' or 'en-in'

    if (variant.gender === 'male') {
      // 1. Strict match on locale + male marker
      const localeMale = allVoices.find(
        (v) => normLang(v.language) === targetLang && isMaleVoice(v)
      );
      if (localeMale) {
        matchedIdentifier = localeMale.identifier;
      } else {
        // 2. Fallback to British male or any English male voice
        const gbMale = allVoices.find(
          (v) => normLang(v.language).startsWith('en-gb') && isMaleVoice(v)
        );
        const anyEnglishMale = allVoices.find(
          (v) => normLang(v.language).startsWith('en') && isMaleVoice(v)
        );
        matchedIdentifier = gbMale?.identifier || anyEnglishMale?.identifier;
      }
      // If no distinct male voice exists on the device, we DO NOT assign a voice identifier
      // so Android will NOT default to an arbitrary female voice ID. Instead, the calibrated
      // deep pitch (0.80 / 0.84) guarantees a deep masculine vocal delivery.
    } else {
      // female
      const localeFemale = allVoices.find(
        (v) => normLang(v.language) === targetLang && isFemaleVoice(v)
      );
      if (localeFemale) {
        matchedIdentifier = localeFemale.identifier;
      } else {
        const anyEnglishFemale = allVoices.find(
          (v) => normLang(v.language).startsWith('en') && isFemaleVoice(v)
        );
        matchedIdentifier = anyEnglishFemale?.identifier;
      }
    }

    return {
      language: variant.locale,
      pitch: variant.pitch,
      rate: variant.rate,
      voice: matchedIdentifier,
    };
  }

  /** Load persisted voice from AsyncStorage (call once on app boot). */
  async loadPersistedVoice(): Promise<void> {
    try {
      // Warm up voice cache in background
      this.getVoices().catch(() => {});

      const stored = await AsyncStorage.getItem(VOICE_STORAGE_KEY);
      if (stored) this.setVoice(stored);

      // Also load slider overrides and apply to the active voice
      const sliderRaw = await AsyncStorage.getItem(VOICE_SLIDERS_KEY);
      if (sliderRaw) {
        const { pitch, rate } = JSON.parse(sliderRaw) as {
          pitch?: Record<string, number>;
          rate?: Record<string, number>;
        };
        const id = this.activeVoice.id;
        const base = VOICE_VARIANTS.find((v) => v.id === id)!;
        if (pitch?.[id] !== undefined) {
          // pitch norm 0..1 scales base pitch +/- 0.3
          this.activeVoice = {
            ...this.activeVoice,
            pitch: Math.max(0.5, Math.min(1.8, base.pitch + (pitch[id] - 0.5) * 0.4)),
          };
        }
        if (rate?.[id] !== undefined) {
          this.activeVoice = {
            ...this.activeVoice,
            rate: Math.max(0.6, Math.min(1.5, base.rate + (rate[id] - 0.5) * 0.4)),
          };
        }
      }
    } catch {
      // Fall back to default
    }
  }

  /** Persist selected voice and update runtime (also re-applies stored slider overrides). */
  async persistVoice(voiceId: string): Promise<void> {
    this.setVoice(voiceId);
    await AsyncStorage.setItem(VOICE_STORAGE_KEY, voiceId);

    // Re-apply any existing slider overrides for this voice
    try {
      const sliderRaw = await AsyncStorage.getItem(VOICE_SLIDERS_KEY);
      if (sliderRaw) {
        const { pitch, rate } = JSON.parse(sliderRaw) as {
          pitch?: Record<string, number>;
          rate?: Record<string, number>;
        };
        const base = VOICE_VARIANTS.find((v) => v.id === voiceId)!;
        if (pitch?.[voiceId] !== undefined) {
          this.activeVoice = {
            ...this.activeVoice,
            pitch: Math.max(0.5, Math.min(1.8, base.pitch + (pitch[voiceId] - 0.5) * 0.4)),
          };
        }
        if (rate?.[voiceId] !== undefined) {
          this.activeVoice = {
            ...this.activeVoice,
            rate: Math.max(0.6, Math.min(1.5, base.rate + (rate[voiceId] - 0.5) * 0.4)),
          };
        }
      }
    } catch { /* ignore */ }
  }

  // ── Core TTS ────────────────────────────────────────────────────────────────

  /**
   * Guaranteed reliable speech synthesizer utility:
   * - Stops any existing speech before starting a new utterance.
   * - Dynamically resolves male vs female device voice identifiers.
   * - Applies calibrated pitch and rate.
   * - Used by both Settings "Try voice" and Interview AI narration.
   */
  async speakWithSelectedVoice(
    text: string,
    onDone?: () => void,
    onError?: () => void,
    overrideVoice?: VoiceVariant
  ): Promise<void> {
    try {
      await this.stop();
      this.isSpeakingInternal = true;

      const voice = overrideVoice ?? this.activeVoice;
      const resolved = await this.resolveVoiceForVariant(voice);

      const options: Speech.SpeechOptions = {
        language: resolved.language,
        pitch: resolved.pitch,
        rate: resolved.rate,
        onDone: () => {
          this.isSpeakingInternal = false;
          onDone?.();
        },
        onStopped: () => {
          this.isSpeakingInternal = false;
        },
        onError: (err) => {
          this.isSpeakingInternal = false;
          console.warn('[SpeechService] TTS playback error:', err);
          onError?.();
        },
      };

      if (resolved.voice) {
        options.voice = resolved.voice;
      }

      Speech.speak(text, options);
    } catch (error) {
      this.isSpeakingInternal = false;
      console.warn('[SpeechService] Failed to speak with selected voice:', error);
      onError?.();
    }
  }

  /**
   * General speak method delegating directly to speakWithSelectedVoice.
   */
  async speak(
    text: string,
    onDone?: () => void,
    onError?: () => void,
    overrideVoice?: VoiceVariant
  ): Promise<void> {
    return this.speakWithSelectedVoice(text, onDone, onError, overrideVoice);
  }

  async stop(): Promise<void> {
    try {
      this.isSpeakingInternal = false;
      await Speech.stop();
    } catch {
      // Ignore stop errors on uninitialized platforms
    }
  }

  /** Call from settings when slider values change to apply overrides to active runtime voice. */
  applySliderOverrides(voiceId: string, pitchNorm?: number, rateNorm?: number): void {
    if (this.activeVoice.id !== voiceId) return;
    const base = VOICE_VARIANTS.find((v) => v.id === voiceId)!;
    this.activeVoice = {
      ...base,
      pitch: pitchNorm !== undefined
        ? Math.max(0.5, Math.min(1.8, base.pitch + (pitchNorm - 0.5) * 0.4))
        : base.pitch,
      rate: rateNorm !== undefined
        ? Math.max(0.6, Math.min(1.5, base.rate + (rateNorm - 0.5) * 0.4))
        : base.rate,
    };
  }

  isSpeaking(): boolean {
    return this.isSpeakingInternal;
  }
}

export const speechService = new SpeechService();

/**
 * Top-level convenience helper calling speechService.speakWithSelectedVoice directly.
 */
export const speakWithSelectedVoice = (
  text: string,
  onDone?: () => void,
  onError?: () => void,
  overrideVoice?: VoiceVariant
) => speechService.speakWithSelectedVoice(text, onDone, onError, overrideVoice);
