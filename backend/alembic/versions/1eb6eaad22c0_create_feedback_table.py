"""Create Feedback table

Revision ID: 1eb6eaad22c0
Revises: 61ef279ab0d7
Create Date: 2025-11-10 21:15:52.836157

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "1eb6eaad22c0"
down_revision: Union[str, Sequence[str], None] = "61ef279ab0d7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create feedback table
    op.create_table(
        "feedback",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), nullable=True, index=True),
        sa.Column("type", sa.String(20), nullable=False, index=True),
        sa.Column("message", sa.Text, nullable=False),
        sa.Column("email", sa.String(255), nullable=True),
        sa.Column("context", sa.JSON(), nullable=True),
        sa.Column(
            "status", sa.String(20), nullable=False, default="pending", index=True
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
            onupdate=sa.func.now(),
        ),
    )


def downgrade() -> None:
    # Drop the table
    op.drop_table("feedback")
