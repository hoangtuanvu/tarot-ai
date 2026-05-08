"""Add unique constraint on (user_id, reading_date) in daily_numerology_readings.

Revision ID: c3d4e5f6a7b8
Revises: b1c2d3e4f5a6
Create Date: 2026-05-08

Problem: No uniqueness enforcement allowed concurrent requests to create
multiple rows for the same (user_id, reading_date), causing
sqlalchemy.exc.MultipleResultsFound on subsequent scalar_one_or_none() calls.

This migration:
1. Removes duplicate rows, keeping the row with the highest id per (user_id, reading_date).
2. Adds a UNIQUE constraint to prevent future duplicates.
"""

from alembic import op

revision = "c3d4e5f6a7b8"
down_revision = "b1c2d3e4f5a6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Step 1: Delete duplicates — keep the row with the MAX id per (user_id, reading_date).
    # Works on both PostgreSQL and SQLite.
    op.execute(
        """
        DELETE FROM daily_numerology_readings
        WHERE id NOT IN (
            SELECT MAX(id)
            FROM daily_numerology_readings
            GROUP BY user_id, reading_date
        )
        """
    )

    # Step 2: Add unique constraint to prevent future duplicates.
    op.create_unique_constraint(
        "uq_daily_numerology_readings_user_date",
        "daily_numerology_readings",
        ["user_id", "reading_date"],
    )


def downgrade() -> None:
    op.drop_constraint(
        "uq_daily_numerology_readings_user_date",
        "daily_numerology_readings",
        type_="unique",
    )
