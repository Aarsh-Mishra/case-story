"""Reads and writes account and session records in PostgreSQL."""
from ..infrastructure.database import pool as database_pool


def create_user(email: str, password_hash: str) -> dict:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                'INSERT INTO users (email, password_hash) VALUES (%s, %s) RETURNING id, email',
                (email, password_hash),
            )
            return cursor.fetchone()


def find_user_by_email(email: str) -> dict | None:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                'SELECT id, email, password_hash FROM users WHERE email = %s',
                (email,),
            )
            return cursor.fetchone()


def find_user_by_id(user_id: str) -> dict | None:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute('SELECT id, email FROM users WHERE id = %s', (user_id,))
            return cursor.fetchone()


def list_memberships(user_id: str) -> list[dict]:
    with database_pool.connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                '''
                SELECT c.id AS community_id, c.name AS community_name,
                       c.type AS community_type, m.role
                FROM memberships AS m
                JOIN communities AS c ON c.id = m.community_id
                WHERE m.user_id = %s AND m.state = 'active'
                ORDER BY m.joined_at
                ''',
                (user_id,),
            )
            return cursor.fetchall()
