'use client';
import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { Mark } from './Shared';
import { SITE_LOCK_STORAGE_KEY, SITE_PASSWORD } from '@/config/site-lock';

function ConstructionScreen({ onUnlock }: { onUnlock: () => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (value.trim() === SITE_PASSWORD) {
      try { window.localStorage.setItem(SITE_LOCK_STORAGE_KEY, 'yes'); } catch {}
      onUnlock();
    } else {
      setError(true);
    }
  }

  return <div className="construction-screen">
    <div className="construction-mark" aria-hidden="true"><Mark/></div>
    <p className="construction-word">Applied<span> Compounds</span></p>
    <h1>Under construction.</h1>
    <p className="construction-sub">We're putting the finishing touches on the lab. Enter your password to preview the site.</p>
    <form className="construction-form" onSubmit={submit}>
      <label htmlFor="site-password" className="sr-only">Password</label>
      <input id="site-password" name="password" type="password" placeholder="Password" autoComplete="off" autoFocus value={value} onChange={e => { setValue(e.target.value); setError(false); }} aria-invalid={error} aria-describedby={error ? 'site-password-error' : undefined}/>
      <button type="submit">Enter</button>
    </form>
    {error && <p id="site-password-error" className="construction-error" role="alert">Incorrect password. Try again.</p>}
  </div>;
}

export function PasswordGate({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SITE_LOCK_STORAGE_KEY) === 'yes') setUnlocked(true);
    } catch {}
  }, []);

  if (unlocked) return <>{children}</>;
  return <ConstructionScreen onUnlock={() => setUnlocked(true)}/>;
}
