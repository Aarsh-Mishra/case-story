// Handles account sign-up and sign-in.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { HomeLink } from '../../components/navigation/HomeLink';
import { Button } from '../../components/ui/Button';
import { inputClassName, Surface } from '../../components/ui/Surface';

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
    <header className="mx-auto flex h-16 max-w-6xl items-center justify-between">
      <div className="flex items-center gap-2.5 font-bold tracking-tight">
        <span className="grid h-8 w-8 place-items-center rounded-xl rounded-bl-sm bg-case-coral text-xs text-white">ab</span>
        <span>apni baat</span>
      </div>
      <HomeLink to="/" />
    </header>
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center py-8">
      <Surface className="w-full max-w-sm p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="mb-6 mt-2 text-sm text-case-muted">{mode === 'login' ? 'Sign in to your community.' : 'Join your community issue desk.'}</p>
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <label className="block text-sm font-medium">Email<input className={`${inputClassName} mt-2`} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" /></label>
          <label className="block text-sm font-medium">Password<input className={`${inputClassName} mt-2`} type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={10} value={password} onChange={(event) => setPassword(event.target.value)} required placeholder={mode === 'login' ? 'Your password' : 'At least 10 characters'} /></label>
          {message && <p className="text-sm text-red-700" role="alert">{message}</p>}
          <Button size="large" className="w-full justify-between" type="submit" disabled={busy || working}>{working || busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <span aria-hidden="true">→</span></Button>
        </form>
        <p className="mt-5 text-center text-sm text-case-muted">{mode === 'login' ? 'New to Apni Baat?' : 'Already have an account?'} <Button variant="quiet" size="compact" className="px-1" onClick={switchMode}>{mode === 'login' ? 'Create account' : 'Sign in'}</Button></p>
      </Surface>
    </main>
  </div>;
}
