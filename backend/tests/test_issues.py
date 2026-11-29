"""Tests issue access, updates, and status transition rules."""
import unittest
from unittest.mock import patch

from pydantic import ValidationError

from app.main import app
from app.router.auth import sign_out
from app.logic.issues import allowed_transitions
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

        self.assertEqual(report.category.value, 'other')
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
            'createdAt': '2026-11-29T12:00:00Z',
            'updatedAt': '2026-11-29T12:00:00Z',
            'resolvedAt': None,
        })

        self.assertEqual(issue.title, '')
        self.assertEqual(issue.location, '')

    def test_issue_messages_cannot_be_blank(self):
        with self.assertRaises(ValidationError):
            IssueMessageRequest.model_validate({'message': '  '})

    def test_resolved_issues_cannot_move_to_another_status(self):
        self.assertEqual(allowed_transitions[IssueStatus.resolved], [])
        self.assertIn(IssueStatus.resolved, allowed_transitions[IssueStatus.in_progress])

    @patch('app.logic.issues.community_crud.find_membership')
    @patch('app.logic.issues.issue_crud.find_issue')
    def test_resident_can_only_read_their_own_issue(self, find_issue, find_membership):
        find_issue.return_value = {
            'community_id': 'community-id',
            'reporter_membership_id': 'reporter-id',
            'assigned_responder_membership_id': None,
        }
        find_membership.return_value = {'id': 'other-resident-id', 'role': 'resident'}

        from app.logic.issues import issue_access

        self.assertIsNone(issue_access('other-user', 'issue-id'))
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


if __name__ == '__main__':
    unittest.main()
