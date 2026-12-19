import { URL } from 'node:url';
import { connect, disconnect } from '../server/dist/db.js';
import { initializeReview } from '../server/dist/scripts/review-workspace.js';

let stage = 'configuration';
try {
  const { REVIEW_URI, REVIEW_PASSWORD, REVIEW_HOST } = process.env;
  const target = URL.parse(REVIEW_URI);
  const issues = [];
  if (!target || target.protocol !== 'mongodb+srv:' || !target.hostname.endsWith('.mongodb.net'))
    issues.push('REVIEW_URI must be an Atlas mongodb+srv URI.');
  if (target && target.hostname !== REVIEW_HOST)
    issues.push('REVIEW_HOST must exactly match the cluster hostname in REVIEW_URI.');
  if (target && target.pathname !== '/incidentflow_review')
    issues.push('REVIEW_URI must select /incidentflow_review before the query string.');
  if (!REVIEW_PASSWORD || !/^[a-f0-9]{48,96}$/i.test(REVIEW_PASSWORD))
    issues.push('REVIEW_PASSWORD must contain 48–96 hexadecimal characters (0–9, a–f).');
  if (issues.length) {
    for (const issue of issues) console.error(issue);
    throw new Error('Invalid review settings');
  }
  stage = 'Atlas connection';
  const db = await connect(REVIEW_URI);
  stage = 'workspace initialization';
  await initializeReview(db.connection, REVIEW_PASSWORD);
  console.log('Review workspace ready. Sign in as member1@incidentflow.example.');
} catch (error) {
  if (stage !== 'configuration') {
    const reason = error.message === 'Workspace already populated' ? 'Existing records found. No reset performed.'
      : error.code === 13 ? 'Check readWrite permission on incidentflow_review.'
      : [18, 8000].includes(error.code) ? 'Check Atlas database credentials and URI encoding.'
      : stage === 'Atlas connection' ? 'Check the Atlas IP access list, network and database credentials.'
      : 'Check database permissions, indexes and transaction support.';
    console.error('Setup stopped during ' + stage + '. ' + reason);
  }
  process.exitCode = 1;
} finally {
  await disconnect();
}
