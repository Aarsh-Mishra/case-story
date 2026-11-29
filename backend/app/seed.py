"""Creates optional fictional data for local testing."""
import os

import structlog

from .infrastructure.database import pool
from .infrastructure.logging import configure_logging
from .infrastructure.security import hash_password


configure_logging()
logger = structlog.get_logger(__name__)
demo_password = os.getenv('DEMO_PASSWORD', 'case-story-demo')
demo_users = [
    ('resident@case-story.local', 'resident'),
    ('coordinator@case-story.local', 'coordinator'),
    ('responder@case-story.local', 'responder'),
]


def main() -> None:
    password_hash = hash_password(demo_password)
    pool.open(wait=True)
    try:
        with pool.connection() as connection:
            with connection.cursor() as cursor:
                for email, _role in demo_users:
                    cursor.execute(
                        '''
                        INSERT INTO users (email, password_hash)
                        VALUES (%s, %s)
                        ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
                        RETURNING id
                        ''',
                        (email, password_hash),
                    )
                cursor.execute("SELECT id FROM users WHERE email = %s", ('coordinator@case-story.local',))
                coordinator_id = cursor.fetchone()['id']
                cursor.execute(
                    '''
                    INSERT INTO communities (name, type, area, creator_user_id)
                    SELECT 'Shanti Apartments', 'apartment_society', 'Pune', %s
                    WHERE NOT EXISTS (
                        SELECT 1 FROM communities WHERE name = 'Shanti Apartments'
                    )
                    ''',
                    (coordinator_id,),
                )
                cursor.execute(
                    "SELECT id FROM communities WHERE name = 'Shanti Apartments' ORDER BY created_at LIMIT 1"
                )
                community_id = cursor.fetchone()['id']
                for email, role in demo_users:
                    cursor.execute('SELECT id FROM users WHERE email = %s', (email,))
                    user_id = cursor.fetchone()['id']
                    cursor.execute(
                        '''
                        INSERT INTO memberships (community_id, user_id, role)
                        VALUES (%s, %s, %s)
                        ON CONFLICT (community_id, user_id)
                        DO UPDATE SET role = EXCLUDED.role, state = 'active'
                        ''',
                        (community_id, user_id, role),
                    )
        logger.info('demo_seed_ready', demo_roles=len(demo_users))
    finally:
        pool.close()


if __name__ == '__main__':
    main()
