'use client';
import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Mark } from './Shared';

const SESSION_KEY = 'applied-compounds-ruo-session-v1';
const REMEMBER_KEY = 'applied-compounds-ruo-ack-until-v1';
const REMEMBER_DAYS = 5;

function alreadyAcknowledged() {
  try {
    if (window.sessionStorage.getItem(SESSION_KEY) === 'yes') return true;
    const until = Number(window.localStorage.getItem(REMEMBER_KEY));
    return Number.isFinite(until) && Date.now() < until;
  } catch { return false; }
}

function RuoDialog({ onEnter }: { onEnter: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [age, setAge] = useState(false);
  const [researcher, setResearcher] = useState(false);
  const [remember, setRemember] = useState(true);
  const ready = age && researcher;

  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready) return;
    try {
      window.sessionStorage.setItem(SESSION_KEY, 'yes');
      if (remember) window.localStorage.setItem(REMEMBER_KEY, String(Date.now() + REMEMBER_DAYS * 86400000));
    } catch {}
    onEnter();
  }

  return <dialog ref={ref} className="ruo-gate" aria-labelledby="ruo-gate-title" onCancel={e => e.preventDefault()}>
    <div className="ruo-gate-shell">
      <div className="ruo-gate-mark" aria-hidden="true"><Mark/></div>
      <h2 id="ruo-gate-title">Qualified research customers only</h2>
      <p>This site provides analytical-grade biochemical reference materials exclusively for qualified in-vitro laboratory research. Materials are <strong>not for human or veterinary use.</strong></p>
      <form onSubmit={submit}>
        <p className="ruo-gate-label">Required confirmations to enter the site</p>
        <label className="check-label"><input type="checkbox" checked={age} onChange={e => setAge(e.target.checked)}/> I am at least 21 years of age.</label>
        <label className="check-label"><input type="checkbox" checked={researcher} onChange={e => setResearcher(e.target.checked)}/> I confirm I am a qualified researcher purchasing for in-vitro / laboratory research only — not for human or veterinary use.</label>
        <label className="check-label"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/> Remember me for {REMEMBER_DAYS} days</label>
        <button type="submit" className="button full" disabled={!ready}>Enter Applied Compounds</button>
      </form>
      <button type="button" className="text-button ruo-gate-decline" onClick={() => { window.location.href = 'https://www.google.com'; }}>Decline & exit</button>
      <p className="ruo-gate-fine">By proceeding you affirm the statements above are true. Products are not for human or veterinary use, not for diagnostic procedures, and have not been evaluated by the U.S. Food and Drug Administration. If you cannot agree to this restriction, do not purchase from this site.<br/><Link href="/legal/research-use">Full disclaimer</Link> · <Link href="/legal/terms">Terms</Link></p>
    </div>
  </dialog>;
}

export function RuoGate({ children }: { children: ReactNode }) {
  const [ack, setAck] = useState(false);
  useEffect(() => { if (alreadyAcknowledged()) setAck(true); }, []);
  return <>{children}{!ack && <RuoDialog onEnter={() => setAck(true)}/>}</>;
}
