"""Add name column to users table

Revision ID: 32d3850aec15
Revises: d2a96a506a78
Create Date: 2025-10-27 21:53:04.133046

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "32d3850aec15"
down_revision: Union[str, Sequence[str], None] = "d2a96a506a78"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade():
    op.add_column("users", sa.Column("name", sa.String(), nullable=True))


def downgrade():
    op.drop_column("users", "name")
