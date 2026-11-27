# PrepPulse AI — Technical Engineering Report & Architecture

> **Author**: Vishal V  
> **System**: PrepPulse AI (v1.0.0)  
> **Platform**: React Native (Expo SDK 52) • TypeScript • Google Gemini Multimodal AI  
> **Target Audience**: Technical Recruiters, Engineering Managers, and Architecture Interviewers  

---

## 1. Executive Summary & Problem Statement

### 1.1 The Interview Preparation Dilemma
Software engineering and technical product interviews have evolved from simple algorithmic quizzes into multi-faceted evaluations encompassing **system architecture trade-offs**, **behavioral communication (STAR framework)**, and **resume claim verification**. 

Traditional preparation resources suffer from critical pedagogical shortcomings:
1. **Passive Consumption**: Reading static question banks fails to build spontaneous active recall under verbal pressure.
2. **Zero Follow-up Probing**: Standard mock tools do not challenge superficial explanations or detect vague technical generalities.
3. **Resume Disconnect**: Generic question flashcards ignore the candidate's actual work history, project decisions, and claimed impact metrics.

### 1.2 The PrepPulse AI Solution
**PrepPulse AI** is an autonomous, voice-first mobile interview simulator that replicates the conversational dynamics of a senior hiring manager or principal architect. Powered by **Google Gemini 1.5 Flash**, the application:
- Engages in **adaptive multi-turn dialogue**, reacting concisely to prior statements before probing deeper into architectural choices.
- Ground inquiries directly in **uploaded PDF/Text resumes**, verifying whether candidates genuinely designed the systems they claim.
- Captures spoken candidate responses via **native hardware recording** and transcribes technical terminology without external speech SaaS overhead.
- Evaluates transcripts across an objective **3-factor scoring rubric** with detailed critique cards and model ideal answers.

---

## 2. System Architecture & End-to-End Data Flow

### 2.1 High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph ClientLayer["Mobile Client Layer (React Native / Expo SDK 52)"]
        UI["UI Screens (Expo Router v4)\napp/(tabs)/index.tsx\napp/interview.tsx\napp/result.tsx\napp/settings.tsx"]
        CTX["State Contexts\nAuthContext • ThemeContext"]
        NATIVE["Hardware APIs\nexpo-av (Mic)\nexpo-speech (TTS)\nexpo-haptics"]
    end

    subgraph ServiceLayer["Service & Orchestration Layer"]
        GS["geminiService.ts\n• buildSystemPrompt()\n• generateNextTurn()\n• transcribeAudio()\n• evaluateSession()"]
        SS["speechService.ts\n• getAvailableVoices()\n• isMaleVoice() / isFemaleVoice()\n• speakWithSelectedVoice()"]
        STOR["storageService.ts\n• AsyncStorage Persistence"]
    end

    subgraph CloudLayer["Cloud Services & AI Engine"]
        GEMINI["Google Gemini 1.5 Flash API\n• Multi-Turn Chat (startChat)\n• Multimodal Audio Processing\n• Multimodal PDF Ingestion\n• Structured JSON Evaluation"]
        EAS["EAS Build Pipeline\n• Managed Android APK\n• Hermes Bytecode Compilation"]
    end

    UI --> CTX
    UI --> ServiceLayer
    ServiceLayer --> NATIVE
    GS -->|HTTPS REST| GEMINI
    STOR -->|Local Disk| UI
```

---

### 2.2 Turn-by-Turn Conversational Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Candidate as Candidate
    participant App as Interview Room (interview.tsx)
    participant Speech as Speech Engine (speechService.ts)
    participant Gemini as Gemini AI (geminiService.ts)
    participant Storage as Storage (AsyncStorage)

    Note over App,Gemini: Initialization
    Candidate->>App: Launch Interview (Role + Level + Resume)
    App->>Gemini: generateNextInterviewTurn(config, [])
    Gemini-->>App: Turn 1 (Greeting + Opening Question)
    App->>Speech: speakWithSelectedVoice(turn1Text)
    Speech-->>Candidate: Audio Playback (Calibrated TTS)

    Note over Candidate,App: Multi-Turn Voice Loop
    Candidate->>App: Tap Mic -> Speak Answer -> Tap Stop
    App->>Gemini: transcribeAudioWithGemini(base64Audio)
    Gemini-->>App: Transcribed Text Answer
    App->>Gemini: generateNextInterviewTurn(config, history, latestAnswer)
    Gemini-->>App: Follow-up Turn (1-Sentence Reaction + 1 Probing Question)
    App->>Speech: speakWithSelectedVoice(nextTurnText)
    Speech-->>Candidate: Audio Playback

    Note over App,Storage: Completion & Grading
    Candidate->>App: Tap "End & Grade Interview"
    App->>Gemini: evaluateInterviewSession(config, transcriptPairs)
    Gemini-->>App: Structured Evaluation JSON (Score, Rubrics, Critiques)
    App->>Storage: saveInterviewSession(session)
    App-->>Candidate: Render Scorecard & Ideal Answers (result.tsx)
```

---

## 3. Key Engineering Highlights & Implementation Deep-Dives

