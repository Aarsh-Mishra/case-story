// Lets workers update their jobs and residents answer their team by talking with Mitra.
import { useLocation } from 'react-router';
import type { Role, SpokenUpdate } from '../../models';
import { useIssueConversation } from '../../logic/useIssueConversation';
import { Button } from '../../components/ui/Button';
import { PageContainer } from '../../components/ui/PageContainer';
import { ConversationPanel } from '../../components/voice/ConversationPanel';

interface IssueConversationProps {
  communityId: string;
  role: Role;
  busy: boolean;
  onSave: (update: SpokenUpdate) => Promise<boolean>;
  onDone: () => void;
}

export function IssueConversation({ communityId, role, busy, onSave, onDone }: IssueConversationProps) {
  const location = useLocation();
  const isWorker = role === 'responder';
  const { voice, state, finished, language, changeLanguage } = useIssueConversation({
    communityId,
    speaker: isWorker ? 'worker' : 'resident',
    issueId: location.state?.issueId ?? null,
    startTalking: Boolean(location.state?.startTalking),
    onSave,
  });
  const yesOrNo = state.expects === 'fixed'
    ? { yes: 'Yes, it’s fixed', no: 'No, not fixed' }
    : state.expects === 'confirmation' ? { yes: 'Yes, send it', no: 'Change it' } : null;

  return <PageContainer width="narrow" className="py-4 sm:py-8">
    <ConversationPanel
      title={isWorker ? 'Your jobs' : 'Your updates'}
      introduction={isWorker
        ? 'Mitra reads each job aloud. Say what you did, ask the resident something, or say “next”.'
        : 'Mitra tells you what your team did and asks if the problem is fixed.'}
      voice={voice}
      language={language}
      onLanguage={changeLanguage}
      busy={busy}
      yesOrNo={finished ? null : yesOrNo}
    />
    <Button variant={finished ? 'primary' : 'quiet'} className="mt-3 w-full" onClick={onDone}>{finished ? 'Done' : 'Back to issues'}</Button>
    <p className="mt-3 text-center text-xs text-case-muted">Speech is sent to a voice service to understand it. Apni Baat does not store recordings.</p>
  </PageContainer>;
}
