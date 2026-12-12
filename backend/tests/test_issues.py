"""Tests issue access, updates, and status transition rules."""
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from pydantic import ValidationError

from app.main import app
from app.router.auth import sign_out
from app.infrastructure.errors import ApiError
from app.logic.issues import (
    add_update, allowed_transitions, change_priority, join_issue, report_issue, update_status,
)
from app.models.issues import IssueMessageRequest, IssueReportRequest, IssueStatus
from fastapi import Response


class IssueModelTests(unittest.TestCase):
    def test_sign_out_returns_no_content_and_expires_the_session_cookie(self):
        response = sign_out(Response())

        self.assertEqual(response.status_code, 204)
        self.assertIn('Max-Age=0', response.headers['set-cookie'])

    def test_issue_report_accepts_api_camel_case_and_requires_share_confirmation(self):
        report = IssueReportRequest.model_validate({
            'category': 'water_supply',
            'title': 'Water leak near parking',
            'description': 'Water is leaking near the parking area.',
            'location': 'Parking area, near gate',
            'startedOn': '2026-11-27',
            'language': 'Hinglish',
            'shareWithCommunityTeam': True,
        })

        self.assertTrue(report.share_with_community_team)
        self.assertEqual(report.started_on.isoformat(), '2026-11-27')
        self.assertIn('shareWithCommunityTeam', report.model_dump(by_alias=True))
        self.assertIn('startedOn', report.model_dump(by_alias=True))

    def test_issue_report_rejects_missing_consent_and_extra_fields(self):
        report = {
            'category': 'water_supply',
            'title': 'Water leak near parking',
            'description': 'Water is leaking near the parking area.',
            'location': 'Parking area, near gate',
            'language': 'Hinglish',
        }

        with self.assertRaises(ValidationError):
            IssueReportRequest.model_validate(report)
        with self.assertRaises(ValidationError):
            IssueMessageRequest.model_validate({'message': 'Team is checking the line.', 'privateData': 'email'})

    def test_issue_report_allows_an_unknown_start_date(self):
        report = IssueReportRequest.model_validate({
            'category': 'water_supply',
            'title': 'Water leak near parking',
            'description': 'Water is leaking near the parking area.',
            'location': 'Parking area, near gate',
            'startedOn': None,
            'language': 'Hinglish',
            'shareWithCommunityTeam': True,
        })

        self.assertIsNone(report.started_on)

    def test_issue_report_allows_missing_optional_details(self):
        report = IssueReportRequest.model_validate({
            'description': 'Water is leaking near the parking area.',
            'language': 'Hinglish',
            'shareWithCommunityTeam': True,
        })

        self.assertIsNone(report.category)
        self.assertIsNone(report.title)
        self.assertIsNone(report.location)
        self.assertIsNone(report.started_on)

    def test_issue_read_keeps_v1_fields_as_strings_when_details_are_missing(self):
        from app.models.issues import IssueRead

        issue = IssueRead.model_validate({
            'id': '7e2c3b3f-3d0e-4942-9857-97549290e047',
            'communityId': '7e2c3b3f-3d0e-4942-9857-97549290e047',
            'reporterMembershipId': '7e2c3b3f-3d0e-4942-9857-97549290e047',
            'assignedResponderMembershipId': None,
            'category': 'other',
            'title': None,
            'description': 'Water is leaking near the parking area.',
            'location': None,
            'startedOn': None,
            'language': 'Hinglish',
            'status': 'submitted',
            'priority': 'normal',
            'priorityReason': None,
            'dueAt': '2026-12-02T12:00:00Z',
            'isOverdue': False,
            'reportCount': 1,
            'createdAt': '2026-11-29T12:00:00Z',
            'updatedAt': '2026-11-29T12:00:00Z',
            'resolvedAt': None,
            'confirmedAt': None,
        })

        self.assertEqual(issue.title, '')
        self.assertEqual(issue.location, '')

    def test_issue_messages_cannot_be_blank(self):
        with self.assertRaises(ValidationError):
            IssueMessageRequest.model_validate({'message': '  '})

    def test_resolved_issues_can_only_be_reopened(self):
        self.assertEqual(allowed_transitions[IssueStatus.resolved], [IssueStatus.in_progress])

    def test_every_active_status_can_be_resolved(self):
        for status in IssueStatus:
            if status != IssueStatus.resolved:
                self.assertIn(IssueStatus.resolved, allowed_transitions[status])

    @patch('app.logic.issues.issue_crud.is_follower', return_value=False)
    @patch('app.logic.issues.community_crud.find_membership')
    @patch('app.logic.issues.issue_crud.find_issue')
    def test_resident_can_only_read_their_own_or_joined_issue(self, find_issue, find_membership, is_follower):
        find_issue.return_value = {
            'id': 'issue-id',
            'community_id': 'community-id',
            'reporter_membership_id': 'reporter-id',
            'assigned_responder_membership_id': None,
        }
        find_membership.return_value = {'id': 'other-resident-id', 'role': 'resident'}

        from app.logic.issues import issue_access

        self.assertIsNone(issue_access('other-user', 'issue-id'))
        is_follower.return_value = True
        self.assertIsNotNone(issue_access('other-user', 'issue-id'))
        is_follower.return_value = False
        find_membership.return_value = {'id': 'reporter-id', 'role': 'resident'}
        self.assertIsNotNone(issue_access('reporter', 'issue-id'))

    @patch('app.logic.issues.community_crud.find_membership')
    @patch('app.logic.issues.issue_crud.find_issue')
    def test_responder_can_only_read_an_issue_assigned_to_them(self, find_issue, find_membership):
        find_issue.return_value = {
            'community_id': 'community-id',
            'reporter_membership_id': 'reporter-id',
            'assigned_responder_membership_id': 'assigned-responder-id',
        }
        find_membership.return_value = {'id': 'another-responder-id', 'role': 'responder'}

        from app.logic.issues import issue_access

        self.assertIsNone(issue_access('other-responder', 'issue-id'))
        find_membership.return_value = {'id': 'assigned-responder-id', 'role': 'responder'}
        self.assertIsNotNone(issue_access('assigned-responder', 'issue-id'))

    @patch('app.logic.issues.community_crud.find_membership', return_value=None)
    @patch('app.logic.issues.issue_crud.find_issue')
    def test_user_outside_the_issue_community_cannot_read_it(self, find_issue, _find_membership):
        find_issue.return_value = {
            'community_id': 'private-community-id',
            'reporter_membership_id': 'reporter-id',
            'assigned_responder_membership_id': 'responder-id',
        }

        from app.logic.issues import issue_access

        self.assertIsNone(issue_access('outside-user', 'issue-id'))

    def test_issue_routes_document_request_and_response_shapes(self):
        openapi = app.openapi()
        report = openapi['paths']['/api/v1/communities/{community_id}/issues']['post']
        schemas = openapi['components']['schemas']

        request_schema = report['requestBody']['content']['application/json']['schema']['$ref']

        self.assertEqual(request_schema, '#/components/schemas/IssueReportRequest')
        self.assertIn('shareWithCommunityTeam', schemas['IssueReportRequest']['properties'])
        self.assertIn('communityId', schemas['IssueRead']['properties'])
        self.assertIn('startedOn', schemas['IssueRead']['properties'])


