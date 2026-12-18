import '../env.js';
import { connect, disconnect } from '../db.js';
import { provision, seedConfig } from '../modules/users/provision.js';

async function main() {
  const config = seedConfig(process.env);
  try {
    const db = await connect(config.MONGODB_URI);
    const created = await provision(db.connection, process.env);
    console.info('Demo accounts created:', created);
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
