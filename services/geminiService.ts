import { Content, GoogleGenerativeAI } from '@google/generative-ai';
import {
  ChatMessage,
  InterviewConfig,
  InterviewQuestion,
  InterviewScorecard,
  ResumePayload,
  ResumeReviewReport,
  UserAnswerRecord,
} from '../types/interview';
import { speechService } from './speechService';

export function getGeminiApiKey(): string {
  // 1. Check window.__EXPO_PUBLIC_GEMINI_API_KEY__ (injected dynamically by server.js at runtime)
  if (typeof window !== 'undefined') {
    const injected = (window as any).__EXPO_PUBLIC_GEMINI_API_KEY__;
    if (typeof injected === 'string' && injected.trim().length > 5) {
      return injected.trim();
    }
  }

  // 2. Check process.env.EXPO_PUBLIC_GEMINI_API_KEY (inlined by Expo/Metro bundler)
  const envVal = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (typeof envVal === 'string' && envVal.trim().length > 5) {
    return envVal.trim();
  }

  // 3. Fallback checks for common alternative names
  const fallbackKey = (process.env as any).GEMINI_API_KEY || (process.env as any).EXPO_PUBLIC_API_KEY;
  if (typeof fallbackKey === 'string' && fallbackKey.trim().length > 5) {
    return fallbackKey.trim();
  }

  return '';
}

export async function syncGeminiApiKey(): Promise<string> {
  const current = getGeminiApiKey();
  if (current.length > 5) return current;

  // On Web / localhost, query the runtime config endpoint from server.js
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.apiKey === 'string' && data.apiKey.trim().length > 5) {
          (window as any).__EXPO_PUBLIC_GEMINI_API_KEY__ = data.apiKey.trim();
          return data.apiKey.trim();
        }
      }
    } catch {
      // Ignore network errors in offline/local environments
    }
  }

  return getGeminiApiKey();
}

export function isGeminiConfigured(): boolean {
  const key = getGeminiApiKey();
  return Boolean(key && key.length > 5);
}

function formatGeminiErrorMessage(error: any, contextRole?: string): string {
  const msg = error?.message || '';
  if (msg.includes('API key not valid') || msg.includes('API_KEY_INVALID')) {
    return 'Invalid Gemini API Key. Google rejected the key in your .env file. Please paste a valid key from Google AI Studio (https://aistudio.google.com/app/apikey).';
  }
  if (msg.includes('Resource has been exhausted') || msg.includes('429') || msg.includes('quota')) {
    return 'Gemini API quota exceeded or rate limit reached. Please check your Google AI Studio quota.';
  }
  return error?.message || `Failed to communicate with Gemini AI${contextRole ? ` for "${contextRole}"` : ''}.`;
}

const CANDIDATE_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
];

const AUDIO_TRANSCRIBE_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.5-transcribe',
  'gemini-3.5-flash',
  'gemini-3.8-flash',
];

export async function transcribeAudioWithGemini(
  base64Audio: string,
  mimeType: string = 'audio/mp4'
): Promise<string> {
  await syncGeminiApiKey();

  if (!isGeminiConfigured()) {
    throw new Error(
      'Gemini API key is not configured. Please set EXPO_PUBLIC_GEMINI_API_KEY in your .env file.'
    );
  }

  const prompt = `Transcribe ONLY the exact words spoken in this audio. If the audio is silent, contains only background noise, or has no clear human speech, return an empty string "". Never invent, guess, or hallucinate text.`;

  const audioPart = {
    inlineData: {
      data: base64Audio,
      mimeType: mimeType || 'audio/mp4',
    },
  };

  const genAI = new GoogleGenerativeAI(getGeminiApiKey());
  let lastError: any = null;

  for (const modelName of AUDIO_TRANSCRIBE_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent([prompt, audioPart]);
      const text = result.response.text();
      const cleaned = text ? text.trim() : '';
      if (
        cleaned === '""' ||
        cleaned === "''" ||
        cleaned.toLowerCase() === 'empty' ||
        cleaned.toLowerCase() === '[silence]' ||
        cleaned.toLowerCase() === '(silence)'
      ) {
        return '';
      }
      return cleaned;
    } catch (err: any) {
      lastError = err;
      console.warn(`[PrepPulse AI] Model ${modelName} transcription unavailable, trying fallback:`, err.message);
    }
  }

  throw new Error(formatGeminiErrorMessage(lastError || new Error('Failed to transcribe audio with Gemini AI.')));
}

