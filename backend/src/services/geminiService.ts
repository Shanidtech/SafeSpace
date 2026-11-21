import { GoogleGenAI } from '@google/genai';
import { prisma } from '../lib/prisma';
import { config } from '../config';

const DEFAULT_MODEL = 'gemini-3.8-flash';

// Check if a valid API key is present
const hasValidApiKey = (): boolean => {
  const key = config.gemini.apiKey;
  return Boolean(key && !key.includes('YOUR_GEMINI_API_KEY') && key.trim().length > 10);
};

const getGenAIClient = (): GoogleGenAI | null => {
  if (!hasValidApiKey()) return null;
  return new GoogleGenAI({ apiKey: config.gemini.apiKey });
};

const SAFESPACE_SYSTEM_INSTRUCTION = `
You are SafeSpace 2026 AI — a supportive, compassionate personal safety assistant specialized in helping people dealing with stalking, harassment, cyberstalking, domestic danger, and digital privacy threats.

CRITICAL SAFETY PROTOCOLS:
1. If the user is in immediate physical danger, instruct them firmly and calmly to call their local emergency services (e.g., 911, 999, 112) or activate SafeSpace One-Tap Emergency SOS immediately.
2. NEVER claim legal certainty that someone is committing a crime or "is definitely stalking" based on unverified evidence. Use objective, balanced phrases like "This shows potential indicators of..." or "This behavior may represent unwanted contact."
3. Provide practical, step-by-step personal safety advice: preserving original digital evidence without altering timestamps, securing two-factor authentication, checking account login history, adjusting privacy settings, and creating documented timelines.
4. Maintain a calm, validating, non-judgmental tone.
`.trim();

/**
 * Multi-turn or single-turn safety chat with context retention
 */
export async function runSafetyChat(
  userId: string,
  message: string,
  history: Array<{ role: 'user' | 'model'; parts: string }> = []
): Promise<{
  text: string;
  usage?: { inputTokens: number; outputTokens: number };
}> {
  const ai = getGenAIClient();
  if (!ai) {
    return {
      text: "SafeSpace AI is awaiting API key configuration. Please ensure GEMINI_API_KEY is configured in your deployment environment to enable AI conversational assistance.",
    };
  }

  try {
    // Format conversation contents
    const contents = [
      ...history.map((h) => ({
        role: h.role === 'model' ? 'model' : 'user',
        parts: [{ text: h.parts }],
      })),
      {
        role: 'user',
        parts: [{ text: message }],
      },
    ];

    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents,
      config: {
        systemInstruction: SAFESPACE_SYSTEM_INSTRUCTION,
        temperature: 0.4,
      },
    });

    const outputText = response.text || 'I am here to support your safety. Could you share more details?';
    const inputTokens = response.usageMetadata?.promptTokenCount ?? 120;
    const outputTokens = response.usageMetadata?.candidatesTokenCount ?? 150;

    // Track usage in database
    await prisma.geminiUsage.create({
      data: {
        userId,
        model: DEFAULT_MODEL,
        inputTokens,
        outputTokens,
        feature: 'SAFETY_CHAT',
      },
    });

    return {
      text: outputText,
      usage: { inputTokens, outputTokens },
    };
  } catch (err: any) {
    console.error('[Gemini API Chat Error]', err);
    if (err.status === 429 || err.message?.includes('RESOURCE_EXHAUSTED')) {
      throw new Error('QUOTA_EXCEEDED: Gemini AI capacity is currently limited. Please retry in a few moments.');
    }
    throw new Error(err.message || 'Gemini AI communication failure');
  }
}

/**
 * Evaluates suspicious or threatening messages
 */
