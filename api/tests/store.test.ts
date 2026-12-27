import { afterEach, describe, expect, it, vi } from 'vitest';

describe('store configuration', () => {
  afterEach(() => {
    vi.doUnmock('../src/store/mongo');
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('starts with an in-memory store when Mongo mode has no URI', async () => {
    vi.stubEnv('DB_MODE', 'mongo');
    vi.stubEnv('MONGODB_URI', '');
    vi.resetModules();

    const { getStore, MemoryStore } = await import('../src/store');

    await expect(getStore()).resolves.toBeInstanceOf(MemoryStore);
  });

  it('falls back to memory with a warning when Mongo cannot connect', async () => {
    vi.stubEnv('DB_MODE', 'mongo');
    vi.stubEnv('MONGODB_URI', 'mongodb://unavailable.example/krikbuzz');
    vi.resetModules();
    vi.doMock('../src/store/mongo', () => ({
      MongoStore: class {
        async init() {
          throw new Error('test connection failure');
        }
      },
    }));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const { getStore, MemoryStore } = await import('../src/store');

    await expect(getStore()).resolves.toBeInstanceOf(MemoryStore);
    expect(warn).toHaveBeenCalledWith(
      '[krikbuzz] mongo connect failed, using in-memory store:',
      'test connection failure',
    );
  });
});
