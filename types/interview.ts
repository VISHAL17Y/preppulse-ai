export type ExperienceLevel = 'Fresher' | '1-3 Yrs' | 'Senior';

export type InterviewType = 'Technical' | 'Behavioral' | 'HR' | 'Mixed';

export type QuestionCount = 3 | 5 | 8;

export type InterviewMode = 'role' | 'resume';

export type AppLanguage = 'English';

export interface ResumePayload {
  fileName?: string;
  fileSize?: number;
  fileType?: 'pdf' | 'text';
  base64?: string; // base64 encoded document
  text?: string;   // plain text content if pasted or extracted
}

export interface InterviewConfig {
  mode?: InterviewMode;
  role: string;
  customRole?: string;
  experienceLevel: ExperienceLevel;
  interviewType: InterviewType;
  jobDescription?: string;
  questionCount?: QuestionCount | number;
  resume?: ResumePayload;
  language?: AppLanguage;
}

export interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: number;
  isSkipped?: boolean;
}

export interface InterviewQuestion {
  id: string;
  question: string;
  category: string;
  difficulty: 'Junior' | 'Mid' | 'Senior';
  hint?: string;
  idealKeyPoints?: string[];
}

export interface UserAnswerRecord {
  questionId: string;
  question: string;
  answer: string;
  durationSeconds: number;
  skipped: boolean;
}

export interface QuestionFeedback {
  questionId: string;
  questionText: string;
  userAnswer: string;
  score: number; // 0 - 100
  feedback: string;
  strengths?: string[];
  improvements?: string[];
  idealAnswer: string;
}

export interface InterviewScorecard {
  overallScore: number; // 0 - 100
  tier: string;
  technicalAccuracy: number; // 0 - 100
  communicationClarity: number; // 0 - 100
  answerStructure: number; // 0 - 100
  summary: string;
  topStrengths: string[];
  keyImprovements: string[];
  questionFeedback: QuestionFeedback[];
}

export interface InterviewSession {
  id: string;
  createdAt: string;
  config: InterviewConfig;
  questions: InterviewQuestion[];
  answers: UserAnswerRecord[];
  scorecard: InterviewScorecard;
  totalTimeSeconds: number;
}

export interface UserStats {
  totalInterviews: number;
  averageScore: number;
  currentStreak: number;
  bestScore: number;
  lastInterviewDate?: string;
}

export interface ResumeBulletRewrite {
  before: string;
  after: string;
  reason: string;
}

export interface ResumeReviewReport {
  readinessScore: number; // 0 - 100
  verdict: string;
  targetRole: string;
  strengths: string[];
  criticalGaps: string[];
  bulletRewrites: ResumeBulletRewrite[];
  atsKeywords: string[];
}
