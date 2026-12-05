'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LockKeyhole, ArrowRight } from 'lucide-react';

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/admin/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? 'Sign-in failed.');
        setSubmitting(false);
        return;
      }
      if (data.requiresCode) {
        setAwaitingCode(true);
        setSubmitting(false);
        return;
      }
      router.push('/admin/dashboard');
    } catch {
      setError('Unable to reach the server. Try again.');
      setSubmitting(false);
    }
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/admin/auth/verify-code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, code }) });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? 'Incorrect code.');
        setSubmitting(false);
        return;
      }
      router.push('/admin/dashboard');
    } catch {
      setError('Unable to reach the server. Try again.');
      setSubmitting(false);
    }
  }

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'var(--light)' }}>
      {awaitingCode ? (
        <form onSubmit={submitCode} className="form panel" style={{ maxWidth: 360, width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <LockKeyhole size={20} />
            <h1 style={{ fontSize: 20, margin: 0 }}>Enter your security code</h1>
          </div>
          <p className="muted" style={{ marginTop: 0 }}>We emailed a 6-digit code to {email}. It expires in 10 minutes.</p>
          <label>Security code<input name="code" inputMode="numeric" autoComplete="one-time-code" required autoFocus value={code} onChange={e => setCode(e.target.value)} /></label>
          {error && <p role="alert" className="error">{error}</p>}
          <button className="button full" disabled={submitting}>{submitting ? 'Verifying…' : 'Verify and sign in'}<ArrowRight size={17} /></button>
          <button type="button" className="text-button" onClick={() => { setAwaitingCode(false); setCode(''); setError(''); }}>Back</button>
        </form>
      ) : (
        <form onSubmit={submitPassword} className="form panel" style={{ maxWidth: 360, width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <LockKeyhole size={20} />
            <h1 style={{ fontSize: 20, margin: 0 }}>Operations sign-in</h1>
          </div>
          <p className="muted" style={{ marginTop: 0 }}>Applied Compounds admin workspace.</p>
          <label>Email<input name="email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
          {error && <p role="alert" className="error">{error}</p>}
          <button className="button full" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}<ArrowRight size={17} /></button>
        </form>
      )}
    </div>
  );
}