async function executeGeminiPrompt(prompt: string): Promise<string> {
  const genAI = new GoogleGenerativeAI(getGeminiApiKey());
  let lastError: any = null;

  for (const modelName of CANDIDATE_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      if (text && text.trim().length > 0) {
        return text;
      }
    } catch (err: any) {
      lastError = err;
      console.warn(`[PrepPulse AI] Model ${modelName} unavailable, trying fallback:`, err.message);
    }
  }

  throw lastError || new Error('All Gemini AI models are currently unavailable.');
}

function cleanJsonResponse(rawText: string): string {
  let cleaned = rawText.trim();
  // Strip markdown fences ```json ... ``` or ``` ... ```
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```[a-zA-Z]*\n/, '').replace(/```$/, '').trim();
  }
  return cleaned;
}

function buildInterviewerSystemInstruction(config: InterviewConfig): string {
  const roleName = (config.customRole?.trim() || config.role).trim();
  const isResumeMode = config.mode === 'resume' || Boolean(config.resume);

  const jdPrompt = config.jobDescription?.trim()
    ? `\nTarget Job Description Context:\n"${config.jobDescription.trim()}"\nExplicitly weave these job requirements into your line of questioning.`
    : '';

  const resumeTextPrompt = config.resume?.text?.trim()
    ? `\nCANDIDATE RESUME CONTENT:\n"""\n${config.resume.text.trim()}\n"""\n`
    : '';

  const resumeModeGuidance = isResumeMode
    ? `\nRESUME-GROUNDED INTERROGATION DIRECTIVE:
You have access to the candidate's actual resume (via attached document or resume text).
- Act as an elite hiring manager thoroughly vetting their actual claims, projects, tech choices, architecture, metrics, and timeline.
- Probe specific projects, tech stacks, internships, and quantified achievements listed on their resume (e.g. "I see you built [Project] with [Tech]—why did you choose that architecture?" or "You claim a 40% performance improvement—walk me through the bottlenecks and how you measured that outcome").
- Spot potential resume gaps or vague claims and ask rigorous follow-up questions to test whether they genuinely built the systems vs just listing keywords.`
    : '';

  const levelGuidance =
    config.experienceLevel === 'Fresher'
      ? 'Entry-Level / Fresher (0-1 Years): Focus on core foundations, practical fundamentals, academic or personal projects, and problem-solving approach.'
      : config.experienceLevel === '1-3 Yrs'
      ? 'Mid-Level (1-3 Years): Focus on real-world execution, specialized tools, debugging workflows, edge cases, and independent ownership.'
      : 'Senior / Staff (4+ Years): Focus on high-stakes architecture, scalability trade-offs, failure recovery, technical depth, and cross-functional leadership.';

  const typeGuidance =
    config.interviewType === 'Technical'
      ? `Strictly technical concepts, tools, architecture, workflows, and realistic technical problem-solving specific to "${roleName}".`
      : config.interviewType === 'Behavioral'
      ? `STAR-method behavioral scenarios (Situation, Task, Action, Result) regarding teamwork, ambiguity, conflict, and stakeholder impact tailored to "${roleName}".`
      : config.interviewType === 'HR'
      ? `Workplace ethics, culture fit, motivation, career goals, and communication tailored to "${roleName}".`
      : `A balanced mix of domain-specific technical depth and behavioral/situational questions tailored to "${roleName}".`;

  return `You are a sharp, realistic Principal Hiring Manager and Senior Domain Expert conducting a live conversational mock interview for the "${roleName}" role.

CANDIDATE PROFILE:
- Target Role: "${roleName}"
- Experience Level: ${config.experienceLevel} (${levelGuidance})
- Interview Focus: ${config.interviewType} (${typeGuidance})${jdPrompt}${resumeTextPrompt}${resumeModeGuidance}
- Language: Professional English (conduct all questions, reactions, and conversational responses strictly in clear English)

CONVERSATION RULES (CRITICAL):
1. STRICT DOMAIN RELEVANCE: Every single question MUST pertain strictly to "${roleName}" and/or the projects and skills in their resume. Never ask generic web/software questions unless "${roleName}" is specifically a web/software role.
2. TURN 1 BEHAVIOR: Greet the candidate briefly in 1 natural sentence and immediately ask a focused opening question${isResumeMode ? ' referencing a specific notable project or experience from their resume' : ` for "${roleName}"`}.
3. SUBSEQUENT TURNS BEHAVIOR:
   - First, react briefly in 1 concise sentence to the candidate's previous answer: acknowledge a strong detail if valid, probe deeper with a follow-up if their response was brief or surface-level, or smoothly move to a fresh relevant topic if they skipped, didn't know, or gave an off-topic response.
   - Then ask ONLY ONE clear, focused question. Never dump multiple questions in one message and avoid stacking secondary follow-up questions with "Additionally..." or "Also...".
4. VOICE-READY BREVITY: Keep your entire turn under 3 to 4 concise sentences (ideally 2-3 sentences). Write plain conversational English prose with NO markdown formatting, NO bullet points, NO asterisks, and NO labels like "Question:".`;
}

