"""Add clarification support

Revision ID: 4af087c48e6b
Revises: 8e1aaab150d6
Create Date: 2025-11-02 14:14:22.864948

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "4af087c48e6b"
down_revision: Union[str, Sequence[str], None] = "8e1aaab150d6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add parent_reading_id foreign key column
    op.add_column(
        "readings", sa.Column("parent_reading_id", sa.Integer(), nullable=True)
    )
    op.create_foreign_key(
        "fk_readings_parent_reading_id",
        "readings",
        "readings",
        ["parent_reading_id"],
        ["id"],
        ondelete="SET NULL",
    )

    # Add clarification_question column
    op.add_column(
        "readings", sa.Column("clarification_question", sa.String(), nullable=True)
    )

    # Add round_number column with default 0
    op.add_column(
        "readings",
        sa.Column("round_number", sa.Integer(), server_default="0", nullable=False),
    )


def downgrade() -> None:
    op.drop_column("readings", "round_number")
    op.drop_column("readings", "clarification_question")
    op.drop_constraint("fk_readings_parent_reading_id", "readings", type_="foreignkey")
    op.drop_column("readings", "parent_reading_id")
