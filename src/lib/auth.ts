import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from './db';

export const SESSION_COOKIE_NAME = 'an_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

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

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: Omit<SessionPayload, 'iat' | 'exp'>): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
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

export function attachSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: 0,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      marketingOptIn: true,
      phone: true,
      defaultCurrency: true,
      emailVerified: true,
      createdAt: true,
    },
  });
  return user;
}

export async function requireApiAuth() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
    };
  }
  return { user, error: null };
}

export async function requireApiRole(allowedRoles: UserRole[]) {
  const { user, error } = await requireApiAuth();
  if (error || !user) return { user: null, error: error! };
  if (!allowedRoles.includes(user.role as UserRole)) {
    return {
      user: null,
      error: NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 }),
    };
  }
  return { user, error: null };
}

export function getRoleRedirect(role: UserRole | string, next?: string | null): string {
  if (next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/auth')) {
    if (next.startsWith('/admin') && role !== 'ADMIN' && role !== 'STAFF') {
      return '/account';
    }
    return next;
  }
  if (role === 'ADMIN' || role === 'STAFF') return '/admin';
  return '/account';
}
