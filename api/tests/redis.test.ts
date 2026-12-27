import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const transaction = {
    zremrangebyscore: vi.fn(),
    zadd: vi.fn(),
    zcard: vi.fn(),
    pexpire: vi.fn(),
    exec: vi.fn(),
  };
  transaction.zremrangebyscore.mockReturnValue(transaction);
  transaction.zadd.mockReturnValue(transaction);
  transaction.zcard.mockReturnValue(transaction);
  transaction.pexpire.mockReturnValue(transaction);

  return {
    transaction,
    upstash: { multi: vi.fn(() => transaction) },
  };
});

vi.mock('../src/upstash', () => ({ upstash: mocks.upstash }));

import { redis } from '../src/redis';

describe('Upstash REST chat rate limit fallback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses an atomic sliding window and blocks requests above the limit', async () => {
    mocks.transaction.exec.mockResolvedValue([0, 1, 6, 1]);

    await expect(redis.rateLimit('chat:match:user', 5, 10_000)).resolves.toBe(false);

    expect(mocks.upstash.multi).toHaveBeenCalledOnce();
    expect(mocks.transaction.zremrangebyscore).toHaveBeenCalledWith(
      'rl:chat:match:user',
      0,
      expect.any(Number),
    );
    expect(mocks.transaction.zadd).toHaveBeenCalledWith(
      'rl:chat:match:user',
      expect.objectContaining({ score: expect.any(Number), member: expect.any(String) }),
    );
    expect(mocks.transaction.zcard).toHaveBeenCalledWith('rl:chat:match:user');
    expect(mocks.transaction.pexpire).toHaveBeenCalledWith('rl:chat:match:user', 10_000);
  });

  it('allows requests within the configured sliding window limit', async () => {
    mocks.transaction.exec.mockResolvedValue([0, 1, 5, 1]);

    await expect(redis.rateLimit('chat:match:user', 5, 10_000)).resolves.toBe(true);
  });
});
