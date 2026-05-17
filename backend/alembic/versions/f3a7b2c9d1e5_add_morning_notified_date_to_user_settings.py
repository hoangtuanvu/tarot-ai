"""add_morning_notified_date_to_user_settings

Revision ID: f3a7b2c9d1e5
Revises: a7b8c9d0e1f2
Create Date: 2026-05-17 00:00:00.000000

Adds `morning_notified_date` (Date, nullable) to user_settings.
Used by send_morning_notifications() to prevent duplicate push notifications
if the scheduler re-runs within misfire_grace_time after a server restart.
/ Thêm cột `morning_notified_date` vào user_settings để ngăn gửi thông báo sáng
bị trùng khi scheduler chạy lại sau khi server restart.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f3a7b2c9d1e5'
down_revision: Union[str, Sequence[str], None] = 'a7b8c9d0e1f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'user_settings',
        sa.Column('morning_notified_date', sa.Date(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('user_settings', 'morning_notified_date')
