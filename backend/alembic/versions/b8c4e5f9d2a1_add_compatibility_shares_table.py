"""Add compatibility_shares table for shareable links

Revision ID: b8c4e5f9d2a1
Revises: 7ff9a037f7a5
Create Date: 2025-01-29 00:00:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "b8c4e5f9d2a1"
down_revision: Union[str, Sequence[str], None] = "c8d9f2e3a4b5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create compatibility_shares table
    op.create_table(
        "compatibility_shares",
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
        op.f("ix_compatibility_shares_share_token"),
        "compatibility_shares",
        ["share_token"],
        unique=True,
    )
    op.create_index(
        op.f("ix_compatibility_shares_reading_id"),
        "compatibility_shares",
        ["reading_id"],
    )
    op.create_index(
        op.f("ix_compatibility_shares_expires_at"),
        "compatibility_shares",
        ["expires_at"],
    )


def downgrade() -> None:
    # Drop indexes
    op.drop_index(
        op.f("ix_compatibility_shares_expires_at"), table_name="compatibility_shares"
    )
    op.drop_index(
        op.f("ix_compatibility_shares_reading_id"), table_name="compatibility_shares"
    )
    op.drop_index(
        op.f("ix_compatibility_shares_share_token"), table_name="compatibility_shares"
    )

    # Drop table
    op.drop_table("compatibility_shares")
