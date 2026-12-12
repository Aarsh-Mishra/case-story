"""Resets the optional fictional community used for local testing and demos."""
import os
from datetime import datetime, timedelta, timezone

import structlog

from .infrastructure.database import pool
from .infrastructure.logging import configure_logging
from .infrastructure.security import hash_password
from .logic.issues import hours_to_resolve
from .logic.triage import analyze_report


configure_logging()
logger = structlog.get_logger(__name__)
demo_password = os.getenv('DEMO_PASSWORD', 'case-story-demo')
community_name = 'Shanti Apartments'
demo_users = [
    ('resident@case-story.local', 'resident', None),
    ('neighbour@case-story.local', 'resident', None),
    ('coordinator@case-story.local', 'coordinator', None),
    ('responder@case-story.local', 'responder', 'water_supply'),
    ('electrician@case-story.local', 'responder', 'electrical_lighting'),
]

# Each update is (hours ago, actor, event type, new status, message).
demo_issues = [
    {
        'reporter': 'resident', 'responder': 'responder', 'category': 'water_supply', 'language': 'Hindi',
        'title': 'B Block mein paani ka pressure kam', 'location': 'B Block, third floor',
        'description': 'Do din se subah paani ka pressure bahut kam hai. Third floor tak paani theek se nahi aa raha.',
        'updates': [
            (30, 'resident', 'created', 'submitted', 'Issue shared with the community team.'),
            (28, 'coordinator', 'assignment_changed', None, 'Issue assigned to a responder.'),
            (28, 'coordinator', 'status_changed', 'acknowledged', 'We have seen this. The plumber will visit today.'),
            (5, 'responder', 'status_changed', 'in_progress', 'Pump ka valve check kar raha hoon.'),
        ],
    },
    {
        'reporter': 'resident', 'responder': 'electrician', 'category': 'electrical_lighting', 'language': 'English',
        'title': 'Parking light keeps flickering', 'location': 'Basement parking',
        'description': 'One light in the basement parking keeps flickering at night.',
        'updates': [
            (20, 'resident', 'created', 'submitted', 'Issue shared with the community team.'),
            (18, 'coordinator', 'assignment_changed', None, 'Issue assigned to a responder.'),
            (3, 'electrician', 'status_changed', 'needs_info', 'Which pillar number is the light closest to?'),
        ],
    },
    {
        'reporter': 'neighbour', 'responder': 'responder', 'category': 'water_supply', 'language': 'English',
        'title': 'Clubhouse tap is leaking', 'location': 'Clubhouse',
        'description': 'The tap next to the clubhouse kitchen is leaking and the floor is getting wet.',
        'updates': [
            (4, 'neighbour', 'created', 'submitted', 'Issue shared with the community team.'),
            (3, 'coordinator', 'assignment_changed', None, 'Issue assigned to a responder.'),
        ],
    },
    {
        'reporter': 'neighbour', 'responder': None, 'category': 'lift_maintenance', 'language': 'Hindi',
        'title': 'A Block ki lift awaaz kar rahi hai', 'location': 'A Block lift',
        'description': 'A Block ki lift upar jaate waqt zor se awaaz karti hai.',
        'updates': [(2, 'neighbour', 'created', 'submitted', 'Issue shared with the community team.')],
    },
    {
        'reporter': 'neighbour', 'responder': None, 'category': 'cleaning_waste', 'language': 'Hindi',
        'title': 'Gate ke paas kachra', 'location': 'Main gate',
        'description': 'Main gate ke paas do din se kachra nahi uthaya gaya.',
        'updates': [
            (80, 'neighbour', 'created', 'submitted', 'Issue shared with the community team.'),
            (76, 'coordinator', 'status_changed', 'acknowledged', 'The cleaning team has been informed.'),
        ],
    },
    {
        'reporter': 'resident', 'responder': 'responder', 'category': 'general_repair', 'language': 'English',
        'title': 'Garden gate latch is broken', 'location': 'Garden gate',
        'description': 'The garden gate does not close because the latch is broken.',
        'updates': [
            (75, 'resident', 'created', 'submitted', 'Issue shared with the community team.'),
            (72, 'coordinator', 'assignment_changed', None, 'Issue assigned to a responder.'),
            (70, 'responder', 'status_changed', 'in_progress', 'Getting a new latch.'),
            (50, 'responder', 'status_changed', 'resolved', 'New latch fitted and tested.'),
        ],
    },
]


