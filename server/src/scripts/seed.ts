import '../env.js';
import { connect, disconnect } from '../db.js';
import { seedConfig } from '../modules/users/provision.js';
import { seedDevelopment } from './seed-development.js';

async function main() {
  const config = seedConfig(process.env);
  try {
    const db = await connect(config.MONGODB_URI);
    const result = await seedDevelopment(db.connection, process.env);
    console.info('Demo accounts created:', result.accountsCreated);
    console.info('Demo accounts skipped:', result.accountsSkipped);
    console.info('Demo incidents created:', result.incidentsCreated);
    console.info('Demo incidents skipped:', result.incidentsSkipped);
    console.info('Demo activities created:', result.activitiesCreated);
  } finally {
    await disconnect();
  }
}

main().catch(error => {
  console.error(error instanceof Error && error.message === 'Demo account conflict'
    ? 'Demo account conflict. Existing records were preserved.'
    : 'Seed failed. Check development permissions, database target and configuration.');
  process.exitCode = 1;
});
