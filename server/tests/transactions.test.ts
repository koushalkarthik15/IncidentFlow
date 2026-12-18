import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import { expect, it } from 'vitest';
import { verifyTransactions } from '../src/transactions.js';

it('commits two writes and leaves zero partial writes on abort', async () => {
  const replica = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  const connection = mongoose.createConnection();
  try {
    await connection.openUri(replica.getUri('isolated_test'));
    const db = connection.db!;
    const hello = await db.admin().command({ hello: 1 });
    expect(hello.setName).toBeTruthy();
    expect(hello.isWritablePrimary).toBe(true);
    const records = db.collection('incidentflow_verification');
    await records.insertOne({ run: 'unrelated' });
    expect(await verifyTransactions(connection)).toEqual({ committed: 2, partial: 0 });
    expect(await records.countDocuments()).toBe(1);
    expect(await records.countDocuments({ run: 'unrelated' })).toBe(1);
  } finally {
    try { await connection.close(); } finally { await replica.stop(); }
  }
}, 180000);
