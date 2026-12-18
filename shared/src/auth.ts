import { z } from 'zod';

export const roles = ['ADMIN', 'MEMBER'] as const;
export type Role = (typeof roles)[number];
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
export const passwordSchema = z.string().min(15).max(128);
export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1).max(128),
});
export type Login = z.infer<typeof loginSchema>;

const identity = {
  id: z.string(),
  name: z.string().trim().min(2).max(80),
  role: z.enum(roles),
};
export const authenticatedUserSchema = z.strictObject({ ...identity, email: emailSchema });
export const userSummarySchema = z.strictObject({ ...identity, isActive: z.boolean() });
export type AuthenticatedUser = z.infer<typeof authenticatedUserSchema>;
export type UserSummary = z.infer<typeof userSummarySchema>;
export type CsrfResponse = { data: { csrfToken: string } };
export type LoginResponse = { data: { user: AuthenticatedUser; csrfToken: string } };
