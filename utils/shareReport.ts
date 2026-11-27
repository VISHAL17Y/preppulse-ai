import { Share, Platform } from 'react-native';
import { InterviewSession } from '../types/interview';
import { formatDate } from './formatting';

export async function shareInterviewReport(session: InterviewSession): Promise<void> {
  const { scorecard, config } = session;
  const roleName = config.customRole || config.role;

  const strengthsList = scorecard.topStrengths.map(s => `• ${s}`).join('\n');
  const improvementsList = scorecard.keyImprovements.map(i => `• ${i}`).join('\n');

  const message = `🎯 PrepPulse AI — Mock Interview Scorecard
────────────────────────────
👤 Role: ${roleName} (${config.experienceLevel})
📋 Type: ${config.interviewType} Interview
📅 Date: ${formatDate(session.createdAt)}

🏆 Overall Score: ${scorecard.overallScore}/100 (${scorecard.tier})
📊 Technical Accuracy: ${scorecard.technicalAccuracy}%
💬 Communication Clarity: ${scorecard.communicationClarity}%
🧱 Answer Structure: ${scorecard.answerStructure}%

💡 Summary:
${scorecard.summary}

✅ Key Strengths:
${strengthsList}

🚀 Growth Priorities:
${improvementsList}

PrepPulse AI — Powered by Google Gemini AI
Master your mobile & tech interviews with AI precision.`;

  try {
    await Share.share(
      {
        title: `PrepPulse AI Scorecard: ${roleName}`,
        message,
      },
      {
        dialogTitle: 'Share your Interview Report',
      }
    );
  } catch (error) {
    console.warn('[ShareReport] Failed to open share sheet:', error);
  }
}
