"""Tests community membership and invitation behavior."""
import unittest
from datetime import datetime, timezone
from hashlib import sha256
from unittest.mock import patch

from app.infrastructure.errors import ApiError
from app.logic.communities import preview_invitation, suggest_responder
from app.main import app


class InvitationPreviewTests(unittest.TestCase):
    @patch('app.logic.communities.community_crud.preview_invitation')
    @patch('app.logic.communities.community_crud.accept_invitation')
    def test_preview_returns_community_and_role_without_accepting(self, accept_invitation, find_invitation):
        invitation = {
            'community': {'id': 'community-id', 'name': 'Oak House'},
            'role': 'resident',
            'expires_at': datetime.now(timezone.utc),
        }
        find_invitation.return_value = invitation

        result = preview_invitation('test-invitation-code')

        self.assertEqual(result, invitation)
        find_invitation.assert_called_once_with(sha256(b'test-invitation-code').hexdigest())
        accept_invitation.assert_not_called()

    @patch('app.logic.communities.community_crud.preview_invitation', return_value=None)
    def test_preview_rejects_invalid_or_expired_codes(self, _find_invitation):
        with self.assertRaises(ApiError) as result:
            preview_invitation('invalid-invitation-code')

        self.assertEqual(result.exception.code, 'INVALID_INVITATION')
        self.assertEqual(result.exception.status_code, 400)

    def test_preview_route_documents_request_and_response_shapes(self):
        openapi = app.openapi()
        route = openapi['paths']['/api/v1/invitations/preview']['post']
        schemas = openapi['components']['schemas']

        request_schema = route['requestBody']['content']['application/json']['schema']['$ref']
        response_schema = route['responses']['200']['content']['application/json']['schema']['$ref']

        self.assertEqual(request_schema, '#/components/schemas/InvitationCodeRequest')
        self.assertEqual(response_schema, '#/components/schemas/InvitationPreviewResponse')
        self.assertIn('community', schemas['InvitationPreviewResponse']['properties'])
        self.assertIn('role', schemas['InvitationPreviewResponse']['properties'])


class ResponderSuggestionTests(unittest.TestCase):
    def test_suggests_the_matching_specialist_with_the_fewest_open_issues(self):
        members = [
            {'id': 'plumber', 'specialty': 'water_supply', 'open_issues': 0},
            {'id': 'busy-electrician', 'specialty': 'electrical_lighting', 'open_issues': 4},
            {'id': 'free-electrician', 'specialty': 'electrical_lighting', 'open_issues': 1},
        ]

        suggested = [member['id'] for member in suggest_responder(members, 'electrical_lighting') if member['is_suggested']]

        self.assertEqual(suggested, ['free-electrician'])
        self.assertFalse(any(member['is_suggested'] for member in suggest_responder(members, 'other')))


if __name__ == '__main__':
    unittest.main()
