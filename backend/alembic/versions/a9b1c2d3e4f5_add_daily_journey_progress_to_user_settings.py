"""add_daily_journey_progress_to_user_settings

Revision ID: a9b1c2d3e4f5
Revises: f3a7b2c9d1e5
Create Date: 2026-05-24 00:00:00.000000

Adds 4 columns to user_settings for tracking the user's 3-step daily journey
(feel → heal → reflect). journey_date holds the local calendar date these
flags apply to; when the date changes the API resets the three booleans.
/ Thêm 4 cột vào user_settings để theo dõi 3 bước hành trình hàng ngày
(feel → heal → reflect). Cho phép đồng bộ trạng thái giữa mobile và web.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a9b1c2d3e4f5'
down_revision: Union[str, Sequence[str], None] = 'f3a7b2c9d1e5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('user_settings', sa.Column('journey_date', sa.Date(), nullable=True))
    op.add_column('user_settings', sa.Column('journey_feel_done', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('user_settings', sa.Column('journey_heal_done', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('user_settings', sa.Column('journey_reflect_done', sa.Boolean(), nullable=False, server_default='false'))


def downgrade() -> None:
    op.drop_column('user_settings', 'journey_reflect_done')
    op.drop_column('user_settings', 'journey_heal_done')
    op.drop_column('user_settings', 'journey_feel_done')
    op.drop_column('user_settings', 'journey_date')
