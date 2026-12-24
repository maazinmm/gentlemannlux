'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Lock } from 'lucide-react';
import { BRAND_CONFIG } from '@/lib/brand';
import { useAuth } from '@/contexts/AuthContext';

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextUrl = sp.get('next');
  const { setUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [oauthNote, setOauthNote] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, next: nextUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign in failed.');
      setUser(data.user);
      router.push(data.redirectTo || '/account');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: string) => {
    setOauthNote('');
    const res = await fetch(`/api/auth/oauth/${provider}`);
    const data = await res.json();
    if (!res.ok) setOauthNote(data.error || `${provider} OAuth is not yet configured.`);
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="editorial-container flex min-h-[82vh] items-center justify-center py-12">
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-black/8 bg-white shadow-sm md:grid-cols-2">
        {/* Editorial Left Panel */}
        <div className="relative hidden bg-black md:block">
          <img
            src="/images/hero-campaign.jpg"
            alt={BRAND_CONFIG.name}
            className="h-full w-full object-cover opacity-75 grayscale"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-10 flex flex-col justify-between text-white">
            <span className="text-[11px] font-semibold tracking-[0.22em]">{BRAND_CONFIG.name}</span>
            <div>
              <p className="text-2xl font-medium tracking-editorial">Welcome back.</p>
              <p className="mt-2 text-xs leading-relaxed text-white/70">
                Access your saved silhouettes, bespoke measurements, order timeline, or atelier console.
              </p>
            </div>
          </div>
        </div>

        {/* Auth Form */}
        <div className="p-8 sm:p-12">
          <p className="label-micro">Client Access</p>
          <h1 className="mt-2 text-3xl font-medium tracking-editorial">Sign in.</h1>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label className="text-xs font-medium text-noir-ink">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className="input-editorial mt-1.5"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-noir-ink">Password</label>
                <Link href="/auth/forgot-password" className="text-[11px] text-noir-muted hover:text-black">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-editorial mt-1.5"
              />
            </div>

            {error && <p className="rounded-xl bg-noir-surface px-4 py-2.5 text-xs text-black">{error}</p>}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
              {loading ? 'Signing in...' : 'Continue'}
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </form>

          {/* OAuth Hooks */}
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <button onClick={() => handleOAuth('apple')} className="btn-secondary py-2.5 text-xs">
              Apple
            </button>
            <button onClick={() => handleOAuth('google')} className="btn-secondary py-2.5 text-xs">
              Google
            </button>
          </div>
          {oauthNote && <p className="mt-3 text-[11px] text-noir-muted">{oauthNote}</p>}

          {/* Demo Accounts Quick-Fill */}
          <div className="mt-8 rounded-2xl bg-noir-surfaceAlt p-4 hairline">
            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-noir-muted">
              <Lock className="h-3 w-3" /> Demo Environments (Click to autofill)
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => fillDemo('admin@ateliernoir.luxury', 'AtelierAdmin2026!')}
                className="rounded-full border border-black/12 bg-white px-3 py-1 text-[11px] font-medium hover:bg-black hover:text-white"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => fillDemo('staff@ateliernoir.luxury', 'AtelierStaff2026!')}
                className="rounded-full border border-black/12 bg-white px-3 py-1 text-[11px] font-medium hover:bg-black hover:text-white"
              >
                Staff
              </button>
              <button
                type="button"
                onClick={() => fillDemo('collector@ateliernoir.luxury', 'AtelierGuest2026!')}
                className="rounded-full border border-black/12 bg-white px-3 py-1 text-[11px] font-medium hover:bg-black hover:text-white"
              >
                Customer
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-noir-muted">
            New to {BRAND_CONFIG.name}?{' '}
            <Link
              href={nextUrl ? `/auth/signup?next=${encodeURIComponent(nextUrl)}` : '/auth/signup'}
              className="font-medium text-black underline underline-offset-4"
            >
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="editorial-container py-24 text-center text-sm text-noir-muted">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
