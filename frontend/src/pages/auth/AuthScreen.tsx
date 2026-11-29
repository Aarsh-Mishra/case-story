import { useState } from 'react';
import type { FormEvent } from 'react';
import { HomeLink } from '../../components/navigation/HomeLink';

type AuthScreenProps = {
  initialMode: 'login' | 'signup';
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup: (email: string, password: string) => Promise<void>;
  busy: boolean;
  error: string;
};

export function AuthScreen({ initialMode, onLogin, onSignup, busy, error }: AuthScreenProps) {
  const [mode, setMode] = useState(initialMode);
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

  return <div className="min-h-screen bg-case-canvas px-4 font-sans text-case-ink">
    <header className="mx-auto flex h-16 max-w-5xl items-center justify-between">
      <div className="flex items-center gap-2.5 font-bold tracking-tight">
        <span className="grid h-8 w-8 place-items-center rounded-xl rounded-bl-sm bg-case-coral text-xs text-white">ab</span>
        <span>apni baat</span>
      </div>
      <HomeLink to="/" />
    </header>
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center py-8">
      <div className="w-full max-w-sm rounded-2xl border border-case-line bg-case-paper p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-semibold">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="mb-6 mt-2 text-sm text-case-muted">{mode === 'login' ? 'Sign in to your community.' : 'Join your community issue desk.'}</p>
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <label className="block text-sm font-medium">Email<input className="mt-2 w-full rounded-lg border border-case-line bg-white px-3 py-3 text-sm focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" /></label>
          <label className="block text-sm font-medium">Password<input className="mt-2 w-full rounded-lg border border-case-line bg-white px-3 py-3 text-sm focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={10} value={password} onChange={(event) => setPassword(event.target.value)} required placeholder={mode === 'login' ? 'Your password' : 'At least 10 characters'} /></label>
          {message && <p className="text-sm text-red-700" role="alert">{message}</p>}
          <button className="flex min-h-12 w-full items-center justify-between rounded-lg bg-case-coral px-4 text-sm font-semibold text-white transition duration-150 hover:bg-orange-700 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral disabled:opacity-60 motion-reduce:transition-none" disabled={busy || working}>{working || busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <span aria-hidden="true">→</span></button>
        </form>
        <p className="mt-5 text-center text-sm text-case-muted">{mode === 'login' ? 'New to Apni Baat?' : 'Already have an account?'} <button className="font-semibold text-green-800 transition-colors hover:text-green-950 active:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral motion-reduce:transition-none" onClick={switchMode}>{mode === 'login' ? 'Create account' : 'Sign in'}</button></p>
      </div>
    </main>
  </div>;
}
