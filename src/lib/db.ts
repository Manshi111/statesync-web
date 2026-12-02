import Dexie, { Table } from 'dexie';
import { SyncEnvelope, StateSnapshot } from '@/types/statesync';
import { Operation } from 'fast-json-patch';

export interface OutboxMutation {
  id?: number;
  sessionId: string;
  baseVersion: number;
  targetVersion: number;
  patch: Operation[];
  fullState: SyncEnvelope;
  timestamp: number;
}

class StateSyncDatabase extends Dexie {
  envelopes!: Table<SyncEnvelope, string>;
  snapshots!: Table<StateSnapshot, number>;
  outbox!: Table<OutboxMutation, number>;

  constructor() {
    super('StateSyncWebDB');
    this.version(1).stores({
      envelopes: 'sessionId, version, updatedAt, deviceId',
      snapshots: '++id, sessionId, version, timestamp',
      outbox: '++id, sessionId, timestamp',
    });
  }
}

export const localDB = new StateSyncDatabase();