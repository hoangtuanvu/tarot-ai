"""Crate numerology tables

Revision ID: 61ef279ab0d7
Revises: 4af087c48e6b
Create Date: 2025-11-08 08:21:32.354850

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "61ef279ab0d7"
down_revision: Union[str, Sequence[str], None] = "4af087c48e6b"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create numerology_profiles table
    op.create_table(
        "numerology_profiles",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("full_name", sa.String(length=255), nullable=False),
        sa.Column("birth_date", sa.Date(), nullable=False),
        sa.Column("life_path_number", sa.Integer(), nullable=False),
        sa.Column("destiny_number", sa.Integer(), nullable=False),
        sa.Column("soul_number", sa.Integer(), nullable=False),
        sa.Column("personality_number", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_numerology_profiles_id"), "numerology_profiles", ["id"], unique=False
    )

    # Create daily_numerology_readings table
    op.create_table(
        "daily_numerology_readings",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("reading_date", sa.Date(), nullable=False),
        sa.Column("personal_day_number", sa.Integer(), nullable=False),
        sa.Column("personal_month_number", sa.Integer(), nullable=False),
        sa.Column("personal_year_number", sa.Integer(), nullable=False),
        sa.Column("day_insight", sa.Text(), nullable=True),
        sa.Column("day_journal_prompt", sa.Text(), nullable=True),
        sa.Column("day_tarot_question", sa.Text(), nullable=True),
        sa.Column("day_primary_action", sa.String(length=50), nullable=True),
        sa.Column("month_insight", sa.Text(), nullable=True),
        sa.Column("month_tarot_suggestion", sa.Text(), nullable=True),
        sa.Column("month_journal_prompts", sa.JSON(), nullable=True),
        sa.Column("year_insight", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_daily_numerology_readings_id"),
        "daily_numerology_readings",
        ["id"],
        unique=False,
    )

    # Create numerology_actions table
    op.create_table(
        "numerology_actions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("reading_id", sa.Integer(), nullable=True),
        sa.Column("action_type", sa.String(length=50), nullable=False),
        sa.Column("action_context", sa.String(length=50), nullable=False),
        sa.Column("performed_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(
            ["reading_id"], ["daily_numerology_readings.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_numerology_actions_id"), "numerology_actions", ["id"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_numerology_actions_id"), table_name="numerology_actions")
    op.drop_table("numerology_actions")
    op.drop_index(
        op.f("ix_daily_numerology_readings_id"), table_name="daily_numerology_readings"
    )
    op.drop_table("daily_numerology_readings")
    op.drop_index(op.f("ix_numerology_profiles_id"), table_name="numerology_profiles")
    op.drop_table("numerology_profiles")
