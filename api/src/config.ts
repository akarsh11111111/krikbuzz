import dotenv from 'dotenv';

dotenv.config();

function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function resolveDbMode(): 'mongo' | 'memory' {
  const explicit = (process.env.DB_MODE ?? '').toLowerCase();
  if (explicit === 'memory') return 'memory';
  if (explicit === 'mongo' || explicit === 'mongodb') return 'mongo';
  // Auto-detect: a Mongo URI means persistent mode, otherwise pure memory.
  return process.env.MONGODB_URI ? 'mongo' : 'memory';
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: num(process.env.PORT, 4000),
  dbMode: resolveDbMode(),
  mongoUri: process.env.MONGODB_URI ?? '',
  redisUrl: process.env.REDIS_URL ?? '',
  jwtSecret: process.env.JWT_SECRET ?? 'krikbuzz-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  adminEmail: (process.env.ADMIN_EMAIL ?? 'admin@krikbuzz.live').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD ?? 'Admin@123',
  adminName: process.env.ADMIN_NAME ?? 'Krikbuzz Admin',
  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
  geminiTimeoutMs: num(process.env.GEMINI_TIMEOUT_MS, 8000),
  simEnabled: (process.env.SIM_ENABLED ?? 'true') !== 'false',
  simIntervalMs: num(process.env.SIM_INTERVAL_MS, 3000),
  demoMatchId: process.env.MATCH_ID ?? 'demo',
  // ── CricAPI (cricketdata.org) live scores ────────────────────────────────
  cricapiKey: process.env.CRICAPI_KEY ?? '',
  cricapiBaseUrl: process.env.CRICAPI_BASE_URL ?? 'https://api.cricapi.com/v1',
  cricapiTimeoutMs: num(process.env.CRICAPI_TIMEOUT_MS, 6000),
  cricapiPollMs: num(process.env.CRICAPI_POLL_MS, 90_000),
  cricapiDailyLimit: num(process.env.CRICAPI_DAILY_LIMIT, 100),
  // Stop before the hard limit so the demo match never loses its feed.
  cricapiBuffer: num(process.env.CRICAPI_BUFFER, 5),
  isTest: process.env.NODE_ENV === 'test',
};

export type AppConfig = typeof config;
