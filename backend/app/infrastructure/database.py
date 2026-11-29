"""Provides the configured PostgreSQL connection settings."""
import os
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool


database_url = os.getenv(
    'DATABASE_URL',
    'postgresql://case_story:case_story@localhost:5432/case_story',
)
pool = ConnectionPool(
    conninfo=database_url,
    min_size=1,
    max_size=10,
    kwargs={'row_factory': dict_row},
    open=False,
)
