// Provides the note-and-action panels for teams and residents.
import { useState } from 'react';
import type { Issue, IssueStatus, Role } from '../../models';
import { Button } from '../../components/ui/Button';
import { inputClassName } from '../../components/ui/Surface';

interface IssueActionProps {
  issue: Issue;
  busy: boolean;
  onStatus: (status: IssueStatus, message: string) => Promise<boolean>;
  onMessage: (message: string) => Promise<boolean>;
}

export function TeamActions({ issue, role, busy, onStatus, onMessage }: IssueActionProps & { role: Role }) {
  const [note, setNote] = useState('');
  const text = note.trim();
  const noteMissing = busy || !text;

  // Keep the note when a request fails, and keep anything typed while it was sending.
  async function send(action: Promise<boolean>) {
    if (await action) setNote((current) => current === note ? '' : current);
  }

  return <div className="space-y-3">
    <label className="block text-sm font-semibold">Update for resident<textarea className={`${inputClassName} mt-2 min-h-24 py-3 leading-6`} rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="What has been done, or what do you need to know?" /></label>
    {role === 'coordinator' && issue.status === 'submitted'
      ? <Button className="w-full" disabled={busy} onClick={() => void send(onStatus('acknowledged', text))}>Acknowledge issue</Button>
      : issue.status === 'in_progress'
        ? <Button className="w-full" disabled={noteMissing} onClick={() => void send(onMessage(text))}>Post update</Button>
        : <Button className="w-full" disabled={busy} onClick={() => void send(onStatus('in_progress', text))}>Start work</Button>}
    <Button variant="secondary" className="w-full" disabled={noteMissing} onClick={() => void send(onStatus('resolved', text))}>Mark resolved</Button>
    {issue.status !== 'needs_info' && <Button variant="secondary" className="w-full" disabled={noteMissing} onClick={() => void send(onStatus('needs_info', text))}>Ask resident for details</Button>}
    {!text && <p className="text-xs leading-5 text-case-muted">Write a note to resolve the issue or ask for details.</p>}
  </div>;
}

export function ReplyAction({ issue, busy, onMessage }: IssueActionProps) {
  const [reply, setReply] = useState('');
  const question = [...(issue.events ?? [])].reverse().find((event) => event.newStatus === 'needs_info')?.message;

  async function send() {
    if (await onMessage(reply.trim())) setReply((current) => current === reply ? '' : current);
  }

  return <div className="space-y-3">
    <h2 className="text-base font-semibold">Your team has a question</h2>
    {question && <p className="rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-900">{question}</p>}
    <textarea aria-label="Your reply" className={`${inputClassName} min-h-24 py-3 leading-6`} rows={3} maxLength={500} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Add the details requested." />
    <Button className="w-full" disabled={busy || !reply.trim()} onClick={() => void send()}>Send reply</Button>
  </div>;
}

export function ReopenAction({ busy, onStatus }: IssueActionProps) {
  const [reason, setReason] = useState('');

  async function send() {
    if (await onStatus('in_progress', reason.trim())) setReason((current) => current === reason ? '' : current);
  }

  return <div className="space-y-3">
    <h2 className="text-base font-semibold">Still not fixed?</h2>
    <textarea aria-label="What is still wrong?" className={`${inputClassName} min-h-24 py-3 leading-6`} rows={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="What is still wrong?" />
    <Button variant="secondary" className="w-full" disabled={busy || !reason.trim()} onClick={() => void send()}>Reopen issue</Button>
  </div>;
}

export function ConfirmFixed({ busy, onConfirm }: { busy: boolean; onConfirm: () => Promise<void> }) {
  return <div className="mb-5 space-y-3 border-b border-case-line pb-5">
    <h2 className="text-base font-semibold">Is the problem fixed?</h2>
    <Button className="w-full" disabled={busy} onClick={() => void onConfirm()}>Yes, it’s fixed</Button>
  </div>;
}