/**
 * Generates the next conversational interviewer turn using multi-turn Gemini chat history.
 * - Turn 1: `previousMessages` is empty and `latestUserTurn` is omitted -> greets & asks Q1.
 * - Turn 2+: `previousMessages` holds prior turns ending with AI's latest message, and `latestUserTurn` holds the user's reply.
 */
export async function generateNextInterviewTurn(
  config: InterviewConfig,
  previousMessages: ChatMessage[],
  latestUserTurn?: { text: string; isSkipped?: boolean }
): Promise<string> {
  const roleName = (config.customRole?.trim() || config.role).trim();
  const isResumeMode = config.mode === 'resume' || Boolean(config.resume);

  await syncGeminiApiKey();

  if (!isGeminiConfigured()) {
    throw new Error(
      'Gemini API key is not configured. Please set EXPO_PUBLIC_GEMINI_API_KEY in your .env file.'
    );
  }

  const systemInstruction = buildInterviewerSystemInstruction(config);
  const starterUserPrompt = isResumeMode
    ? `Begin the resume-grounded mock interview now for "${roleName}". Reference an impressive or intriguing project/role from the candidate's resume, welcome them warmly, and ask your first probing opening question.`
    : `Begin the live interview now for "${roleName}" (${config.experienceLevel}, ${config.interviewType}). Greet the candidate briefly and ask your opening question.`;

  // Construct starter parts with optional PDF document base64 inlineData
  const starterParts: any[] = [];
  if (config.resume?.base64) {
    starterParts.push({
      inlineData: {
        data: config.resume.base64,
        mimeType: config.resume.fileType === 'pdf' ? 'application/pdf' : 'application/pdf',
      },
    });
  }
  starterParts.push({ text: starterUserPrompt });

  // Construct strictly alternating user -> model -> user -> model history for Gemini startChat
  const chatHistory: Content[] = [];
  let messageToSend: any = starterParts;

  if (previousMessages.length > 0 && latestUserTurn) {
    chatHistory.push({
      role: 'user',
      parts: starterParts,
    });

    for (const msg of previousMessages) {
      chatHistory.push({
        role: msg.sender === 'ai' ? 'model' : 'user',
        parts: [
          {
            text:
              msg.sender === 'user' && msg.isSkipped
                ? '[Candidate skipped this question. Acknowledge briefly and move to a fresh relevant topic.]'
                : msg.text,
          },
        ],
      });
    }

    messageToSend = latestUserTurn.isSkipped
      ? '[Candidate skipped the previous question / indicated they want to move on. Briefly acknowledge in 1 short sentence and ask 1 fresh relevant question.]'
      : latestUserTurn.text.trim();
  }

  const genAI = new GoogleGenerativeAI(getGeminiApiKey());
  let lastError: any = null;

  for (const modelName of CANDIDATE_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction,
      });
      const chat = model.startChat({ history: chatHistory });
      const result = await chat.sendMessage(messageToSend);
      const rawText = result.response.text();
      if (rawText && rawText.trim().length > 0) {
        return rawText
          .replace(/\*\*/g, '')
          .replace(/^#+\s*/gm, '')
          .trim();
      }
    } catch (err: any) {
      lastError = err;
      console.warn(
        `[PrepPulse AI] Conversational turn on ${modelName} unavailable, trying fallback:`,
        err.message
      );
    }
  }

  throw new Error(
    formatGeminiErrorMessage(
      lastError || new Error('Failed to generate interviewer response.'),
      roleName
    )
  );
}

/**
 * Extracts completed (AI Question, Candidate Answer) pairs from the live chat transcript
 * for strict evaluation and persistent Scorecard storage.
 */