class IssueWorkflowTests(unittest.TestCase):
    """Checks who can move an issue and what each move needs."""

    def setUp(self):
        self.issue = {
            'id': 'issue-id',
            'community_id': 'community-id',
            'category': 'water_supply',
            'title': None,
            'description': 'B block mein paani ka pressure kam hai',
            'location': 'B Block',
            'priority': 'normal',
            'due_at': datetime(2026, 12, 1, tzinfo=timezone.utc),
            'reporter_membership_id': 'reporter-id',
            'assigned_responder_membership_id': 'responder-id',
            'status': 'in_progress',
        }
        patches = {
            'find_issue': patch('app.logic.issues.issue_crud.find_issue', return_value=self.issue),
            'member': patch('app.logic.issues.community_crud.find_membership'),
            'change': patch('app.logic.issues.issue_crud.change_issue_status', return_value={'id': 'issue-id'}),
            'follower': patch('app.logic.issues.issue_crud.is_follower', return_value=False),
            'join': patch('app.logic.issues.issue_crud.join_issue'),
            'detail': patch('app.logic.issues.issue_crud.get_issue_detail', return_value={'id': 'issue-id'}),
            'priority': patch('app.logic.issues.issue_crud.change_priority'),
            'create': patch('app.logic.issues.issue_crud.create_issue', return_value={'id': 'issue-id'}),
            'add': patch('app.logic.issues.issue_crud.add_issue_update', return_value={'id': 'issue-id'}),
        }
        self.mocks = {}
        for name, item in patches.items():
            self.mocks[name] = item.start()
            self.addCleanup(item.stop)

    def act_as(self, member_id, role):
        self.mocks['member'].return_value = {'id': member_id, 'role': role}

    def assert_rejected(self, code, status, message=None):
        with self.assertRaises(ApiError) as result:
            update_status('user-id', 'issue-id', status, message)
        self.assertEqual(result.exception.code, code)
        self.mocks['change'].assert_not_called()

    def test_reporter_can_reopen_a_resolved_issue_with_a_reason(self):
        self.act_as('reporter-id', 'resident')
        self.issue['status'] = 'resolved'

        self.assert_rejected('MESSAGE_REQUIRED', IssueStatus.in_progress)
        update_status('user-id', 'issue-id', IssueStatus.in_progress, 'It is still leaking.')

        self.assertEqual(
            self.mocks['change'].call_args.args[:5],
            ('issue-id', 'reporter-id', 'resolved', 'in_progress', 'It is still leaking.'),
        )
        self.assertGreater(self.mocks['change'].call_args.args[5], datetime.now(timezone.utc))

    def test_reporter_cannot_move_active_work(self):
        self.act_as('reporter-id', 'resident')
        self.assert_rejected('FORBIDDEN', IssueStatus.resolved, 'Done')

    def test_responder_cannot_reopen_a_resolved_issue(self):
        self.act_as('responder-id', 'responder')
        self.issue['status'] = 'resolved'
        self.assert_rejected('FORBIDDEN', IssueStatus.in_progress, 'Again')

    def test_asking_for_details_needs_a_question(self):
        self.act_as('responder-id', 'responder')
        self.assert_rejected('MESSAGE_REQUIRED', IssueStatus.needs_info)

    def test_reporter_reply_returns_the_issue_to_the_team(self):
        self.act_as('reporter-id', 'resident')
        self.issue['status'] = 'needs_info'

        add_update('user-id', 'issue-id', 'Third floor.')
        self.assertEqual(self.mocks['change'].call_args.args[3], 'in_progress')

        self.issue['assigned_responder_membership_id'] = None
        add_update('user-id', 'issue-id', 'Third floor.')
        self.assertEqual(self.mocks['change'].call_args.args[3], 'acknowledged')
        self.mocks['add'].assert_not_called()

    def test_stale_status_change_is_reported(self):
        self.act_as('responder-id', 'responder')
        self.mocks['change'].return_value = None

        with self.assertRaises(ApiError) as result:
            update_status('user-id', 'issue-id', IssueStatus.resolved, 'Done')
        self.assertEqual(result.exception.code, 'ISSUE_CHANGED')

    def test_report_gets_a_category_priority_and_deadline(self):
        self.act_as('reporter-id', 'resident')
        report_issue('user-id', 'community-id', {'description': 'Lift mein koi phasa hai', 'category': None})

        saved = self.mocks['create'].call_args.args[0]
        self.assertEqual((saved['category'], saved['priority']), ('lift_maintenance', 'emergency'))
        self.assertLess(saved['due_at'], datetime.now(timezone.utc) + timedelta(hours=2))

    def test_unclear_report_is_not_saved(self):
        self.act_as('reporter-id', 'resident')
        with self.assertRaises(ApiError) as result:
            report_issue('user-id', 'community-id', {'description': 'asdf asdf', 'category': None})
        self.assertEqual(result.exception.code, 'UNCLEAR_REPORT')
        self.mocks['create'].assert_not_called()

    def test_matching_report_joins_and_raises_the_priority(self):
        self.act_as('neighbour-id', 'resident')
        join_issue('user-id', 'issue-id', {'description': 'B block mein paani nahi aa raha'})

        self.mocks['join'].assert_called_once()
        self.assertEqual(self.mocks['priority'].call_args.args[2], 'urgent')
        self.assertEqual(self.mocks['priority'].call_args.args[4], self.issue['due_at'])

    def test_resident_cannot_open_an_issue_that_does_not_match(self):
        self.act_as('neighbour-id', 'resident')
        with self.assertRaises(ApiError) as result:
            join_issue('user-id', 'issue-id', {'description': 'Garden mein kachra hai'})
        self.assertEqual(result.exception.code, 'NOT_FOUND')
        self.mocks['join'].assert_not_called()

    def test_only_a_coordinator_can_change_priority(self):
        self.act_as('responder-id', 'responder')
        with self.assertRaises(ApiError):
            change_priority('user-id', 'issue-id', 'emergency')
        self.act_as('coordinator-id', 'coordinator')
        change_priority('user-id', 'issue-id', 'emergency')
        self.mocks['priority'].assert_called_once()


if __name__ == '__main__':
    unittest.main()
