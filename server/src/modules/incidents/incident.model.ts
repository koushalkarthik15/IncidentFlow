import { Schema, type Connection } from 'mongoose';
import { affectedService, severity, status } from '@incidentflow/shared/incidents';

const user = { type: Schema.Types.ObjectId, ref: 'User' } as const;
const schema = new Schema({
  title: { type: String, required: true, trim: true, minlength: 5, maxlength: 150 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
  affectedService: { type: String, required: true, enum: affectedService.options },
  severity: { type: String, required: true, enum: severity.options },
  status: { type: String, required: true, enum: status.options, default: 'OPEN' },
  reporter: { ...user, required: true, immutable: true },
  assignee: { ...user, default: null },
  resolutionNote: { type: String, default: null },
  resolvedAt: { type: Date, default: null },
  deletedAt: { type: Date, default: null },
  deletedBy: { ...user, default: null },
  revision: { type: Number, required: true, default: 1, min: 1, validate: Number.isSafeInteger },
}, { timestamps: true, versionKey: false, strict: 'throw' });

schema.index({ deletedAt: 1, createdAt: -1, _id: -1 });
schema.index({ title: 'text', description: 'text' }, { default_language: 'english' });

export function incidents(db: Connection) {
  return db.model('Incident', schema);
}
