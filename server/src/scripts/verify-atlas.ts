import '../config.js';
import mongoose from 'mongoose';
import { verifyTransactions } from '../transactions.js';

async function main() {
  const uri = process.env.ATLAS_VERIFY_URI;
  if (!uri) {
    console.info('Skipped Atlas verification. Set ATLAS_VERIFY_URI to opt in.');
    return;
  }
  const target = new URL(uri);
  if (target.protocol !== 'mongodb+srv:' || !target.hostname.endsWith('.mongodb.net')) {
    throw new Error('Invalid Atlas host');
  }
  const connection = mongoose.createConnection();
  try {
    await connection.openUri(uri, {
      dbName: 'incidentflow_verify', serverSelectionTimeoutMS: 10000,
    });
    if (connection.db?.databaseName !== 'incidentflow_verify') {
      throw new Error('Unexpected verification database');
    }
    const result = await verifyTransactions(connection);
    console.info('Atlas verification passed. Temporary records removed.', result);
  } finally {
    await connection.close();
  }
}

main().catch(() => {
  console.error('Atlas verification failed. Check connectivity, permissions and verification records.');
  process.exitCode = 1;
});
