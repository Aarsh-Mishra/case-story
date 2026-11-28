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

  return <main className="narrow-page setup-page">
    <p className="eyebrow">Your community workspace</p><h1>Where do you belong?</h1>
    <p className="muted">Create a shared issue desk, or join one with an invitation code.</p>
    <div className="segmented">
      <button className={tab === 'create' ? 'active' : ''} onClick={() => setTab('create')}>Create community</button>
      <button className={tab === 'join' ? 'active' : ''} onClick={() => setTab('join')}>Join with a code</button>
    </div>
    {tab === 'create'
      ? <form className="panel form-stack" onSubmit={(event) => { event.preventDefault(); onCreate(name, type); }}>
        <label>Community name<input value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} placeholder="e.g. Shanti Apartments" /></label>
        <label>Community type<select value={type} onChange={(event) => setType(event.target.value)}><option value="apartment_society">Apartment society</option><option value="housing_group">Housing group</option><option value="village_community">Village community</option></select></label>
        <button className="primary-button" disabled={busy}>Create workspace <span>→</span></button>
        <p className="micro-note">You’ll be the first coordinator. Invite residents and responders next.</p>
      </form>
      : <form className="panel form-stack" onSubmit={(event) => { event.preventDefault(); onAccept(code); }}>
        <label>Invitation code<input value={code} onChange={(event) => setCode(event.target.value)} required placeholder="Paste your community code" /></label>
        <button className="primary-button" disabled={busy}>Join community <span>→</span></button>
      </form>}
  </main>;
}
