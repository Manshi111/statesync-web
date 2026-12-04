import Dexie, { Table } from 'dexie';
import { SyncEnvelope, StateSnapshot } from '../types/statesync';

export interface OutboxItem {
  id: string;
  envelope: SyncEnvelope;
  queuedAt: number;
  retryCount: number;
}

export class StateSyncDB extends Dexie {
  envelopes!: Table<SyncEnvelope, string>;
  snapshots!: Table<StateSnapshot, string>;
  outbox!: Table<OutboxItem, string>;

  constructor() {
    super('StateSyncAutonomousDB');
    this.version(1).stores({
      envelopes: 'id, sessionId, deviceId, timestamp',
      snapshots: 'sessionId, version, timestamp',
      outbox: 'id, queuedAt',
    });
  }
}

export const db = new StateSyncDB();