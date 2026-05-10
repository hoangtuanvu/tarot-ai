"""Add images column to community_posts

Revision ID: 8eeacff41d64
Revises: 0c346824ca3f
Create Date: 2025-11-17 22:51:22.019518

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "8eeacff41d64"
down_revision: Union[str, Sequence[str], None] = "0c346824ca3f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade():
    op.add_column("community_posts", sa.Column("images", sa.JSON(), nullable=True))


def downgrade():
    op.drop_column("community_posts", "images")
