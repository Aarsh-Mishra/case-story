import { useState } from 'react';
import type { FormEvent } from 'react';

const demoAccounts = [
  { role: 'resident', email: 'resident@case-story.local', label: 'Resident' },
  { role: 'coordinator', email: 'coordinator@case-story.local', label: 'Coordinator' },
  { role: 'responder', email: 'responder@case-story.local', label: 'Responder' },
];

type AuthScreenProps = {
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup: (email: string, password: string) => Promise<void>;
  busy: boolean;
  error: string;
};

export function AuthScreen({ onLogin, onSignup, busy, error }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const [working, setWorking] = useState(false);
  const message = localError || error;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setWorking(true);
    setLocalError('');
    try {
      if (mode === 'signup') {
        await onSignup(email, password);
      } else {
        await onLogin(email, password);
      }
    } catch (cause) {
      setLocalError(cause instanceof Error ? cause.message : 'Could not sign in.');
    } finally {
      setWorking(false);
    }
  }

  function switchMode() {
    setMode(mode === 'login' ? 'signup' : 'login');
    setLocalError('');
  }

  return <main className="auth-layout">
    <section className="auth-story">
      <div className="brand auth-brand"><span className="brand-mark">cs</span><span>case story</span></div>
      <div className="story-copy">
        <div className="mitra-orbit"><div className="mitra-face"><span className="hair"/><span className="eye left"/><span className="eye right"/><span className="smile"/></div><span className="sparkle">✦</span></div>
        <p className="eyebrow">A shared issue desk</p><h1>Tell your community.<br /><em>Stay in the loop.</em></h1>
        <p>Speak in Hindi, Hinglish, or English. Your team follows the same issue through to resolution.</p>
      </div>
      <div className="auth-footnote"><span className="tiny-lock">◈</span> Your report is shared with your community team only after you confirm.</div>
    </section>

    <section className="auth-panel">
      <div className="auth-card">
        <div className="mobile-brand brand"><span className="brand-mark">cs</span><span>case story</span></div>
        <p className="eyebrow">Welcome to your community</p><h2>{mode === 'login' ? 'Sign in' : 'Create your account'}</h2>
        <p className="muted">{mode === 'login' ? 'Pick up where your community left off.' : 'A simple place to report and follow shared issues.'}</p>
        <form onSubmit={(event) => void submit(event)} className="form-stack">
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" /></label>
          <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={10} value={password} onChange={(event) => setPassword(event.target.value)} required placeholder="At least 10 characters" /></label>
          {message && <p className="form-error" role="alert">{message}</p>}
          <button className="primary-button full-button" disabled={busy || working}>{working || busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <span>→</span></button>
        </form>
        <p className="switch-mode">{mode === 'login' ? 'New to Case Story?' : 'Already have an account?'} <button onClick={switchMode}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
        <div className="demo-divider"><span>or explore the demo</span></div>
        <div className="demo-login-list">{demoAccounts.map((account) => <button key={account.role} className="demo-login" onClick={() => void onLogin(account.email, 'case-story-demo')} disabled={busy}><span className={`role-dot ${account.role}`} /><span>{account.label}</span><small>Open demo</small><b>↗</b></button>)}</div>
        <p className="demo-hint">Local demo password: <code>case-story-demo</code></p>
      </div>
    </section>
  </main>;
}
