import { config } from '../config';
import type { Store } from './types';
import { MemoryStore } from './memory';

let instance: Store | null = null;

export async function getStore(): Promise<Store> {
  if (instance) return instance;
  if (config.dbMode === 'mongo' && config.mongoUri) {
    const { MongoStore } = await import('./mongo');
    instance = new MongoStore();
    try {
      await instance.init();
      return instance;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn('[krikbuzz] mongo connect failed, using in-memory store:', message);
      instance = null;
    }
  } else if (config.dbMode === 'mongo') {
    console.warn('[krikbuzz] DB_MODE=mongo but MONGODB_URI is not set; using in-memory store');
  }

  instance = new MemoryStore();
  await instance.init();
  return instance;
}

export function setStoreForTests(store: Store): void {
  instance = store;
}

export async function resetStoreForTests(): Promise<void> {
  if (instance) await instance.close();
  instance = null;
}

export type { Store } from './types';
export { MemoryStore } from './memory';
