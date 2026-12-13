"""Tests spoken worker updates and the resident's confirmation."""
import unittest
from unittest.mock import patch

from app.infrastructure import sarvam
from app.infrastructure.errors import ApiError
from app.logic.issue_conversation import take_turn


def make_issue(issue_id: str, **changes) -> dict:
    return {
        'id': issue_id, 'status': 'in_progress', 'priority': 'normal', 'is_overdue': False, 'confirmed_at': None,
        'location': 'B Block', 'title': None, 'description': 'Paani nahi aa raha', **changes,
    }


class IssueConversationTests(unittest.TestCase):
    def setUp(self):
        module = 'app.logic.issue_conversation'
        patches = {
            'member': patch(f'{module}.community_crud.find_membership', return_value={'id': 'me', 'role': 'responder'}),
            'issues': patch(f'{module}.issue_crud.list_issues', return_value=[make_issue('1'), make_issue('2')]),
            'detail': patch(f'{module}.issue_crud.get_issue_detail', return_value={'events': [
                {'type': 'status_changed', 'actor_role': 'responder', 'new_status': 'resolved', 'message': 'Motor badal diya'},
                {'type': 'status_changed', 'actor_role': 'responder', 'new_status': 'needs_info', 'message': 'Kaunsa pillar hai?'},
            ]}),
            'ai': patch('app.infrastructure.sarvam.complete_json', side_effect=sarvam.SarvamError),
        }
        self.mocks = {}
        for name, item in patches.items():
            self.mocks[name] = item.start()
            self.addCleanup(item.stop)

    def talk(self, *sentences, role='responder'):
        self.mocks['member'].return_value = {'id': 'me', 'role': role}
        state = {'issue_id': None, 'finished_issue_ids': [], 'expects': 'update', 'status': None, 'message': ''}
        result = take_turn('user', 'community', '', 'hi-IN', state)
        for text in sentences:
            result = take_turn('user', 'community', text, 'hi-IN', result['state'])
        return result

    def test_reads_the_first_job_and_the_number_of_jobs(self):
        self.mocks['issues'].return_value = [make_issue('1', priority='emergency', is_overdue=True), make_issue('2')]
        reply = self.talk()['reply']
        for part in ['2 काम', 'emergency', 'देर', 'B Block', 'Paani nahi aa raha']:
            self.assertIn(part, reply)

    def test_greets_once_in_each_conversation(self):
        for role in ('responder', 'resident'):
            self.mocks['issues'].return_value = [make_issue('1', status='needs_info' if role == 'resident' else 'in_progress')]
            self.assertTrue(self.talk(role=role)['reply'].startswith('नमस्ते'))
        self.mocks['issues'].return_value = [make_issue('1'), make_issue('2')]
        self.assertNotIn('नमस्ते', self.talk('agla')['reply'])

    def test_worker_hears_why_a_job_was_reopened(self):
        self.mocks['detail'].return_value = {'events': [
            {'type': 'status_changed', 'actor_role': 'resident', 'new_status': 'in_progress', 'message': 'Gate abhi bhi khula hai'},
        ]}
        self.assertIn('Gate abhi bhi khula hai', self.talk()['reply'])

    def test_saves_a_finished_job_only_after_yes(self):
        result = self.talk('Motor badal diya, ho gaya')
        self.assertEqual((result['action'], result['update']), ('listen', None))
        self.assertIn('पूरा', result['reply'])

        result = self.talk('Motor badal diya, ho gaya', 'haan bhej do')
        self.assertEqual(result['action'], 'save')
        self.assertEqual(
            result['update'], {'issue_id': '1', 'status': 'resolved', 'message': 'Motor badal diya, ho gaya'},
        )
        self.assertEqual(result['state']['finished_issue_ids'], ['1'])

    def test_unfinished_work_is_only_a_note(self):
        for text in ['Part nahi mila, kal aaunga', 'abhi theek nahi hua', 'pump khol raha hoon']:
            with self.subTest(text):
                self.assertIsNone(self.talk(text, 'haan')['update']['status'])

    def test_worker_can_ask_skip_correct_or_stop(self):
        self.assertEqual(self.talk('Resident se poochho kaunsa flat hai', 'haan')['update']['status'], 'needs_info')
        self.assertEqual(self.talk('agla')['state']['issue_id'], '2')
        self.assertEqual(self.talk('agla', 'agla')['action'], 'stop')
        self.assertEqual(self.talk('Motor badal diya', 'nahi')['state']['expects'], 'update')
        self.assertEqual(self.talk('bas')['action'], 'stop')

    def test_translation_cannot_add_a_number(self):
        self.mocks['ai'].side_effect = None
        self.mocks['ai'].return_value = {'translation': 'पानी नहीं आ रहा। 112'}
        self.assertNotIn('112', self.talk()['reply'])

    def test_resident_confirms_the_repair(self):
        self.mocks['issues'].return_value = [make_issue('1', status='resolved')]
        self.assertIn('Motor badal diya', self.talk(role='resident')['reply'])
        self.assertEqual(self.talk('haan', role='resident')['update']['status'], 'confirmed')

    def test_resident_reopens_with_a_reason(self):
        self.mocks['issues'].return_value = [make_issue('1', status='resolved')]
        result = self.talk('nahi', role='resident')
        self.assertEqual((result['action'], result['state']['expects']), ('listen', 'reason'))

        for sentences in [('nahi', 'Pressure bahut kam hai'), ('abhi bhi paani nahi aa raha',)]:
            with self.subTest(sentences):
                update = self.talk(*sentences, role='resident')['update']
                self.assertEqual((update['status'], update['message']), ('in_progress', sentences[-1]))

    def test_denial_and_doubt_are_not_a_yes(self):
        self.mocks['issues'].return_value = [make_issue('1', status='resolved')]
        self.assertEqual(self.talk('koi dikkat nahi ab', role='resident')['update']['status'], 'confirmed')

        self.mocks['ai'].side_effect = None
        self.mocks['ai'].return_value = {'intent': 'yes', 'status': None, 'message': ''}
        for text in ['jhooth bol rahe hain', 'kab theek hoga']:
            self.assertEqual(self.talk(text, role='resident')['action'], 'listen')

    def test_reads_the_short_title_and_the_full_report_on_request(self):
        self.mocks['issues'].return_value = [make_issue('1', title='Low pressure')]
        self.assertNotIn('Paani nahi aa raha', self.talk()['reply'])
        self.assertIn('Paani nahi aa raha', self.talk('dobara bolo')['reply'])

    def test_unclear_answer_never_closes_an_issue(self):
        self.mocks['issues'].return_value = [make_issue('1', status='resolved')]
        for text in ['hello', 'kaun', 'hmm', 'bhejo', 'haan lekin pressure kam hai', 'kal theek tha', 'kab theek hoga']:
            with self.subTest(text):
                self.assertEqual(self.talk(text, role='resident')['action'], 'listen')

    def test_resident_answers_the_teams_question(self):
        self.mocks['issues'].return_value = [make_issue('1', status='needs_info')]
        self.assertIn('Kaunsa pillar hai?', self.talk(role='resident')['reply'])
        update = self.talk('Pillar number saat', 'haan', role='resident')['update']
        self.assertEqual((update['status'], update['message']), (None, 'Pillar number saat'))

    def test_confirmed_issues_are_not_asked_again_and_coordinators_are_refused(self):
        self.mocks['issues'].return_value = [make_issue('1', status='resolved', confirmed_at='today')]
        self.assertEqual(self.talk(role='resident')['action'], 'stop')
        with self.assertRaises(ApiError):
            self.talk(role='coordinator')


if __name__ == '__main__':
    unittest.main()
