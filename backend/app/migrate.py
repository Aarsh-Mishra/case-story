from pathlib import Path

import psycopg

from .infrastructure.database import database_url


def main() -> None:
    migration = Path(__file__).resolve().parents[2] / 'database' / 'migrations' / '0001_init.sql'
    with psycopg.connect(database_url) as connection:
        connection.execute(migration.read_text(encoding='utf-8'))


if __name__ == '__main__':
    main()