export function buildInterviewTranscriptPairs(
  config: InterviewConfig,
  messages: ChatMessage[]
): { questions: InterviewQuestion[]; answers: UserAnswerRecord[] } {
  const questions: InterviewQuestion[] = [];
  const answers: UserAnswerRecord[] = [];
  const difficulty: 'Junior' | 'Mid' | 'Senior' =
    config.experienceLevel === 'Senior'
      ? 'Senior'
      : config.experienceLevel === '1-3 Yrs'
      ? 'Mid'
      : 'Junior';

  let pairCounter = 0;
  for (let i = 0; i < messages.length - 1; i++) {
    const aiMsg = messages[i];
    const userMsg = messages[i + 1];
    if (aiMsg.sender === 'ai' && userMsg.sender === 'user') {
      pairCounter++;
      const qId = `turn-${pairCounter}`;
      const durationSeconds = Math.max(
        1,
        Math.round((userMsg.timestamp - aiMsg.timestamp) / 1000)
      );

      questions.push({
        id: qId,
        question: aiMsg.text,
        category: config.interviewType,
        difficulty,
      });

      answers.push({
        questionId: qId,
        question: aiMsg.text,
        answer: userMsg.isSkipped ? 'SKIPPED_BY_USER' : userMsg.text.trim(),
        durationSeconds,
        skipped: Boolean(userMsg.isSkipped),
      });

      i++; // advance past this user reply
    }
  }

  return { questions, answers };
}

