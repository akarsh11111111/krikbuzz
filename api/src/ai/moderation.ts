import { generateJson } from './gemini';

/** Fast pre-filter: overtly abusive phrases are rejected without an LLM call. */
const BLOCKED_PATTERNS: RegExp[] = [
  /\bidiot\b/i,
  /\bmoron\b/i,
  /\bimbecile\b/i,
  /\bstupid\b/i,
  /\bscum\b/i,
  /\btrash\s+human\b/i,
  /\bkill\s+your\s*self\b/i,
  /\bhate\s+you\b/i,
  /\bshut\s+up\b/i,
  /\bgo\s+die\b/i,
  /\bworthless\b/i,
  /\bcurse\s+your\b/i,
];

const LEET_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  '$': 's',
};

export interface ModerationResult {
  allowed: boolean;
  reason?: string;
}

function normalizedForms(text: string): string[] {
  const normalized = text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[013457@$]/g, (character) => LEET_MAP[character] ?? character)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const spacedLetters = normalized
    .split(' ')
    .filter((token) => token.length === 1)
    .join('');
  return [normalized, normalized.replace(/\s/g, ''), spacedLetters];
}

export function prefilter(text: string): ModerationResult {
  for (const form of normalizedForms(text)) {
    for (const pattern of BLOCKED_PATTERNS) {
      if (pattern.test(form)) return { allowed: false, reason: 'Abusive or harassing language detected' };
    }
  }
  return { allowed: true };
}

/**
 * Two-stage moderation: deterministic profanity/slur pre-filter, then an LLM
 * toxicity classifier. If the LLM is unconfigured or fails, the normalized
 * deterministic pre-filter remains the fallback so normal chat stays available.
 */
export async function moderateMessage(text: string): Promise<ModerationResult> {
  const pre = prefilter(text);
  if (!pre.allowed) return pre;

  const result = await generateJson<{ allowed?: boolean; toxic?: boolean; reason?: string }>({
    prompt: `Classify this cricket fan chat message for toxicity:\n${JSON.stringify({ message: text })}`,
    systemInstruction:
      'You are a strict chat moderation classifier for a family-friendly live cricket broadcast. Reject abuse, hate, harassment, threats, sexual content and spam. Reply as JSON: {"allowed": boolean, "reason": string}. Do not reject normal banter, team rivalry or excitement.',
    temperature: 0,
    timeoutMs: 8000,
  });

  if (!result) return { allowed: true };
  const toxic = result.allowed === false || result.toxic === true;
  if (toxic) return { allowed: false, reason: result.reason?.slice(0, 160) || 'Message blocked by moderation' };
  return { allowed: true };
}
