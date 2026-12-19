import { Schema, type Connection } from 'mongoose';
import { activityAction, changeField } from '@incidentflow/shared/incidents';

const change = new Schema({
  field: { type: String, enum: changeField.options, required: true },
  previousValue: { type: String, maxlength: 5000, default: null },
  newValue: { type: String, maxlength: 5000, default: null },
}, { _id: false, versionKey: false, strict: 'throw' });

const schema = new Schema({
  incidentId: { type: Schema.Types.ObjectId, ref: 'Incident', required: true },
  actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true, enum: activityAction.options },
  changes: { type: [change], validate: (items: unknown[]) => items.length > 0 && items.length <= 10 },
  note: { type: String, maxlength: 5000, default: null },
  incidentRevision: { type: Number, min: 1, validate: Number.isSafeInteger, required: true },
}, { timestamps: { createdAt: true, updatedAt: false }, strict: 'throw', versionKey: false });

schema.index({ incidentId: 1, incidentRevision: 1 }, { unique: true });

export function activities(db: Connection) {
  return db.model('Activity', schema);
}
