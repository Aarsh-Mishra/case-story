"""Reads and writes community, membership, and invitation records."""
from datetime import datetime
from ..infrastructure.database import pool as database_pool


def list_communities(user_id: str) -> list[dict]:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                SELECT c.id, c.name, c.type, m.role
                FROM memberships AS m
                JOIN communities AS c ON c.id = m.community_id
                WHERE m.user_id = %s AND m.state = 'active'
                ORDER BY m.joined_at
                ''',
                (user_id,),
            )
            return cursor.fetchall()


def find_membership(user_id: str, community_id: str) -> dict | None:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                SELECT id, role, community_id
                FROM memberships
                WHERE user_id = %s AND community_id = %s AND state = 'active'
                ''',
                (user_id, community_id),
            )
            return cursor.fetchone()


def create_community(user_id: str, name: str, community_type: str, area: str | None) -> dict:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                INSERT INTO communities (name, type, area, creator_user_id)
                VALUES (%s, %s, %s, %s)
                RETURNING id, name, type, area, creator_user_id, created_at
                ''',
                (name, community_type, area, user_id),
            )
            community = cursor.fetchone()
            cursor.execute(
                '''
                INSERT INTO memberships (community_id, user_id, role)
                VALUES (%s, %s, 'coordinator')
                RETURNING id, user_id, community_id, role, state, joined_at
                ''',
                (community['id'], user_id),
            )
            membership = cursor.fetchone()
            return {'community': community, 'membership': membership}


def save_invitation(
    community_id: str, code_hash: str, role: str, specialty: str | None, user_id: str, expires_at: datetime,
) -> None:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                INSERT INTO invitations (community_id, code_hash, role, specialty, created_by, expires_at)
                VALUES (%s, %s, %s, %s, %s, %s)
                ''',
                (community_id, code_hash, role, specialty, user_id, expires_at),
            )


def preview_invitation(code_hash: str) -> dict | None:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                SELECT c.id AS community_id, c.name AS community_name, i.role, i.expires_at
                FROM invitations AS i
                JOIN communities AS c ON c.id = i.community_id
                WHERE i.code_hash = %s AND i.accepted_at IS NULL AND i.expires_at > now()
                ''',
                (code_hash,),
            )
            invitation = cursor.fetchone()
            if not invitation:
                return None
            return {
                'community': {'id': invitation['community_id'], 'name': invitation['community_name']},
                'role': invitation['role'],
                'expires_at': invitation['expires_at'],
            }


def accept_invitation(user_id: str, code_hash: str) -> dict | None:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                SELECT id, community_id, role, specialty
                FROM invitations
                WHERE code_hash = %s AND accepted_at IS NULL AND expires_at > now()
                FOR UPDATE
                ''',
                (code_hash,),
            )
            invitation = cursor.fetchone()
            if not invitation:
                return None

            cursor.execute(
                'SELECT id FROM memberships WHERE user_id = %s AND community_id = %s',
                (user_id, invitation['community_id']),
            )
            if cursor.fetchone():
                return None

            cursor.execute(
                '''
                INSERT INTO memberships (user_id, community_id, role, specialty)
                VALUES (%s, %s, %s, %s)
                RETURNING id, user_id, community_id, role, state, joined_at
                ''',
                (user_id, invitation['community_id'], invitation['role'], invitation['specialty']),
            )
            membership = cursor.fetchone()
            cursor.execute(
                'SELECT id, name FROM communities WHERE id = %s',
                (invitation['community_id'],),
            )
            community = cursor.fetchone()
            cursor.execute(
                'UPDATE invitations SET accepted_at = now() WHERE id = %s',
                (invitation['id'],),
            )
            return {'membership': membership, 'community': community}


def list_responders(community_id: str) -> list[dict]:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                SELECT m.id, m.role, u.email AS label, m.specialty,
                       (SELECT count(*) FROM issues AS i
                        WHERE i.assigned_responder_membership_id = m.id AND i.status <> 'resolved') AS open_issues
                FROM memberships AS m
                JOIN users AS u ON u.id = m.user_id
                WHERE m.community_id = %s AND m.role = 'responder' AND m.state = 'active'
                ORDER BY m.joined_at
                ''',
                (community_id,),
            )
            return cursor.fetchall()
