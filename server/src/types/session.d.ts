import type { AuthenticatedUser } from '@incidentflow/shared/auth';
import 'express-session';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    startedAt?: number;
    csrfToken?: string;
  }
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}
