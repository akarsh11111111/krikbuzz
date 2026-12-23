import { GoogleGenAI } from '@google/genai';
import { config } from '../config';

let client: GoogleGenAI | null = null;

export function aiEnabled(): boolean {
  return Boolean(config.geminiApiKey);
}

function getClient(): GoogleGenAI | null {
  if (!aiEnabled()) return null;
  if (!client) client = new GoogleGenAI({ apiKey: config.geminiApiKey });
  return client;
}

function extractText(response: unknown): string | null {
  const res = response as { text?: string; candidates?: { content?: { parts?: { text?: string }[] } }[] };
  if (typeof res.text === 'string' && res.text.trim()) return res.text.trim();
  const parts = res.candidates?.[0]?.content?.parts ?? [];
  const joined = parts.map((p) => p.text ?? '').join('').trim();
  return joined || null;
}

export async function generateText(input: {
  prompt: string;
  systemInstruction: string;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
}): Promise<string | null> {
  const ai = getClient();
  if (!ai) return null;
  const timeoutMs = input.timeoutMs ?? config.geminiTimeoutMs;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await ai.models.generateContent({
      model: config.geminiModel,
      contents: input.prompt,
      config: {
        systemInstruction: input.systemInstruction,
        temperature: input.temperature ?? 0.6,
        maxOutputTokens: input.maxOutputTokens ?? 220,
        abortSignal: controller.signal,
        httpOptions: { timeout: timeoutMs },
      },
    });
    return extractText(response);
  } catch (error) {
    console.warn('[gemini] text generation failed:', (error as Error).message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateJson<T>(input: {
  prompt: string;
  systemInstruction: string;
  temperature?: number;
  timeoutMs?: number;
}): Promise<T | null> {
  const ai = getClient();
  if (!ai) return null;
  const timeoutMs = input.timeoutMs ?? config.geminiTimeoutMs;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await ai.models.generateContent({
      model: config.geminiModel,
      contents: input.prompt,
      config: {
        systemInstruction: input.systemInstruction,
        temperature: input.temperature ?? 0.2,
        responseMimeType: 'application/json',
        maxOutputTokens: 600,
        abortSignal: controller.signal,
        httpOptions: { timeout: timeoutMs },
      },
    });
    const text = extractText(response);
    if (!text) return null;
    const cleaned = text.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    return JSON.parse(cleaned) as T;
  } catch (error) {
    console.warn('[gemini] JSON generation failed:', (error as Error).message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