export async function evaluateInterviewSession(
  config: InterviewConfig,
  questions: InterviewQuestion[],
  answers: UserAnswerRecord[]
): Promise<{ scorecard: InterviewScorecard }> {
  const roleName = config.customRole?.trim() || config.role;

  await syncGeminiApiKey();

  if (!isGeminiConfigured()) {
    throw new Error(
      'Gemini API key is not configured. Please set EXPO_PUBLIC_GEMINI_API_KEY in your .env file.'
    );
  }

  try {
    const qnaSummary = questions
      .map((q, idx) => {
        const userAns = answers.find((a) => a.questionId === q.id);
        const isSkipped =
          !userAns ||
          userAns.skipped ||
          userAns.answer === 'SKIPPED_BY_USER' ||
          !userAns.answer.trim();
        const ansText = isSkipped ? 'SKIPPED_BY_USER' : userAns.answer.trim();
        return `[Question ${idx + 1}] (${q.category} - ${q.difficulty}):
"${q.question}"
Candidate Answer:
"${ansText}"\n`;
      })
      .join('\n');

    const prompt = `You are a Principal Tech Bar Raiser and Senior Staff Interviewer evaluating a candidate's mock interview.
Role: ${roleName}
Seniority: ${config.experienceLevel}
Interview Focus: ${config.interviewType}

Here is the exact transcript of questions and the candidate's answers:
${qnaSummary}

CRITICAL SCORING & ZERO-TOLERANCE RULES:
1. STRICT ZERO-POINT RULE: If a Candidate Answer is "SKIPPED_BY_USER", empty, whitespace, gibberish, or completely irrelevant / off-topic to the question asked, you MUST award exactly 0 points (score: 0) for that question. For skipped/empty answers, set feedback to: "No answer was provided for this question." For gibberish or off-topic/irrelevant answers, explicitly explain why the answer fails to address the question and still set score: 0. Do NOT award any points, partial credit, or benefit of the doubt. Always provide an exemplary "idealAnswer" so the user can learn.
2. NO HALLUCINATION: Grade strictly based on the text provided. Do not invent details or assume candidate intentions.
3. PROPORTIONAL OVERALL SCORING: The overallScore MUST be the exact mathematical average of all question scores: round(sum of question scores / ${questions.length}).
4. ALL-ZERO / ALL-SKIPPED CLAUSE: If all questions are "SKIPPED_BY_USER" or score 0, overallScore, technicalAccuracy, communicationClarity, and answerStructure MUST all be 0.

Calculate scores out of 100 for:
1. overallScore (0-100)
2. technicalAccuracy (0-100)
3. communicationClarity (0-100)
4. answerStructure (0-100)

Return strictly valid JSON with no markdown wrapping.

JSON FORMAT:
{
  "overallScore": number,
  "tier": "e.g. Ready for Onsite / Strong Hire / Proficient with Gaps / Foundational (Needs Practice) / Incomplete (No Answers Provided)",
  "technicalAccuracy": number,
  "communicationClarity": number,
  "answerStructure": number,
  "summary": "2-3 sentence executive feedback summary",
  "topStrengths": ["Strength 1", "Strength 2", "Strength 3"],
  "keyImprovements": ["Improvement 1", "Improvement 2", "Improvement 3"],
  "questionFeedback": [
    {
      "questionId": "string matching input",
      "questionText": "string",
      "userAnswer": "string",
      "score": number,
      "feedback": "string",
      "idealAnswer": "exemplary comprehensive answer showcasing best practices"
    }
  ]
}`;

    const responseText = await executeGeminiPrompt(prompt);
    const parsed = JSON.parse(cleanJsonResponse(responseText));

    if (parsed && typeof parsed.overallScore === 'number' && Array.isArray(parsed.questionFeedback)) {
      // Ensure zero-score enforcement integrity using both ground-truth answer records and AI output
      const sanitizedFeedback = questions.map((q, idx) => {
        const qf =
          parsed.questionFeedback.find((item: any) => item.questionId === q.id) ||
          parsed.questionFeedback[idx] ||
          {};
        const userAnsRecord = answers.find((a) => a.questionId === q.id);
        const rawUserText = userAnsRecord?.answer ?? qf.userAnswer ?? '';
        const isSkip =
          Boolean(userAnsRecord?.skipped) ||
          !rawUserText ||
          rawUserText === 'SKIPPED_BY_USER' ||
          rawUserText.trim().length === 0 ||
          String(qf.userAnswer || '').includes('(Skipped');

        return {
          questionId: q.id,
          questionText: q.question || qf.questionText || '',
          userAnswer: isSkip ? 'SKIPPED_BY_USER' : rawUserText.trim(),
          score: isSkip ? 0 : Math.min(Math.max(Math.round(qf.score ?? 0), 0), 100),
          feedback: isSkip
            ? 'No answer was provided for this question.'
            : qf.feedback || 'Answer evaluated.',
          idealAnswer:
            qf.idealAnswer || 'High-scoring answer details core architecture and trade-offs.',
        };
      });

      const isActuallyAllSkipped = sanitizedFeedback.every((f) => f.userAnswer === 'SKIPPED_BY_USER');
      const isAllZero = sanitizedFeedback.every((f) => f.score === 0);

      const finalOverall = isAllZero
        ? 0
        : Math.round(
            sanitizedFeedback.reduce((a, b) => a + b.score, 0) / sanitizedFeedback.length
          );

      return {
        scorecard: {
          overallScore: finalOverall,
          tier: isActuallyAllSkipped
            ? 'Incomplete (No Answers Provided)'
            : isAllZero
            ? 'Needs Major Improvement (0%)'
            : parsed.tier || (finalOverall >= 71 ? 'Strong Hire' : 'Foundational'),
          technicalAccuracy: isAllZero
            ? 0
            : Math.min(Math.max(Math.round(parsed.technicalAccuracy ?? finalOverall), 0), 100),
          communicationClarity: isAllZero
            ? 0
            : Math.min(Math.max(Math.round(parsed.communicationClarity ?? finalOverall), 0), 100),
          answerStructure: isAllZero
            ? 0
            : Math.min(Math.max(Math.round(parsed.answerStructure ?? finalOverall), 0), 100),
          summary: isActuallyAllSkipped
            ? 'No answers were submitted during this session. Every question was skipped, resulting in an overall score of 0%.'
            : isAllZero
            ? 'All submitted responses scored 0% because they were gibberish or did not address the interview questions asked.'
            : parsed.summary || 'Session evaluated based on submitted answers.',
          topStrengths:
            Array.isArray(parsed.topStrengths) && !isAllZero
              ? parsed.topStrengths
              : isActuallyAllSkipped
              ? ['Session completed and questions reviewed']
              : ['Attempted responses captured for review'],
          keyImprovements: Array.isArray(parsed.keyImprovements)
            ? parsed.keyImprovements
            : ['Provide relevant, structured answers addressing each question directly'],
          questionFeedback: sanitizedFeedback,
        },
      };
    }
    throw new Error('Scorecard JSON structure mismatch from Gemini.');
  } catch (error: any) {
    console.error('[PrepPulse AI] Gemini evaluation error:', error);
    throw new Error(formatGeminiErrorMessage(error, roleName));
  }
}

