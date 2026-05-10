"""add push_notification_tokens table

Revision ID: c4f8a9b12e3d
Revises: b8c4e5f9d2a1
Create Date: 2026-04-17 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "c4f8a9b12e3d"
down_revision = "b8c4e5f9d2a1"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "push_notification_tokens",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("device_id", sa.String(length=255), nullable=False),
        sa.Column("expo_push_token", sa.String(length=255), nullable=False),
        sa.Column("platform", sa.String(length=10), nullable=False, server_default="ios"),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "device_id", name="uq_user_device"),
    )
    op.create_index(
        op.f("ix_push_notification_tokens_user_id"),
        "push_notification_tokens",
        ["user_id"],
        unique=False,
    )


def downgrade():
    op.drop_index(
        op.f("ix_push_notification_tokens_user_id"),
        table_name="push_notification_tokens",
    )
    op.drop_table("push_notification_tokens")
