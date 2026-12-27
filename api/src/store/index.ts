import { config } from '../config';
import type { Store } from './types';
import { MemoryStore } from './memory';

let instance: Store | null = null;

export async function getStore(): Promise<Store> {
  if (instance) return instance;
  if (config.dbMode === 'mongo') {
    if (!config.mongoUri) {
      throw new Error('DB_MODE=mongo requires MONGODB_URI; refusing to start with volatile memory storage');
    }
    const { MongoStore } = await import('./mongo');
    const store = new MongoStore();
    await store.init();
    instance = store;
    return store;
  }

  const store = new MemoryStore();
  await store.init();
  instance = store;
  return store;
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
