import { useState } from 'react';
import type { InvitationPreview } from '../../models';

type CommunitySetupProps = {
  onCreate: (name: string, type: string) => void;
  onPreview: (code: string) => void;
  onAccept: (code: string) => void;
  invitationPreview: InvitationPreview | null;
  busy: boolean;
};

export function CommunitySetup({ onCreate, onPreview, onAccept, invitationPreview, busy }: CommunitySetupProps) {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [type, setType] = useState('apartment_society');
  const [code, setCode] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const visiblePreview = previewCode === code.trim() ? invitationPreview : null;

  return <main className="mx-auto w-full max-w-lg px-4 py-12 sm:px-6 sm:py-20">
    <p className="mb-2 text-xs font-bold uppercase tracking-widest text-case-muted">Community workspace</p><h1 className="text-3xl font-semibold">Choose your community</h1>
    <p className="mb-6 mt-2 text-sm text-case-muted">Create a workspace or join with an invitation.</p>
    <div role="group" aria-label="Choose a community action" className="mb-4 flex rounded-lg bg-case-line/60 p-1">
      <button aria-pressed={tab === 'create'} className={`min-h-10 flex-1 rounded-md text-sm transition duration-150 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-case-coral motion-reduce:transition-none ${tab === 'create' ? 'bg-white font-semibold shadow-sm' : 'text-case-muted'}`} onClick={() => setTab('create')}>Create</button>
      <button aria-pressed={tab === 'join'} className={`min-h-10 flex-1 rounded-md text-sm transition duration-150 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-case-coral motion-reduce:transition-none ${tab === 'join' ? 'bg-white font-semibold shadow-sm' : 'text-case-muted'}`} onClick={() => setTab('join')}>Join</button>
    </div>
    {tab === 'create'
      ? <form className="space-y-4 rounded-xl border border-case-line bg-case-paper p-5" onSubmit={(event) => { event.preventDefault(); onCreate(name, type); }}>
        <label className="block text-sm font-medium">Community name<input className="mt-2 w-full rounded-lg border border-case-line bg-white px-3 py-3 text-sm focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20" value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} placeholder="Enter your community name" /></label>
        <label className="block text-sm font-medium">Community type<select className="mt-2 w-full rounded-lg border border-case-line bg-white px-3 py-3 text-sm focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20" value={type} onChange={(event) => setType(event.target.value)}><option value="apartment_society">Apartment society</option><option value="housing_group">Housing group</option><option value="village_community">Village community</option></select></label>
        <button className="min-h-11 w-full rounded-lg bg-case-coral px-4 text-sm font-semibold text-white transition duration-150 hover:bg-orange-700 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral disabled:opacity-60 motion-reduce:transition-none" disabled={busy}>Create workspace →</button>
        <p className="text-xs text-case-muted">You’ll be the first coordinator.</p>
      </form>
      : <div className="space-y-4 rounded-xl border border-case-line bg-case-paper p-5">
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); setPreviewCode(code.trim()); onPreview(code.trim()); }}>
        <label className="block text-sm font-medium">Invitation code<input className="mt-2 w-full rounded-lg border border-case-line bg-white px-3 py-3 text-sm focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20" value={code} onChange={(event) => setCode(event.target.value)} required placeholder="Paste your community code" /></label>
        <button className="min-h-11 w-full rounded-lg border border-case-line px-4 text-sm font-semibold transition duration-150 hover:bg-case-canvas active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral disabled:opacity-60 motion-reduce:transition-none" disabled={busy}>Preview invitation</button>
        </form>
        {visiblePreview && <div className="rounded-lg bg-case-canvas p-4" aria-live="polite">
          <p className="text-sm font-semibold">{visiblePreview.communityName}</p>
          <p className="mt-1 text-sm text-case-muted">You’ll join as a {visiblePreview.role}.</p>
          <button type="button" className="mt-4 min-h-11 w-full rounded-lg bg-case-coral px-4 text-sm font-semibold text-white transition duration-150 hover:bg-orange-700 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral disabled:opacity-60 motion-reduce:transition-none" disabled={busy} onClick={() => onAccept(code.trim())}>Accept invitation →</button>
        </div>}
      </div>}
  </main>;
}
