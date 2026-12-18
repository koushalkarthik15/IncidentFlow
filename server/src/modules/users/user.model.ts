import { Schema, type Connection } from 'mongoose';
import { emailSchema, roles } from '@incidentflow/shared/auth';

const schema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: {
    type: String, required: true, trim: true, lowercase: true, unique: true,
    validate: (value: string) => emailSchema.safeParse(value).success,
  },
  passwordHash: { type: String, required: true, select: false, match: /^\$argon2id\$/ },
  role: { type: String, required: true, enum: roles },
  isActive: { type: Boolean, default: true, required: true },
}, { timestamps: true });

export function users(connection: Connection) {
  return connection.model('User', schema);
}
export type Users = ReturnType<typeof users>;
