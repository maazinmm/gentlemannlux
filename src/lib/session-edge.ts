import { jwtVerify } from 'jose';

export const SESSION_COOKIE_NAME = 'an_session';

export type UserRole = 'CUSTOMER' | 'STAFF' | 'ADMIN';

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

function getSecretKey() {
  const secret = process.env.AUTH_SECRET || 'atelier-noir-dev-secret-key-change-in-production-2026-editorial';
  return new TextEncoder().encode(secret);
}

export async function verifySessionTokenEdge(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.sub || !payload.email || !payload.role) return null;
    return {
      sub: String(payload.sub),
      email: String(payload.email),
      name: String(payload.name || ''),
      role: payload.role as UserRole,
    };
  } catch {
    return null;
  }
}
