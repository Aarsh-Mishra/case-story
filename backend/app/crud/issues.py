"""Reads and writes issue, assignment, and timeline records."""
from datetime import datetime, timezone

from ..infrastructure.database import pool as database_pool


def list_issues(community_id: str, member: dict, status: str | None, limit: int) -> list[dict]:
    filters = ['community_id = %s']
    values: list[object] = [community_id]

    if member['role'] == 'resident':
        filters.append('reporter_membership_id = %s')
        values.append(member['id'])
    elif member['role'] == 'responder':
        filters.append('assigned_responder_membership_id = %s')
        values.append(member['id'])
    if status:
        filters.append('status = %s')
        values.append(status)
    values.append(limit)

    query = f"SELECT * FROM issues WHERE {' AND '.join(filters)} ORDER BY updated_at DESC LIMIT %s"
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(query, values)
            return cursor.fetchall()


def find_issue(issue_id: str) -> dict | None:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute('SELECT * FROM issues WHERE id = %s', (issue_id,))
            return cursor.fetchone()


def get_issue_detail(issue_id: str) -> dict | None:
    issue = find_issue(issue_id)
    if not issue:
        return None
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                SELECT e.id, e.event_type AS type, e.message, e.old_status,
                       e.new_status, e.created_at, m.role AS actor_role
                FROM issue_events AS e
                LEFT JOIN memberships AS m ON m.id = e.actor_membership_id
                WHERE e.issue_id = %s
                ORDER BY e.created_at
                ''',
                (issue_id,),
            )
            issue['events'] = cursor.fetchall()
    return issue


def create_issue(report: dict, community_id: str, reporter_membership_id: str) -> dict:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                INSERT INTO issues (
                    community_id, reporter_membership_id, category, title,
                    description, location, started_on, language
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING *
                ''',
                (
                    community_id,
                    reporter_membership_id,
                    report['category'],
                    report['title'],
                    report['description'],
                    report['location'],
                    report['started_on'],
                    report['language'],
                ),
            )
            issue = cursor.fetchone()
            cursor.execute(
                '''
                INSERT INTO issue_events (issue_id, actor_membership_id, event_type, new_status, message)
                VALUES (%s, %s, 'created', 'submitted', 'Issue shared with the community team.')
                ''',
                (issue['id'], reporter_membership_id),
            )
            return issue


def responder_is_active(community_id: str, membership_id: str) -> bool:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                SELECT id FROM memberships
                WHERE id = %s AND community_id = %s AND role = 'responder' AND state = 'active'
                ''',
                (membership_id, community_id),
            )
            return cursor.fetchone() is not None


def assign_issue(issue_id: str, actor_id: str, responder_id: str | None) -> dict | None:
    message = 'Issue assigned to a responder.' if responder_id else 'Responder assignment cleared.'
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                'UPDATE issues SET assigned_responder_membership_id = %s, updated_at = now() WHERE id = %s',
                (responder_id, issue_id),
            )
            cursor.execute(
                '''
                INSERT INTO issue_events (issue_id, actor_membership_id, event_type, message)
                VALUES (%s, %s, 'assignment_changed', %s)
                ''',
                (issue_id, actor_id, message),
            )
    return get_issue_detail(issue_id)


def change_issue_status(issue_id: str, actor_id: str, old_status: str, status: str, message: str | None) -> dict | None:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                UPDATE issues SET status = %s, updated_at = now(), resolved_at = %s
                WHERE id = %s AND status = %s
                ''',
                (status, datetime_now() if status == 'resolved' else None, issue_id, old_status),
            )
            # Another person changed the status first, so do not overwrite their update.
            if cursor.rowcount == 0:
                return None
            cursor.execute(
                '''
                INSERT INTO issue_events (issue_id, actor_membership_id, event_type, old_status, new_status, message)
                VALUES (%s, %s, 'status_changed', %s, %s, %s)
                ''',
                (issue_id, actor_id, old_status, status, message),
            )
    return get_issue_detail(issue_id)


def add_issue_update(issue_id: str, actor_id: str, message: str) -> dict | None:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                INSERT INTO issue_events (issue_id, actor_membership_id, event_type, message)
                VALUES (%s, %s, 'message_added', %s)
                ''',
                (issue_id, actor_id, message),
            )
            cursor.execute('UPDATE issues SET updated_at = now() WHERE id = %s', (issue_id,))
    return get_issue_detail(issue_id)


def datetime_now():
    return datetime.now(timezone.utc)
