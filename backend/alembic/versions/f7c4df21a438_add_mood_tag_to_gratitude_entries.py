"""add_mood_tag_to_gratitude_entries

Revision ID: f7c4df21a438
Revises: f9a2c1b3d4e5
Create Date: 2026-04-30

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'f7c4df21a438'
down_revision: Union[str, Sequence[str], None] = 'f9a2c1b3d4e5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add mood_tag column to gratitude_entries."""
    op.add_column('gratitude_entries', sa.Column('mood_tag', sa.String(), nullable=True))


def downgrade() -> None:
    """Remove mood_tag column from gratitude_entries."""
    op.drop_column('gratitude_entries', 'mood_tag')
