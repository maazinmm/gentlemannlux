'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { BRAND_CONFIG } from '@/lib/brand';
import { useAuth } from '@/contexts/AuthContext';

function SignupForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextUrl = sp.get('next');
  const { setUser } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, marketingOptIn, next: nextUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed.');
      setUser(data.user);
      router.push(data.redirectTo || '/account');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="editorial-container flex min-h-[82vh] items-center justify-center py-12">
      <div className="w-full max-w-md rounded-3xl border border-black/8 bg-white p-8 shadow-sm sm:p-12">
        <p className="label-micro">{BRAND_CONFIG.name}</p>
        <h1 className="mt-2 text-3xl font-medium tracking-editorial">Create account.</h1>
        <p className="mt-2 text-xs text-noir-muted">
          Save bespoke measurements, track shipments, and access private archive drops.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label className="text-xs font-medium text-noir-ink">Full name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Zara Diallo"
              className="input-editorial mt-1.5"
            />
          </div>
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
            <label className="text-xs font-medium text-noir-ink">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="input-editorial mt-1.5"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs text-noir-muted">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
              className="mt-0.5 accent-black"
            />
            <span>Receive private invitations to seasonal drops and trunk shows.</span>
          </label>

          {error && <p className="rounded-xl bg-noir-surface px-4 py-2.5 text-xs text-black">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            {loading ? 'Creating account...' : 'Create Account'}
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-noir-muted">
          Already registered?{' '}
          <Link href="/auth/login" className="font-medium text-black underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="editorial-container py-24 text-center text-sm text-noir-muted">Loading...</div>}>
      <SignupForm />
    </Suspense>
  );
}
