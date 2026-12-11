export type EmergencyDetection =
  | { level: 'none' }
  | { level: 'confirm'; reason: string }
  | { level: 'critical'; reason: string };

export type EmergencyStopDetection = { isStop: boolean; reason?: string };

const CONTEXT_ONLY = /\b(hypothetical|hypothetically|example|examples|for a friend|friend(?:'s)? situation|what (?:if|would)|how (?:do|can) i|guide|tips|lesson|training|past|used to|was following|not in danger|safe now|do not (?:alert|activate)|don't (?:alert|activate))\b/i;
const CRITICAL = [
  /\b(?:someone|he|she|they) (?:is |are )?(?:following|chasing|attacking|threatening) me\b/i,
  /\b(?:i(?:'m| am) )?(?:being )?(?:attacked|assaulted|followed|abducted|kidnapped)\b/i,
  /\b(?:please )?(?:call|activate|trigger|send)(?: an)? (?:sos|emergency|help)\b/i,
  /\b(?:call the )?(?:police|emergency services)\b/i,
  /\b(?:i(?:'m| am) )?(?:(?:in )?(?:immediate|serious|real) )?danger\b/i,
  /\b(?:help me|i need help|need help)\b/i,
];
const CONCERN = /\b(?:i feel unsafe|i(?:'m| am) scared|someone is watching me|i don't feel safe|unsafe right now|worried someone (?:is )?following)\b/i;

/**
 * A deliberately conservative, local-only first pass. It never calls an AI
 * service and avoids escalating educational, historical, or explicitly
 * cancelled statements. A critical result still receives a visible countdown.
 */
export function detectEmergencyIntent(text: string): EmergencyDetection {
  const normalized = text.trim().replace(/\s+/g, ' ');
  if (!normalized || CONTEXT_ONLY.test(normalized)) return { level: 'none' };

  const match = CRITICAL.find((pattern) => pattern.test(normalized));
  if (match) return { level: 'critical', reason: 'Immediate-danger language detected' };
  if (CONCERN.test(normalized)) return { level: 'confirm', reason: 'Safety concern detected' };

  return { level: 'none' };
}

/** Detect only explicit, first-person stop/resolution requests. */
export function detectEmergencyStopIntent(text: string): EmergencyStopDetection {
  const normalized = text.trim().replace(/\s+/g, ' ');
  if (!normalized || /\b(?:don't|do not|never|someone said|they said|quote|hypothetical|example)\b/i.test(normalized)) {
    return { isStop: false };
  }
  const explicitStop = /\b(?:stop|cancel|deactivate|disable)\s+(?:the\s+)?(?:emergency|emergency alert|sos|alert)\b/i.test(normalized);
  const safeResolution = /\b(?:i(?:'m| am)\s+safe(?:\s+now)?|everything\s+is\s+(?:okay|ok|fine)\s+now|emergency\s+(?:is\s+)?resolved)\b/i.test(normalized);
  return explicitStop || safeResolution
    ? { isStop: true, reason: 'Explicit emergency resolution request detected' }
    : { isStop: false };
}
