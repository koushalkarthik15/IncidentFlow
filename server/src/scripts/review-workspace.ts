import { randomBytes } from 'node:crypto';
import type { Connection } from 'mongoose';
import { users } from '../modules/users/user.model.js';
import { demo } from '../modules/users/provision.js';
import { hashPassword } from '../modules/auth/password.js';
import { incidents } from '../modules/incidents/incident.model.js';
import { activities } from '../modules/activities/activity.model.js';
import { incidentFixtures } from './incident-fixtures.js';

// A separate, disposable reviewer workspace. Never copy local users or sessions.
export async function initializeReview(db: Connection, password: string) {
  if (db.name !== 'incidentflow_review') throw new Error('Wrong database');
  const User = users(db), Incident = incidents(db), Activity = activities(db);
  await Promise.all([User.init(), Incident.init(), Activity.init()]);
  const accounts: Array<typeof demo[number] & { passwordHash: string }> = [];
  for (const person of demo) {
    const credential = person.email === 'member1@incidentflow.example'
      ? password : randomBytes(32).toString('hex');
    accounts.push({ ...person, passwordHash: await hashPassword(credential) });
  }
  const fixtures = incidentFixtures(new Date());
  await db.transaction(async session => {
    if (await User.exists({}).session(session) || await Incident.exists({}).session(session) ||
        await Activity.exists({}).session(session)) throw new Error('Workspace already populated');
    await User.insertMany(accounts, { session });
    await Incident.insertMany(fixtures.map(f => f.incident), { session, timestamps: false });
    await Activity.insertMany(fixtures.flatMap(({ incident, history, creationId }) =>
      history.map(event => ({
        ...event, incidentId: incident._id,
        ...(event.incidentRevision === 1 ? { _id: creationId } : {}),
      }))), { session, timestamps: false });
  });
}
