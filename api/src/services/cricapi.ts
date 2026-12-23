import mongoose, { Schema } from 'mongoose';
import { config } from '../config';
import { QuotaGuard, type QuotaSnapshot } from './quota';

export interface LiveMatchSummary {
  id: string;
  name: string;
  status: string;
  source: 'cricapi';
  format: string;
  venue: string;
  teams: { name: string; code: string; flag: string; score: string; overs: string }[];
  score: string;
  overs: string;
  updatedAt: string;
}

interface CricApiScore {
  r?: number;
  w?: number;
  o?: number;
  inning?: string;
}

interface CricApiMatch {
  id?: string;
  name?: string;
  matchType?: string;
  status?: string;
  venue?: string;
  teams?: string[];
  teamInfo?: { name?: string; shortname?: string }[];
  score?: CricApiScore[];
  matchStarted?: boolean;
  matchEnded?: boolean;
}

export const quota = new QuotaGuard();

let cache: LiveMatchSummary[] = [];
let lastError: string | null = null;
let timer: NodeJS.Timeout | null = null;

/** ApiQuota document, written only when MongoDB is connected. */
const quotaSchema = new Schema(
  {
    provider: { type: String, required: true, unique: true },
    dateKey: { type: String, required: true },
    count: { type: Number, default: 0 },
    limit: { type: Number, default: 100 },
    fallbackActive: { type: Boolean, default: false },
    lastSyncedAt: { type: Date, default: null },
  },
  { versionKey: false },
);

type QuotaDoc = mongoose.Model<{
  provider: string;
  dateKey: string;
  count: number;
  limit: number;
  fallbackActive: boolean;
  lastSyncedAt: Date | null;
}>;

let quotaModel: QuotaDoc | null = null;

function quotaCollection(): QuotaDoc | null {
  if (mongoose.connection.readyState !== 1) return null;
  if (!quotaModel) {
    quotaModel = (mongoose.models.ApiQuota as QuotaDoc) ?? mongoose.model('ApiQuota', quotaSchema);
  }
  return quotaModel;
}

async function persistQuota(snapshot: QuotaSnapshot): Promise<void> {
  const model = quotaCollection();
  if (!model) return;
  try {
    await model.updateOne(
      { provider: 'cricapi' },
      {
        $set: {
          dateKey: quota.date,
          count: snapshot.used,
          limit: snapshot.limit,
          fallbackActive: snapshot.fallbackActive,
          lastSyncedAt: snapshot.lastSyncedAt ? new Date(snapshot.lastSyncedAt) : null,
        },
        $setOnInsert: { provider: 'cricapi' },
      },
      { upsert: true },
    );
  } catch {
    /* quota persistence is best effort */
  }
}

function teamCode(info: { shortname?: string; name?: string } | undefined, fallback: string): string {
  const raw = info?.shortname ?? info?.name ?? fallback;
  return raw.slice(0, 3).toUpperCase();
}

function scoreLine(entry: CricApiScore | undefined): { score: string; overs: string } {
  if (!entry || typeof entry.r !== 'number') return { score: '—', overs: '0.0' };
  return { score: `${entry.r}/${entry.w ?? 0}`, overs: String(entry.o ?? 0) };
}

export function toSummary(match: CricApiMatch, now = new Date()): LiveMatchSummary | null {
  const id = match.id ? `cricapi-${match.id}` : null;
  if (!id) return null;
  const names = match.teams?.length ? match.teams : ['Team A', 'Team B'];
  const scores = match.score ?? [];
  // The feed lists the latest innings first in most responses; pick by innings text.
  const live = scores[scores.length - 1];
  const teams = names.slice(0, 2).map((name, index) => {
    const info = match.teamInfo?.find((t) => t.name === name) ?? match.teamInfo?.[index];
    const line = scoreLine(scores.length === 2 ? scores[index === 0 ? 1 : 0] : scores[index]);
    return { name, code: teamCode(info, name), flag: '🏏', ...line };
  });
  return {
    id,
    name: match.name ?? `${names[0]} vs ${names[1]}`,
    status: match.matchEnded ? 'ended' : match.matchStarted === false ? 'upcoming' : 'live',
    source: 'cricapi',
    format: (match.matchType ?? 'T20').toUpperCase(),
    venue: match.venue ?? '—',
    teams,
    score: scoreLine(live).score,
    overs: scoreLine(live).overs,
    updatedAt: now.toISOString(),
  };
}

/**
 * One CricAPI poll. Any failure (no key, quota, network, provider error) turns
 * on the simulator fallback instead of throwing at the caller.
 */
export async function pollLiveMatches(fetchImpl: typeof fetch = fetch): Promise<LiveMatchSummary[]> {
  if (!config.cricapiKey) {
    quota.activateFallback('No CRICAPI_KEY configured');
    lastError = 'missing-key';
    return cache;
  }
  if (!quota.reserve()) return cache;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.cricapiTimeoutMs);
  try {
    const url = `${config.cricapiBaseUrl}/currentMatches?apikey=${encodeURIComponent(config.cricapiKey)}&offset=0`;
    const res = await fetchImpl(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as { status?: string; data?: CricApiMatch[]; info?: { hits?: number } };
    if (body.status === 'failure' || !Array.isArray(body.data)) {
      throw new Error('Provider returned a failure status');
    }
    const now = new Date();
    const live = body.data
      .filter((m) => m.matchStarted !== false)
      .map((m) => toSummary(m, now))
      .filter((m): m is LiveMatchSummary => m !== null)
      .slice(0, 20);
    cache = live;
    lastError = null;
    quota.clearFallback();
    quota.markSynced(now);
    await persistQuota(quota.snapshot());
    console.log(`[cricapi] synced ${live.length} live matches (${quota.usedCount}/${config.cricapiDailyLimit} today)`);
    return cache;
  } catch (error) {
    lastError = (error as Error).message;
    quota.activateFallback(`CricAPI error: ${lastError}`);
    await persistQuota(quota.snapshot());
    console.warn('[cricapi] poll failed, staying on simulator:', lastError);
    return cache;
  } finally {
    clearTimeout(timeout);
  }
}

export function liveMatches(): LiveMatchSummary[] {
  if (quota.snapshot().mode !== 'live_api') return [];
  return cache;
}

export function quotaSnapshot(): QuotaSnapshot & { lastError: string | null; matches: number } {
  return { ...quota.snapshot(), lastError, matches: cache.length };
}

export function startCricApiPoller(): void {
  if (timer) return;
  if (!config.cricapiKey) {
    quota.activateFallback('No CRICAPI_KEY configured');
    console.log('[cricapi] no key set — simulator only');
    return;
  }
  void pollLiveMatches();
  timer = setInterval(() => void pollLiveMatches(), Math.max(30_000, config.cricapiPollMs));
  timer.unref?.();
}

export function stopCricApiPoller(): void {
  if (timer) clearInterval(timer);
  timer = null;
}
