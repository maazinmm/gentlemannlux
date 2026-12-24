'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';

function ForgotPasswordForm() {
  const sp = useSearchParams();
  const token = sp.get('token');

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage(data.message);
      if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="editorial-container flex min-h-[75vh] items-center justify-center py-12">
      <div className="w-full max-w-md rounded-3xl border border-black/8 bg-white p-8 shadow-sm sm:p-12">
        <p className="label-micro">Account Recovery</p>
        <h1 className="mt-2 text-3xl font-medium tracking-editorial">
          {token ? 'Set new password.' : 'Reset password.'}
        </h1>
        <p className="mt-2 text-xs text-noir-muted">
          {token
            ? 'Choose a strong password of at least 8 characters.'
            : 'Enter your email address and we will issue a secure reset link.'}
        </p>

        {token ? (
          <form onSubmit={handleReset} className="mt-8 space-y-4">
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className="input-editorial"
            />
            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRequest} className="mt-8 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              className="input-editorial"
            />
            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        {error && <p className="mt-4 rounded-xl bg-noir-surface p-3 text-xs">{error}</p>}
        {message && <p className="mt-4 rounded-xl bg-noir-surface p-3 text-xs text-noir-ink">{message}</p>}
        {devResetUrl && (
          <a href={devResetUrl} className="mt-3 block break-all text-xs underline">
            Dev Preview Reset Link →
          </a>
        )}

        <p className="mt-6 text-center text-xs text-noir-muted">
          <Link href="/auth/login" className="hover:text-black underline underline-offset-4">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="editorial-container py-24 text-center text-sm text-noir-muted">Loading...</div>}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
