import { randomUUID } from 'node:crypto';
import type { Connection } from 'mongoose';

export async function verifyTransactions(connection: Connection) {
  const db = connection.db;
  if (!db) throw new Error('Database unavailable');
  const hello = await db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid') throw new Error('Unsupported topology');

  const run = randomUUID();
  const checks = db.collection<{ run: string; step: number }>('incidentflow_verification');
  const session = await connection.startSession();
  const rollback = new Error('Intentional rollback');
  async function writePair(offset: number) {
    await checks.insertOne({ run, step: offset }, { session });
    await checks.insertOne({ run, step: offset + 1 }, { session });
  }
  try {
    await session.withTransaction(async () => { await writePair(1); });
    const committed = await checks.countDocuments({ run, step: { $in: [1, 2] } });
    if (committed !== 2) throw new Error('Commit failed');
    try {
      await session.withTransaction(async () => {
        await writePair(3);
        throw rollback;
      });
      throw new Error('Expected abort');
    } catch (error) {
      if (error !== rollback) throw error;
    }
    const partial = await checks.countDocuments({ run, step: { $gte: 3 } });
    if (partial !== 0) throw new Error('Rollback failed');
    return { committed, partial };
  } finally {
    try {
      await checks.deleteMany({ run });
      if (await checks.countDocuments({ run })) throw new Error('Cleanup failed');
    } finally {
      await session.endSession();
    }
  }
}
