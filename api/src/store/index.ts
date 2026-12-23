import { config } from '../config';
import type { Store } from './types';
import { MemoryStore } from './memory';

let instance: Store | null = null;

export async function getStore(): Promise<Store> {
  if (instance) return instance;
  if (config.dbMode === 'mongo' && config.mongoUri) {
    const { MongoStore } = await import('./mongo');
    instance = new MongoStore();
  } else {
    instance = new MemoryStore();
  }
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
