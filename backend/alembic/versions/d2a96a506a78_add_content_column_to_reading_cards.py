"""add content column to reading_cards

Revision ID: d2a96a506a78
Revises: 986ef584af57
Create Date: 2025-10-25 07:02:28.764188

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "d2a96a506a78"
down_revision: Union[str, Sequence[str], None] = "986ef584af57"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("reading_cards", sa.Column("content", sa.String(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("reading_cards", "content")
