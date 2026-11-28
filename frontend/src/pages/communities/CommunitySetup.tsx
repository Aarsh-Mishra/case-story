import { useState } from 'react';

type CommunitySetupProps = {
  onCreate: (name: string, type: string) => void;
  onAccept: (code: string) => void;
  busy: boolean;
};

export function CommunitySetup({ onCreate, onAccept, busy }: CommunitySetupProps) {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [type, setType] = useState('apartment_society');
  const [code, setCode] = useState('');

  return <main className="mx-auto w-full max-w-lg px-4 py-12 sm:px-6 sm:py-20">
    <p className="mb-2 text-xs font-bold uppercase tracking-widest text-case-muted">Community workspace</p><h1 className="text-3xl font-semibold">Choose your community</h1>
    <p className="mb-6 mt-2 text-sm text-case-muted">Create a workspace or join with an invitation.</p>
    <div className="mb-4 flex rounded-lg bg-case-line/60 p-1">
      <button className={`min-h-10 flex-1 rounded-md text-sm transition-colors ${tab === 'create' ? 'bg-white font-semibold shadow-sm' : 'text-case-muted'}`} onClick={() => setTab('create')}>Create</button>
      <button className={`min-h-10 flex-1 rounded-md text-sm transition-colors ${tab === 'join' ? 'bg-white font-semibold shadow-sm' : 'text-case-muted'}`} onClick={() => setTab('join')}>Join</button>
    </div>
    {tab === 'create'
      ? <form className="space-y-4 rounded-xl border border-case-line bg-case-paper p-5" onSubmit={(event) => { event.preventDefault(); onCreate(name, type); }}>
        <label className="block text-sm font-medium">Community name<input className="mt-2 w-full rounded-lg border border-case-line bg-white px-3 py-3 text-sm" value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} placeholder="Enter your community name" /></label>
        <label className="block text-sm font-medium">Community type<select className="mt-2 w-full rounded-lg border border-case-line bg-white px-3 py-3 text-sm" value={type} onChange={(event) => setType(event.target.value)}><option value="apartment_society">Apartment society</option><option value="housing_group">Housing group</option><option value="village_community">Village community</option></select></label>
        <button className="min-h-11 w-full rounded-lg bg-case-coral px-4 text-sm font-semibold text-white transition duration-150 hover:bg-orange-700 active:scale-[0.99] disabled:opacity-60 motion-reduce:transition-none" disabled={busy}>Create workspace →</button>
        <p className="text-xs text-case-muted">You’ll be the first coordinator.</p>
      </form>
      : <form className="space-y-4 rounded-xl border border-case-line bg-case-paper p-5" onSubmit={(event) => { event.preventDefault(); onAccept(code); }}>
        <label className="block text-sm font-medium">Invitation code<input className="mt-2 w-full rounded-lg border border-case-line bg-white px-3 py-3 text-sm" value={code} onChange={(event) => setCode(event.target.value)} required placeholder="Paste your community code" /></label>
        <button className="min-h-11 w-full rounded-lg bg-case-coral px-4 text-sm font-semibold text-white transition duration-150 hover:bg-orange-700 active:scale-[0.99] disabled:opacity-60 motion-reduce:transition-none" disabled={busy}>Join community →</button>
      </form>}
  </main>;
}
