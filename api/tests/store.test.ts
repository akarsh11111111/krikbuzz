import { afterEach, describe, expect, it, vi } from 'vitest';

describe('store configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('does not silently use volatile memory storage in Mongo mode without a URI', async () => {
    vi.stubEnv('DB_MODE', 'mongo');
    vi.stubEnv('MONGODB_URI', '');
    vi.resetModules();

    const { getStore } = await import('../src/store');

    await expect(getStore()).rejects.toThrow('DB_MODE=mongo requires MONGODB_URI');
  });
});
