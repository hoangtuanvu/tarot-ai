"""Add journal_entries table

Revision ID: f32618f8da7d
Revises: 32d3850aec15
Create Date: 2025-10-27 23:07:46.047581

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "f32618f8da7d"
down_revision: Union[str, Sequence[str], None] = "32d3850aec15"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "journal_entries",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("emoji", sa.String(length=10), nullable=False),
        sa.Column("emotion_label", sa.String(length=50), nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("timestamp", sa.DateTime(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.Index("ix_journal_entries_timestamp", "timestamp"),
        sa.Index("ix_journal_entries_user_id", "user_id"),
    )


def downgrade() -> None:
    op.drop_table("journal_entries")
