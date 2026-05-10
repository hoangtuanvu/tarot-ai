"""rename expo_push_token to device_token in push_notification_tokens

Revision ID: a1b2c3d4e5f6
Revises: 2a9357435043
Create Date: 2026-05-01 00:00:00.000000

Renames the expo_push_token column to device_token and widens it to 512
chars to accommodate both raw APNs hex tokens and FCM registration tokens.
"""
from alembic import op
import sqlalchemy as sa

revision = "a1b2c3d4e5f6"
down_revision = "2a9357435043"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Rename column expo_push_token → device_token and widen to 512
    op.alter_column(
        "push_notification_tokens",
        "expo_push_token",
        new_column_name="device_token",
        type_=sa.String(512),
        existing_type=sa.String(255),
        existing_nullable=False,
    )


def downgrade() -> None:
    op.alter_column(
        "push_notification_tokens",
        "device_token",
        new_column_name="expo_push_token",
        type_=sa.String(255),
        existing_type=sa.String(512),
        existing_nullable=False,
    )