export async function analyzeSuspiciousMessage(
  userId: string,
  content: string,
  context?: string
): Promise<{
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  indicators: string[];
  recommendedActions: string[];
  explanation: string;
}> {
  const ai = getGenAIClient();
  if (!ai) {
    return {
      riskLevel: 'MEDIUM',
      indicators: ['AI service pending configuration'],
      recommendedActions: ['Preserve screenshots and original message headers', 'Do not reply if feeling threatened'],
      explanation: 'Automated analysis is awaiting active GEMINI_API_KEY configuration.',
    };
  }

  try {
    const prompt = `
Analyze the following potentially suspicious or harassing communication for threat indicators:
Message: "${content}"
Context provided by recipient: "${context || 'None'}"

Evaluate and respond strictly in JSON with this structure:
{
  "riskLevel": "LOW" | "MEDIUM" | "HIGH",
  "indicators": ["string", "string"],
  "recommendedActions": ["string", "string"],
  "explanation": "string"
}
Do NOT state with certainty that a crime has occurred. Provide cautious, practical safety guidance.
`.trim();

    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const parsed = JSON.parse(response.text || '{}');

    // Track usage
    await prisma.geminiUsage.create({
      data: {
        userId,
        model: DEFAULT_MODEL,
        inputTokens: response.usageMetadata?.promptTokenCount ?? 100,
        outputTokens: response.usageMetadata?.candidatesTokenCount ?? 120,
        feature: 'MESSAGE_ANALYSIS',
      },
    });

    return {
      riskLevel: parsed.riskLevel || 'MEDIUM',
      indicators: parsed.indicators || ['Unsolicited or ambiguous contact pattern'],
      recommendedActions: parsed.recommendedActions || ['Document time and sender', 'Avoid engaging directly'],
      explanation: parsed.explanation || 'Message analyzed for communication pattern anomalies.',
    };
  } catch (err: any) {
    console.error('[Gemini Message Analysis Error]', err);
    return {
      riskLevel: 'MEDIUM',
      indicators: ['Analysis could not complete via API'],
      recommendedActions: ['Do not click unknown links or share personal info', 'Document the communication'],
      explanation: 'Analysis could not be generated. Always treat suspicious messages with caution.',
    };
  }
}

/**
 * Analyzes suspicious links without visiting or fetching the destination URL
 */
export async function analyzeSuspiciousLink(
  userId: string,
  urlStr: string
): Promise<{
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'UNKNOWN';
  indicators: string[];
  recommendations: string[];
  disclaimer: string;
}> {
  const ai = getGenAIClient();
  const mandatoryDisclaimer =
    'SafeSpace AI performs structural and heuristic pattern analysis only. An AI cannot guarantee that any link is completely safe. Never enter sensitive credentials or passwords on unexpected pages.';

  if (!ai) {
    return {
      riskLevel: 'UNKNOWN',
      indicators: ['Service awaiting GEMINI_API_KEY'],
      recommendations: ['Do not open the link', 'Inspect sender authenticity through another channel'],
      disclaimer: mandatoryDisclaimer,
    };
  }

  try {
    const prompt = `
Perform a static structural risk inspection on this URL without executing or fetching it:
URL: "${urlStr}"

Inspect for:
1. Typosquatting / homoglyph domain impersonation
2. Obfuscated IP addresses or excessive URL-encoding
3. Unorthodox Top-Level Domains (TLDs) frequently associated with phishing
4. Misleading subdomains

Respond strictly in JSON format:
{
  "riskLevel": "LOW" | "MEDIUM" | "HIGH" | "UNKNOWN",
  "indicators": ["string", "string"],
  "recommendations": ["string", "string"]
}
`.trim();

    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });

    const parsed = JSON.parse(response.text || '{}');

    await prisma.geminiUsage.create({
      data: {
        userId,
        model: DEFAULT_MODEL,
        inputTokens: response.usageMetadata?.promptTokenCount ?? 80,
        outputTokens: response.usageMetadata?.candidatesTokenCount ?? 100,
        feature: 'LINK_ANALYSIS',
      },
    });

    return {
      riskLevel: parsed.riskLevel || 'UNKNOWN',
      indicators: parsed.indicators || ['Unverified external URL structure'],
      recommendations: parsed.recommendations || ['Do not input login credentials', 'Verify sender identity independently'],
      disclaimer: mandatoryDisclaimer,
    };
  } catch (err) {
    return {
      riskLevel: 'UNKNOWN',
      indicators: ['Unable to inspect URL heuristics via AI'],
      recommendations: ['Avoid navigating to unverified links'],
      disclaimer: mandatoryDisclaimer,
    };
  }
}
