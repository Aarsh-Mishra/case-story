"""Gives Mitra's AI two read-only checks. It can look things up, but it cannot save or change anything."""
from ..infrastructure.sarvam import Tool
from .issues import describe_similar_issue, hours_to_resolve
from .triage import find_priority, normalize


def report_tools(community_id: str, member: dict) -> list[Tool]:
    """Limit both checks to the resident's own community."""
    def find_similar_issue(description: str, location: str) -> dict:
        issue = describe_similar_issue(community_id, member, {'description': description, 'location': location})
        # Share only what the resident may see: never who reported it or what they said.
        return {'found': True, 'category': issue['category'], 'location': issue['location']} if issue else {'found': False}

    return [
        Tool(
            'check_priority', 'Check how serious a problem is with the society safety rules.',
            {'description': "The problem in the resident's own words"}, check_priority,
        ),
        Tool(
            'find_similar_issue', 'Find an open issue in this society about the same shared problem.',
            {'description': "The problem in the resident's own words", 'location': 'The shared place in English, or empty'},
            find_similar_issue,
        ),
    ]


def check_priority(description: str) -> dict:
    priority, reason = find_priority(normalize(description))
    return {'priority': priority, 'reason': reason, 'hours_to_resolve': hours_to_resolve[priority]}
