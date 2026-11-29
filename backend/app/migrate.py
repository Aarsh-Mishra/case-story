from pathlib import Path

import psycopg

from .infrastructure.database import database_url


def main() -> None:
    migrations = Path(__file__).resolve().parents[2] / 'database' / 'migrations'
    with psycopg.connect(database_url) as connection:
        for migration in sorted(migrations.glob('*.sql')):
            connection.execute(migration.read_text(encoding='utf-8'))


if __name__ == '__main__':
    main()
