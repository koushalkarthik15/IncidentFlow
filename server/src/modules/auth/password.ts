import { randomBytes } from 'node:crypto';
import { argon2id, hash, verify } from 'argon2';
import { passwordSchema, type Login } from '@incidentflow/shared/auth';
import type { Users } from '../users/user.model.js';

export function hashPassword(password: string) {
  return hash(passwordSchema.parse(password), {
    type: argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1,
  });
}

export async function createVerifier(model: Users) {
  const dummy = await hashPassword(randomBytes(32).toString('hex'));
  return async ({ email, password }: Login) => {
    const user = await model.findOne({ email }).select('+passwordHash');
    const matches = await verify(user?.passwordHash ?? dummy, password);
    if (!matches || !user?.isActive) return null;
    return { id: user.id as string, name: user.name, role: user.role, email: user.email };
  };
}
