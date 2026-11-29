// Creates a community or joins one with an invitation.
import { useState } from 'react';
import type { InvitationPreview } from '../../models';
import { Button } from '../../components/ui/Button';
import { PageContainer } from '../../components/ui/PageContainer';
import { inputClassName, Surface } from '../../components/ui/Surface';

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

  return <PageContainer width="form" className="py-10 sm:py-16">
    <p className="mb-2 text-xs font-bold uppercase tracking-widest text-case-muted">Community workspace</p><h1 className="text-3xl font-semibold tracking-tight">Choose your community</h1>
    <p className="mb-6 mt-2 text-sm text-case-muted">Create a workspace or join with an invitation.</p>
    <div role="group" aria-label="Choose a community action" className="mb-4 flex rounded-lg bg-case-line/60 p-1">
      <Button variant={tab === 'create' ? 'selected' : 'quiet'} size="compact" className="flex-1" aria-pressed={tab === 'create'} onClick={() => setTab('create')}>Create</Button>
      <Button variant={tab === 'join' ? 'selected' : 'quiet'} size="compact" className="flex-1" aria-pressed={tab === 'join'} onClick={() => setTab('join')}>Join</Button>
    </div>
    {tab === 'create'
      ? <Surface className="p-5"><form className="space-y-4" onSubmit={(event) => { event.preventDefault(); onCreate(name, type); }}>
        <label className="block text-sm font-medium">Community name<input className={`${inputClassName} mt-2`} value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} placeholder="Enter your community name" /></label>
        <label className="block text-sm font-medium">Community type<select className={`${inputClassName} mt-2`} value={type} onChange={(event) => setType(event.target.value)}><option value="apartment_society">Apartment society</option><option value="housing_group">Housing group</option><option value="village_community">Village community</option></select></label>
        <Button className="w-full" type="submit" disabled={busy}>Create workspace →</Button>
        <p className="text-xs text-case-muted">You’ll be the first coordinator.</p>
      </form></Surface>
      : <Surface className="space-y-4 p-5">
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); setPreviewCode(code.trim()); onPreview(code.trim()); }}>
        <label className="block text-sm font-medium">Invitation code<input className={`${inputClassName} mt-2`} value={code} onChange={(event) => setCode(event.target.value)} required placeholder="Paste your community code" /></label>
        <Button variant="secondary" className="w-full" type="submit" disabled={busy}>Preview invitation</Button>
        </form>
        {visiblePreview && <div className="rounded-lg bg-case-canvas p-4" aria-live="polite">
          <p className="text-sm font-semibold">{visiblePreview.communityName}</p>
          <p className="mt-1 text-sm text-case-muted">You’ll join as a {visiblePreview.role}.</p>
          <Button className="mt-4 w-full" disabled={busy} onClick={() => onAccept(code.trim())}>Accept invitation →</Button>
        </div>}
      </Surface>}
  </PageContainer>;
}
