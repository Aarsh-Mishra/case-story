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

  return <main className="grid min-h-screen bg-case-paper text-case-ink md:grid-cols-2">
    <section className="hidden flex-col justify-between bg-case-canvas p-10 lg:flex xl:p-16">
      <div className="flex items-center gap-3 font-bold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-case-coral text-white">cs</span>case story</div>
      <div className="mx-auto max-w-md">
        <img className="mb-8 h-52 w-36 rounded-t-full rounded-b-xl object-cover" src="/mitra.webp" alt="Mitra, your community helper" />
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-case-muted">A shared issue desk</p>
        <h1 className="text-5xl font-semibold leading-tight">Tell your community. <span className="text-case-coral">Stay in the loop.</span></h1>
        <p className="mt-4 text-sm leading-6 text-case-muted">Report an issue, then follow the same issue through to resolution.</p>
      </div>
      <p className="text-xs text-case-muted">Your report is shared only after you confirm.</p>
    </section>

    <section className="flex min-h-screen items-center justify-center px-6 py-8">
      <div className="w-full max-w-sm">
        <div className="mb-10 flex items-center gap-3 font-bold lg:hidden"><span className="grid h-9 w-9 place-items-center rounded-xl bg-case-coral text-white">cs</span>case story</div>
        <h2 className="text-3xl font-semibold">{mode === 'login' ? 'Sign in' : 'Create your account'}</h2>
        <p className="mb-7 mt-2 text-sm text-case-muted">{mode === 'login' ? 'Pick up where your community left off.' : 'Join your community issue desk.'}</p>
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <label className="block text-sm font-medium">Email address<input className="mt-2 w-full rounded-lg border border-case-line bg-white px-3 py-3 text-sm focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" /></label>
          <label className="block text-sm font-medium">Password<input className="mt-2 w-full rounded-lg border border-case-line bg-white px-3 py-3 text-sm focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={10} value={password} onChange={(event) => setPassword(event.target.value)} required placeholder="At least 10 characters" /></label>
          {message && <p className="text-sm text-red-700" role="alert">{message}</p>}
          <button className="flex min-h-12 w-full items-center justify-between rounded-lg bg-case-coral px-4 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60" disabled={busy || working}>{working || busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <span>→</span></button>
        </form>
        <p className="mt-5 text-center text-sm text-case-muted">{mode === 'login' ? 'New to Case Story?' : 'Already have an account?'} <button className="font-semibold text-green-800" onClick={switchMode}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
        <details className="mt-8 border-t border-case-line pt-4 text-sm text-case-muted">
          <summary className="cursor-pointer">Explore the local demo</summary>
          <div className="mt-3 space-y-2">{demoAccounts.map((account) => <button key={account.role} className="block w-full rounded-lg border border-case-line px-3 py-3 text-left hover:bg-case-canvas disabled:opacity-60" onClick={() => void onLogin(account.email, 'case-story-demo')} disabled={busy}>{account.label} <span className="float-right">→</span></button>)}<p className="text-xs">Demo password: case-story-demo</p></div>
        </details>
      </div>
    </section>
  </main>;
}
