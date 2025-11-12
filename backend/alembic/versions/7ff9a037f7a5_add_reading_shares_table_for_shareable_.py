"""Add reading_shares table for shareable links

Revision ID: 7ff9a037f7a5
Revises: 1eb6eaad22c0
Create Date: 2025-11-12 21:20:01.437180

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "7ff9a037f7a5"
down_revision: Union[str, Sequence[str], None] = "1eb6eaad22c0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create reading_shares table
    op.create_table(
        "reading_shares",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("reading_id", sa.Integer(), nullable=False),
        sa.Column("share_token", sa.String(length=64), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()
        ),
        sa.Column("expires_at", sa.DateTime(), nullable=False),
        sa.Column("view_count", sa.Integer(), nullable=False, server_default="0"),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create indexes for better query performance
    op.create_index(
        op.f("ix_reading_shares_share_token"),
        "reading_shares",
        ["share_token"],
        unique=True,
    )
    op.create_index(
        op.f("ix_reading_shares_reading_id"),
        "reading_shares",
        ["reading_id"],
    )
    op.create_index(
        op.f("ix_reading_shares_expires_at"),
        "reading_shares",
        ["expires_at"],
    )


def downgrade() -> None:
    # Drop indexes
    op.drop_index(op.f("ix_reading_shares_expires_at"), table_name="reading_shares")
    op.drop_index(op.f("ix_reading_shares_reading_id"), table_name="reading_shares")
    op.drop_index(op.f("ix_reading_shares_share_token"), table_name="reading_shares")

    # Drop table
    op.drop_table("reading_shares")
