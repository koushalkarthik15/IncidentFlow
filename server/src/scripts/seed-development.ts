import type { Connection } from 'mongoose';
import { provision, demoAccountIds } from '../modules/users/provision.js';
import { users } from '../modules/users/user.model.js';
import { activities } from '../modules/activities/activity.model.js';
import { incidents } from '../modules/incidents/incident.model.js';
import { incidentFixtures } from './incident-fixtures.js';

export async function seedDevelopment(db: Connection, env: NodeJS.ProcessEnv, clock = new Date()) {
  // Provision verifies both the approved URI and the connected database before any fixture work.
  const accountsCreated = await provision(db, env);
  const User = users(db);
  const Incident = incidents(db);
  const Activity = activities(db);
  await Incident.init();
  await Activity.init();
  const fixtures = incidentFixtures(clock);
  let incidentsCreated = 0;
  let activitiesCreated = 0;
  for (const { incident, creationId, history } of fixtures) {
    const inserted = await db.transaction(async session => {
      const existing = await Incident.findById(incident._id).session(session);
      const marker = await Activity.findById(creationId).session(session);
      if (existing || marker) {
        if (existing && marker && marker.incidentId.equals(existing._id) &&
            marker.action === 'INCIDENT_CREATED' && marker.incidentRevision === 1 &&
            marker.actorId.equals(existing.reporter) && existing.reporter.equals(incident.reporter)) {
          return false;
        }
        throw new Error('Demo incident conflict');
      }
      if (await Activity.exists({ incidentId: incident._id }).session(session)) {
        throw new Error('Demo incident conflict');
      }
      if (incident.assignee && !await User.exists({ _id: incident.assignee, isActive: true }).session(session)) {
        throw new Error('Inactive demo assignee');
      }
      await new Incident(incident).save({ session, timestamps: false });
      for (const event of history) {
        const activity = new Activity({
          ...event, incidentId: incident._id,
          ...(event.incidentRevision === 1 ? { _id: creationId } : {}),
        });
        await activity.save({ session, timestamps: false });
      }
      return true;
    });
    if (inserted) {
      incidentsCreated++;
      activitiesCreated += history.length;
    }
  }
  return {
    accountsCreated, accountsSkipped: demoAccountIds.length - accountsCreated,
    incidentsCreated, incidentsSkipped: fixtures.length - incidentsCreated, activitiesCreated,
  };
}