### 3.1 Prompt Engineering & Stateful Multi-Turn Conversational Engine (`services/geminiService.ts`)

#### Context Construction & Seniority Calibration
To avoid the common AI pitfall of asking generic web-development questions to distributed systems engineers or data architects, `buildInterviewerSystemInstruction()` programmatically constructs a specialized persona:
- **Strict Domain Relevance**: Enforces questioning tailored exclusively to `config.role` or custom user-typed titles.
- **Experience Level Tuning**:
  - `Fresher`: Core foundations, academic implementations, problem-solving mindset.
  - `1-3 Yrs`: Real-world execution, debugging edge cases, tooling, independent ownership.
  - `Senior (4+ Yrs)`: High-concurrency architecture, CAP theorem trade-offs, disaster recovery, leadership.
- **Voice-Ready Formatting**: Explicit negative constraints forbid markdown formatting, asterisks, bullet points, and conversational filler (e.g., *"Question 1:"*), generating natural prose optimized for real-time text-to-speech.

#### Resume-Grounded Interrogation
When a candidate attaches a PDF or text resume, the system attaches the document directly to Gemini's context window:
```typescript
if (config.resume?.base64) {
  starterParts.push({
    inlineData: {
      data: config.resume.base64,
      mimeType: 'application/pdf',
    },
  });
}
```
The model is instructed to act as a rigorous hiring manager: cross-examining specific libraries, verifying quantified impact metrics (e.g., *"Walk me through how you measured that 40% latency drop"*), and probing potential gaps.

