"""Tests Mitra's conversation with the built-in rules and with AI answers."""
import unittest
from datetime import datetime, timezone
from unittest.mock import patch

from app.infrastructure import sarvam
from app.logic.conversation import take_turn
from app.logic.mitra_tools import report_tools
from app.logic.understanding import understand_report, understand_turn


def new_state() -> dict:
    return {
        'draft': {'category': 'other', 'title': '', 'description': '', 'location': '', 'started_on': '', 'language': 'Hindi'},
        'expects': 'problem', 'priority': 'normal', 'priority_reason': None,
        'location_skipped': False, 'declined_issue_id': None,
    }


def ai_answer(**changes) -> dict:
    return {
        'intent': 'report', 'description': 'Lift se awaaz aa rahi hai', 'title': 'Lift is making noise',
        'category': 'lift_maintenance', 'location': None, 'days_ago': None, 'priority': 'normal', 'priority_reason': None,
        **changes,
    }


class ConversationTests(unittest.TestCase):
    def setUp(self):
        patches = {
            'member': patch('app.logic.issues.community_crud.find_membership', return_value={'id': 'me', 'role': 'resident'}),
            'issues': patch('app.logic.issues.issue_crud.list_open_issues', return_value=[]),
            'follower': patch('app.logic.issues.issue_crud.is_follower', return_value=False),
            'ai': patch('app.logic.understanding.sarvam.complete_json', side_effect=sarvam.SarvamError),
        }
        self.mocks = {}
        for name, item in patches.items():
            self.mocks[name] = item.start()
            self.addCleanup(item.stop)

    def talk(self, *sentences, language='hi-IN'):
        result = {'state': new_state()}
        for sentence in sentences:
            result = take_turn('user-id', 'community-id', sentence, language, result['state'])
        return result

    def test_asks_for_the_place_then_confirms_then_shares(self):
        result = self.talk('Lift kharab hai')
        self.assertEqual(result['state']['expects'], 'location')

        result = self.talk('Lift kharab hai', 'B block')
        self.assertEqual(result['state']['expects'], 'confirmation')
        self.assertIn('B Block', result['reply'])
        self.assertEqual(result['action'], 'listen')

        self.assertEqual(self.talk('Lift kharab hai', 'B block', 'haan bhej do')['action'], 'share')

    def test_greets_before_continuing_an_unfinished_report(self):
        state = self.talk('B block ki lift band hai')['state']
        reply = take_turn('user-id', 'community-id', '', 'hi-IN', state)['reply']
        self.assertTrue(reply.startswith('नमस्ते'))
        self.assertIn('भेज दूं', reply)

    def test_the_similar_issue_check_hides_private_details(self):
        self.mocks['issues'].return_value = [{
            'id': 'issue-id', 'category': 'lift_maintenance', 'title': 'Secret title', 'description': 'Lift band hai',
            'location': 'B Block', 'status': 'submitted', 'created_at': datetime.now(timezone.utc), 'report_count': 1,
            'reporter_membership_id': 'neighbour',
        }]
        find_similar_issue = report_tools('community-id', {'id': 'me'})[1].run
        self.assertEqual(
            find_similar_issue('B block ki lift band hai', ''),
            {'found': True, 'category': 'lift_maintenance', 'location': 'B Block'},
        )
        self.assertEqual(find_similar_issue('C block ki lift band hai', ''), {'found': False})

    def test_does_not_ask_for_a_place_it_already_heard(self):
        self.assertEqual(self.talk('B block ki lift band hai')['state']['expects'], 'confirmation')

    def test_accepts_a_spoken_correction(self):
        result = self.talk('B block ki lift band hai', 'nahi, B block nahi, C block')

        self.assertEqual(result['state']['draft']['location'], 'C Block')
        self.assertEqual(result['state']['expects'], 'confirmation')
        self.assertEqual(result['action'], 'listen')

    def test_resident_can_skip_the_place_refuse_or_cancel(self):
        self.assertEqual(self.talk('Paani nahi aa raha', 'pata nahi')['state']['expects'], 'confirmation')
        self.assertIn('बदलना', self.talk('B block mein paani nahi aa raha', 'nahi')['reply'])
        self.assertEqual(self.talk('B block mein paani nahi aa raha', 'rehne do')['action'], 'cancel')

    def test_never_shares_without_a_clear_yes(self):
        for answer in ['hmm', 'kya', 'nahi', 'asdf']:
            with self.subTest(answer):
                self.assertEqual(self.talk('B block ki lift band hai', answer)['action'], 'listen')

    def test_gives_emergency_advice_once(self):
        first = self.talk('B block ki lift mein koi phasa hai')
        self.assertIn('112', first['reply'])
        self.assertNotIn('112', self.talk('B block ki lift mein koi phasa hai', 'C block')['reply'])

    def test_offers_a_matching_issue(self):
        self.mocks['issues'].return_value = [{
            'id': 'issue-id', 'category': 'lift_maintenance', 'title': None, 'description': 'Lift band hai',
            'location': 'B Block', 'status': 'submitted', 'created_at': datetime.now(timezone.utc), 'report_count': 1,
            'reporter_membership_id': 'neighbour',
        }]

        self.assertEqual(self.talk('B block ki lift band hai')['state']['expects'], 'same_issue')
        self.assertEqual(self.talk('B block ki lift band hai', 'haan')['action'], 'join')
        self.assertEqual(self.talk('B block ki lift band hai', 'nahi alag hai')['state']['expects'], 'confirmation')

    def test_a_different_problem_is_not_asked_about_again(self):
        self.mocks['issues'].return_value = [{
            'id': 'issue-id', 'category': 'lift_maintenance', 'title': None, 'description': 'Lift band hai',
            'location': 'B Block', 'status': 'submitted', 'created_at': datetime.now(timezone.utc), 'report_count': 1,
            'reporter_membership_id': 'neighbour',
        }]
        state = self.talk('B block ki lift band hai')['state']
        self.mocks['ai'].side_effect = None
        # The AI sometimes calls this a correction instead of a no.
        self.mocks['ai'].return_value = ai_answer(intent='correct', description='B block ki lift band hai')
        for text in ['No, this is a different problem', 'It is another problem', 'No, it is on the third floor']:
            result = take_turn('user-id', 'community-id', text, 'en-IN', state)
            self.assertEqual(result['state']['expects'], 'confirmation', text)
            self.assertNotIn('problem', result['state']['draft']['description'])
        result = take_turn('user-id', 'community-id', 'It is also very noisy', 'en-IN', state)
        self.assertEqual(result['state']['expects'], 'same_issue')

    def test_opens_the_residents_own_matching_issue(self):
        self.mocks['issues'].return_value = [{
            'id': 'issue-id', 'category': 'lift_maintenance', 'title': None, 'description': 'Lift band hai',
            'location': 'B Block', 'status': 'submitted', 'created_at': datetime.now(timezone.utc), 'report_count': 1,
            'reporter_membership_id': 'me',
        }]
        result = self.talk('B block ki lift band hai', 'haan')

        self.assertEqual(result['action'], 'join')
        self.assertIn('टीम के पास', result['reply'])

    def test_not_now_never_shares_even_if_the_ai_hears_yes(self):
        result = self.talk('B block ki lift band hai')
        self.mocks['ai'].side_effect = None
        self.mocks['ai'].return_value = ai_answer(intent='yes')
        turn = take_turn('user-id', 'community-id', 'abhi nahi baad mein karunga', 'hi-IN', result['state'])
        self.assertEqual(turn['action'], 'listen')

    def test_does_not_share_twice_after_a_lost_connection(self):
        result = self.talk('B block ki lift band hai')
        self.mocks['issues'].return_value = [{
            'id': 'saved-id', 'category': 'lift_maintenance', 'title': None, 'description': 'B block ki lift band hai',
            'location': 'B Block', 'status': 'submitted', 'created_at': datetime.now(timezone.utc), 'report_count': 1,
            'reporter_membership_id': 'me',
        }]
        turn = take_turn('user-id', 'community-id', 'haan', 'hi-IN', result['state'])
        self.assertEqual((turn['action'], turn['state']['expects']), ('listen', 'same_issue'))

    def test_plain_answers_do_not_wait_for_ai(self):
        self.talk('B block ki lift band hai')
        self.mocks['ai'].reset_mock()
        for text in ['haan', 'नहीं', 'yes', 'रहने दो']:
            understand_turn(text, {'description': 'Lift band hai'}, 'confirmation')
        self.mocks['ai'].assert_not_called()

    def test_uses_ai_when_words_are_unfamiliar(self):
        self.mocks['ai'].side_effect = None
        self.mocks['ai'].return_value = ai_answer(location='c block')
        result = self.talk('Upar jaane wali machine ajeeb awaaz kar rahi hai')

        draft = result['state']['draft']
        self.assertEqual((draft['category'], draft['location']), ('lift_maintenance', 'C Block'))
        self.assertEqual(draft['description'], 'Upar jaane wali machine ajeeb awaaz kar rahi hai')

    def test_a_correction_never_loses_the_problem(self):
        self.mocks['ai'].side_effect = None
        self.mocks['ai'].return_value = ai_answer(
            intent='correct', description='It is the clubhouse', category='general_repair', location='Clubhouse',
        )
        meaning = understand_turn('no, it is the clubhouse', {'description': 'The garden bench is broken'}, 'confirmation')
        self.assertIn('bench is broken', meaning['description'])

    def test_rules_check_the_english_title_of_other_languages(self):
        self.mocks['ai'].side_effect = None
        self.mocks['ai'].return_value = ai_answer(title='Lift not working in B Block')
        self.assertEqual(understand_report('பி பிளாக்கில் லிஃப்ட் வேலை செய்யவில்லை')['priority'], 'urgent')

    def test_ai_cannot_lower_an_emergency_or_return_bad_data(self):
        self.mocks['ai'].side_effect = None
        self.mocks['ai'].return_value = ai_answer(priority='normal')
        self.assertEqual(understand_report('Lift mein koi phasa hai')['priority'], 'emergency')

        self.mocks['ai'].return_value = {'intent': 'anything'}
        self.assertEqual(understand_report('Lift mein koi phasa hai')['category'], 'lift_maintenance')


if __name__ == '__main__':
    unittest.main()
