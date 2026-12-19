import { URL } from 'node:url';
import { connect, disconnect } from '../server/dist/db.js';
import { initializeReview } from '../server/dist/scripts/review-workspace.js';

try {
  const { REVIEW_URI, REVIEW_PASSWORD, REVIEW_HOST } = process.env;
  const target = new URL(REVIEW_URI);
  if (target.protocol !== 'mongodb+srv:' || !target.hostname.endsWith('.mongodb.net') ||
      target.hostname !== REVIEW_HOST || target.pathname !== '/incidentflow_review' ||
      !REVIEW_PASSWORD || !/^[a-f0-9]{48,96}$/i.test(REVIEW_PASSWORD)) {
    throw new Error('Invalid review settings');
  }
  const db = await connect(REVIEW_URI);
  await initializeReview(db.connection, REVIEW_PASSWORD);
  console.log('Review workspace ready. Sign in as member1@incidentflow.example.');
} catch {
  console.error('Setup stopped. Check the empty review database, settings, access list and permissions.');
  process.exitCode = 1;
} finally {
  await disconnect();
}
