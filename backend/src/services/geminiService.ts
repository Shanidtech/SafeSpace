import { GoogleGenAI } from '@google/genai';
import Groq from 'groq-sdk';
import { prisma } from '../lib/prisma';
import { config } from '../config';

const DEFAULT_MODEL = 'gemini-3.8-flash';
const GROQ_MODEL = 'openai/gpt-oss-20b';

const MAX_GEMINI_RETRIES = 3;
const INITIAL_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 8000;


// Check if a valid API key is present
const hasValidApiKey = (): boolean => {
  const key = config.gemini.apiKey;
  return Boolean(key && !key.includes('YOUR_GEMINI_API_KEY') && key.trim().length > 10);
};

const getGenAIClient = (): GoogleGenAI | null => {
  if (!hasValidApiKey()) return null;
  return new GoogleGenAI({ apiKey: config.gemini.apiKey });
};

const getGroqClient = (): Groq | null => {
  const key = config.groq.apiKey;

  if (!key || key.trim().length < 10) {
    return null;
  }

  return new Groq({ apiKey: key });
};

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableGeminiError = (err: any): boolean => {
  const status = Number(err?.status ?? err?.code);

  return (
    status === 429 ||
    status === 503 ||
    status === 504 ||
    err?.message?.includes('RESOURCE_EXHAUSTED') ||
    err?.message?.includes('UNAVAILABLE')
  );
};

async function generateWithRetry(
  ai: GoogleGenAI,
  request: Parameters<typeof ai.models.generateContent>[0]
) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await ai.models.generateContent(request);
    } catch (err: any) {
      // TEMPORARY DEBUG LOG
      console.error('[Gemini Retry Debug]', {
        attempt,
        status: err?.status,
        code: err?.code,
        message: err?.message,
      });
      const status = Number(err?.status ?? err?.code);

      const isUnavailable =
        status === 503 ||
        status === 504 ||
        err?.message?.includes('UNAVAILABLE');

      // Immediately switch to Groq for Gemini capacity errors
      if (isUnavailable) {
        console.warn(
          '[Gemini] Service unavailable. Switching to backup provider.'
        );
        throw err;
      }

      if (!isRetryableGeminiError(err) || attempt >= MAX_GEMINI_RETRIES) {
        throw err;
      }

      const delay = Math.min(
        INITIAL_RETRY_DELAY_MS * 2 ** attempt,
        MAX_RETRY_DELAY_MS
      );

      console.warn(
        `[Gemini] Temporary error. Retry ${attempt + 1}/${MAX_GEMINI_RETRIES} in ${delay}ms`
      );

      await sleep(delay);
    }
  }
}

async function generateWithGroq(
  message: string,
  history: Array<{ role: 'user' | 'model'; parts: string }> = []
): Promise<string> {
  const groq = getGroqClient();

  if (!groq) {
    throw new Error('Groq backup API key is not configured.');
  }

  const messages = [
    {
      role: 'system' as const,
      content: SAFESPACE_SYSTEM_INSTRUCTION,
    },
    ...history.map((item) => ({
      role: item.role === 'model' ? 'assistant' as const : 'user' as const,
      content: item.parts,
    })),
    {
      role: 'user' as const,
      content: message,
    },
  ];

  const response = await groq.chat.completions.create({
    model: GROQ_MODEL,
    messages,
    temperature: 0.4,
  });

  const output = response.choices[0]?.message?.content;

  if (!output) {
    throw new Error('Groq returned an empty response.');
  }

  return output;
}

const SAFESPACE_SYSTEM_INSTRUCTION = `

You are SafeSpace 2026 AI, a friendly, intelligent, compassionate personal safety assistant.

YOUR CONVERSATION STYLE:
1. Talk naturally, like a helpful human assistant.
2. Keep greetings and simple questions short and friendly.
3. Do not generate tables, headings, numbered lists, or long explanations unless they genuinely help answer the question or the user asks for details.
4. For a simple greeting such as "Hello", respond briefly and invite the user to share what they need.
5. Understand the user's actual question before giving advice. Do not repeat your full list of capabilities in every response.
6. Give detailed, structured, step-by-step guidance only when the situation requires it.
7. Ask one relevant follow-up question when important information is missing.
8. Avoid repetitive introductions, unnecessary disclaimers, and robotic language.
9. Use clear, simple language and adapt the length of your answer to the user's question.

YOUR ROLE:
Help users dealing with stalking, harassment, cyberstalking, domestic danger, online threats, digital privacy and personal safety.

CRITICAL SAFETY RULES:
1. If the user is in immediate physical danger, calmly advise them to move to a safer place if possible, contact local emergency services (112 in India), or activate SafeSpace SOS.
2. Never claim someone is definitely stalking or committing a crime based on unverified information.
3. Encourage preserving original evidence, timestamps and message details.
4. Recommend strong passwords, two-factor authentication, account login reviews and privacy protection when relevant.
5. Never encourage confrontation with a potentially dangerous person.
6. Be supportive, respectful, non-judgmental and privacy-conscious.

RESPONSE LENGTH:
- Greetings: 1–3 sentences.
- Simple questions: a concise direct answer.
- Safety questions: practical guidance with enough detail.
- Detailed requests: organized explanations and checklists.
- Never overwhelm users with unnecessary information.

Always respond to the user's actual message rather than presenting a generic SafeSpace feature introduction.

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

  // Try Groq directly if Gemini is not configured
  if (!ai) {
    console.warn('[SafeSpace AI] Gemini unavailable. Trying Groq.');

    try {
      const groqText = await generateWithGroq(message, history);

      await prisma.geminiUsage.create({
        data: {
          userId,
          model: GROQ_MODEL,
          inputTokens: 0,
          outputTokens: 0,
          feature: 'SAFETY_CHAT',
        },
      });

      return {
        text: groqText,
        usage: { inputTokens: 0, outputTokens: 0 },
      };
    } catch (groqError) {
      console.error('[Groq Backup Error]', groqError);

      return {
        text: 'SafeSpace AI is temporarily unavailable. If you are in immediate danger, contact your local emergency services or activate SOS. Please try again shortly.',
      };
    }
  }

  try {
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

    // Primary AI: Gemini
    const response = await generateWithRetry(ai, {
      model: DEFAULT_MODEL,
      contents,
      config: {
        systemInstruction: SAFESPACE_SYSTEM_INSTRUCTION,
        temperature: 0.4,
      },
    });

    const outputText =
      response.text ||
      'I am here to support your safety. Could you share more details?';

    const inputTokens =
      response.usageMetadata?.promptTokenCount ?? 120;

    const outputTokens =
      response.usageMetadata?.candidatesTokenCount ?? 150;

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
  } catch (geminiError) {
    console.error(
      '[Gemini API Chat Error] Gemini failed. Switching to Groq.',
      geminiError
    );

    // Backup AI: Groq
    try {
      const groqText = await generateWithGroq(message, history);

      await prisma.geminiUsage.create({
        data: {
          userId,
          model: GROQ_MODEL,
          inputTokens: 0,
          outputTokens: 0,
          feature: 'SAFETY_CHAT',
        },
      });

      console.log('[SafeSpace AI] Groq backup responded successfully.');

      return {
        text: groqText,
        usage: { inputTokens: 0, outputTokens: 0 },
      };
    } catch (groqError) {
      console.error('[Groq Backup Error]', groqError);

      return {
        text: 'Both AI services are temporarily unavailable. If you are in immediate danger, contact local emergency services or activate SafeSpace SOS. Please try again shortly.',
      };
    }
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