#### Structured Evaluation Extraction with Defensive Parsing
Evaluation outputs must conform to an exact schema (`overallScore`, `categoryScores`, `strengths`, `growthAreas`, `questionBreakdown`). To guarantee bulletproof parsing across LLM edge cases, `geminiService.ts` incorporates a defensive sanitizer:
```typescript
function cleanJsonResponse(rawText: string): string {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```[a-zA-Z]*\n/, '').replace(/```$/, '').trim();
  }
  return cleaned;
}
```

---

### 3.2 Cross-Device Speech Engine & Gender Calibration (`services/speechService.ts`)

#### The Problem: Android TTS Female Lockout
In mobile React Native development, `expo-speech` interfaces with the underlying operating system's Text-To-Speech engine. On stock Android devices (Google TTS / Samsung TTS), if an application requests a male voice without an exact engine identifier, the OS falls back to the default system voice—which is overwhelmingly female. Consequently, male personas (e.g., *James*, *Aarav*) frequently sound female.

#### The Solution: Dynamic Voice Lookup & Heuristic Filtering
1. **Dynamic Device Enumeration**: On startup, `speechService.getVoices()` queries `Speech.getAvailableVoicesAsync()`.
2. **Gender Marker Heuristics**: Evaluates available voice tokens across international identifiers:
   ```typescript
   const MALE_MARKERS = ['male', '-iom', '-iol', '-gbb', '-gbd', 'man', 'guy', 'daniel', 'rishi', 'prabhat', 'aryan'];
   const FEMALE_MARKERS = ['female', '-iof', '-iog', '-gba', '-gbc', 'woman', 'samantha', 'karen', 'veena', 'neerja'];
   ```
3. **Locale Matching**:
   - For *James* (`en-US`), searches for `en-US` male markers, falling back to `en-GB` or any English male voice.
   - For *Aarav* (`en-IN`), prioritizes Indian English male voices (`en-IN`), falling back to British or American male voices.
4. **Guaranteed Pitch & Rate Calibration (Hardware Fallback)**:
   Even on budget devices with only a single default voice package installed, PrepPulse AI overrides the acoustic properties so that male and female voices remain unmistakably distinct:
   - **James**: `pitch: 0.80`, `rate: 0.95` (Deep, deliberate masculine tone)
   - **Aarav**: `pitch: 0.84`, `rate: 0.98` (Natural conversational male tone)
   - **Sophia**: `pitch: 1.08`, `rate: 1.00` (Clear, natural feminine tone)
   - **Nisha**: `pitch: 1.05`, `rate: 0.96` (Warm regional Indian English feminine tone)

---

### 3.3 State Management & Offline-First Persistence Architecture

#### Authentication & User State (`context/AuthContext.tsx`)
Rather than forcing evaluator drop-off with mandatory external Firebase/Supabase sign-in walls, PrepPulse AI implements an offline-first session layer:
- **Instant Guest Onboarding**: Recruiters can test the application instantly with one tap without configuring credentials.
- **Candidate Persistence**: Custom profiles, avatar initials, and target roles synchronize directly with `@react-native-async-storage/async-storage`.

#### Dynamic Theme Architecture (`context/ThemeContext.tsx`)
Supports 3 visual themes with atomic runtime switching:
- **Light Theme**: `#F9F9FC` backdrop with `#111827` typography.
- **Dark Theme**: `#07070E` obsidian canvas with indigo/cyan highlights.
- **Glassy Theme**: Translucent frosted panels (`rgba(255, 255, 255, 0.04)`) with backdrop glow.

Theme selections are persisted across app reboots via `@preppulse_app_theme_v1` and exposed to all screens through `useTheme()`.

---

## 4. Engineering Challenges & Root-Cause Post-Mortems

### Post-Mortem 1: Hermes Bytecode Compilation Crash during EAS Android Build
- **Symptom**: During cloud EAS Build (`eas build -p android --profile preview`), the build aborted during task `:app:createBundleReleaseJsAndAssets` with the generic error:
  `Gradle build failed with unknown error. See logs for the "Run gradlew" phase.`
- **Investigation**: We extracted and decompressed the raw Brotli build log (`176 KB`) from Google Cloud Storage (`buildId: 5dd8aba7-2a6f-4dce-b516-19fd99c6b499`). Inspection revealed the root cause:
  ```text
  /home/expo/workingdir/build/android/app/build/.../index.android.bundle:82932:60: error: Invalid regular expression: Invalid flags
    var marker = options.arrayFormat === 'bracket' ? /\[\]$/v : /:list$/v;
                                                     ^~~~~~~~
  FAILURE: Execution failed for task ':app:createBundleReleaseJsAndAssets'.
  > Process 'command '.../hermesc'' finished with non-zero exit value 2
  ```
- **Root Cause**: `package.json` had imported `"query-string": "^10.0.0"`. `query-string@10` uses ECMAScript 2024 **RegExp `/v` flags** (Unicode Sets). The **Hermes JavaScript engine** in React Native does not support the RegExp `/v` flag. When Metro bundled `expo-router` (which internally requires `query-string`), the unsupported regex syntax caused the `hermesc` bytecode compiler to terminate with exit code 2.
- **Resolution**:
  1. Downgraded to `query-string@7.1.3` (the standard version designed for React Native and Hermes).
  2. Verified the fix locally by running `hermesc.exe` on a simulated release bundle:
     ```bash
     hermesc -emit-binary -out test_android.hbc test_android.bundle
     ```
     Compilation succeeded with **exit code 0**.
  3. Added `/android` and `/ios` to `.gitignore` to prevent stale local native state from polluting managed EAS workflows.

---

### Post-Mortem 2: Android Hardware TTS Single-Voice Fallback
- **Symptom**: Beta testers on Xiaomi and Motorola Android devices reported that selecting the *James* male voice produced a female TTS narration.
- **Investigation**: Android TTS implementations on OEM ROMs frequently bundle only one voice locale pack (e.g., `en-US-language` female) and ignore generic locale strings passed to `Speech.speak()`.
- **Resolution**: Re-architected `speechService.ts` to execute an async device probe on startup. If no identifier with male markers (`-iom`, `daniel`, `male`) is returned by the device, the service drops the voice identifier parameter and lowers the frequency pitch to `0.80` with a slower rate of `0.95`. This ensures the audio waveform resonates in a natural masculine pitch register on any device hardware.

---

## 5. Security & Build Pipeline Configuration

### 5.1 Environment Variable Isolation
API credentials are securely managed via Expo's public environment schema:
- Local development utilizes `.env` (git-ignored via `.gitignore`).
- Cloud production builds inject `EXPO_PUBLIC_GEMINI_API_KEY` via EAS Secrets (`eas secret:create`), preventing sensitive keys from being checked into version control.

### 5.2 EAS Build Profile Configuration (`eas.json`)
```json
{
  "cli": {
    "version": ">= 12.0.0",
    "appVersionSource": "remote"
  },
  "build": {
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```
Setting `buildType: "apk"` inside the `preview` profile generates a standalone, sideloadable APK artifact that can be installed on physical devices without Google Play Developer Console overhead.

---

## 6. Future Engineering Roadmap (v2 & Beyond)

1. **Sub-Second Streaming with Gemini Live API**:
   - Migrate from turn-based REST requests to bi-directional WebSockets using the Gemini Live API over WebRTC, enabling real-time audio interruptions and conversational turn-taking.
2. **Interactive Whiteboard & System Design Canvas**:
   - Integrate an interactive canvas component allowing candidates to draw architecture diagrams (microservices, databases, caches) during Senior System Design interviews, with Gemini vision parsing the canvas in real time.
3. **Automated ATS Resume Optimization**:
   - Implement an automated resume scoring engine that benchmarks uploaded resumes against target job descriptions, providing line-by-line rewrite suggestions to bypass enterprise ATS filters.
4. **Cloud Telemetry & Peer Benchmarking**:
   - Optional PostgreSQL backend integration using Firebase Data Connect to benchmark candidate percentile rankings across specific roles and experience tiers.

---

## 7. Verification & Codebase Integrity

- **Static Analysis**: `npx tsc --noEmit` compiles cleanly with **0 TypeScript errors**.
- **Expo Health Check**: `npx expo-doctor` confirms **18/18 checks passed**.
- **Bundle Production Export**: `npx expo export -p web` generates static routes without warnings.
- **Attribution**: Developer attribution component permanently integrated on [`app/settings.tsx`](file:///c:/Users/vsvis/Desktop/SMART%20INTERVIEW%20APP/app/settings.tsx), crediting **Vishal V**.
