# PrepPulse AI ⚡
> **Master Your Next Interview with Autonomous Multimodal AI**  
> An intelligent, voice-first mobile mock interview simulator built with **React Native (Expo SDK 52)**, **TypeScript**, and **Google Gemini Multimodal AI**, styled in a signature **Cyber-Tech Obsidian Glass** aesthetic.

[![React Native](https://img.shields.io/badge/React_Native-0.76.9-61DAFB?logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo_SDK-52.0-000020?logo=expo&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Google Gemini AI](https://img.shields.io/badge/Google_Gemini-Multimodal_1.5_Flash-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![EAS Build](https://img.shields.io/badge/EAS_Build-Android_APK-000000?logo=expo&logoColor=white)](https://expo.dev/eas)

---

## 📖 Executive Overview

**PrepPulse AI** bridges the gap between passive technical preparation and high-stakes real-world interview execution. Instead of static question flashcards, PrepPulse deploys a stateful, voice-enabled AI interviewer that dynamically listens to candidate responses, challenges vague explanations, probes technical trade-offs, and scores answers across multi-dimensional hiring rubrics.

Designed with an ultra-polished, responsive mobile interface, PrepPulse AI supports both **Role-Based Technical/Behavioral Simulations** and **Resume-Grounded Interrogations**, giving candidates tailored practice that reflects actual senior hiring manager standards.

---

## 🌟 Key Features

### 🎙️ 1. Real-Time Conversational AI Interviewer
- **Stateful Multi-Turn Dialog**: The AI interviewer acts like a senior hiring manager—listening to your previous answer, acknowledging strong points, and probing deeper into ambiguous architectural decisions or metric claims.
- **Voice-Ready Brevity**: Responses are synthesized in clean, natural spoken English without distracting Markdown labels, asterisks, or artificial question counters.
- **Thinking Indicator**: Fluid visual animations indicate when Gemini is evaluating your turn and formulating the next probing question.

### 📄 2. Dual Interview Practice Modes
- **Role-Based Interview**: Pick from pre-configured engineering tracks (Frontend, Backend, Full-Stack, Mobile, DevOps, AI/ML, System Design) or enter any **custom job title**, combined with your experience level (`Fresher`, `1-3 Yrs`, `Senior (4+ Yrs)`) and interview focus (`Technical`, `Behavioral STAR`, `HR Culture`, `Mixed`).
- **Resume-Grounded Interview & AI Coach**: Upload your PDF/Text resume via `expo-document-picker`. Gemini analyzes your actual project claims, tech stack choices, internships, and metrics, conducting a rigorous interview to verify whether you genuinely built what you listed.

### 🗣️ 3. 4 Calibrated English AI Voice Personas
Reliable, gender-calibrated text-to-speech powered by `expo-speech` with dynamic system voice resolution:
- 👔 **James**: Professional Male (`en-US`, calibrated pitch `0.80`, rate `0.95`).
- 🌸 **Sophia**: Natural Female (`en-US`, calibrated pitch `1.08`, rate `1.00`).
- 🌟 **Nisha**: Regional Indian English Female (`en-IN`, calibrated pitch `1.05`, rate `0.96`).
- ⚡ **Aarav**: Warm & Casual Male (`en-IN`, calibrated pitch `0.84`, rate `0.98`).
- **Custom Voice Sliders**: Live pitch and speed sliders with inline **Try** audio previews, persisted dynamically via `AsyncStorage`.

### 🎙️ 4. Native Voice Recording & Transcription
- Studio-grade microphone capture powered by `expo-av`.
- Audio is packaged and transcribed directly by Google Gemini's multimodal audio API, reliably capturing technical jargon, programming frameworks, and acronyms without external transcription fees or hallucinations.

### 📊 5. In-Depth Evaluation Scorecards
- **Holistic Scoring**: Overall score out of 100 with dynamic circular gauge animation.
- **Categorical Breakdown**:
  - 🛠️ **Technical Competency**: Precision of architectural decisions, tool choices, and engineering fundamentals.
  - 💬 **Communication & Clarity**: Brevity, STAR formatting, confidence, and articulation.
  - 🧠 **Problem-Solving & Depth**: Handling edge cases, scale constraints, trade-offs, and failure recovery.
- **Per-Question Feedback**: Detailed review of every question and candidate answer, highlighting key strengths, missed considerations, and an **Exemplary Ideal Answer**.
- **Shareable Reports**: Export and share clean interview scorecards directly via native device share sheets (`expo-sharing`).

### 🎨 6. Cyber-Tech Obsidian UI with 3 Visual Themes
A high-contrast, developer-friendly interface engineered for late-night prep sessions:
- 🌙 **Dark Mode (Default)**: Deep midnight obsidian (`#07070E`) canvas with translucent cards, fine borders, and violet/cyan neon glows.
- ☀️ **Light Mode**: Crisp warm off-white (`#F9F9FC`) backdrop with high-contrast slate typography and purple accents.
- ✨ **Glassy Effect Mode**: Frosted glass surfaces (`rgba(255, 255, 255, 0.04)`) with intense blur and radiant ambient gradients.
- **Theme Selection**: Managed exclusively in **Settings** via a dedicated `ThemeContext` with instant persistence.

### 👤 7. Profile & Session History
- Instant **Guest Candidate Access** or custom local credentials via `AuthContext`.
- Candidate statistics (Total Interviews Completed, Average Score %, Best Score).
- Saved target preferences (Target Role, Experience Level, Bio).
- Session history stored offline-first in `AsyncStorage` with one-tap history purging.

---

## 🛠️ Tech Stack & Architecture

| Layer | Technology | Details |
|---|---|---|
| **Core Framework** | React Native 0.76.9 / Expo SDK 52 | Managed workflow with TypeScript |
| **Navigation** | Expo Router v4 | File-based routing with typed routes & deep linking |
| **Generative AI** | Google Gemini 1.5 Flash (`@google/generative-ai`) | Multimodal LLM (text prompts, audio transcription, PDF grounding) |
| **Speech & Audio** | `expo-speech` & `expo-av` | Dynamic device voice lookup, gender calibration & audio capture |
| **State & Persistence** | React Context + `@react-native-async-storage` | `AuthContext`, `ThemeContext`, offline scorecard storage |
| **Haptic Feedback** | `expo-haptics` | Native tactile responses on taps, recording, and evaluation |
| **Document Ingestion** | `expo-document-picker` + `expo-file-system` | PDF and plain text resume loading with base64 conversion |
| **Build & Tooling** | EAS Build & Metro Bundler | Cloud APK generation, Hermes engine compilation |

---

## 📁 Project Structure

```text
PrepPulse AI
├── app/                           # Expo Router Screens & Navigation
│   ├── (tabs)/                    # Bottom Tab Navigator
│   │   ├── _layout.tsx            # Floating glass tab bar configuration
│   │   ├── index.tsx              # Home dashboard & quick start
│   │   ├── setup.tsx              # Interview setup (role, level, resume mode)
│   │   └── history.tsx            # Completed interview logs & scorecards
│   ├── _layout.tsx                # Root layout with ThemeProvider & AuthProvider
│   ├── interview.tsx              # Live conversational AI voice interview room
│   ├── login.tsx                  # Sign In, Sign Up & Instant Guest access
│   ├── profile.tsx                # Candidate profile, headline & career metrics
│   ├── result.tsx                 # Evaluation scorecard & question-by-question breakdown
│   ├── resume-review.tsx          # Resume tips, ATS audit & gap analysis view
│   ├── settings.tsx               # AI voice sliders, theme mode, attribution & data
│   └── setup.tsx                  # Top-level setup redirect
├── assets/                        # High-resolution application brand assets
│   ├── icon.png                   # Cyber-Tech "P" app logo (1024x1024)
│   └── adaptive-icon.png          # Android adaptive foreground logo (1024x1024)
├── components/                    # Reusable Cyber-Tech UI Components
│   ├── CircularScoreGauge.tsx     # Animated SVG radial score meter (0-100)
│   ├── GlassCard.tsx              # Translucent frosted-glass card container
│   ├── MetricBar.tsx              # Gradient progress bars for performance rubrics
│   ├── QuestionAccordion.tsx      # Collapsible turn-by-turn question review
│   ├── SafeContainer.tsx          # Cross-platform edge-to-edge SafeArea wrapper
│   ├── StatCard.tsx               # Glowing dashboard metric cards
│   ├── ThemeSelector.tsx          # 3-way visual theme switcher (Light/Dark/Glassy)
│   └── Toast.tsx                  # Glowing cyberpunk status alerts
├── constants/                     # Shared styling & mock configurations
│   ├── mockData.ts                # Default roles, question templates & fallbacks
│   └── theme.ts                   # Color palettes for Light, Dark, and Glassy modes
├── context/                       # Global React Context Providers
│   ├── AuthContext.tsx            # User authentication, profile state & persistence
│   └── ThemeContext.tsx           # Global theme selection & AsyncStorage sync
├── services/                      # Application Business Logic & Services
│   ├── geminiService.ts           # Multi-turn Gemini chat, audio transcription & grading
│   ├── hapticsService.ts          # Tactile touch feedback wrapper
│   ├── speechService.ts           # Dynamic voice resolver, TTS calibration & audio playback
│   └── storageService.ts          # Local interview sessions & scorecard persistence
├── types/                         # TypeScript Definitions
│   └── interview.ts               # Interfaces for ChatMessage, Config, Sessions, Voices
├── utils/                         # Helper Utilities
│   ├── documentPicker.ts          # PDF/TXT file picker & base64 reader
│   ├── formatting.ts              # Timers, durations, and string formatters
│   └── shareReport.ts             # Native sharing sheet generation for scorecards
├── app.json                       # Expo application metadata & config plugins
├── eas.json                       # EAS Build profiles (preview APK & production)
└── package.json                   # Dependencies & build scripts
```

---

## 🚀 Setup & Local Installation

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm** or **yarn**
- **Expo Go App** (optional, on your iOS or Android device) or an **Android Emulator** / **Web Browser**
- **Google Gemini API Key**: Obtain a free key from [Google AI Studio](https://aistudio.google.com/).

### 1. Clone the Repository
```bash
git clone https://github.com/vishal-v17/preppulse-ai.git
cd preppulse-ai
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the project root:
```bash
cp .env.example .env
```
Add your Gemini API key inside `.env`:
```env
EXPO_PUBLIC_GEMINI_API_KEY=your_actual_gemini_api_key_here
```

### 4. Start the Application
Run the Expo development server:
```bash
npx expo start
```
- Press **`w`** to open in your default **Web Browser**.
- Press **`a`** to open in an **Android Emulator**.
- Scan the QR code using the **Expo Go** app on your physical device.

---

## 📦 Android APK Build & Release (EAS Build)

PrepPulse AI is configured for automated cloud builds using **Expo Application Services (EAS)**:

### 1. Install EAS CLI & Log In
```bash
npm install -g eas-cli
eas login
```

### 2. Configure Project ID (One-time)
```bash
eas project:init
```

### 3. Build Standalone Android APK
To generate a production-ready, distributable `.apk` file for testing on any Android device:
```bash
eas build --platform android --profile preview
```
Once the build completes on Expo's cloud servers, a direct download link for the `.apk` will be output in your terminal and available on your [Expo Dashboard](https://expo.dev).

---

## 👨‍💻 Author & Developer

**PrepPulse AI** was designed and developed with passion by:

- **Developer**: **Vishal V**
- **Role**: Full-Stack Engineer & AI Mobile Architect
- **Mission**: Empowering candidates worldwide to conquer technical and behavioral interviews through autonomous AI agents.

---

## 📄 License
This project is licensed under the [MIT License](LICENSE).
