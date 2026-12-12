"""Tests report understanding for Hindi, Hinglish, and English speech."""
import unittest
from datetime import date

from app.logic.triage import analyze_report, find_similar_issue

today = date(2026, 12, 12)


def analyze(text: str) -> dict:
    return analyze_report(text, today)


class PriorityTests(unittest.TestCase):
    def test_finds_emergencies_in_each_language(self):
        for text in [
            'B block ki lift mein koi phasa hua hai, jaldi aao',
            'लिफ्ट में कोई फँसा हुआ है',
            'लिफ्ट में बच्चे फंसे हुए हैं',
            'Someone is stuck in the lift',
            'Main lift mein phas gaya hoon',
            'Parking mein aag lag gayi hai',
            'Taar jal raha hai',
            'Hum log lift mein fase hain',
            'आग नहीं बुझ रही है',
            'Gas leak ho raha hai',
            'गैस की बदबू आ रही है',
            'The meter box is sparking',
            'तार में से चिंगारी निकल रही है',
            'Switch se current lag raha hai',
            'Chhat ka plaster gir raha hai',
        ]:
            with self.subTest(text):
                self.assertEqual(analyze(text)['priority'], 'emergency')

    def test_does_not_raise_false_emergencies(self):
        for text in [
            'The fire extinguisher is missing near the stairs',
            'Aage wali light kharab hai',
            'The main lift is stuck on the second floor',
            'Lift band hai par koi phasa nahi hai',
            'Water current is very low in the tap',
            'Main gate ke paas kachra hai',
            'Stairs ki light nahi jal rahi',
            'Bulb din mein bhi jal raha hai',
            'बल्ब नहीं जल रहा',
            'Chhat se paani gir raha hai',
            'Wall paint is falling off',
            'Koi lift mein kachra phek gaya',
        ]:
            with self.subTest(text):
                self.assertNotEqual(analyze(text)['priority'], 'emergency')

    def test_finds_urgent_issues(self):
        for text in ['Lift band hai', 'पानी नहीं आ रहा है', 'No water since morning', 'Pipe phat gaya', 'Bijli nahi hai']:
            with self.subTest(text):
                self.assertEqual(analyze(text)['priority'], 'urgent')

    def test_keeps_ordinary_issues_normal(self):
        result = analyze('Paani ka pressure kam hai')
        self.assertEqual(result['priority'], 'normal')
        self.assertIsNone(result['priority_reason'])


class DetailTests(unittest.TestCase):
    def test_finds_the_category(self):
        for text, category in [
            ('Lift ka darwaza band nahi hota', 'lift_maintenance'),
            ('नल से पानी टपक रहा है', 'water_supply'),
            ('Staircase ki light nahi jalti', 'electrical_lighting'),
            ('Do din se kachra nahi uthaya', 'cleaning_waste'),
            ('गेट का ताला टूट गया', 'general_repair'),
            ('Raat ko bahut shor hota hai', 'other'),
        ]:
            with self.subTest(text):
                self.assertEqual(analyze(text)['category'], category)

    def test_finds_the_place(self):
        for text, location in [
            ('B block teesri manzil par paani nahi aa raha', 'B Block, Floor 3'),
            ('बी ब्लॉक की तीसरी मंज़िल पर पानी नहीं है', 'B Block, Floor 3'),
            ('Water leak in tower 4 near the parking', 'Tower 4, Parking'),
            ('Light is broken on the 2nd floor', 'Floor 2'),
            ('C wing ground floor ki light kharab hai', 'C Wing, Ground floor'),
            ('Nahi, B block nahi, C block', 'C Block'),
            ('नहीं नहीं, B block नहीं, C block', 'C Block'),
            ('There is a block in the drain', None),
            ('Paani ka pressure kam hai', None),
        ]:
            with self.subTest(text):
                self.assertEqual(analyze(text)['location'], location)

    def test_finds_the_start_date(self):
        for text, started_on in [
            ('Do din se paani nahi aa raha', date(2026, 12, 10)),
            ('कल से लाइट खराब है', date(2026, 12, 11)),
            ('The tap has been leaking for 3 days', date(2026, 12, 9)),
            ('Paani nahi aa raha', None),
        ]:
            with self.subTest(text):
                self.assertEqual(analyze(text)['started_on'], started_on)

    def test_asks_again_only_for_unclear_reports(self):
        for text in ['asdf asdf', 'hmm', 'qwerty zxcv lkj']:
            with self.subTest(text):
                self.assertFalse(analyze(text)['is_clear'])
        for text in ['Lift kharab', 'Aag!', 'पानी नहीं', 'Kal raat park mein jhoola toota', 'neellu raavatledu ikkada epudu']:
            with self.subTest(text):
                self.assertTrue(analyze(text)['is_clear'])


class SimilarIssueTests(unittest.TestCase):
    def issue(self, description, category, location=None, title=None):
        return {'id': description, 'description': description, 'category': category, 'location': location, 'title': title}

    def test_matches_the_same_problem_across_languages(self):
        lift = self.issue('B Block ki lift band hai', 'lift_maintenance', 'B Block')
        water = self.issue('Paani ka pressure kam hai', 'water_supply', 'B Block')

        self.assertEqual(find_similar_issue({'description': 'बी ब्लॉक की लिफ्ट खराब है'}, [water, lift]), lift)
        self.assertEqual(find_similar_issue({'description': 'Low water in B block'}, [water, lift]), water)

    def test_ignores_other_places_and_topics(self):
        lift = self.issue('A Block ki lift band hai', 'lift_maintenance', 'A Block')

        self.assertIsNone(find_similar_issue({'description': 'B block ki lift band hai'}, [lift]))
        self.assertIsNone(find_similar_issue({'description': 'A block mein kachra hai'}, [lift]))

    def test_never_suggests_an_issue_from_inside_a_home(self):
        private = self.issue('Flat 302 B block mein paani leak', 'water_supply', 'B Block')
        shared = self.issue('B block mein paani leak', 'water_supply', 'B Block')

        self.assertIsNone(find_similar_issue({'description': 'B block mein paani leak'}, [private]))
        self.assertIsNone(find_similar_issue({'description': 'Mere ghar B block mein paani leak'}, [shared]))


if __name__ == '__main__':
    unittest.main()
