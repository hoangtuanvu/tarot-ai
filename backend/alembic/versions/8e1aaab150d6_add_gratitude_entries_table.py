"""Add gratitude_entries table

Revision ID: 8e1aaab150d6
Revises: f32618f8da7d
Create Date: 2025-10-28 21:58:25.409940

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "8e1aaab150d6"
down_revision: Union[str, Sequence[str], None] = "f32618f8da7d"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "gratitude_entries",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        # If you have a users table and want referential integrity, replace the line below with sa.ForeignKey
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("emoji", sa.String(length=10), nullable=False),
        sa.Column("gratitude_text", sa.Text(), nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        # Use DB-side now() so existing rows (and other DB inserts) get a timestamp by default.
        sa.Column(
            "timestamp", sa.DateTime(), nullable=False, server_default=sa.text("now()")
        ),
        # Use DATE type for calendar dates, and set DB default to CURRENT_DATE
        sa.Column(
            "date", sa.Date(), nullable=False, server_default=sa.text("CURRENT_DATE")
        ),
    )

    # Create indexes separately (Alembic-friendly)
    op.create_index(
        "ix_gratitude_entries_timestamp", "gratitude_entries", ["timestamp"]
    )
    op.create_index("ix_gratitude_entries_user_id", "gratitude_entries", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_gratitude_entries_user_id", table_name="gratitude_entries")
    op.drop_index("ix_gratitude_entries_timestamp", table_name="gratitude_entries")
    op.drop_table("gratitude_entries")