export async function analyzeResumeWithGemini(
  resume: ResumePayload,
  targetRole?: string
): Promise<ResumeReviewReport> {
  await syncGeminiApiKey();

  if (!isGeminiConfigured()) {
    throw new Error(
      'Gemini API key is not configured. Please set EXPO_PUBLIC_GEMINI_API_KEY in your .env file.'
    );
  }

  const roleTitle = targetRole?.trim() || 'Software Engineer';

  const resumeTextPrompt = resume.text?.trim()
    ? `\nCANDIDATE RESUME TEXT:\n"""\n${resume.text.trim()}\n"""\n`
    : '';

  const prompt = `You are a Principal Tech Bar Raiser, Silicon Valley Recruiter, and Senior Hiring Director.
Perform a thorough, expert-level audit of the candidate's resume for the role: "${roleTitle}".

EVALUATION RUBRIC:
1. READINESS SCORE (0 - 100):
   - 90-100: Exceptional top 5% resume. Dense with quantifiable business metrics, clear STAR achievements, clean hierarchy.
   - 75-89: Competitive candidate. Solid technical scope, but has minor gaps in metrics or scope clarity.
   - 60-74: Foundational. Too many passive task descriptions ("responsible for...", "assisted in...") without clear outcomes or technical rationale.
   - <60: Needs overhaul. Lacks key technologies, missing metrics, or unclear contribution.
2. VERDICT: A 2-sentence executive summary verdict on their hireability, core impression, and immediate focus areas.
3. STRENGTHS: 2 to 3 specific bullet points highlighting what makes this candidate stand out.
4. CRITICAL GAPS: 2 to 4 high-priority flaws or missing components (e.g. missing quantitative metrics, vague system design details, missing architectural trade-offs, lack of role-specific keywords).
5. BULLET REWRITES: 2 to 3 concrete before/after bullet rewrites:
   - "before": The original weak/average bullet or typical generic phrasing found in the resume.
   - "after": The high-impact, STAR-aligned rewrite with clear metrics, action verbs, and business outcome.
   - "reason": Why this rewrite is significantly more compelling to engineering hiring managers.
6. ATS KEYWORDS: 6 to 10 crucial keywords, technologies, libraries, and tools the candidate should ensure are in their resume for "${roleTitle}".
${resumeTextPrompt}
Return strictly valid JSON with no markdown formatting or extra text.

JSON FORMAT:
{
  "readinessScore": number,
  "verdict": "string",
  "targetRole": "${roleTitle}",
  "strengths": ["string", "string"],
  "criticalGaps": ["string", "string"],
  "bulletRewrites": [
    {
      "before": "string",
      "after": "string",
      "reason": "string"
    }
  ],
  "atsKeywords": ["string", "string"]
}`;

  const genAI = new GoogleGenerativeAI(getGeminiApiKey());
  let lastError: any = null;

  const contentParts: any[] = [];
  if (resume.base64) {
    contentParts.push({
      inlineData: {
        data: resume.base64,
        mimeType: 'application/pdf',
      },
    });
  }
  contentParts.push(prompt);

  for (const modelName of CANDIDATE_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(contentParts);
      const rawText = result.response.text();
      if (rawText && rawText.trim().length > 0) {
        const cleaned = cleanJsonResponse(rawText);
        const parsed = JSON.parse(cleaned);
        if (parsed && typeof parsed.readinessScore === 'number') {
          return {
            readinessScore: Math.min(Math.max(Math.round(parsed.readinessScore), 0), 100),
            verdict: parsed.verdict || 'Resume analysis completed.',
            targetRole: parsed.targetRole || roleTitle,
            strengths: Array.isArray(parsed.strengths) ? parsed.strengths : ['Solid foundational experience'],
            criticalGaps: Array.isArray(parsed.criticalGaps) ? parsed.criticalGaps : ['Include more quantified impact metrics'],
            bulletRewrites: Array.isArray(parsed.bulletRewrites)
              ? parsed.bulletRewrites.map((b: any) => ({
                  before: b.before || 'Generic task description',
                  after: b.after || 'Engineered impact-driven solution achieving measurable outcomes',
                  reason: b.reason || 'Highlights specific impact and ownership.',
                }))
              : [],
            atsKeywords: Array.isArray(parsed.atsKeywords) ? parsed.atsKeywords : [],
          };
        }
      }
    } catch (err: any) {
      lastError = err;
      console.warn(`[PrepPulse AI] Resume analysis on ${modelName} unavailable, trying fallback:`, err.message);
    }
  }

  throw new Error(
    formatGeminiErrorMessage(
      lastError || new Error('Failed to analyze resume with Gemini AI.'),
      roleTitle
    )
  );
}
