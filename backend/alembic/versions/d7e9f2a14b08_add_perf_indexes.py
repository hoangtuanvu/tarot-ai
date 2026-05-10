"""Add performance indexes for hot read paths.

Adds composite (user_id, timestamp/created_at DESC) indexes for the journal,
gratitude and readings tables — these are filtered by user_id and ordered
by time on every list-screen open. A single-column index on `user_id` plus a
separate one on `timestamp` forces the planner to bitmap-merge or pick one,
both of which are slower than a covering composite for the
``WHERE user_id=? AND ts BETWEEN ? AND ? ORDER BY ts DESC LIMIT N`` pattern.

Also adds an index on ``reading_cards.reading_id`` (only an FK constraint
exists in Postgres, which does NOT auto-create an index) to speed up the
batched ``count(*) ... GROUP BY reading_id`` used by the readings list.

Indexes are created with ``IF NOT EXISTS`` semantics where supported and use
``CONCURRENTLY`` on Postgres so they do not lock the tables in production.

Revision ID: d7e9f2a14b08
Revises: 03b83d088c3c
Create Date: 2026-05-08
"""

from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = "d7e9f2a14b08"
down_revision: Union[str, Sequence[str], None] = "03b83d088c3c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# Composite indexes: (user_id, ts DESC) — covers the typical list query
# (filter by user, range by ts, order DESC). Postgres can use this for
# both the equality on user_id and the ORDER BY ... DESC LIMIT.
_INDEXES = [
    ("ix_journal_entries_user_ts_desc", "journal_entries", "user_id, timestamp DESC"),
    ("ix_gratitude_entries_user_ts_desc", "gratitude_entries", "user_id, timestamp DESC"),
    ("ix_readings_user_created_desc", "readings", "user_id, created_at DESC"),
    ("ix_reading_cards_reading_id", "reading_cards", "reading_id"),
]


def _is_postgres() -> bool:
    bind = op.get_bind()
    return bind.dialect.name == "postgresql"


def upgrade() -> None:
    if _is_postgres():
        # CONCURRENTLY cannot run inside a transaction; alembic wraps each
        # migration in one by default, so we commit and use a raw connection.
        connection = op.get_bind()
        # End the implicit migration transaction so CONCURRENTLY is allowed.
        connection.exec_driver_sql("COMMIT")
        try:
            for name, table, cols in _INDEXES:
                connection.exec_driver_sql(
                    f"CREATE INDEX CONCURRENTLY IF NOT EXISTS "
                    f"{name} ON {table} ({cols})"
                )
        finally:
            # Re-open a transaction so alembic's bookkeeping (version table
            # update) runs cleanly afterwards.
            connection.exec_driver_sql("BEGIN")
    else:
        # SQLite / other test backends: plain CREATE INDEX, no DESC support
        # (SQLite ignores DESC inside index defs anyway).
        for name, table, cols in _INDEXES:
            simple_cols = cols.replace(" DESC", "")
            op.execute(
                f"CREATE INDEX IF NOT EXISTS {name} ON {table} ({simple_cols})"
            )


def downgrade() -> None:
    for name, _table, _cols in _INDEXES:
        op.execute(f"DROP INDEX IF EXISTS {name}")
