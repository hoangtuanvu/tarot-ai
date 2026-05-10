"""rename auth_provider local to email

Revision ID: b1c2d3e4f5a6
Revises: a1b2c3d4e5f6
Create Date: 2026-05-03 00:00:00.000000

"""

from alembic import op
import sqlalchemy as sa

revision = "b1c2d3e4f5a6"
down_revision = "a1b2c3d4e5f6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("UPDATE users SET auth_provider = 'email' WHERE auth_provider = 'local'")


def downgrade() -> None:
    op.execute("UPDATE users SET auth_provider = 'local' WHERE auth_provider = 'email'")