def main() -> None:
    password_hash = hash_password(demo_password)
    pool.open(wait=True)
    try:
        with pool.connection() as connection:
            with connection.cursor() as cursor:
                users = {email.split('@')[0]: save_user(cursor, email, password_hash) for email, _role, _specialty in demo_users}
                community_id = save_community(cursor, users['coordinator'])
                members = {
                    email.split('@')[0]: save_membership(cursor, community_id, users[email.split('@')[0]], role, specialty)
                    for email, role, specialty in demo_users
                }
                # Deleting an issue also deletes its timeline, so each run starts the demo fresh.
                cursor.execute('DELETE FROM issues WHERE community_id = %s', (community_id,))
                for issue in demo_issues:
                    save_issue(cursor, community_id, members, issue)
        logger.info('demo_seed_ready', demo_roles=len(demo_users), demo_issues=len(demo_issues))
    finally:
        pool.close()


def save_user(cursor, email: str, password_hash: str):
    cursor.execute(
        '''
        INSERT INTO users (email, password_hash)
        VALUES (%s, %s)
        ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
        RETURNING id
        ''',
        (email, password_hash),
    )
    return cursor.fetchone()['id']


def save_community(cursor, coordinator_id):
    # Match the demo coordinator too, so a real community with this name is never reset.
    cursor.execute(
        'SELECT id FROM communities WHERE name = %s AND creator_user_id = %s ORDER BY created_at LIMIT 1',
        (community_name, coordinator_id),
    )
    community = cursor.fetchone()
    if community:
        return community['id']
    cursor.execute(
        '''
        INSERT INTO communities (name, type, area, creator_user_id)
        VALUES (%s, 'apartment_society', 'Pune', %s)
        RETURNING id
        ''',
        (community_name, coordinator_id),
    )
    return cursor.fetchone()['id']


def save_membership(cursor, community_id, user_id, role: str, specialty: str | None):
    cursor.execute(
        '''
        INSERT INTO memberships (community_id, user_id, role, specialty)
        VALUES (%s, %s, %s, %s)
        ON CONFLICT (community_id, user_id)
        DO UPDATE SET role = EXCLUDED.role, specialty = EXCLUDED.specialty, state = 'active'
        RETURNING id
        ''',
        (community_id, user_id, role, specialty),
    )
    return cursor.fetchone()['id']


def save_issue(cursor, community_id, members: dict, issue: dict) -> None:
    now = datetime.now(timezone.utc)
    updates = [(now - timedelta(hours=hours), *rest) for hours, *rest in issue['updates']]
    status = [new_status for _time, _actor, _type, new_status, _message in updates if new_status][-1]
    details = analyze_report(issue['description'], now.date())
    due_at = updates[0][0] + timedelta(hours=hours_to_resolve[details['priority']])
    cursor.execute(
        '''
        INSERT INTO issues (
            community_id, reporter_membership_id, assigned_responder_membership_id, category, title,
            description, location, language, status, created_at, updated_at, resolved_at,
            priority, priority_reason, due_at
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        RETURNING id
        ''',
        (
            community_id, members[issue['reporter']], members.get(issue['responder']), issue['category'],
            issue['title'], issue['description'], issue['location'], issue['language'], status,
            updates[0][0], updates[-1][0], updates[-1][0] if status == 'resolved' else None,
            details['priority'], details['priority_reason'], due_at,
        ),
    )
    issue_id = cursor.fetchone()['id']

    old_status = None
    for created_at, actor, event_type, new_status, message in updates:
        cursor.execute(
            '''
            INSERT INTO issue_events (
                issue_id, actor_membership_id, event_type, old_status, new_status, message, created_at
            ) VALUES (%s, %s, %s, %s, %s, %s, %s)
            ''',
            (issue_id, members[actor], event_type, old_status if new_status else None, new_status, message, created_at),
        )
        old_status = new_status or old_status


if __name__ == '__main__':
    main()
